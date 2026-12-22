import { useEffect, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
  type NoteItem,
} from '../types/note';
import type { ExpenseInput } from '../hooks/useNotes';
import {
  formatPlainAmount,
  getExpenseDetails,
  parseExpenseAmount,
} from '../utils/expense';
import { formatFullDateTime } from '../utils/time';

interface ExpenseEditModalProps {
  note: NoteItem | null;
  onClose: () => void;
  onSave: (id: string, input: ExpenseInput) => Promise<boolean>;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-transparent bg-[var(--bg-input)] px-3.5 py-2.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:outline-none';

export function ExpenseEditModal({
  note,
  onClose,
  onSave,
  onCopy,
  onDelete,
}: ExpenseEditModalProps) {
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (!note) return;
    const details = getExpenseDetails(note);
    setItem(details.item);
    setAmount(details.amount > 0 ? formatPlainAmount(details.amount) : '');
    setCategory(details.category);
    setRemark(details.note);
  }, [note]);

  if (!note) return null;

  const parsedAmount = parseExpenseAmount(amount);
  const canSave = item.trim().length > 0 && (amount.trim() === '' || parsedAmount !== null);

  const handleSave = async () => {
    if (!canSave) return;
    const ok = await onSave(note.id, {
      item,
      amount: parsedAmount ?? 0,
      category,
      note: remark,
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="编辑消费记录"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up safe-bottom flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl border-t border-[var(--border-hairline)] bg-[var(--bg-modal-sheet)]"
      >
        <div className="flex justify-center pt-2.5">
          <div className="h-1 w-9 rounded-full bg-[var(--handle-bar)]" />
        </div>

        <div className="flex h-12 items-center justify-between px-4">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 items-center rounded-xl px-2 text-[15px] text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)]"
          >
            取消
          </button>
          <span className="text-[16px] font-semibold text-[var(--text-primary)]">编辑消费</span>
          <button
            type="button"
            disabled={!canSave}
            onClick={() => void handleSave()}
            className={`flex h-11 items-center rounded-xl px-2 text-[15px] font-medium transition-colors ${
              canSave
                ? 'text-[var(--text-primary)] active:bg-[var(--bg-active)]'
                : 'cursor-not-allowed text-[var(--text-muted)]'
            }`}
          >
            完成
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-1">
          <div className="flex gap-2.5">
            <div className="min-w-0 flex-1">
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                消费项目
              </label>
              <input
                type="text"
                value={item}
                onChange={(e) => setItem(e.target.value)}
                placeholder="例如：午饭牛肉面"
                className={INPUT_CLASS}
              />
            </div>

            <div className="w-32 shrink-0">
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                金额
              </label>
              <div className="flex items-center rounded-xl border border-transparent bg-[var(--bg-input)] px-3 transition-colors focus-within:border-[var(--border-strong)] focus-within:bg-[var(--bg-surface)]">
                <span className="mr-1 text-[15px] font-medium text-[var(--text-secondary)]">
                  ¥
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent py-2.5 text-[15px] text-[var(--text-primary)] tabular-nums placeholder:text-[var(--text-muted)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              消费类型
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((catKey) => {
                const meta = EXPENSE_CATEGORY_META[catKey];
                const isSelected = catKey === category;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategory(catKey)}
                    style={
                      isSelected
                        ? { backgroundColor: meta.softBg, color: meta.softText }
                        : undefined
                    }
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                      isSelected ? '' : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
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
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              备注（可选）
            </label>
            <input
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="地点、支付方式或同行人"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="border-t border-[var(--border-hairline)] px-5 pt-2">
          <div className="flex items-center justify-between py-1">
            <span className="text-[11px] text-[var(--text-muted)]">
              记录于 {formatFullDateTime(note.createdAt)}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onCopy(note.content)}
                aria-label="复制明细"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)]"
              >
                <Copy size={17} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(note.id);
                }}
                aria-label="删除消费"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--accent-danger)] transition-colors active:bg-[var(--bg-danger-soft)]"
              >
                <Trash2 size={17} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
