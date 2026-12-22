import { Check, Copy, MoreHorizontal, Pin, Trash2 } from 'lucide-react';
import { TAG_META, type NoteItem } from '../types/note';
import { formatRelativeTime } from '../utils/time';
import { PeekingCat } from './PeekingCat';

interface NoteCardProps {
  note: NoteItem;
  now: number;
  timeField?: 'updated' | 'created';
  isMenuOpen: boolean;
  menuPlacement?: 'up' | 'down';
  showPeekingCat?: boolean;
  isDark?: boolean;
  onToggleMenu: (id: string) => void;
  onCloseMenu: () => void;
  onToggleDone: (id: string) => void;
  onTogglePin: (id: string) => void;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
  onOpenEdit: (note: NoteItem) => void;
}

export function NoteCard({
  note,
  now,
  timeField = 'updated',
  isMenuOpen,
  menuPlacement = 'down',
  showPeekingCat = false,
  isDark = false,
  onToggleMenu,
  onCloseMenu,
  onToggleDone,
  onTogglePin,
  onCopy,
  onDelete,
  onOpenEdit,
}: NoteCardProps) {
  const tagMeta = TAG_META[note.tag];

  return (
    <article
      className={`relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 py-3.5 shadow-[var(--card-shadow)] backdrop-blur-sm transition-all ${
        isMenuOpen ? 'z-20' : 'z-0'
      } ${note.isDone ? 'opacity-65' : 'opacity-100'}`}
    >
      {showPeekingCat && <PeekingCat isDark={isDark} />}

      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onToggleDone(note.id)}
          aria-label={note.isDone ? '标记为未完成' : '标记为已完成'}
          aria-pressed={note.isDone}
          className="-ml-2.5 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full border-[1.75px] transition-all duration-150 ${
              note.isDone
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                : 'border-[var(--text-muted)] bg-transparent text-transparent'
            }`}
          >
            <Check size={12} strokeWidth={2.5} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenEdit(note)}
          className="min-w-0 flex-1 text-left transition-opacity active:opacity-70"
        >
          <p
            className={`line-clamp-4 whitespace-pre-wrap break-words text-[15px] leading-[1.65] ${
              note.isDone
                ? 'text-[var(--text-muted)] line-through'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {note.content}
          </p>
        </button>

        {note.isPinned && (
          <Pin
            size={14}
            strokeWidth={1.75}
            aria-label="已置顶"
            className="mt-1 shrink-0 text-[var(--accent-pin)]"
          />
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between pl-8">
        <div className="flex items-center gap-1.5 text-[12px] tracking-wide text-[var(--text-secondary)]">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: tagMeta.dotColor }}
            aria-hidden="true"
          />
          <span>{tagMeta.label}</span>
          <span className="text-[var(--text-muted)]/60" aria-hidden="true">
            ·
          </span>
          <span>
            {formatRelativeTime(timeField === 'created' ? note.createdAt : note.updatedAt, now)}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu(note.id);
          }}
          aria-label="更多操作"
          aria-expanded={isMenuOpen}
          className="-my-2 -mr-2 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)] active:bg-[var(--bg-active)]"
        >
          <MoreHorizontal size={18} strokeWidth={1.75} />
        </button>
      </div>

      {isMenuOpen && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          className={`animate-pop-in absolute right-3 z-30 w-36 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-popover)] p-1.5 shadow-[var(--popover-shadow)] ${
            menuPlacement === 'up' ? 'bottom-10' : 'top-[calc(100%-6px)]'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCloseMenu();
              onTogglePin(note.id);
            }}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-[14px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
          >
            <Pin
              size={15}
              strokeWidth={1.75}
              className={
                note.isPinned ? 'text-[var(--accent-pin)]' : 'text-[var(--text-secondary)]'
              }
            />
            <span>{note.isPinned ? '取消置顶' : '置顶'}</span>
          </button>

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
            <span>复制内容</span>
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
