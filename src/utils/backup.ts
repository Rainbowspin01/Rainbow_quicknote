import {
  NOTE_TAGS,
  SORT_MODES,
  TAG_META,
  type AppSettings,
  type BackupPayload,
  type ExpenseCategory,
  type ExpenseMeta,
  type ImportSummary,
  type NoteItem,
  type NoteTag,
  type SortMode,
} from '../types/note';
import {
  fromCents,
  isValidExpenseCategory,
  parseLegacyExpenseContent,
  toCents,
} from './expense';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 归一化分类标签，向后兼容旧数据与旧备份中的 'shopping' → 'expense'。
 */
export function normalizeNoteTag(value: unknown): NoteTag | null {
  if (value === 'shopping') return 'expense';
  if (typeof value === 'string' && (NOTE_TAGS as readonly string[]).includes(value)) {
    return value as NoteTag;
  }
  return null;
}

export function isValidNoteTag(value: unknown): value is NoteTag {
  return normalizeNoteTag(value) !== null;
}

export function isValidSortMode(value: unknown): value is SortMode {
  return typeof value === 'string' && (SORT_MODES as readonly string[]).includes(value);
}

function normalizeExpenseMeta(value: unknown): ExpenseMeta | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) return undefined;
  if (
    typeof value.amount !== 'number' ||
    !Number.isFinite(value.amount) ||
    value.amount < 0 ||
    !isValidExpenseCategory(value.category)
  ) {
    return undefined;
  }
  const note = typeof value.note === 'string' && value.note.trim() ? value.note.trim() : undefined;
  return {
    amount: fromCents(toCents(value.amount)),
    category: value.category,
    ...(note ? { note } : {}),
  };
}

export function normalizeNoteItem(value: unknown): NoteItem | null {
  if (!isRecord(value)) return null;
  const tag = normalizeNoteTag(value.tag);
  if (
    typeof value.id !== 'string' ||
    value.id.trim().length === 0 ||
    typeof value.content !== 'string' ||
    value.content.trim().length === 0 ||
    tag === null ||
    typeof value.isPinned !== 'boolean' ||
    typeof value.isDone !== 'boolean' ||
    typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt) ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt)
  ) {
    return null;
  }

  let expense: ExpenseMeta | undefined;
  if (value.expense !== undefined) {
    const normalized = normalizeExpenseMeta(value.expense);
    if (!normalized) return null;
    expense = normalized;
  } else if (tag === 'expense') {
    const legacy = parseLegacyExpenseContent(value.content.trim());
    expense = {
      amount: legacy.amount,
      category: legacy.category,
      ...(legacy.note ? { note: legacy.note } : {}),
    };
  }

  return {
    id: value.id,
    content: value.content.trim(),
    tag,
    isPinned: value.isPinned,
    isDone: value.isDone,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    ...(expense ? { expense } : {}),
  };
}

export function isValidNoteItem(value: unknown): value is NoteItem {
  return normalizeNoteItem(value) !== null;
}

export function isValidAppSettings(value: unknown): value is AppSettings {
  if (!isRecord(value)) return false;
  const sortModeValid =
    value.sortMode === undefined || isValidSortMode(value.sortMode);
  const expenseCatValid =
    value.lastUsedExpenseCategory === undefined ||
    isValidExpenseCategory(value.lastUsedExpenseCategory);
  const hapticsValid =
    value.hapticsEnabled === undefined || typeof value.hapticsEnabled === 'boolean';
  return (
    normalizeNoteTag(value.lastUsedTag) !== null &&
    typeof value.showCompleted === 'boolean' &&
    sortModeValid &&
    expenseCatValid &&
    hapticsValid
  );
}

export function normalizeAppSettings(value: {
  lastUsedTag: unknown;
  lastUsedExpenseCategory?: ExpenseCategory;
  showCompleted: boolean;
  sortMode?: SortMode;
  hapticsEnabled?: boolean;
}): AppSettings {
  return {
    lastUsedTag: normalizeNoteTag(value.lastUsedTag) ?? 'todo',
    lastUsedExpenseCategory:
      value.lastUsedExpenseCategory && isValidExpenseCategory(value.lastUsedExpenseCategory)
        ? value.lastUsedExpenseCategory
        : 'food',
    showCompleted: value.showCompleted,
    sortMode: value.sortMode ?? 'default',
    hapticsEnabled: value.hapticsEnabled ?? true,
  };
}

/**
 * 排序规则（返回新数组，不修改原数组）：
 * - 始终保持置顶优先（isPinned === true）
 * - default：未完成优先 → 更新时间倒序
 * - date_desc：按创建日期（createdAt）从新到旧
 * - date_asc：按创建日期（createdAt）从旧到新
 */
export function sortNotes(
  notes: readonly NoteItem[],
  sortMode: SortMode = 'default',
): NoteItem[] {
  return [...notes].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }

    if (sortMode === 'date_desc') {
      if (a.createdAt !== b.createdAt) {
        return b.createdAt - a.createdAt;
      }
      return b.updatedAt - a.updatedAt;
    }

    if (sortMode === 'date_asc') {
      if (a.createdAt !== b.createdAt) {
        return a.createdAt - b.createdAt;
      }
      return a.updatedAt - b.updatedAt;
    }

    if (a.isDone !== b.isDone) {
      return a.isDone ? 1 : -1;
    }
    if (a.updatedAt !== b.updatedAt) {
      return b.updatedAt - a.updatedAt;
    }
    return b.createdAt - a.createdAt;
  });
}

export function createBackupPayload(
  notes: readonly NoteItem[],
  settings: AppSettings,
  now: number = Date.now(),
): BackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: now,
    notes: sortNotes(notes),
    settings: { ...settings },
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!isRecord(raw)) {
    throw new Error('备份格式错误：根节点必须是 JSON 对象');
  }

  if (raw.schemaVersion !== 1) {
    throw new Error(`不支持的备份版本号：${String(raw.schemaVersion ?? '未知')}`);
  }

  if (typeof raw.exportedAt !== 'number' || !Number.isFinite(raw.exportedAt)) {
    throw new Error('备份格式错误：缺少合法的 exportedAt 时间戳');
  }

  if (!Array.isArray(raw.notes)) {
    throw new Error('备份格式错误：notes 必须是数组');
  }

  const validatedNotes: NoteItem[] = [];
  for (let index = 0; index < raw.notes.length; index += 1) {
    const normalized = normalizeNoteItem(raw.notes[index]);
    if (!normalized) {
      throw new Error(`备份格式错误：第 ${index + 1} 条记事字段不完整或类型非法`);
    }
    validatedNotes.push(normalized);
  }

  if (!isValidAppSettings(raw.settings)) {
    throw new Error('备份格式错误：settings 配置字段无效');
  }

  return {
    schemaVersion: 1,
    exportedAt: raw.exportedAt,
    notes: validatedNotes,
    settings: normalizeAppSettings(raw.settings),
  };
}

export function parseBackupJson(jsonText: string): BackupPayload {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    throw new Error('备份内容为空，请输入或选择有效的 JSON 备份');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('JSON 解析失败，请检查备份文件或文本是否完整');
  }

  return validateBackupPayload(parsed);
}

/**
 * 按 id 合并去重：
 * - 新 id：直接加入（added）
 * - 同 id 且 incoming.updatedAt > existing.updatedAt：用新数据更新（updated）
 * - 同 id 且 incoming.updatedAt <= existing.updatedAt：保留本地记录（skipped）
 */
export function mergeNotes(
  existing: readonly NoteItem[],
  incoming: readonly NoteItem[],
): { notes: NoteItem[]; summary: ImportSummary } {
  const map = new Map<string, NoteItem>();
  for (const item of existing) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const item of incoming) {
    const current = map.get(item.id);
    if (!current) {
      map.set(item.id, item);
      added += 1;
    } else if (item.updatedAt > current.updatedAt) {
      map.set(item.id, item);
      updated += 1;
    } else {
      skipped += 1;
    }
  }

  const merged = sortNotes(Array.from(map.values()));
  return {
    notes: merged,
    summary: {
      added,
      updated,
      skipped,
      total: merged.length,
    },
  };
}

export function formatBackupFilename(now: number = Date.now()): string {
  const date = new Date(now);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `quicknote-backup-${yyyy}${mm}${dd}-${hh}${min}.json`;
}

export function formatNotesAsMarkdown(notes: readonly NoteItem[]): string {
  const sorted = sortNotes(notes);
  if (sorted.length === 0) {
    return '# 简记导出\n\n（暂无记事）';
  }

  const lines: string[] = ['# 简记导出', ''];
  for (const note of sorted) {
    const check = note.isDone ? 'x' : ' ';
    const pinPrefix = note.isPinned ? '[置顶] ' : '';
    const tagLabel = TAG_META[note.tag].label;
    const normalizedContent = note.content.replace(/\r?\n/g, '\n  ');
    lines.push(`- [${check}] ${pinPrefix}[${tagLabel}] ${normalizedContent}`);
  }
  return lines.join('\n');
}
