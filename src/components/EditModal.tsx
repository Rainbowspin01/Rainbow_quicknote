import { useEffect, useState } from 'react';
import { Check, Copy, Pin, Trash2 } from 'lucide-react';
import {
  GENERAL_NOTE_TAGS,
  TAG_META,
  type GeneralNoteTag,
  type NoteItem,
} from '../types/note';
import type { UpdateNotePatch } from '../hooks/useNotes';
import { formatFullDateTime } from '../utils/time';

interface EditModalProps {
  note: NoteItem | null;
  onClose: () => void;
  onSave: (id: string, patch: UpdateNotePatch) => Promise<boolean>;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
}

export function EditModal({ note, onClose, onSave, onCopy, onDelete }: EditModalProps) {
  const [content, setContent] = useState('');
  const [tag, setTag] = useState<GeneralNoteTag>('todo');
  const [isPinned, setIsPinned] = useState(false);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    if (!note) return;
    setContent(note.content);
    setTag(note.tag === 'expense' ? 'todo' : note.tag);
    setIsPinned(note.isPinned);
    setIsDone(note.isDone);
  }, [note]);

  if (!note) return null;

  const canSave = content.trim().length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    const ok = await onSave(note.id, {
      content,
      tag,
      isPinned,
      isDone,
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
      aria-label="编辑记事"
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
          <span className="text-[16px] font-semibold text-[var(--text-primary)]">编辑记事</span>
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

        <div className="flex-1 overflow-y-auto px-5 pb-3 pt-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="输入记事内容..."
            rows={7}
            className="min-h-[180px] w-full resize-none bg-transparent text-[15px] leading-[1.65] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="border-t border-[var(--border-hairline)] px-5 pt-3">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-2.5">
            {GENERAL_NOTE_TAGS.map((tagKey) => {
              const meta = TAG_META[tagKey];
              const isSelected = tagKey === tag;
              return (
                <button
                  key={tagKey}
                  type="button"
                  onClick={() => setTag(tagKey)}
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

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] py-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsPinned((prev) => !prev)}
                aria-pressed={isPinned}
                style={
                  isPinned
                    ? {
                        backgroundColor: 'var(--tag-idea-bg)',
                        color: 'var(--accent-pin)',
                      }
                    : undefined
                }
                className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors ${
                  isPinned ? '' : 'text-[var(--text-secondary)] active:bg-[var(--bg-active)]'
                }`}
              >
                <Pin size={15} strokeWidth={1.75} />
                <span>{isPinned ? '已置顶' : '置顶'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDone((prev) => !prev)}
                aria-pressed={isDone}
                className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors ${
                  isDone
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] active:bg-[var(--bg-active)]'
                }`}
              >
                <Check size={15} strokeWidth={2} />
                <span>{isDone ? '已完成' : '标记完成'}</span>
              </button>
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onCopy(content.trim() || note.content)}
                aria-label="复制正文"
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
                aria-label="删除记事"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--accent-danger)] transition-colors active:bg-[var(--bg-danger-soft)]"
              >
                <Trash2 size={17} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <p className="pb-1 text-center text-[11px] text-[var(--text-muted)]">
            创建于 {formatFullDateTime(note.createdAt)} · 更新于{' '}
            {formatFullDateTime(note.updatedAt)}
          </p>
        </div>
      </div>
    </div>
  );
}
