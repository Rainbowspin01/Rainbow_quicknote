import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  EXPENSE_PERIOD_OPTIONS,
  type ExpenseCategory,
  type ExpenseFilterCategory,
  type ExpensePeriod,
} from '../types/note';
import { formatCurrency, type ExpenseSummary } from '../utils/expense';
import { formatDateChipLabel } from '../utils/date';

interface ExpenseDashboardProps {
  summary: ExpenseSummary;
  period: ExpensePeriod;
  selectedDateKey: string | null;
  activeCategory: ExpenseFilterCategory;
  now: number;
  onChangePeriod: (period: ExpensePeriod) => void;
  onToggleCategory: (category: ExpenseCategory) => void;
}

const RADIUS = 43;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PERIOD_TITLES: Record<ExpensePeriod, string> = {
  today: '今日消费',
  week: '本周消费',
  month: '本月消费',
  all: '累计消费',
};

export function ExpenseDashboard({
  summary,
  period,
  selectedDateKey,
  activeCategory,
  now,
  onChangePeriod,
  onToggleCategory,
}: ExpenseDashboardProps) {
  const [isChartExpanded, setIsChartExpanded] = useState(true);

  const title = selectedDateKey
    ? `${formatDateChipLabel(selectedDateKey, now)}消费`
    : PERIOD_TITLES[period];

  const activeSlice =
    activeCategory !== 'all'
      ? summary.slices.find((slice) => slice.category === activeCategory) ?? null
      : null;

  const hasSlices = summary.slices.length > 0 && summary.periodTotal > 0;
  const gap = summary.slices.length > 1 ? 2.5 : 0;

  let cumulativeOffset = 0;
  const donutSegments = summary.slices.map((slice) => {
    const rawLen = slice.ratio * CIRCUMFERENCE;
    const dashLen = Math.max(2, rawLen - gap);
    const offset = -cumulativeOffset;
    cumulativeOffset += rawLen;
    return { slice, dashLen, offset };
  });

  return (
    <section
      aria-label="消费统计与类型分布"
      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] p-4 shadow-[var(--card-shadow)] backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--text-secondary)]">{title}</span>

        {selectedDateKey === null ? (
          <div
            role="tablist"
            aria-label="统计周期"
            className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] p-0.5"
          >
            {EXPENSE_PERIOD_OPTIONS.map((option) => {
              const isSelected = option.key === period;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onChangePeriod(option.key)}
                  className={`min-h-[28px] rounded-full px-2.5 text-[12px] transition-colors ${
                    isSelected
                      ? 'bg-white font-medium text-[#1F1E1C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#EEF0FF] dark:text-[#141622]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-[12px] text-[var(--text-muted)]">按日历筛选</span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-[18px] font-medium text-[var(--text-secondary)]">¥</span>
        <span className="text-[30px] font-semibold leading-none tracking-tight text-[var(--text-primary)] tabular-nums">
          {formatCurrency(summary.periodTotal)}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 tabular-nums">
          <span>共 {summary.periodCount} 笔</span>
          <span className="text-[var(--text-muted)]/60" aria-hidden="true">
            ·
          </span>
          <span>
            {period === 'all' && selectedDateKey === null
              ? `今日 ¥${formatCurrency(summary.todayTotal)}`
              : `累计总额 ¥${formatCurrency(summary.allTimeTotal)}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsChartExpanded((prev) => !prev)}
          aria-expanded={isChartExpanded}
          className="-mr-1.5 flex min-h-[28px] items-center gap-0.5 rounded-lg px-1.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] active:bg-[var(--bg-active)]"
        >
          <span>{isChartExpanded ? '收起圆盘' : '展开圆盘'}</span>
          <ChevronDown
            size={13}
            strokeWidth={1.75}
            className={`transition-transform ${isChartExpanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {isChartExpanded && (
        <>
          <div className="my-3.5 h-px bg-[var(--border-hairline)]" />

          {hasSlices ? (
            <div className="flex items-center gap-4">
              <div className="relative h-[116px] w-[116px] shrink-0">
                <svg
                  viewBox="0 0 116 116"
                  className="h-full w-full"
                  role="img"
                  aria-label={`${title}类型分布圆环图`}
                >
                  <circle
                    cx="58"
                    cy="58"
                    r={RADIUS}
                    fill="transparent"
                    stroke="var(--ring-track)"
                    strokeWidth="13"
                  />
                  <g transform="rotate(-90 58 58)">
                    {donutSegments.map(({ slice, dashLen, offset }) => {
                      const isActive = activeCategory === slice.category;
                      const isDimmed = activeCategory !== 'all' && !isActive;
                      return (
                        <circle
                          key={slice.category}
                          cx="58"
                          cy="58"
                          r={RADIUS}
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth={isActive ? 15.5 : 13}
                          strokeDasharray={`${dashLen} ${CIRCUMFERENCE - dashLen}`}
                          strokeDashoffset={offset}
                          strokeLinecap="butt"
                          onClick={() => onToggleCategory(slice.category)}
                          className="cursor-pointer transition-all duration-200"
                          style={{ opacity: isDimmed ? 0.3 : 1 }}
                        />
                      );
                    })}
                  </g>
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  {activeSlice ? (
                    <>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {activeSlice.label}
                      </span>
                      <span className="text-[15px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {activeSlice.percentage}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[15px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {summary.slices.length}类
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">消费分布</span>
                    </>
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                {summary.slices.map((slice) => {
                  const isActive = activeCategory === slice.category;
                  return (
                    <button
                      key={slice.category}
                      type="button"
                      onClick={() => onToggleCategory(slice.category)}
                      aria-pressed={isActive}
                      className={`flex min-h-[30px] w-full items-center justify-between gap-2 rounded-xl px-2 py-1 text-left transition-colors ${
                        isActive ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        <span
                          className={`truncate text-[13px] ${
                            isActive
                              ? 'font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {slice.label}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {slice.percentage}%
                        </span>
                      </div>
                      <span className="shrink-0 text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
                        ¥{formatCurrency(slice.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 py-1">
              <div className="relative h-[84px] w-[84px] shrink-0">
                <svg viewBox="0 0 84 84" className="h-full w-full" aria-hidden="true">
                  <circle
                    cx="42"
                    cy="42"
                    r="31"
                    fill="transparent"
                    stroke="var(--ring-track)"
                    strokeWidth="10"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-[11px] text-[var(--text-muted)]">
                  暂无
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-[var(--text-secondary)]">
                  {title}暂无记录
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  在下方输入项目和金额，圆盘统计会自动更新
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
