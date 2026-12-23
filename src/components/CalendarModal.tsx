import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AppSection } from '../types/note';
import {
  buildCalendarGrid,
  countNotesInMonth,
  formatDateChipLabel,
  parseLocalDateKey,
  toLocalDateKey,
} from '../utils/date';
import {
  formatCompactCurrencyBadge,
  formatCurrency,
  sumExpensesInMonth,
} from '../utils/expense';

interface CalendarModalProps {
  isOpen: boolean;
  section: AppSection;
  selectedDateKey: string | null;
  countsByDate: Record<string, number>;
  amountsByDate: Record<string, number>;
  onSelectDate: (dateKey: string) => void;
  onClearDate: () => void;
  onClose: () => void;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'] as const;

export function CalendarModal({
  isOpen,
  section,
  selectedDateKey,
  countsByDate,
  amountsByDate,
  onSelectDate,
  onClearDate,
  onClose,
}: CalendarModalProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today.getTime());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1);
  const [focusedDateKey, setFocusedDateKey] = useState<string | null>(selectedDateKey);

  useEffect(() => {
    if (!isOpen) return;
    setFocusedDateKey(selectedDateKey);
    if (selectedDateKey) {
      const parsed = parseLocalDateKey(selectedDateKey);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
        return;
      }
    }
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
  }, [isOpen, selectedDateKey]);

  const cells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthCountTotal = useMemo(
    () => countNotesInMonth(countsByDate, viewYear, viewMonth),
    [countsByDate, viewYear, viewMonth],
  );
  const monthAmountTotal = useMemo(
    () => sumExpensesInMonth(amountsByDate, viewYear, viewMonth),
    [amountsByDate, viewYear, viewMonth],
  );

  if (!isOpen) return null;

  const isExpenseMode = section === 'expense';
  const isViewingCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth() + 1;

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
  };

  const handleDateClick = (dateKey: string) => {
    if (focusedDateKey === dateKey) {
      onSelectDate(dateKey);
      return;
    }
    setFocusedDateKey(dateKey);
  };

  const focusedCount = focusedDateKey ? (countsByDate[focusedDateKey] ?? 0) : 0;
  const focusedAmount = focusedDateKey ? (amountsByDate[focusedDateKey] ?? 0) : 0;

  return (
    <div
      className="animate-fade-in modal-backdrop z-50 flex items-end justify-center bg-[var(--scrim)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isExpenseMode ? '消费日历' : '日历筛选'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up safe-bottom flex w-full max-w-lg flex-col rounded-t-3xl border-t border-[var(--border-hairline)] bg-[var(--bg-modal-sheet)]"
      >
        <div className="flex justify-center pt-2.5">
          <div className="h-1 w-9 rounded-full bg-[var(--handle-bar)]" />
        </div>

        <div className="flex h-12 items-center justify-between px-4">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="上一个月"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
            >
              <ChevronLeft size={19} strokeWidth={1.75} />
            </button>
            <span className="w-[108px] text-center text-[16px] font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
              {viewYear}年 {viewMonth}月
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="下一个月"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
            >
              <ChevronRight size={19} strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {!isViewingCurrentMonth && (
              <button
                type="button"
                onClick={handleJumpToday}
                className="flex h-9 items-center rounded-full bg-[var(--bg-subtle)] px-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)] active:text-[var(--text-primary)]"
              >
                今天
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭日历"
              className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)]"
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="px-4 pb-3 pt-1">
          <div className="mb-1.5 grid grid-cols-7 text-center text-[12px] text-[var(--text-muted)]">
            {WEEKDAYS.map((dayLabel) => (
              <span key={dayLabel} className="py-1">
                {dayLabel}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 grid-rows-6 gap-1">
            {cells.map((cell) => {
              const count = countsByDate[cell.dateKey] ?? 0;
              const amount = amountsByDate[cell.dateKey] ?? 0;
              const isFocused = focusedDateKey === cell.dateKey;
              const isToday = cell.dateKey === todayKey;

              const badgeText = isExpenseMode
                ? amount > 0
                  ? formatCompactCurrencyBadge(amount)
                  : count > 0
                    ? '¥0'
                    : ''
                : count > 0
                  ? count > 99
                    ? '99+'
                    : String(count)
                  : '';

              const hasBadge = badgeText.length > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => handleDateClick(cell.dateKey)}
                  aria-label={
                    isExpenseMode
                      ? `${cell.dateKey}${hasBadge ? `，消费 ¥${formatCurrency(amount)}` : ''}${isFocused ? '，再次点击查看当天消费' : ''}`
                      : `${cell.dateKey}${count > 0 ? `，${count} 条记事` : ''}${isFocused ? '，再次点击查看当天记事' : ''}`
                  }
                  aria-pressed={isFocused}
                  className={`relative flex h-11 w-full items-center justify-center rounded-2xl transition-colors ${
                    isFocused
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-[var(--pill-active-glow)]'
                      : isToday
                        ? 'border border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]'
                        : cell.inCurrentMonth
                          ? 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]'
                          : 'text-[var(--text-muted)]/55 hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span
                    className={`text-[14px] font-medium tabular-nums ${
                      hasBadge
                        ? isExpenseMode
                          ? '-translate-y-1.5'
                          : '-translate-x-0.5 -translate-y-0.5'
                        : ''
                    }`}
                  >
                    {cell.day}
                  </span>

                  {hasBadge && (
                    <span
                      style={
                        isFocused
                          ? { backgroundColor: '#C97A1A', color: '#FFFFFF' }
                          : cell.inCurrentMonth
                            ? isExpenseMode
                              ? {
                                  backgroundColor: 'var(--cal-exp-badge-bg)',
                                  color: 'var(--cal-exp-badge-text)',
                                }
                              : {
                                  backgroundColor: 'var(--cal-note-badge-bg)',
                                  color: 'var(--cal-note-badge-text)',
                                }
                            : {
                                backgroundColor: 'var(--bg-subtle)',
                                color: 'var(--text-muted)',
                              }
                      }
                      className={`absolute bottom-0.5 right-0.5 flex h-4 max-w-[92%] items-center justify-center truncate rounded-full px-1 font-semibold leading-none tabular-nums ${
                        isExpenseMode ? 'text-[9px]' : 'min-w-[16px] text-[10px]'
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex h-13 items-center justify-between border-t border-[var(--border-hairline)] px-5 pt-1">
          {focusedDateKey ? (
            <span className="text-[13px] text-[var(--text-secondary)]">
              <strong className="font-medium text-[var(--text-primary)]">
                {formatDateChipLabel(focusedDateKey, today.getTime())}
              </strong>
              {' · '}
              {isExpenseMode ? (
                <span className="tabular-nums">
                  ¥{formatCurrency(focusedAmount)}（{focusedCount}笔）
                </span>
              ) : (
                <>
                  <span className="tabular-nums">{focusedCount}</span> 条记事
                </>
              )}
            </span>
          ) : isExpenseMode ? (
            <span className="text-[13px] text-[var(--text-secondary)]">
              本月共消费{' '}
              <strong className="font-medium text-[var(--text-primary)] tabular-nums">
                ¥{formatCurrency(monthAmountTotal)}
              </strong>
            </span>
          ) : (
            <span className="text-[13px] text-[var(--text-secondary)]">
              本月共写{' '}
              <strong className="font-medium text-[var(--text-primary)] tabular-nums">
                {monthCountTotal}
              </strong>{' '}
              条记事
            </span>
          )}

          {selectedDateKey ? (
            <button
              type="button"
              onClick={() => {
                onClearDate();
                onClose();
              }}
              className="min-h-[36px] rounded-xl px-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors active:bg-[var(--bg-active)]"
            >
              查看全部
            </button>
          ) : (
            <span className="text-[12px] text-[var(--text-muted)]">
              {focusedDateKey ? '再点一次查看' : '点选日期，再点查看'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
