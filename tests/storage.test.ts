import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type NoteItem } from '../src/types/note';
import {
  NOTES_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  storageService,
} from '../src/services/storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storageService', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('persists and reloads notes with schema envelope and sorting', async () => {
    const notes: NoteItem[] = [
      {
        id: 'n1',
        content: '普通待办',
        tag: 'todo',
        isPinned: false,
        isDone: false,
        createdAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 'n2',
        content: '置顶备忘',
        tag: 'memo',
        isPinned: true,
        isDone: false,
        createdAt: 900,
        updatedAt: 900,
      },
    ];

    await storageService.saveNotes(notes);
    const loaded = await storageService.loadNotes();

    expect(loaded.map((item) => item.id)).toEqual(['n2', 'n1']);
  });

  it('falls back to empty list on corrupt JSON or mismatched schemaVersion', async () => {
    memoryStorage.setItem(NOTES_STORAGE_KEY, '{corrupt json!!!');
    expect(await storageService.loadNotes()).toEqual([]);

    memoryStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 99, data: [] }),
    );
    expect(await storageService.loadNotes()).toEqual([]);
  });

  it('migrates legacy shopping tag entries gracefully on load', async () => {
    memoryStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        data: [
          {
            id: 'legacy-1',
            content: '午餐拉面 ¥28',
            tag: 'shopping',
            isPinned: false,
            isDone: false,
            createdAt: 2000,
            updatedAt: 2000,
          },
          { invalid: true },
        ],
      }),
    );

    const loaded = await storageService.loadNotes();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].tag).toBe('expense');
    expect(loaded[0].expense?.amount).toBe(28);
  });

  it('throws readable Chinese error on QuotaExceededError', async () => {
    const quotaError = new Error('Storage full');
    quotaError.name = 'QuotaExceededError';
    vi.spyOn(memoryStorage, 'setItem').mockImplementation(() => {
      throw quotaError;
    });

    await expect(storageService.saveNotes([])).rejects.toThrow('本地存储空间不足，请先备份清理');
    await expect(storageService.saveSettings({ ...DEFAULT_SETTINGS })).rejects.toThrow(
      '本地存储空间不足，无法保存设置',
    );
  });

  it('loads and saves settings and theme safely with defaults on corrupt data', async () => {
    memoryStorage.setItem(SETTINGS_STORAGE_KEY, 'not-json');
    expect(await storageService.loadSettings()).toEqual(DEFAULT_SETTINGS);

    await storageService.saveSettings({
      lastUsedTag: 'idea',
      lastUsedExpenseCategory: 'transport',
      showCompleted: false,
      sortMode: 'date_desc',
      hapticsEnabled: false,
    });
    expect(await storageService.loadSettings()).toEqual({
      lastUsedTag: 'idea',
      lastUsedExpenseCategory: 'transport',
      showCompleted: false,
      sortMode: 'date_desc',
      hapticsEnabled: false,
    });

    memoryStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, data: 'neon' }));
    expect(await storageService.loadTheme()).toBe('system');

    await storageService.saveTheme('dark');
    expect(await storageService.loadTheme()).toBe('dark');
  });
});
