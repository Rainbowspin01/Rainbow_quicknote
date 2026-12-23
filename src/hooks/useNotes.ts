import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type ExpenseCategory,
  type ExpenseMeta,
  type ImportSummary,
  type NoteItem,
  type NoteTag,
  type SortMode,
  type ToastMessage,
} from '../types/note';
import { storageService } from '../services/storage';
import { nativeService } from '../services/native';
import { generateId } from '../utils/id';
import { mergeNotes, parseBackupJson, sortNotes } from '../utils/backup';
import { buildExpenseContent, fromCents, toCents } from '../utils/expense';

export type ImportMode = 'merge' | 'overwrite';

export interface UpdateNotePatch {
  content: string;
  tag: NoteTag;
  isPinned: boolean;
  isDone: boolean;
}

export interface ExpenseInput {
  item: string;
  amount: number;
  category: ExpenseCategory;
  note?: string;
}

export function useNotes() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notesRef = useRef<NoteItem[]>([]);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const toastTimerRef = useRef<number | null>(null);

  notesRef.current = notes;
  settingsRef.current = settings;

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
      text: string,
      options?: { actionLabel?: string; onAction?: () => void; durationMs?: number },
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const duration = options?.durationMs ?? 3000;
      const nextToast: ToastMessage = {
        id: generateId(),
        text,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
        durationMs: duration,
      };
      setToast(nextToast);
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === nextToast.id ? null : current));
        toastTimerRef.current = null;
      }, duration);
    },
    [],
  );

  useEffect(() => {
    let active = true;
    Promise.all([storageService.loadNotes(), storageService.loadSettings()]).then(
      ([loadedNotes, loadedSettings]) => {
        if (!active) return;
        setSettings(loadedSettings);
        settingsRef.current = loadedSettings;
        nativeService.setHapticsEnabled(loadedSettings.hapticsEnabled);
        const sorted = sortNotes(loadedNotes, loadedSettings.sortMode);
        setNotes(sorted);
        notesRef.current = sorted;
        setIsLoaded(true);
      },
    );
    return () => {
      active = false;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistNotes = useCallback(
    async (nextNotes: NoteItem[], sortModeOverride?: SortMode) => {
      const mode = sortModeOverride ?? settingsRef.current.sortMode;
      const sorted = sortNotes(nextNotes, mode);
      setNotes(sorted);
      notesRef.current = sorted;
      try {
        await storageService.saveNotes(sorted);
      } catch (error) {
        const message = error instanceof Error ? error.message : '保存失败';
        showToast(message);
      }
    },
    [showToast],
  );

  const persistSettings = useCallback(
    async (nextSettings: AppSettings) => {
      setSettings(nextSettings);
      settingsRef.current = nextSettings;
      nativeService.setHapticsEnabled(nextSettings.hapticsEnabled);
      try {
        await storageService.saveSettings(nextSettings);
      } catch (error) {
        const message = error instanceof Error ? error.message : '保存设置失败';
        showToast(message);
      }
    },
    [showToast],
  );

  const addNote = useCallback(
    async (rawContent: string, tag: NoteTag, expense?: ExpenseMeta): Promise<boolean> => {
      const trimmed = rawContent.trim();
      if (!trimmed) return false;

      const now = Date.now();
      const newNote: NoteItem = {
        id: generateId(),
        content: trimmed,
        tag,
        isPinned: false,
        isDone: false,
        createdAt: now,
        updatedAt: now,
        ...(expense ? { expense } : {}),
      };

      await persistNotes([newNote, ...notesRef.current]);
      if (tag !== 'expense' && settingsRef.current.lastUsedTag !== tag) {
        await persistSettings({ ...settingsRef.current, lastUsedTag: tag });
      }
      if (tag === 'expense' && expense && settingsRef.current.lastUsedExpenseCategory !== expense.category) {
        await persistSettings({
          ...settingsRef.current,
          lastUsedExpenseCategory: expense.category,
        });
      }
      return true;
    },
    [persistNotes, persistSettings],
  );

  const addExpense = useCallback(
    async (input: ExpenseInput): Promise<boolean> => {
      const trimmedItem = input.item.trim();
      if (!trimmedItem) return false;

      const meta: ExpenseMeta = {
        amount: fromCents(toCents(input.amount)),
        category: input.category,
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      };
      const content = buildExpenseContent(trimmedItem, meta);
      return addNote(content, 'expense', meta);
    },
    [addNote],
  );

  const updateExpense = useCallback(
    async (id: string, input: ExpenseInput): Promise<boolean> => {
      const trimmedItem = input.item.trim();
      if (!trimmedItem) return false;

      const target = notesRef.current.find((item) => item.id === id);
      if (!target) return false;

      const meta: ExpenseMeta = {
        amount: fromCents(toCents(input.amount)),
        category: input.category,
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      };
      const nextContent = buildExpenseContent(trimmedItem, meta);
      const changed =
        target.content !== nextContent ||
        target.expense?.amount !== meta.amount ||
        target.expense?.category !== meta.category ||
        (target.expense?.note ?? '') !== (meta.note ?? '');

      const updatedItem: NoteItem = {
        ...target,
        tag: 'expense',
        content: nextContent,
        expense: meta,
        updatedAt: changed ? Date.now() : target.updatedAt,
      };

      const nextList = notesRef.current.map((item) => (item.id === id ? updatedItem : item));
      await persistNotes(nextList);
      return true;
    },
    [persistNotes],
  );

  const updateNote = useCallback(
    async (id: string, patch: UpdateNotePatch): Promise<boolean> => {
      const trimmed = patch.content.trim();
      if (!trimmed) return false;

      const target = notesRef.current.find((item) => item.id === id);
      if (!target) return false;

      const contentOrTagChanged = target.content !== trimmed || target.tag !== patch.tag;
      const updatedItem: NoteItem = {
        ...target,
        content: trimmed,
        tag: patch.tag,
        isPinned: patch.isPinned,
        isDone: patch.isDone,
        updatedAt: contentOrTagChanged ? Date.now() : target.updatedAt,
      };

      const nextList = notesRef.current.map((item) => (item.id === id ? updatedItem : item));
      await persistNotes(nextList);
      return true;
    },
    [persistNotes],
  );

  const toggleDone = useCallback(
    async (id: string) => {
      const target = notesRef.current.find((item) => item.id === id);
      if (!target) return;

      void nativeService.triggerHaptic(settingsRef.current.hapticsEnabled);
      const nextDone = !target.isDone;
      const nextList = notesRef.current.map((item) =>
        item.id === id ? { ...item, isDone: nextDone } : item,
      );
      await persistNotes(nextList);

      if (nextDone && !settingsRef.current.showCompleted) {
        showToast('已完成', {
          actionLabel: '撤销',
          durationMs: 3000,
          onAction: () => {
            const restored = notesRef.current.map((item) =>
              item.id === id ? { ...item, isDone: false } : item,
            );
            void persistNotes(restored);
          },
        });
      }
    },
    [persistNotes, showToast],
  );

  const togglePin = useCallback(
    async (id: string) => {
      const target = notesRef.current.find((item) => item.id === id);
      if (!target) return;

      void nativeService.triggerHaptic(settingsRef.current.hapticsEnabled);
      const nextPinned = !target.isPinned;
      const nextList = notesRef.current.map((item) =>
        item.id === id ? { ...item, isPinned: nextPinned } : item,
      );
      await persistNotes(nextList);
      showToast(nextPinned ? '已置顶' : '已取消置顶', { durationMs: 1800 });
    },
    [persistNotes, showToast],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const deleted = notesRef.current.find((item) => item.id === id);
      if (!deleted) return;

      const remaining = notesRef.current.filter((item) => item.id !== id);
      await persistNotes(remaining);

      showToast('已删除', {
        actionLabel: '撤销',
        durationMs: 3000,
        onAction: () => {
          const exists = notesRef.current.some((item) => item.id === deleted.id);
          if (!exists) {
            void persistNotes([deleted, ...notesRef.current]);
          }
        },
      });
    },
    [persistNotes, showToast],
  );

  const copyNote = useCallback(
    async (content: string) => {
      const ok = await nativeService.copyText(content);
      showToast(ok ? '已复制' : '复制失败，请手动复制', { durationMs: 2000 });
    },
    [showToast],
  );

  const setShowCompleted = useCallback(
    async (showCompleted: boolean) => {
      await persistSettings({ ...settingsRef.current, showCompleted });
    },
    [persistSettings],
  );

  const setHapticsEnabled = useCallback(
    async (hapticsEnabled: boolean) => {
      nativeService.setHapticsEnabled(hapticsEnabled);
      if (hapticsEnabled) {
        void nativeService.triggerHaptic(true);
      }
      await persistSettings({ ...settingsRef.current, hapticsEnabled });
    },
    [persistSettings],
  );

  const setLastUsedTag = useCallback(
    async (lastUsedTag: NoteTag) => {
      if (settingsRef.current.lastUsedTag === lastUsedTag) return;
      await persistSettings({ ...settingsRef.current, lastUsedTag });
    },
    [persistSettings],
  );

  const setLastUsedExpenseCategory = useCallback(
    async (lastUsedExpenseCategory: ExpenseCategory) => {
      if (settingsRef.current.lastUsedExpenseCategory === lastUsedExpenseCategory) return;
      await persistSettings({ ...settingsRef.current, lastUsedExpenseCategory });
    },
    [persistSettings],
  );

  const setSortMode = useCallback(
    async (sortMode: SortMode) => {
      if (settingsRef.current.sortMode === sortMode) return;
      await persistSettings({ ...settingsRef.current, sortMode });
      setNotes(sortNotes(notesRef.current, sortMode));
    },
    [persistSettings],
  );

  const importBackupFromJson = useCallback(
    async (jsonText: string, mode: ImportMode): Promise<ImportSummary> => {
      const payload = parseBackupJson(jsonText);

      if (mode === 'overwrite') {
        await persistSettings(payload.settings);
        const sorted = sortNotes(payload.notes, payload.settings.sortMode);
        await persistNotes(sorted, payload.settings.sortMode);
        const summary: ImportSummary = {
          added: sorted.length,
          updated: 0,
          skipped: 0,
          total: sorted.length,
        };
        showToast(`已覆盖恢复 ${summary.total} 条记事`);
        return summary;
      }

      const { notes: merged, summary } = mergeNotes(notesRef.current, payload.notes);
      await persistNotes(merged);
      showToast(`导入完成：新增 ${summary.added} 条，更新 ${summary.updated} 条`);
      return summary;
    },
    [persistNotes, persistSettings, showToast],
  );

  return {
    notes,
    settings,
    isLoaded,
    toast,
    showToast,
    dismissToast,
    addNote,
    addExpense,
    updateNote,
    updateExpense,
    toggleDone,
    togglePin,
    deleteNote,
    copyNote,
    setShowCompleted,
    setHapticsEnabled,
    setLastUsedTag,
    setLastUsedExpenseCategory,
    setSortMode,
    importBackupFromJson,
  };
}
