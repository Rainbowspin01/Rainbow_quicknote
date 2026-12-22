import { useEffect, useRef } from 'react';
import { Calendar, Search, Settings, X } from 'lucide-react';
import type { AppSection } from '../types/note';

interface HeaderProps {
  activeSection: AppSection;
  visibleCount: number;
  hasDateFilter: boolean;
  isSearchOpen: boolean;
  searchQuery: string;
  onSelectSection: (section: AppSection) => void;
  onOpenCalendar: () => void;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  onSearchChange: (value: string) => void;
  onOpenSettings: () => void;
}

export function Header({
  activeSection,
  visibleCount,
  hasDateFilter,
  isSearchOpen,
  searchQuery,
  onSelectSection,
  onOpenCalendar,
  onOpenSearch,
  onCloseSearch,
  onSearchChange,
  onOpenSettings,
}: HeaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isSearchOpen) {
      inputRef.current?.focus();
    }
  }, [isSearchOpen]);

  return (
    <header className="safe-top shrink-0 bg-transparent">
      <div className="flex h-14 items-center justify-between px-4 sm:px-5">
        {isSearchOpen ? (
          <div className="animate-fade-in flex w-full items-center gap-2">
            <div className="flex h-10 flex-1 items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-3.5 backdrop-blur-md transition-colors focus-within:border-[var(--border-strong)]">
              <Search size={17} strokeWidth={1.75} className="shrink-0 text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  activeSection === 'expense' ? '搜索消费项目或备注...' : '搜索记事内容...'
                }
                aria-label={
                  activeSection === 'expense' ? '搜索消费项目或备注' : '搜索记事内容'
                }
                className="w-full bg-transparent text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    inputRef.current?.focus();
                  }}
                  aria-label="清空搜索词"
                  className="-mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors active:bg-[var(--bg-active)] active:text-[var(--text-primary)]"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onCloseSearch}
              className="flex h-11 shrink-0 items-center justify-center rounded-xl px-2 text-[14px] text-[var(--text-secondary)] transition-colors active:bg-[var(--bg-active)] active:text-[var(--text-primary)]"
            >
              取消
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <div
                role="tablist"
                aria-label="主视图切换"
                className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'notes'}
                  onClick={() => onSelectSection('notes')}
                  className={`min-h-[32px] rounded-full px-3.5 text-[14px] transition-all ${
                    activeSection === 'notes'
                      ? 'bg-white font-semibold text-[#1F1E1C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#EEF0FF] dark:text-[#141622] dark:shadow-[var(--pill-active-glow)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  记事
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === 'expense'}
                  onClick={() => onSelectSection('expense')}
                  className={`min-h-[32px] rounded-full px-3.5 text-[14px] transition-all ${
                    activeSection === 'expense'
                      ? 'bg-white font-semibold text-[#1F1E1C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-[#EEF0FF] dark:text-[#141622] dark:shadow-[var(--pill-active-glow)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  消费
                </button>
              </div>

              {activeSection === 'notes' && visibleCount > 0 && (
                <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
                  {visibleCount}
                </span>
              )}
            </div>

            <div className="-mr-2 flex items-center gap-0.5">
              <button
                type="button"
                onClick={onOpenCalendar}
                aria-label={activeSection === 'expense' ? '日历查看每日消费' : '日历按日查看'}
                className="relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)]/85 transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
              >
                <Calendar size={20} strokeWidth={1.75} />
                {hasDateFilter && (
                  <span
                    className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-pin)]"
                    aria-hidden="true"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={activeSection === 'expense' ? '搜索消费' : '搜索记事'}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)]/85 transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
              >
                <Search size={20} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="设置与备份"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)]/85 transition-colors hover:bg-[var(--bg-hover)] active:bg-[var(--bg-active)]"
              >
                <Settings size={20} strokeWidth={1.75} />
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
