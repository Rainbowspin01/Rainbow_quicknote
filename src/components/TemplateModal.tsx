import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  GENERAL_NOTE_TAGS,
  TAG_META,
  type AppSection,
  type ExpenseCategory,
  type GeneralNoteTag,
} from '../types/note';
import type { ExpenseInput } from '../hooks/useNotes';
import {
  createEmptyTemplateFields,
  formatTemplateByTag,
  IDEA_SCENE_PRESETS,
  TODO_DEADLINE_PRESETS,
  type TemplateFieldsByTag,
} from '../utils/template';
import { buildExpenseContent, parseExpenseAmount } from '../utils/expense';

interface TemplateModalProps {
  isOpen: boolean;
  section: AppSection;
  initialNoteTag: GeneralNoteTag;
  initialExpenseCategory: ExpenseCategory;
  initialDraft?: string;
  initialAmountDraft?: string;
  onClose: () => void;
  onSubmitNote: (content: string, tag: GeneralNoteTag) => Promise<boolean>;
  onSubmitExpense: (input: ExpenseInput) => Promise<boolean>;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-transparent bg-[var(--bg-input)] px-3.5 py-2.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:outline-none';

export function TemplateModal({
  isOpen,
  section,
  initialNoteTag,
  initialExpenseCategory,
  initialDraft = '',
  initialAmountDraft = '',
  onClose,
  onSubmitNote,
  onSubmitExpense,
}: TemplateModalProps) {
  const [activeNoteTag, setActiveNoteTag] = useState<GeneralNoteTag>(initialNoteTag);
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>(initialExpenseCategory);
  const [fields, setFields] = useState<TemplateFieldsByTag>(() => createEmptyTemplateFields());

  useEffect(() => {
    if (!isOpen) return;
    setActiveNoteTag(initialNoteTag);
    setExpenseCategory(initialExpenseCategory);
    const fresh = createEmptyTemplateFields();
    const draft = initialDraft.trim();

    if (section === 'expense') {
      if (draft) fresh.expense.item = draft;
      if (initialAmountDraft.trim()) fresh.expense.amount = initialAmountDraft.trim();
    } else if (draft) {
      if (initialNoteTag === 'todo') fresh.todo.task = draft;
      if (initialNoteTag === 'idea') fresh.idea.idea = draft;
      if (initialNoteTag === 'memo') fresh.memo.subject = draft;
    }
    setFields(fresh);
  }, [isOpen, section, initialNoteTag, initialExpenseCategory, initialDraft, initialAmountDraft]);

  const parsedExpenseAmount = useMemo(
    () => parseExpenseAmount(fields.expense.amount),
    [fields.expense.amount],
  );

  const previewText = useMemo(() => {
    if (section === 'expense') {
      const item = fields.expense.item.trim();
      if (!item) return '';
      if (fields.expense.amount.trim() && parsedExpenseAmount === null) return '';
      return buildExpenseContent(item, {
        amount: parsedExpenseAmount ?? 0,
        category: expenseCategory,
        note: fields.expense.note,
      });
    }
    return formatTemplateByTag(activeNoteTag, fields[activeNoteTag]);
  }, [section, activeNoteTag, expenseCategory, fields, parsedExpenseAmount]);

  if (!isOpen) return null;

  const canSave = previewText.length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    if (section === 'expense') {
      const ok = await onSubmitExpense({
        item: fields.expense.item,
        amount: parsedExpenseAmount ?? 0,
        category: expenseCategory,
        note: fields.expense.note,
      });
      if (ok) onClose();
      return;
    }

    const ok = await onSubmitNote(previewText, activeNoteTag);
    if (ok) onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSave();
    }
  };

  const togglePreset = (current: string, preset: string): string =>
    current === preset ? '' : preset;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={section === 'expense' ? '记录消费详情' : '模板速记'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="animate-sheet-up safe-bottom flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-3xl border-t border-[var(--border-hairline)] bg-[var(--bg-modal-sheet)]"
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
          <span className="text-[16px] font-semibold text-[var(--text-primary)]">
            {section === 'expense' ? '消费详情速记' : '模板速记'}
          </span>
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
            保存
          </button>
        </div>

        {section === 'notes' && (
          <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto px-5 pb-3 pt-0.5">
            {GENERAL_NOTE_TAGS.map((tagKey) => {
              const meta = TAG_META[tagKey];
              const isSelected = tagKey === activeNoteTag;
              return (
                <button
                  key={tagKey}
                  type="button"
                  onClick={() => setActiveNoteTag(tagKey)}
                  aria-pressed={isSelected}
                  style={
                    isSelected
                      ? { backgroundColor: meta.softBg, color: meta.softText }
                      : undefined
                  }
                  className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    isSelected ? '' : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.dotColor }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-1">
          {section === 'expense' ? (
            <>
              <div className="flex gap-2.5">
                <div className="min-w-0 flex-1">
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                    消费项目
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={fields.expense.item}
                    onChange={(e) =>
                      setFields((prev) => ({
                        ...prev,
                        expense: { ...prev.expense, item: e.target.value },
                      }))
                    }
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
                      value={fields.expense.amount}
                      onChange={(e) =>
                        setFields((prev) => ({
                          ...prev,
                          expense: { ...prev.expense, amount: e.target.value },
                        }))
                      }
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
                    const isSelected = catKey === expenseCategory;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setExpenseCategory(catKey)}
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
                  value={fields.expense.note}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      expense: { ...prev.expense, note: e.target.value },
                    }))
                  }
                  placeholder="地点、支付方式或同行人"
                  className={INPUT_CLASS}
                />
              </div>
            </>
          ) : activeNoteTag === 'todo' ? (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  待办事项
                </label>
                <input
                  type="text"
                  autoFocus
                  value={fields.todo.task}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      todo: { ...prev.todo, task: e.target.value },
                    }))
                  }
                  placeholder="例如：整理季度复盘文档"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  截止时间（可选）
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {TODO_DEADLINE_PRESETS.map((preset) => {
                    const active = fields.todo.deadline === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setFields((prev) => ({
                            ...prev,
                            todo: {
                              ...prev.todo,
                              deadline: togglePreset(prev.todo.deadline, preset),
                            },
                          }))
                        }
                        className={`min-h-[34px] rounded-full px-3 text-[13px] transition-colors ${
                          active
                            ? 'bg-[var(--accent-primary)] font-medium text-[var(--accent-primary-text)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] active:bg-[var(--bg-active)]'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={fields.todo.deadline}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      todo: { ...prev.todo, deadline: e.target.value },
                    }))
                  }
                  placeholder="或自定义，如：今天 18:00"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  补充备注（可选）
                </label>
                <input
                  type="text"
                  value={fields.todo.note}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      todo: { ...prev.todo, note: e.target.value },
                    }))
                  }
                  placeholder="关键细节或前置条件"
                  className={INPUT_CLASS}
                />
              </div>
            </>
          ) : activeNoteTag === 'idea' ? (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  核心想法
                </label>
                <textarea
                  rows={3}
                  autoFocus
                  value={fields.idea.idea}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      idea: { ...prev.idea, idea: e.target.value },
                    }))
                  }
                  placeholder="写下闪现的念头或观点..."
                  className={`${INPUT_CLASS} resize-none leading-[1.6]`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  触发场景（可选）
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {IDEA_SCENE_PRESETS.map((preset) => {
                    const active = fields.idea.scene === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setFields((prev) => ({
                            ...prev,
                            idea: {
                              ...prev.idea,
                              scene: togglePreset(prev.idea.scene, preset),
                            },
                          }))
                        }
                        className={`min-h-[34px] rounded-full px-3 text-[13px] transition-colors ${
                          active
                            ? 'bg-[var(--accent-primary)] font-medium text-[var(--accent-primary-text)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] active:bg-[var(--bg-active)]'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={fields.idea.scene}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      idea: { ...prev.idea, scene: e.target.value },
                    }))
                  }
                  placeholder="或自定义来源，如：看播客 / 散步"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  延伸 / 下一步（可选）
                </label>
                <input
                  type="text"
                  value={fields.idea.nextStep}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      idea: { ...prev.idea, nextStep: e.target.value },
                    }))
                  }
                  placeholder="打算怎么验证或落地"
                  className={INPUT_CLASS}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  主题
                </label>
                <input
                  type="text"
                  autoFocus
                  value={fields.memo.subject}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      memo: { ...prev.memo, subject: e.target.value },
                    }))
                  }
                  placeholder="例如：菜鸟驿站取件码 / 地库车位"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  关键内容（可选）
                </label>
                <input
                  type="text"
                  value={fields.memo.value}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      memo: { ...prev.memo, value: e.target.value },
                    }))
                  }
                  placeholder="例如：3-2-1084"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                  补充说明（可选）
                </label>
                <input
                  type="text"
                  value={fields.memo.detail}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      memo: { ...prev.memo, detail: e.target.value },
                    }))
                  }
                  placeholder="位置、有效期或注意事项"
                  className={INPUT_CLASS}
                />
              </div>
            </>
          )}

          {previewText && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-input)] px-3.5 py-2.5">
              <p className="mb-1 text-[11px] text-[var(--text-muted)]">保存效果预览</p>
              <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.6] text-[var(--text-primary)]">
                {previewText}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
