import { describe, expect, it } from 'vitest';
import type { NoteItem } from '../src/types/note';
import {
  buildCalendarGrid,
  countNotesByCreatedDate,
  countNotesInMonth,
  formatDateChipLabel,
  formatDateGroupLabel,
  groupNotesByCreatedDate,
  toLocalDateKey,
} from '../src/utils/date';
import { sortNotes } from '../src/utils/backup';

function makeNote(id: string, createdAt: number, overrides: Partial<NoteItem> = {}): NoteItem {
  return {
    id,
    content: overrides.content ?? `记事 ${id}`,
    tag: overrides.tag ?? 'todo',
    isPinned: overrides.isPinned ?? false,
    isDone: overrides.isDone ?? false,
    createdAt,
    updatedAt: overrides.updatedAt ?? createdAt,
  };
}

describe('日历与创建日期工具函数', () => {
  it('按本地创建日期准确统计每日条数与当月总数（含已完成项）', () => {
    const day1a = new Date(2026, 11, 22, 9, 0).getTime();
    const day1b = new Date(2026, 11, 22, 22, 30).getTime();
    const day2 = new Date(2026, 11, 18, 14, 0).getTime();
    const otherMonth = new Date(2026, 10, 30, 12, 0).getTime();

    const notes: NoteItem[] = [
      makeNote('1', day1a, { isDone: false }),
      makeNote('2', day1b, { isDone: true, updatedAt: new Date(2026, 11, 25, 8, 0).getTime() }),
      makeNote('3', day2),
      makeNote('4', otherMonth),
    ];

    const counts = countNotesByCreatedDate(notes);
    expect(counts).toEqual({
      '2026-12-22': 2,
      '2026-12-18': 1,
      '2026-11-30': 1,
    });
    expect(countNotesInMonth(counts, 2026, 12)).toBe(3);
    expect(countNotesInMonth(counts, 2026, 11)).toBe(1);
    expect(countNotesInMonth(counts, 2026, 10)).toBe(0);
  });

  it('所有月份统一生成周一至周日对齐的固定 6 周（42 格）网格，防止切月高度抖动', () => {
    // 2026年12月1日为周二，31天 -> 固定补齐至 42 格
    const decGrid = buildCalendarGrid(2026, 12);
    expect(decGrid).toHaveLength(42);
    expect(decGrid[0]).toEqual({ dateKey: '2026-11-30', day: 30, inCurrentMonth: false });
    expect(decGrid[1]).toEqual({ dateKey: '2026-12-01', day: 1, inCurrentMonth: true });
    expect(decGrid.filter((cell) => cell.inCurrentMonth)).toHaveLength(31);

    // 2026年2月（28天，周日起）与 2026年11月（30天，周日起）同样固定为 42 格
    const febGrid = buildCalendarGrid(2026, 2);
    const novGrid = buildCalendarGrid(2026, 11);
    expect(febGrid).toHaveLength(42);
    expect(febGrid.filter((cell) => cell.inCurrentMonth)).toHaveLength(28);
    expect(novGrid).toHaveLength(42);
    expect(novGrid.filter((cell) => cell.inCurrentMonth)).toHaveLength(30);
  });

  it('格式化日期分组头与筛选胶囊文案', () => {
    const now = new Date(2026, 11, 22, 15, 0).getTime();
    expect(toLocalDateKey(now)).toBe('2026-12-22');
    expect(formatDateGroupLabel('2026-12-22', now)).toBe('今天');
    expect(formatDateGroupLabel('2026-12-21', now)).toBe('昨天');
    expect(formatDateGroupLabel('2026-12-18', now)).toBe('12月18日');
    expect(formatDateGroupLabel('2025-12-18', now)).toBe('2025年12月18日');

    expect(formatDateChipLabel('2026-12-22', now)).toBe('12月22日');
    expect(formatDateChipLabel('2025-05-01', now)).toBe('2025年5月1日');
  });

  it('按置顶与创建日期正确分组并保留日期排序顺序', () => {
    const now = new Date(2026, 11, 22, 15, 0).getTime();
    const notes: NoteItem[] = [
      makeNote('pin', new Date(2026, 11, 10, 10, 0).getTime(), { isPinned: true }),
      makeNote('today', new Date(2026, 11, 22, 11, 0).getTime()),
      makeNote('yesterday', new Date(2026, 11, 21, 9, 0).getTime()),
      makeNote('older', new Date(2026, 11, 15, 9, 0).getTime()),
    ];

    const descGroups = groupNotesByCreatedDate(sortNotes(notes, 'date_desc'), now);
    expect(descGroups.map((g) => g.label)).toEqual(['置顶', '今天', '昨天', '12月15日']);

    const ascGroups = groupNotesByCreatedDate(sortNotes(notes, 'date_asc'), now);
    expect(ascGroups.map((g) => g.label)).toEqual(['置顶', '12月15日', '昨天', '今天']);
  });
});
