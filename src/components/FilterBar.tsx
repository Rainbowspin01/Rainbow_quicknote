import { useEffect, useRef } from 'react';
import { ArrowUpDown, Check } from 'lucide-react';
import {
  EXPENSE_FILTER_OPTIONS,
  FILTER_OPTIONS,
  SORT_OPTIONS,
  type AppSection,
  type ExpenseFilterCategory,
  type FilterTag,
  type SortMode,
} from '../types/note';

interface FilterBarProps {
  section: AppSection;
  activeFilter: FilterTag;
  activeExpenseCategory: ExpenseFilterCategory;
  sortMode: SortMode;
  expenseSortAsc: boolean;
  isSortMenuOpen: boolean;
  onSelectFilter: (filter: FilterTag) => void;
  onSelectExpenseCategory: (category: ExpenseFilterCategory) => void;
  onToggleSortMenu: () => void;
  onCloseSortMenu: () => void;
  onSelectSortMode: (mode: SortMode) => void;
  onToggleExpenseSort: () => void;
}

export function FilterBar({
  section,
  activeFilter,
  activeExpenseCategory,
  sortMode,
  expenseSortAsc,
  isSortMenuOpen,
  onSelectFilter,
  onSelectExpenseCategory,
  onToggleSortMenu,
  onCloseSortMenu,
  onSelectSortMode,
  onToggleExpenseSort,
}: FilterBarProps) {
  const activeTabRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [section, activeFilter, activeExpenseCategory]);

  const currentSort =
    SORT_OPTIONS.find((option) => option.key === sortMode) ?? SORT_OPTIONS[0];

  const activePillClass =
    'min-h-[36px] shrink-0 rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-[14px] font-medium text-[var(--accent-primary-text)] shadow-[var(--pill-active-glow)] transition-all';
  const inactivePillClass =
    'min-h-[36px] shrink-0 rounded-full bg-transparent px-3 py-1.5 text-[14px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] active:bg-[var(--bg-active)]';

  return (
    <div className="relative flex shrink-0 items-center justify-between px-4 pb-2.5 pt-0.5 sm:px-5">
      {section === 'notes' ? (
        <nav
          aria-label="记事分类筛选"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pr-2"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.key;
            return (
              <button
                key={option.key}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                onClick={() => onSelectFilter(option.key)}
                aria-pressed={isActive}
                className={isActive ? activePillClass : inactivePillClass}
              >
                {option.label}
              </button>
            );
          })}
        </nav>
      ) : (
        <nav
          aria-label="消费类型筛选"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pr-2"
        >
          {EXPENSE_FILTER_OPTIONS.map((option) => {
            const isActive = activeExpenseCategory === option.key;
            return (
              <button
                key={option.key}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                onClick={() => onSelectExpenseCategory(option.key)}
                aria-pressed={isActive}
                className={isActive ? activePillClass : inactivePillClass}
              >
                {option.label}
              </button>
            );
          })}
        </nav>
      )}

      <div className="relative flex shrink-0 items-center pl-1.5">
        <span className="mr-1.5 h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
        {section === 'notes' ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSortMenu();
              }}
              aria-label={`排序方式：${currentSort.label}`}
              aria-expanded={isSortMenuOpen}
              className={`flex min-h-[36px] items-center gap-1 rounded-full px-2 text-[13px] font-medium transition-colors active:bg-[var(--bg-active)] ${
                sortMode !== 'default'
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ArrowUpDown size={13} strokeWidth={1.75} />
              <span>{currentSort.shortLabel}</span>
            </button>

            {isSortMenuOpen && (
              <div
                role="menu"
                aria-label="选择排序方式"
                onClick={(e) => e.stopPropagation()}
                className="animate-pop-in absolute right-0 top-[calc(100%+4px)] z-30 w-44 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-popover)] p-1.5 shadow-[var(--popover-shadow)]"
              >
                {SORT_OPTIONS.map((option) => {
                  const isSelected = option.key === sortMode;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      onClick={() => {
                        onSelectSortMode(option.key);
                        onCloseSortMenu();
                      }}
                      className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 text-[13px] transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)] ${
                        isSelected
                          ? 'font-medium text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <span>{option.label}</span>
                      {isSelected && (
                        <Check size={14} strokeWidth={2} className="text-[var(--text-primary)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onToggleExpenseSort}
            aria-label={`消费排序：${expenseSortAsc ? '最早优先' : '最新优先'}，点击切换`}
            className={`flex min-h-[36px] items-center gap-1 rounded-full px-2 text-[13px] font-medium transition-colors active:bg-[var(--bg-active)] ${
              expenseSortAsc
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ArrowUpDown size={13} strokeWidth={1.75} />
            <span>{expenseSortAsc ? '最早' : '最新'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
