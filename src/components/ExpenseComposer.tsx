import type { KeyboardEvent } from 'react';
import { ArrowUp, ChevronDown, LayoutTemplate } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
} from '../types/note';
import type { ExpenseInput } from '../hooks/useNotes';
import { parseExpenseAmount } from '../utils/expense';

interface ExpenseComposerProps {
  item: string;
  amount: string;
  selectedCategory: ExpenseCategory;
  isCategoryMenuOpen: boolean;
  onItemChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onToggleCategoryMenu: () => void;
  onCloseCategoryMenu: () => void;
  onSelectCategory: (category: ExpenseCategory) => void;
  onOpenTemplate: () => void;
  onSubmit: (input: ExpenseInput) => Promise<boolean>;
}

export function ExpenseComposer({
  item,
  amount,
  selectedCategory,
  isCategoryMenuOpen,
  onItemChange,
  onAmountChange,
  onToggleCategoryMenu,
  onCloseCategoryMenu,
  onSelectCategory,
  onOpenTemplate,
  onSubmit,
}: ExpenseComposerProps) {
  const activeMeta = EXPENSE_CATEGORY_META[selectedCategory];
  const parsedAmount = parseExpenseAmount(amount);
  const canSubmit = item.trim().length > 0 && (amount.trim() === '' || parsedAmount !== null);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const ok = await onSubmit({
      item,
      amount: parsedAmount ?? 0,
      category: selectedCategory,
    });
    if (ok) {
      onItemChange('');
      onAmountChange('');
      onCloseCategoryMenu();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className="safe-bottom shrink-0 px-4 pt-2 sm:px-5">
      <div className="relative flex items-center gap-1.5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-composer)] px-2.5 py-2 shadow-[var(--composer-shadow)] backdrop-blur-xl transition-colors focus-within:border-[var(--border-strong)]">
        {isCategoryMenuOpen && (
          <div
            role="menu"
            aria-label="选择消费类型"
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in absolute bottom-[calc(100%+8px)] left-0 z-30 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-popover)] p-1.5 shadow-[var(--popover-shadow)]"
          >
            {EXPENSE_CATEGORIES.map((catKey) => {
              const meta = EXPENSE_CATEGORY_META[catKey];
              const isSelected = catKey === selectedCategory;
              return (
                <button
                  key={catKey}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSelectCategory(catKey);
                    onCloseCategoryMenu();
                  }}
                  style={
                    isSelected
                      ? { backgroundColor: meta.softBg, color: meta.softText }
                      : undefined
                  }
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    isSelected
                      ? ''
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCategoryMenu();
          }}
          aria-label={`当前消费类型：${activeMeta.label}，点击切换`}
          aria-expanded={isCategoryMenuOpen}
          style={{
            backgroundColor: activeMeta.softBg,
            color: activeMeta.softText,
          }}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-opacity active:opacity-80"
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: activeMeta.color }}
            aria-hidden="true"
          />
          <span>{activeMeta.label}</span>
          <ChevronDown size={13} strokeWidth={2} className="opacity-70" />
        </button>

        <input
          type="text"
          value={item}
          onChange={(e) => onItemChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onCloseCategoryMenu}
          placeholder="消费项目..."
          aria-label="输入消费项目"
          className="h-9 min-w-0 flex-1 bg-transparent pl-0.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <span className="h-4 w-px shrink-0 bg-[var(--border-hairline)]" aria-hidden="true" />

        <div className="flex h-9 w-[74px] shrink-0 items-center pl-1">
          <span className="mr-0.5 text-[14px] text-[var(--text-secondary)]">¥</span>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={onCloseCategoryMenu}
            placeholder="0"
            aria-label="输入消费金额"
            className="w-full bg-transparent text-[15px] font-medium text-[var(--text-primary)] tabular-nums placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCloseCategoryMenu();
            onOpenTemplate();
          }}
          aria-label="展开消费详细表单"
          title="展开消费详细表单"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--bg-active)]"
        >
          <LayoutTemplate size={17} strokeWidth={1.75} />
        </button>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
          aria-label="记录消费"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all ${
            canSubmit
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-[var(--pill-active-glow)] active:scale-95'
              : 'cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--text-muted)]'
          }`}
        >
          <ArrowUp size={18} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
