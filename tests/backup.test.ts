import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppSettings, NoteItem } from '../src/types/note';
import {
  createBackupPayload,
  formatBackupFilename,
  formatNotesAsMarkdown,
  mergeNotes,
  parseBackupJson,
  sortNotes,
  validateBackupPayload,
} from '../src/utils/backup';
import { generateId } from '../src/utils/id';
import { formatRelativeTime } from '../src/utils/time';
import {
  NOTES_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  storageService,
} from '../src/services/storage';

function makeNote(overrides: Partial<NoteItem> = {}): NoteItem {
  return {
    id: overrides.id ?? 'note-1',
    content: overrides.content ?? '测试内容',
    tag: overrides.tag ?? 'todo',
    isPinned: overrides.isPinned ?? false,
    isDone: overrides.isDone ?? false,
    createdAt: overrides.createdAt ?? 1_700_000_000_000,
    updatedAt: overrides.updatedAt ?? 1_700_000_000_000,
  };
}

describe('sortNotes 三级排序规则', () => {
  it('严格按 置顶优先 → 未完成优先 → 更新时间倒序 排序且不修改原数组', () => {
    const notes: NoteItem[] = [
      makeNote({ id: 'normal-done', isPinned: false, isDone: true, updatedAt: 500 }),
      makeNote({ id: 'normal-old', isPinned: false, isDone: false, updatedAt: 100 }),
      makeNote({ id: 'pin-done', isPinned: true, isDone: true, updatedAt: 400 }),
      makeNote({ id: 'normal-new', isPinned: false, isDone: false, updatedAt: 300 }),
      makeNote({ id: 'pin-active', isPinned: true, isDone: false, updatedAt: 200 }),
    ];

    const snapshot = notes.map((item) => item.id);
    const sorted = sortNotes(notes);

    expect(sorted.map((item) => item.id)).toEqual([
      'pin-active',
      'pin-done',
      'normal-new',
      'normal-old',
      'normal-done',
    ]);
    expect(notes.map((item) => item.id)).toEqual(snapshot);
  });

  it('支持按创建日期从新到旧（date_desc）与从旧到新（date_asc），且置顶始终优先', () => {
    const notes: NoteItem[] = [
      makeNote({ id: 'done-new', isPinned: false, isDone: true, createdAt: 300, updatedAt: 300 }),
      makeNote({ id: 'active-old', isPinned: false, isDone: false, createdAt: 100, updatedAt: 500 }),
      makeNote({ id: 'pin-mid', isPinned: true, isDone: false, createdAt: 200, updatedAt: 200 }),
      makeNote({ id: 'active-mid', isPinned: false, isDone: false, createdAt: 250, updatedAt: 250 }),
    ];

    expect(sortNotes(notes, 'date_desc').map((item) => item.id)).toEqual([
      'pin-mid',
      'done-new',
      'active-mid',
      'active-old',
    ]);

    expect(sortNotes(notes, 'date_asc').map((item) => item.id)).toEqual([
      'pin-mid',
      'active-old',
      'active-mid',
      'done-new',
    ]);
  });
});

describe('JSON 备份校验与解析', () => {
  it('能够生成并校验合法 v1 备份载荷（并向后兼容缺省 sortMode/lastUsedExpenseCategory 的旧备份）', () => {
    const settings: AppSettings = {
      lastUsedTag: 'idea',
      lastUsedExpenseCategory: 'daily',
      showCompleted: false,
      sortMode: 'date_desc',
      hapticsEnabled: false,
    };
    const notes = [makeNote({ id: 'n1', content: '买咖啡  ¥18\n类型：餐饮', tag: 'expense' })];
    const payload = createBackupPayload(notes, settings, 1_700_000_123_000);

    const parsed = parseBackupJson(JSON.stringify(payload));
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.notes).toHaveLength(1);
    expect(parsed.notes[0]?.tag).toBe('expense');
    expect(parsed.notes[0]?.expense).toEqual({ amount: 18, category: 'food' });
    expect(parsed.settings).toEqual(settings);

    const legacyParsed = validateBackupPayload({
      schemaVersion: 1,
      exportedAt: 1_700_000_123_000,
      notes: [makeNote({ id: 'legacy-1', content: '旧购物记录  ¥45', tag: 'shopping' as unknown as NoteItem['tag'] })],
      settings: { lastUsedTag: 'shopping', showCompleted: true },
    });
    expect(legacyParsed.notes[0]?.tag).toBe('expense');
    expect(legacyParsed.notes[0]?.expense).toEqual({ amount: 45, category: 'other' });
    expect(legacyParsed.settings.lastUsedTag).toBe('expense');
    expect(legacyParsed.settings.lastUsedExpenseCategory).toBe('food');
    expect(legacyParsed.settings.sortMode).toBe('default');
    expect(legacyParsed.settings.hapticsEnabled).toBe(true);
  });

  it('拒绝非法 JSON、错误版本号、非法标签及纯空白正文', () => {
    expect(() => parseBackupJson('')).toThrow('备份内容为空');
    expect(() => parseBackupJson('{not-json')).toThrow('JSON 解析失败');
    expect(() =>
      validateBackupPayload({
        schemaVersion: 2,
        exportedAt: 1000,
        notes: [],
        settings: { lastUsedTag: 'todo', showCompleted: true },
      }),
    ).toThrow('不支持的备份版本号');

    expect(() =>
      validateBackupPayload({
        schemaVersion: 1,
        exportedAt: 1000,
        notes: [makeNote({ tag: 'invalid' as unknown as NoteItem['tag'] })],
        settings: { lastUsedTag: 'todo', showCompleted: true },
      }),
    ).toThrow('第 1 条记事字段不完整或类型非法');

    expect(() =>
      validateBackupPayload({
        schemaVersion: 1,
        exportedAt: 1000,
        notes: [makeNote({ content: '   \n  ' })],
        settings: { lastUsedTag: 'todo', showCompleted: true },
      }),
    ).toThrow('第 1 条记事字段不完整或类型非法');
  });
});

describe('mergeNotes 按 id 合并去重', () => {
  it('新增未知 id、用较新 updatedAt 覆盖、跳过较旧或相同记录', () => {
    const existing: NoteItem[] = [
      makeNote({ id: 'a', content: '本地旧版', updatedAt: 100 }),
      makeNote({ id: 'b', content: '本地新版', updatedAt: 500 }),
    ];

    const incoming: NoteItem[] = [
      makeNote({ id: 'a', content: '导入新版', updatedAt: 300 }),
      makeNote({ id: 'b', content: '导入旧版', updatedAt: 200 }),
      makeNote({ id: 'c', content: '全新记事', updatedAt: 400 }),
    ];

    const { notes, summary } = mergeNotes(existing, incoming);

    expect(summary).toEqual({
      added: 1,
      updated: 1,
      skipped: 1,
      total: 3,
    });
    expect(notes.find((n) => n.id === 'a')?.content).toBe('导入新版');
    expect(notes.find((n) => n.id === 'b')?.content).toBe('本地新版');
    expect(notes.find((n) => n.id === 'c')?.content).toBe('全新记事');
  });
});

describe('formatNotesAsMarkdown 与文件名格式化', () => {
  it('输出可读的 Markdown 清单文本', () => {
    const md = formatNotesAsMarkdown([
      makeNote({ id: '1', content: '买牛奶', tag: 'expense', isPinned: true, isDone: false }),
      makeNote({ id: '2', content: '写单测', tag: 'todo', isPinned: false, isDone: true }),
    ]);

    expect(md).toContain('# 简记导出');
    expect(md).toContain('- [ ] [置顶] [消费] 买牛奶');
    expect(md).toContain('- [x] [待办] 写单测');
  });

  it('生成标准格式的备份文件名', () => {
    const fixedTime = new Date(2026, 4, 9, 8, 5).getTime();
    expect(formatBackupFilename(fixedTime)).toBe('quicknote-backup-20260509-0805.json');
  });
});

describe('formatRelativeTime 相对时间格式化', () => {
  const baseNow = new Date(2026, 11, 22, 15, 30, 0).getTime();

  it('覆盖刚刚、分钟前、今天、昨天与历史日期', () => {
    expect(formatRelativeTime(baseNow - 15_000, baseNow)).toBe('刚刚');
    expect(formatRelativeTime(baseNow - 12 * 60_000, baseNow)).toBe('12分钟前');

    const earlierToday = new Date(2026, 11, 22, 9, 5, 0).getTime();
    expect(formatRelativeTime(earlierToday, baseNow)).toBe('今天 09:05');

    const yesterday = new Date(2026, 11, 21, 21, 8, 0).getTime();
    expect(formatRelativeTime(yesterday, baseNow)).toBe('昨天 21:08');

    const older = new Date(2026, 10, 3, 10, 0, 0).getTime();
    expect(formatRelativeTime(older, baseNow)).toBe('2026-11-03');
  });
});

describe('generateId 唯一性', () => {
  it('连续生成多个非空且不重复的 ID', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateId()));
    expect(ids.size).toBe(50);
    for (const id of ids) {
      expect(id.length).toBeGreaterThan(6);
    }
  });
});

describe('storageService 异步存储与容错', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    const mockStorage: Storage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    vi.stubGlobal('localStorage', mockStorage);
  });

  it('能够正常异步存取记事和设置（含 sortMode、lastUsedExpenseCategory 并兼容旧数据）', async () => {
    const note = makeNote({ id: 's1', content: '持久化测试' });
    await storageService.saveNotes([note]);
    await storageService.saveSettings({
      lastUsedTag: 'memo',
      lastUsedExpenseCategory: 'transport',
      showCompleted: false,
      sortMode: 'date_asc',
      hapticsEnabled: false,
    });

    const loadedNotes = await storageService.loadNotes();
    const loadedSettings = await storageService.loadSettings();

    expect(loadedNotes).toEqual([note]);
    expect(loadedSettings).toEqual({
      lastUsedTag: 'memo',
      lastUsedExpenseCategory: 'transport',
      showCompleted: false,
      sortMode: 'date_asc',
      hapticsEnabled: false,
    });

    store.set(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        data: { lastUsedTag: 'idea', showCompleted: true },
      }),
    );
    expect(await storageService.loadSettings()).toEqual({
      lastUsedTag: 'idea',
      lastUsedExpenseCategory: 'food',
      showCompleted: true,
      sortMode: 'default',
      hapticsEnabled: true,
    });
  });

  it('当本地存储包含损坏 JSON 或脏数据时安全降级不崩溃', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    store.set(NOTES_STORAGE_KEY, '{broken-json');
    store.set(SETTINGS_STORAGE_KEY, '{"schemaVersion": 999, "data": null}');

    expect(await storageService.loadNotes()).toEqual([]);
    expect(await storageService.loadSettings()).toEqual({
      lastUsedTag: 'todo',
      lastUsedExpenseCategory: 'food',
      showCompleted: true,
      sortMode: 'default',
      hapticsEnabled: true,
    });
    warnSpy.mockRestore();
  });

  it('能够持久化外观主题（system/light/dark）并在脏数据时安全回退为 system', async () => {
    expect(await storageService.loadTheme()).toBe('system');

    await storageService.saveTheme('dark');
    expect(await storageService.loadTheme()).toBe('dark');

    await storageService.saveTheme('light');
    expect(await storageService.loadTheme()).toBe('light');

    store.set(THEME_STORAGE_KEY, '{"schemaVersion": 1, "data": "neon"}');
    expect(await storageService.loadTheme()).toBe('system');
  });
});
