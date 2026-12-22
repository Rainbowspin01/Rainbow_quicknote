import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
  type ExpenseMeta,
  type ExpensePeriod,
  type NoteItem,
} from '../types/note';
import { formatDateGroupLabel, toLocalDateKey } from './date';

export interface ParsedExpenseDetails {
  item: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
}

export interface ExpenseCategorySlice {
  category: ExpenseCategory;
  label: string;
  color: string;
  softBg: string;
  softText: string;
  amount: number;
  cents: number;
  count: number;
  ratio: number;
  percentage: number;
}

export interface ExpenseSummary {
  periodTotal: number;
  periodCount: number;
  allTimeTotal: number;
  allTimeCount: number;
  todayTotal: number;
  slices: ExpenseCategorySlice[];
}

export interface ExpenseDateGroup {
  key: string;
  label: string;
  totalAmount: number;
  count: number;
  notes: NoteItem[];
}

export function isValidExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(value)
  );
}

export function resolveExpenseCategoryFromLabel(label: string): ExpenseCategory {
  const trimmed = label.trim();
  for (const key of EXPENSE_CATEGORIES) {
    if (EXPENSE_CATEGORY_META[key].label === trimmed) {
      return key;
    }
  }
  return 'other';
}

export function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function parseExpenseAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/[¥￥,\s]/g, '');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) {
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || parsed < 0) return null;
    return fromCents(toCents(parsed));
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  return fromCents(toCents(value));
}

export function formatCurrency(amount: number): string {
  const safe = fromCents(toCents(amount));
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatPlainAmount(amount: number): string {
  const safe = fromCents(toCents(amount));
  return safe.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

/**
 * 日历单元格右下角紧凑金额角标格式化（确保 44x44px 格内不溢出）：
 * - >= 10000: ¥1.2w
 * - >= 1000: ¥1.2k
 * - >= 100: ¥128
 * - < 100: ¥38.5 / ¥30
 */
export function formatCompactCurrencyBadge(amount: number): string {
  const safe = fromCents(toCents(amount));
  if (safe <= 0) return '';
  if (safe >= 10_000) {
    const wan = (safe / 10_000).toFixed(1).replace(/\.0$/, '');
    return `¥${wan}w`;
  }
  if (safe >= 1_000) {
    const kilo = (safe / 1_000).toFixed(1).replace(/\.0$/, '');
    return `¥${kilo}k`;
  }
  if (safe >= 100) {
    return `¥${Math.round(safe)}`;
  }
  const compact = safe.toFixed(1).replace(/\.0$/, '');
  return `¥${compact}`;
}

/**
 * 从历史纯文本消费记事中兜底解析项目名、金额、消费类型与备注，保证旧数据零丢失。
 */
export function parseLegacyExpenseContent(content: string): ParsedExpenseDetails {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const firstLine = lines[0] ?? content.trim();
  let item = firstLine;
  let amount = 0;

  const amountMatch = firstLine.match(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/);
  if (amountMatch && amountMatch[1]) {
    amount = fromCents(toCents(Number(amountMatch[1])));
    item = firstLine.replace(amountMatch[0], '').trim() || firstLine;
  }

  let category: ExpenseCategory = 'other';
  let note = '';

  const rest = lines.slice(1).join(' · ');
  if (rest) {
    const parts = rest.split(/\s*·\s*/);
    const extraNotes: string[] = [];
    for (const part of parts) {
      if (part.startsWith('类型：')) {
        category = resolveExpenseCategoryFromLabel(part.slice(3));
      } else if (part.startsWith('备注：')) {
        extraNotes.push(part.slice(3).trim());
      } else if (part) {
        extraNotes.push(part);
      }
    }
    note = extraNotes.filter(Boolean).join(' · ');
  }

  return { item, amount, category, note };
}

export function getExpenseDetails(note: NoteItem): ParsedExpenseDetails {
  const parsed = parseLegacyExpenseContent(note.content);
  if (note.expense) {
    return {
      item: parsed.item,
      amount: fromCents(toCents(note.expense.amount)),
      category: note.expense.category,
      note: note.expense.note?.trim() ?? '',
    };
  }
  return parsed;
}

export function buildExpenseContent(
  item: string,
  meta: ExpenseMeta,
): string {
  const trimmedItem = item.trim();
  if (!trimmedItem) return '';

  const amountText = meta.amount > 0 ? `  ¥${formatPlainAmount(meta.amount)}` : '';
  const firstLine = `${trimmedItem}${amountText}`;

  const details: string[] = [`类型：${EXPENSE_CATEGORY_META[meta.category].label}`];
  const noteText = meta.note?.trim();
  if (noteText) {
    details.push(`备注：${noteText}`);
  }

  return `${firstLine}\n${details.join(' · ')}`;
}

/**
 * 判断时间戳是否落在指定周期内（本周按周一 00:00 至周日 23:59:59 本地时区）。
 */
export function isInExpensePeriod(
  timestamp: number,
  period: ExpensePeriod,
  now: number = Date.now(),
): boolean {
  if (period === 'all') return true;

  if (period === 'today') {
    return toLocalDateKey(timestamp) === toLocalDateKey(now);
  }

  const nowDate = new Date(now);
  const targetDate = new Date(timestamp);

  if (period === 'month') {
    return (
      targetDate.getFullYear() === nowDate.getFullYear() &&
      targetDate.getMonth() === nowDate.getMonth()
    );
  }

  // period === 'week'（周一为一周第一天）
  const dayOffset = (nowDate.getDay() + 6) % 7;
  const startOfWeek = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate() - dayOffset,
    0,
    0,
    0,
    0,
  ).getTime();
  const endOfWeek = startOfWeek + 7 * 86_400_000;
  return timestamp >= startOfWeek && timestamp < endOfWeek;
}

export function calculateExpenseSummary(
  expenseNotes: readonly NoteItem[],
  period: ExpensePeriod,
  now: number = Date.now(),
  selectedDateKey: string | null = null,
): ExpenseSummary {
  let allTimeCents = 0;
  let todayCents = 0;
  let periodCents = 0;
  let periodCount = 0;

  const todayKey = toLocalDateKey(now);
  const categoryCentsMap = new Map<ExpenseCategory, { cents: number; count: number }>();

  for (const note of expenseNotes) {
    const details = getExpenseDetails(note);
    const cents = toCents(details.amount);
    allTimeCents += cents;

    const noteDateKey = toLocalDateKey(note.createdAt);
    if (noteDateKey === todayKey) {
      todayCents += cents;
    }

    const matchesScope =
      selectedDateKey !== null
        ? noteDateKey === selectedDateKey
        : isInExpensePeriod(note.createdAt, period, now);

    if (matchesScope) {
      periodCents += cents;
      periodCount += 1;
      const entry = categoryCentsMap.get(details.category) ?? { cents: 0, count: 0 };
      entry.cents += cents;
      entry.count += 1;
      categoryCentsMap.set(details.category, entry);
    }
  }

  const slices: ExpenseCategorySlice[] = [];
  for (const [category, stats] of categoryCentsMap.entries()) {
    if (stats.cents <= 0) continue;
    const meta = EXPENSE_CATEGORY_META[category];
    const ratio = periodCents > 0 ? stats.cents / periodCents : 0;
    const rawPercent = Math.round(ratio * 100);
    slices.push({
      category,
      label: meta.label,
      color: meta.color,
      softBg: meta.softBg,
      softText: meta.softText,
      amount: fromCents(stats.cents),
      cents: stats.cents,
      count: stats.count,
      ratio,
      percentage: Math.max(1, rawPercent),
    });
  }

  slices.sort((a, b) => b.cents - a.cents);

  return {
    periodTotal: fromCents(periodCents),
    periodCount,
    allTimeTotal: fromCents(allTimeCents),
    allTimeCount: expenseNotes.length,
    todayTotal: fromCents(todayCents),
    slices,
  };
}

export function sumExpensesByCreatedDate(
  expenseNotes: readonly NoteItem[],
): Record<string, number> {
  const centsMap: Record<string, number> = {};
  for (const note of expenseNotes) {
    const key = toLocalDateKey(note.createdAt);
    const cents = toCents(getExpenseDetails(note).amount);
    centsMap[key] = (centsMap[key] ?? 0) + cents;
  }

  const result: Record<string, number> = {};
  for (const [key, cents] of Object.entries(centsMap)) {
    result[key] = fromCents(cents);
  }
  return result;
}

export function sumExpensesInMonth(
  amountsByDate: Record<string, number>,
  year: number,
  month: number,
): number {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  let totalCents = 0;
  for (const [key, amount] of Object.entries(amountsByDate)) {
    if (key.startsWith(prefix)) {
      totalCents += toCents(amount);
    }
  }
  return fromCents(totalCents);
}

export function groupExpensesByCreatedDate(
  sortedExpenses: readonly NoteItem[],
  now: number = Date.now(),
): ExpenseDateGroup[] {
  const groupMap = new Map<string, { cents: number; notes: NoteItem[] }>();

  for (const note of sortedExpenses) {
    const key = toLocalDateKey(note.createdAt);
    const cents = toCents(getExpenseDetails(note).amount);
    const existing = groupMap.get(key);
    if (existing) {
      existing.cents += cents;
      existing.notes.push(note);
    } else {
      groupMap.set(key, { cents, notes: [note] });
    }
  }

  const groups: ExpenseDateGroup[] = [];
  for (const [key, value] of groupMap.entries()) {
    groups.push({
      key,
      label: formatDateGroupLabel(key, now),
      totalAmount: fromCents(value.cents),
      count: value.notes.length,
      notes: value.notes,
    });
  }
  return groups;
}
