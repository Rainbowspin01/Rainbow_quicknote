import {
  Car,
  Copy,
  Gamepad2,
  MoreHorizontal,
  Package,
  Receipt,
  ShoppingBag,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
  type NoteItem,
} from '../types/note';
import { formatCurrency, getExpenseDetails } from '../utils/expense';
import { formatTimeHHmm } from '../utils/time';
import { PeekingCat } from './PeekingCat';

interface ExpenseCardProps {
  note: NoteItem;
  isMenuOpen: boolean;
  menuPlacement?: 'up' | 'down';
  showPeekingCat?: boolean;
  isDark?: boolean;
  onToggleMenu: (id: string) => void;
  onCloseMenu: () => void;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
  onOpenEdit: (note: NoteItem) => void;
}

function CategoryIcon({ category }: { category: ExpenseCategory }) {
  const props = { size: 16, strokeWidth: 1.75 };
  switch (category) {
    case 'food':
      return <Utensils {...props} />;
    case 'daily':
      return <Package {...props} />;
    case 'transport':
      return <Car {...props} />;
    case 'shopping':
      return <ShoppingBag {...props} />;
    case 'entertainment':
      return <Gamepad2 {...props} />;
    case 'other':
      return <Receipt {...props} />;
  }
}

export function ExpenseCard({
  note,
  isMenuOpen,
  menuPlacement = 'down',
  showPeekingCat = false,
  isDark = false,
  onToggleMenu,
  onCloseMenu,
  onCopy,
  onDelete,
  onOpenEdit,
}: ExpenseCardProps) {
  const details = getExpenseDetails(note);
  const categoryMeta = EXPENSE_CATEGORY_META[details.category];

  return (
    <article
      className={`relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 py-3 shadow-[var(--card-shadow)] backdrop-blur-sm ${
        isMenuOpen ? 'z-20' : 'z-0'
      }`}
    >
      {showPeekingCat && <PeekingCat isDark={isDark} />}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onOpenEdit(note)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity active:opacity-75"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: categoryMeta.softBg,
              color: categoryMeta.color,
            }}
            aria-hidden="true"
          >
            <CategoryIcon category={details.category} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium text-[var(--text-primary)]">
              {details.item}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-[var(--text-secondary)]">
              <span>{categoryMeta.label}</span>
              <span className="mx-1 text-[var(--text-muted)]/60" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{formatTimeHHmm(note.createdAt)}</span>
              {details.note && (
                <>
                  <span className="mx-1 text-[var(--text-muted)]/60" aria-hidden="true">
                    ·
                  </span>
                  <span>{details.note}</span>
                </>
              )}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenEdit(note)}
            className="text-right text-[16px] font-semibold text-[var(--text-primary)] tabular-nums transition-opacity active:opacity-75"
          >
            ¥{formatCurrency(details.amount)}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(note.id);
            }}
            aria-label="更多操作"
            aria-expanded={isMenuOpen}
            className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)] active:bg-[var(--bg-active)]"
          >
            <MoreHorizontal size={18} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          className={`animate-pop-in absolute right-3 z-30 w-32 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-popover)] p-1.5 shadow-[var(--popover-shadow)] ${
            menuPlacement === 'up' ? 'bottom-10' : 'top-[calc(100%-4px)]'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCloseMenu();
              onCopy(note.content);
            }}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-[14px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
          >
            <Copy size={15} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
            <span>复制明细</span>
          </button>

          <div className="my-1 h-px bg-[var(--border-hairline)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCloseMenu();
              onDelete(note.id);
            }}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-[14px] text-[var(--accent-danger)] transition-colors hover:bg-[var(--bg-danger-soft)]"
          >
            <Trash2 size={15} strokeWidth={1.75} />
            <span>删除</span>
          </button>
        </div>
      )}
    </article>
  );
}
