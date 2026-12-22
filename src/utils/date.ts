import type { NoteItem } from '../types/note';

export interface CalendarCell {
  dateKey: string; // YYYY-MM-DD
  day: number;
  inCurrentMonth: boolean;
}

export interface NoteDateGroup {
  key: string;
  label: string;
  notes: NoteItem[];
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * 将时间戳格式化为本地时区日期键 YYYY-MM-DD。
 */
export function toLocalDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseLocalDateKey(dateKey: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

/**
 * 将日期键格式化为轻量分组标题：今天 / 昨天 / M月D日 / YYYY年M月D日
 */
export function formatDateGroupLabel(dateKey: string, now: number = Date.now()): string {
  const todayKey = toLocalDateKey(now);
  if (dateKey === todayKey) return '今天';

  const nowDate = new Date(now);
  const yesterday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1);
  if (dateKey === toLocalDateKey(yesterday.getTime())) return '昨天';

  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) return dateKey;

  if (parsed.year === nowDate.getFullYear()) {
    return `${parsed.month}月${parsed.day}日`;
  }
  return `${parsed.year}年${parsed.month}月${parsed.day}日`;
}

/**
 * 将日期键格式化为筛选胶囊标题（例如 12月22日 / 2025年12月22日）。
 */
export function formatDateChipLabel(dateKey: string, now: number = Date.now()): string {
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) return dateKey;
  const currentYear = new Date(now).getFullYear();
  if (parsed.year === currentYear) {
    return `${parsed.month}月${parsed.day}日`;
  }
  return `${parsed.year}年${parsed.month}月${parsed.day}日`;
}

/**
 * 统计每个创建日期（YYYY-MM-DD）对应的记事总数（不受 showCompleted 影响）。
 */
export function countNotesByCreatedDate(notes: readonly NoteItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const note of notes) {
    const key = toLocalDateKey(note.createdAt);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * 统计指定年月（month 为 1-12）内创建的记事总数。
 */
export function countNotesInMonth(
  countsByDate: Record<string, number>,
  year: number,
  month: number,
): number {
  const prefix = `${year}-${pad2(month)}-`;
  let total = 0;
  for (const [key, count] of Object.entries(countsByDate)) {
    if (key.startsWith(prefix)) {
      total += count;
    }
  }
  return total;
}

/**
 * 生成周一至周日排列的固定 6 周（42 格）月历网格，
 * 保证任意月份在底部抽屉内高度完全一致，切换月份时顶部按钮不上下跳动。
 * @param year 完整年份（如 2026）
 * @param month 月份（1-12）
 */
export function buildCalendarGrid(year: number, month: number): CalendarCell[] {
  const firstDayOfMonth = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  // 周一=0 ... 周日=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

  const cells: CalendarCell[] = [];

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const date = new Date(year, month - 1, -i);
    cells.push({
      dateKey: toLocalDateKey(date.getTime()),
      day: date.getDate(),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month - 1, day);
    cells.push({
      dateKey: toLocalDateKey(date.getTime()),
      day,
      inCurrentMonth: true,
    });
  }

  const totalCells = 42;
  const trailing = totalCells - cells.length;
  for (let day = 1; day <= trailing; day += 1) {
    const date = new Date(year, month, day);
    cells.push({
      dateKey: toLocalDateKey(date.getTime()),
      day: date.getDate(),
      inCurrentMonth: false,
    });
  }

  return cells;
}

/**
 * 将已排序的记事列表按「置顶 + 创建日期」分组，用于日期排序模式下的轻量分组头展示。
 */
export function groupNotesByCreatedDate(
  sortedNotes: readonly NoteItem[],
  now: number = Date.now(),
): NoteDateGroup[] {
  const pinned: NoteItem[] = [];
  const dateGroupMap = new Map<string, NoteItem[]>();

  for (const note of sortedNotes) {
    if (note.isPinned) {
      pinned.push(note);
      continue;
    }
    const dateKey = toLocalDateKey(note.createdAt);
    const list = dateGroupMap.get(dateKey);
    if (list) {
      list.push(note);
    } else {
      dateGroupMap.set(dateKey, [note]);
    }
  }

  const groups: NoteDateGroup[] = [];
  if (pinned.length > 0) {
    groups.push({
      key: '__pinned__',
      label: '置顶',
      notes: pinned,
    });
  }

  for (const [dateKey, groupNotes] of dateGroupMap.entries()) {
    groups.push({
      key: dateKey,
      label: formatDateGroupLabel(dateKey, now),
      notes: groupNotes,
    });
  }

  return groups;
}
