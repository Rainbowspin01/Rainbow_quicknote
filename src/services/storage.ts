import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type NoteItem,
  type StorageService,
} from '../types/note';
import {
  isValidAppSettings,
  normalizeAppSettings,
  normalizeNoteItem,
  sortNotes,
} from '../utils/backup';

const NOTES_STORAGE_KEY = 'quicknote:notes:v1';
const SETTINGS_STORAGE_KEY = 'quicknote:settings:v1';
const THEME_STORAGE_KEY = 'quicknote:theme:v1';

export type ThemeMode = 'system' | 'light' | 'dark';

function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

interface StoredEnvelope<T> {
  schemaVersion: 1;
  data: T;
}

function getStorage(): Storage | null {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return null;
  }
  return globalThis.localStorage;
}

function isQuotaExceededError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22
    );
  }
  if (error instanceof Error) {
    return error.name === 'QuotaExceededError';
  }
  return false;
}

export interface AppStorageService extends StorageService {
  loadTheme(): Promise<ThemeMode>;
  saveTheme(mode: ThemeMode): Promise<void>;
}

export const storageService: AppStorageService = {
  async loadNotes(): Promise<NoteItem[]> {
    const storage = getStorage();
    if (!storage) return [];

    try {
      const raw = storage.getItem(NOTES_STORAGE_KEY);
      if (!raw) return [];

      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('schemaVersion' in parsed) ||
        (parsed as StoredEnvelope<unknown>).schemaVersion !== 1 ||
        !Array.isArray((parsed as StoredEnvelope<unknown>).data)
      ) {
        console.warn('[QuickNote] 本地记事数据结构不合法，已安全回退为空列表');
        return [];
      }

      const validNotes = (parsed as StoredEnvelope<unknown[]>).data
        .map(normalizeNoteItem)
        .filter((item): item is NoteItem => item !== null);
      return sortNotes(validNotes);
    } catch (error) {
      console.warn('[QuickNote] 读取本地记事失败，已安全回退为空列表', error);
      return [];
    }
  },

  async saveNotes(notes: NoteItem[]): Promise<void> {
    const storage = getStorage();
    if (!storage) return;

    const payload: StoredEnvelope<NoteItem[]> = {
      schemaVersion: 1,
      data: notes,
    };

    try {
      storage.setItem(NOTES_STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new Error('本地存储空间不足，请先备份清理');
      }
      throw new Error('保存记事失败，请稍后重试');
    }
  },

  async loadSettings(): Promise<AppSettings> {
    const storage = getStorage();
    if (!storage) return { ...DEFAULT_SETTINGS };

    try {
      const raw = storage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };

      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('schemaVersion' in parsed) ||
        (parsed as StoredEnvelope<unknown>).schemaVersion !== 1 ||
        !isValidAppSettings((parsed as StoredEnvelope<unknown>).data)
      ) {
        console.warn('[QuickNote] 本地设置结构不合法，已恢复默认设置');
        return { ...DEFAULT_SETTINGS };
      }

      return normalizeAppSettings((parsed as StoredEnvelope<AppSettings>).data);
    } catch (error) {
      console.warn('[QuickNote] 读取本地设置失败，已恢复默认设置', error);
      return { ...DEFAULT_SETTINGS };
    }
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    const storage = getStorage();
    if (!storage) return;

    const payload: StoredEnvelope<AppSettings> = {
      schemaVersion: 1,
      data: settings,
    };

    try {
      storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new Error('本地存储空间不足，无法保存设置');
      }
      throw new Error('保存设置失败');
    }
  },

  async loadTheme(): Promise<ThemeMode> {
    const storage = getStorage();
    if (!storage) return 'system';

    try {
      const raw = storage.getItem(THEME_STORAGE_KEY);
      if (!raw) return 'system';

      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'schemaVersion' in parsed &&
        (parsed as StoredEnvelope<unknown>).schemaVersion === 1 &&
        isValidThemeMode((parsed as StoredEnvelope<unknown>).data)
      ) {
        return (parsed as StoredEnvelope<ThemeMode>).data;
      }
      return 'system';
    } catch {
      return 'system';
    }
  },

  async saveTheme(mode: ThemeMode): Promise<void> {
    const storage = getStorage();
    if (!storage) return;

    const payload: StoredEnvelope<ThemeMode> = {
      schemaVersion: 1,
      data: mode,
    };

    try {
      storage.setItem(THEME_STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.warn('[QuickNote] 保存主题设置失败', error);
    }
  },
};

export { NOTES_STORAGE_KEY, SETTINGS_STORAGE_KEY, THEME_STORAGE_KEY };
