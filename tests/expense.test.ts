import { describe, expect, it } from 'vitest';
import type { NoteItem } from '../src/types/note';
import {
  buildExpenseContent,
  calculateExpenseSummary,
  formatCompactCurrencyBadge,
  formatCurrency,
  groupExpensesByCreatedDate,
  isInExpensePeriod,
  parseExpenseAmount,
  parseLegacyExpenseContent,
  sumExpensesByCreatedDate,
  sumExpensesInMonth,
} from '../src/utils/expense';

function makeExpense(
  id: string,
  createdAt: number,
  amount: number,
  category: NonNullable<NoteItem['expense']>['category'],
  item: string,
  note?: string,
): NoteItem {
  const expense = { amount, category, ...(note ? { note } : {}) };
  return {
    id,
    content: buildExpenseContent(item, expense),
    tag: 'expense',
    isPinned: false,
    isDone: false,
    createdAt,
    updatedAt: createdAt,
    expense,
  };
}

describe('消费金额解析、格式化与整数分精度', () => {
  it('安全解析多种金额输入并规避浮点误差', () => {
    expect(parseExpenseAmount('38.5')).toBe(38.5);
    expect(parseExpenseAmount('¥1,286.50')).toBe(1286.5);
    expect(parseExpenseAmount('￥ 0.1')).toBe(0.1);
    expect(parseExpenseAmount('')).toBeNull();
    expect(parseExpenseAmount('abc')).toBeNull();
    expect(parseExpenseAmount('-10')).toBeNull();
  });

  it('格式化完整货币与日历紧凑角标', () => {
    expect(formatCurrency(1286.5)).toBe('1,286.50');
    expect(formatCurrency(0)).toBe('0.00');

    expect(formatCompactCurrencyBadge(0)).toBe('');
    expect(formatCompactCurrencyBadge(30)).toBe('¥30');
    expect(formatCompactCurrencyBadge(38.5)).toBe('¥38.5');
    expect(formatCompactCurrencyBadge(142.4)).toBe('¥142');
    expect(formatCompactCurrencyBadge(1250)).toBe('¥1.3k');
    expect(formatCompactCurrencyBadge(12000)).toBe('¥1.2w');
  });

  it('向后兼容解析历史纯文本消费记录', () => {
    const parsed = parseLegacyExpenseContent(
      '牛肉面 + 冰美式  ¥38.5\n类型：餐饮 · 备注：公司楼下',
    );
    expect(parsed).toEqual({
      item: '牛肉面 + 冰美式',
      amount: 38.5,
      category: 'food',
      note: '公司楼下',
    });
  });
});

describe('消费周期统计（今日/本周/本月/全部）与圆盘占比', () => {
  // 2026年12月22日为周二
  const now = new Date(2026, 11, 22, 16, 0, 0).getTime();
  const todayMorning = new Date(2026, 11, 22, 9, 0, 0).getTime();
  const todayNoon = new Date(2026, 11, 22, 12, 30, 0).getTime();
  const monday = new Date(2026, 11, 21, 18, 0, 0).getTime(); // 本周一
  const lastWeekSameMonth = new Date(2026, 11, 15, 10, 0, 0).getTime(); // 上周但同月
  const lastMonth = new Date(2026, 10, 28, 20, 0, 0).getTime(); // 上月

  const expenses: NoteItem[] = [
    makeExpense('e1', todayMorning, 0.1, 'food', '豆浆'),
    makeExpense('e2', todayNoon, 0.2, 'transport', '公交'),
    makeExpense('e3', monday, 100, 'daily', '超市日用品'),
    makeExpense('e4', lastWeekSameMonth, 200, 'shopping', '冬衣'),
    makeExpense('e5', lastMonth, 50, 'entertainment', '电影票'),
  ];

  it('准确判定今日 / 本周（周一至周日） / 本月 / 全部', () => {
    expect(isInExpensePeriod(todayMorning, 'today', now)).toBe(true);
    expect(isInExpensePeriod(monday, 'today', now)).toBe(false);
    expect(isInExpensePeriod(monday, 'week', now)).toBe(true);
    expect(isInExpensePeriod(lastWeekSameMonth, 'week', now)).toBe(false);
    expect(isInExpensePeriod(lastWeekSameMonth, 'month', now)).toBe(true);
    expect(isInExpensePeriod(lastMonth, 'month', now)).toBe(false);
    expect(isInExpensePeriod(lastMonth, 'all', now)).toBe(true);
  });

  it('精确累加 0.1 + 0.2 = 0.3 并按类型金额降序生成圆盘切片', () => {
    const todaySummary = calculateExpenseSummary(expenses, 'today', now);
    expect(todaySummary.periodTotal).toBe(0.3);
    expect(todaySummary.periodCount).toBe(2);
    expect(todaySummary.allTimeTotal).toBe(350.3);
    expect(todaySummary.slices.map((s) => s.category)).toEqual(['transport', 'food']);
    expect(todaySummary.slices[0]?.percentage).toBe(67);
    expect(todaySummary.slices[1]?.percentage).toBe(33);

    const weekSummary = calculateExpenseSummary(expenses, 'week', now);
    expect(weekSummary.periodTotal).toBe(100.3);
    expect(weekSummary.periodCount).toBe(3);

    const monthSummary = calculateExpenseSummary(expenses, 'month', now);
    expect(monthSummary.periodTotal).toBe(300.3);
    expect(monthSummary.periodCount).toBe(4);

    const dayFiltered = calculateExpenseSummary(expenses, 'today', now, '2026-12-15');
    expect(dayFiltered.periodTotal).toBe(200);
    expect(dayFiltered.periodCount).toBe(1);
    expect(dayFiltered.slices[0]?.category).toBe('shopping');
  });

  it('按日汇总金额供日历角标与日期分组当日小计使用', () => {
    const byDate = sumExpensesByCreatedDate(expenses);
    expect(byDate).toEqual({
      '2026-12-22': 0.3,
      '2026-12-21': 100,
      '2026-12-15': 200,
      '2026-11-28': 50,
    });
    expect(sumExpensesInMonth(byDate, 2026, 12)).toBe(300.3);
    expect(sumExpensesInMonth(byDate, 2026, 11)).toBe(50);

    const groups = groupExpensesByCreatedDate(
      [...expenses].sort((a, b) => b.createdAt - a.createdAt),
      now,
    );
    expect(groups.map((g) => ({ label: g.label, total: g.totalAmount }))).toEqual([
      { label: '今天', total: 0.3 },
      { label: '昨天', total: 100 },
      { label: '12月15日', total: 200 },
      { label: '11月28日', total: 50 },
    ]);
  });
});
