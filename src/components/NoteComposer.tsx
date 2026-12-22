import { useEffect, useRef, type KeyboardEvent } from 'react';
import { ArrowUp, ChevronDown, LayoutTemplate } from 'lucide-react';
import { GENERAL_NOTE_TAGS, TAG_META, type GeneralNoteTag } from '../types/note';

interface NoteComposerProps {
  content: string;
  onContentChange: (value: string) => void;
  selectedTag: GeneralNoteTag;
  isTagMenuOpen: boolean;
  onToggleTagMenu: () => void;
  onCloseTagMenu: () => void;
  onSelectTag: (tag: GeneralNoteTag) => void;
  onOpenTemplate: () => void;
  onSubmit: (content: string, tag: GeneralNoteTag) => Promise<boolean>;
}

export function NoteComposer({
  content,
  onContentChange,
  selectedTag,
  isTagMenuOpen,
  onToggleTagMenu,
  onCloseTagMenu,
  onSelectTag,
  onOpenTemplate,
  onSubmit,
}: NoteComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const canSubmit = content.trim().length > 0;
  const activeTagMeta = TAG_META[selectedTag];

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 104)}px`;
  }, [content]);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const ok = await onSubmit(content, selectedTag);
    if (ok) {
      onContentChange('');
      onCloseTagMenu();
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className="safe-bottom shrink-0 px-4 pt-2 sm:px-5">
      <div className="relative flex items-end gap-1.5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-composer)] px-2.5 py-2 shadow-[var(--composer-shadow)] backdrop-blur-xl transition-colors focus-within:border-[var(--border-strong)]">
        {isTagMenuOpen && (
          <div
            role="menu"
            aria-label="选择记事分类"
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in absolute bottom-[calc(100%+8px)] left-0 z-30 flex items-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-popover)] p-1.5 shadow-[var(--popover-shadow)]"
          >
            {GENERAL_NOTE_TAGS.map((tagKey) => {
              const meta = TAG_META[tagKey];
              const isSelected = tagKey === selectedTag;
              return (
                <button
                  key={tagKey}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSelectTag(tagKey);
                    onCloseTagMenu();
                  }}
                  style={
                    isSelected
                      ? { backgroundColor: meta.softBg, color: meta.softText }
                      : undefined
                  }
                  className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    isSelected
                      ? ''
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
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

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleTagMenu();
          }}
          aria-label={`当前分类：${activeTagMeta.label}，点击切换`}
          aria-expanded={isTagMenuOpen}
          style={{
            backgroundColor: activeTagMeta.softBg,
            color: activeTagMeta.softText,
          }}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-opacity active:opacity-80"
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: activeTagMeta.dotColor }}
            aria-hidden="true"
          />
          <span>{activeTagMeta.label}</span>
          <ChevronDown size={13} strokeWidth={2} className="opacity-70" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onCloseTagMenu}
          placeholder="随时记一条..."
          aria-label="输入新记事"
          className="max-h-[104px] min-h-[36px] min-w-0 flex-1 resize-none bg-transparent py-1.5 pl-0.5 text-[15px] leading-[1.5] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCloseTagMenu();
            onOpenTemplate();
          }}
          aria-label="使用模板速记"
          title="使用模板速记"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--bg-active)]"
        >
          <LayoutTemplate size={17} strokeWidth={1.75} />
        </button>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
          aria-label="保存记事"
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
