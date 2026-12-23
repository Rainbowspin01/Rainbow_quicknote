import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Calendar, NotebookPen, SearchX, X } from 'lucide-react';
import {
  EXPENSE_FILTER_OPTIONS,
  FILTER_OPTIONS,
  type AppSection,
  type ExpenseFilterCategory,
  type ExpensePeriod,
  type FilterTag,
  type GeneralNoteTag,
  type NoteItem,
} from './types/note';
import { useNotes, type ExpenseInput } from './hooks/useNotes';
import { useTheme } from './hooks/useTheme';
import { useBackButton } from './hooks/useBackButton';
import { useHorizontalSwipe } from './hooks/useHorizontalSwipe';
import { useKeyboardViewport } from './hooks/useKeyboardViewport';
import { useTabFadeTransition, type FadePhase } from './hooks/useTabFadeTransition';
import { nativeService } from './services/native';
import {
  computeSwipeDragOpacity,
  getAdjacentOption,
  type SwipeDirection,
} from './utils/swipe';
import {
  countNotesByCreatedDate,
  formatDateChipLabel,
  groupNotesByCreatedDate,
  toLocalDateKey,
} from './utils/date';
import {
  calculateExpenseSummary,
  formatCurrency,
  getExpenseDetails,
  groupExpensesByCreatedDate,
  isInExpensePeriod,
  sumExpensesByCreatedDate,
} from './utils/expense';
import { BackgroundDecor } from './components/BackgroundDecor';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { NoteCard } from './components/NoteCard';
import { NoteComposer } from './components/NoteComposer';
import { ExpenseDashboard } from './components/ExpenseDashboard';
import { ExpenseCard } from './components/ExpenseCard';
import { ExpenseComposer } from './components/ExpenseComposer';
import { ExpenseEditModal } from './components/ExpenseEditModal';
import { EditModal } from './components/EditModal';
import { ExportModal } from './components/ExportModal';
import { CalendarModal } from './components/CalendarModal';
import { TemplateModal } from './components/TemplateModal';
import { Toast } from './components/Toast';

const SECTION_OPTIONS: readonly { key: AppSection }[] = [
  { key: 'notes' },
  { key: 'expense' },
] as const;

function buildFadeMotion(
  phase: FadePhase,
  direction: SwipeDirection | null,
  dragOffsetX: number,
  isDraggingHorizontal: boolean,
): { className: string; style: CSSProperties } {
  if (phase === 'out') {
    const exitX = direction === 'next' ? -10 : direction === 'prev' ? 10 : 0;
    return {
      className: '',
      style: {
        opacity: 0,
        transform: exitX !== 0 ? `translateX(${exitX}px)` : undefined,
        transition: 'opacity 110ms ease-out, transform 110ms ease-out',
      },
    };
  }

  if (phase === 'in') {
    const className =
      direction === 'next'
        ? 'animate-tab-fade-in-right'
        : direction === 'prev'
          ? 'animate-tab-fade-in-left'
          : 'animate-tab-fade-soft-in';
    return { className, style: {} };
  }

  if (isDraggingHorizontal && dragOffsetX !== 0) {
    return {
      className: '',
      style: {
        opacity: computeSwipeDragOpacity(dragOffsetX),
        transform: `translateX(${dragOffsetX}px)`,
        transition: 'none',
      },
    };
  }

  return {
    className: '',
    style: {
      opacity: 1,
      transform: 'translateX(0)',
      transition: 'opacity 180ms ease-out, transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
    },
  };
}

export function App() {
  useKeyboardViewport();
  const { themeMode, isDark, setThemeMode } = useTheme();
  const {
    notes,
    settings,
    isLoaded,
    toast,
    showToast,
    dismissToast,
    addNote,
    addExpense,
    updateNote,
    updateExpense,
    toggleDone,
    togglePin,
    deleteNote,
    copyNote,
    setShowCompleted,
    setHapticsEnabled,
    setLastUsedTag,
    setLastUsedExpenseCategory,
    setSortMode,
    importBackupFromJson,
  } = useNotes();

  const [activeSection, setActiveSection] = useState<AppSection>('notes');
  const [activeFilter, setActiveFilter] = useState<FilterTag>('all');
  const [activeExpenseCategory, setActiveExpenseCategory] =
    useState<ExpenseFilterCategory>('all');
  const [expensePeriod, setExpensePeriod] = useState<ExpensePeriod>('today');
  const [expenseSortAsc, setExpenseSortAsc] = useState(false);

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [editingExpense, setEditingExpense] = useState<NoteItem | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);

  const [composerContent, setComposerContent] = useState('');
  const [expenseItemDraft, setExpenseItemDraft] = useState('');
  const [expenseAmountDraft, setExpenseAmountDraft] = useState('');

  const [openMenuNoteId, setOpenMenuNoteId] = useState<string | null>(null);
  const [isComposerTagOpen, setIsComposerTagOpen] = useState(false);
  const [isExpenseCategoryOpen, setIsExpenseCategoryOpen] = useState(false);
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const closeAllPopovers = useCallback(() => {
    setOpenMenuNoteId(null);
    setIsComposerTagOpen(false);
    setIsExpenseCategoryOpen(false);
    setIsSortMenuOpen(false);
  }, []);

  const hasAnyModalOpen =
    editingNote !== null ||
    editingExpense !== null ||
    isSettingsOpen ||
    isCalendarOpen ||
    isTemplateOpen;

  const hasAnyPopoverOpen =
    openMenuNoteId !== null ||
    isComposerTagOpen ||
    isExpenseCategoryOpen ||
    isSortMenuOpen;

  const prevSecondaryTab =
    activeSection === 'notes'
      ? getAdjacentOption(FILTER_OPTIONS, activeFilter, 'prev')
      : getAdjacentOption(EXPENSE_FILTER_OPTIONS, activeExpenseCategory, 'prev');

  const nextSecondaryTab =
    activeSection === 'notes'
      ? getAdjacentOption(FILTER_OPTIONS, activeFilter, 'next')
      : getAdjacentOption(EXPENSE_FILTER_OPTIONS, activeExpenseCategory, 'next');

  const handleHorizontalSwipe = useCallback(
    (direction: SwipeDirection) => {
      if (activeSection === 'notes') {
        const target = getAdjacentOption(FILTER_OPTIONS, activeFilter, direction);
        if (!target) return;
        closeAllPopovers();
        setActiveFilter(target);
        void nativeService.triggerHaptic(settings.hapticsEnabled);
      } else {
        const target = getAdjacentOption(
          EXPENSE_FILTER_OPTIONS,
          activeExpenseCategory,
          direction,
        );
        if (!target) return;
        closeAllPopovers();
        setActiveExpenseCategory(target);
        void nativeService.triggerHaptic(settings.hapticsEnabled);
      }
    },
    [activeSection, activeFilter, activeExpenseCategory, settings.hapticsEnabled, closeAllPopovers],
  );

  const { dragOffsetX, isDraggingHorizontal, swipeHandlers } = useHorizontalSwipe({
    enabled: !hasAnyModalOpen && !hasAnyPopoverOpen,
    canSwipePrev: prevSecondaryTab !== null,
    canSwipeNext: nextSecondaryTab !== null,
    onSwipe: handleHorizontalSwipe,
  });

  const sectionFade = useTabFadeTransition(activeSection, SECTION_OPTIONS, {
    fadeOutMs: 100,
    fadeInMs: 220,
  });
  const noteTabFade = useTabFadeTransition(activeFilter, FILTER_OPTIONS);
  const expenseTabFade = useTabFadeTransition(
    activeExpenseCategory,
    EXPENSE_FILTER_OPTIONS,
  );

  const sectionMotion = buildFadeMotion(sectionFade.phase, sectionFade.direction, 0, false);
  const noteListMotion = buildFadeMotion(
    noteTabFade.phase,
    noteTabFade.direction,
    activeSection === 'notes' ? dragOffsetX : 0,
    activeSection === 'notes' && isDraggingHorizontal,
  );
  const expenseListMotion = buildFadeMotion(
    expenseTabFade.phase,
    expenseTabFade.direction,
    activeSection === 'expense' ? dragOffsetX : 0,
    activeSection === 'expense' && isDraggingHorizontal,
  );

  useBackButton({
    hasOpenPopover: hasAnyPopoverOpen,
    onClosePopover: closeAllPopovers,
    hasOpenModal: hasAnyModalOpen,
    onCloseModal: () => {
      setEditingNote(null);
      setEditingExpense(null);
      setIsSettingsOpen(false);
      setIsCalendarOpen(false);
      setIsTemplateOpen(false);
    },
    isSearchOpen,
    onCloseSearch: () => {
      setIsSearchOpen(false);
      setSearchQuery('');
    },
    onShowExitHint: () => {
      showToast('再按一次退出应用', { durationMs: 2000 });
    },
  });

  const activeNoteTag: GeneralNoteTag =
    settings.lastUsedTag === 'expense' ? 'todo' : settings.lastUsedTag;

  const generalNotes = useMemo(
    () => notes.filter((note) => note.tag !== 'expense'),
    [notes],
  );
  const expenseNotes = useMemo(
    () => notes.filter((note) => note.tag === 'expense'),
    [notes],
  );

  const noteCountsByDate = useMemo(
    () => countNotesByCreatedDate(generalNotes),
    [generalNotes],
  );
  const expenseCountsByDate = useMemo(
    () => countNotesByCreatedDate(expenseNotes),
    [expenseNotes],
  );
  const expenseAmountsByDate = useMemo(
    () => sumExpensesByCreatedDate(expenseNotes),
    [expenseNotes],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveSearch = normalizedQuery.length > 0;

  // 记事视图过滤（使用淡入淡出过渡中的渲染键，确保淡出期画面稳定）
  const filteredGeneralNotes = useMemo(() => {
    return generalNotes.filter((note) => {
      if (!settings.showCompleted && note.isDone) return false;
      if (noteTabFade.renderedKey !== 'all' && note.tag !== noteTabFade.renderedKey) {
        return false;
      }
      if (selectedDateKey !== null && toLocalDateKey(note.createdAt) !== selectedDateKey) {
        return false;
      }
      if (normalizedQuery && !note.content.toLowerCase().includes(normalizedQuery)) {
        return false;
      }
      return true;
    });
  }, [
    generalNotes,
    settings.showCompleted,
    noteTabFade.renderedKey,
    selectedDateKey,
    normalizedQuery,
  ]);

  const useNoteDateGrouping = settings.sortMode !== 'default' && selectedDateKey === null;

  const groupedGeneralNotes = useMemo(
    () => (useNoteDateGrouping ? groupNotesByCreatedDate(filteredGeneralNotes, nowTick) : []),
    [useNoteDateGrouping, filteredGeneralNotes, nowTick],
  );

  const cardTimeField =
    settings.sortMode !== 'default' || selectedDateKey !== null ? 'created' : 'updated';

  // 消费视图统计与过滤
  const expenseSummary = useMemo(
    () =>
      calculateExpenseSummary(
        expenseNotes,
        expensePeriod,
        nowTick,
        selectedDateKey,
      ),
    [expenseNotes, expensePeriod, nowTick, selectedDateKey],
  );

  const filteredExpenses = useMemo(() => {
    const matched = expenseNotes.filter((note) => {
      if (selectedDateKey !== null) {
        if (toLocalDateKey(note.createdAt) !== selectedDateKey) return false;
      } else if (!hasActiveSearch) {
        if (!isInExpensePeriod(note.createdAt, expensePeriod, nowTick)) return false;
      }

      const details = getExpenseDetails(note);
      if (
        expenseTabFade.renderedKey !== 'all' &&
        details.category !== expenseTabFade.renderedKey
      ) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = `${details.item} ${details.note} ${note.content}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });

    return [...matched].sort((a, b) =>
      expenseSortAsc ? a.createdAt - b.createdAt : b.createdAt - a.createdAt,
    );
  }, [
    expenseNotes,
    selectedDateKey,
    hasActiveSearch,
    expensePeriod,
    nowTick,
    expenseTabFade.renderedKey,
    normalizedQuery,
    expenseSortAsc,
  ]);

  const groupedExpenses = useMemo(
    () => groupExpensesByCreatedDate(filteredExpenses, nowTick),
    [filteredExpenses, nowTick],
  );

  const selectedDayGeneralTotal = selectedDateKey
    ? (noteCountsByDate[selectedDateKey] ?? 0)
    : 0;
  const selectedDayExpenseAmount = selectedDateKey
    ? (expenseAmountsByDate[selectedDateKey] ?? 0)
    : 0;

  const handleAddGeneralNote = async (
    content: string,
    tag: GeneralNoteTag,
  ): Promise<boolean> => {
    const ok = await addNote(content, tag);
    if (ok && selectedDateKey && selectedDateKey !== toLocalDateKey(Date.now())) {
      setSelectedDateKey(null);
    }
    return ok;
  };

  const handleAddExpenseItem = async (input: ExpenseInput): Promise<boolean> => {
    const ok = await addExpense(input);
    if (ok && selectedDateKey && selectedDateKey !== toLocalDateKey(Date.now())) {
      setSelectedDateKey(null);
    }
    return ok;
  };

  const handleTemplateSubmitNote = async (
    content: string,
    tag: GeneralNoteTag,
  ): Promise<boolean> => {
    const ok = await handleAddGeneralNote(content, tag);
    if (ok) {
      setComposerContent('');
    }
    return ok;
  };

  const handleTemplateSubmitExpense = async (input: ExpenseInput): Promise<boolean> => {
    const ok = await handleAddExpenseItem(input);
    if (ok) {
      setExpenseItemDraft('');
      setExpenseAmountDraft('');
    }
    return ok;
  };

  const renderNoteCard = (
    note: NoteItem,
    index: number,
    totalInList: number,
    isFirstOverallCard: boolean,
  ) => (
    <NoteCard
      key={note.id}
      note={note}
      now={nowTick}
      timeField={cardTimeField}
      isMenuOpen={openMenuNoteId === note.id}
      menuPlacement={totalInList > 1 && index === totalInList - 1 ? 'up' : 'down'}
      showPeekingCat={isFirstOverallCard}
      isDark={isDark}
      onToggleMenu={(id) => {
        setIsComposerTagOpen(false);
        setIsSortMenuOpen(false);
        setOpenMenuNoteId((prev) => (prev === id ? null : id));
      }}
      onCloseMenu={() => setOpenMenuNoteId(null)}
      onToggleDone={(id) => void toggleDone(id)}
      onTogglePin={(id) => void togglePin(id)}
      onCopy={(content) => void copyNote(content)}
      onDelete={(id) => void deleteNote(id)}
      onOpenEdit={(target) => {
        closeAllPopovers();
        setEditingNote(target);
      }}
    />
  );

  return (
    <div className="app-viewport relative w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <BackgroundDecor isDark={isDark} />

      <div
        onClick={closeAllPopovers}
        className="app-viewport relative z-10 mx-auto flex w-full max-w-lg flex-col overflow-hidden bg-transparent"
      >
        <Header
          activeSection={activeSection}
          visibleCount={
            activeSection === 'notes' ? filteredGeneralNotes.length : filteredExpenses.length
          }
          hasDateFilter={selectedDateKey !== null}
          isSearchOpen={isSearchOpen}
          searchQuery={searchQuery}
          onSelectSection={(nextSection) => {
            closeAllPopovers();
            setActiveSection(nextSection);
          }}
          onOpenCalendar={() => {
            closeAllPopovers();
            setIsCalendarOpen(true);
          }}
          onOpenSearch={() => {
            closeAllPopovers();
            setIsSearchOpen(true);
          }}
          onCloseSearch={() => {
            setIsSearchOpen(false);
            setSearchQuery('');
          }}
          onSearchChange={setSearchQuery}
          onOpenSettings={() => {
            closeAllPopovers();
            setIsSettingsOpen(true);
          }}
        />

        <FilterBar
          section={activeSection}
          activeFilter={activeFilter}
          activeExpenseCategory={activeExpenseCategory}
          sortMode={settings.sortMode}
          expenseSortAsc={expenseSortAsc}
          isSortMenuOpen={isSortMenuOpen}
          onSelectFilter={(nextFilter) => {
            closeAllPopovers();
            setActiveFilter(nextFilter);
          }}
          onSelectExpenseCategory={(nextCat) => {
            closeAllPopovers();
            setActiveExpenseCategory(nextCat);
          }}
          onToggleSortMenu={() => {
            setOpenMenuNoteId(null);
            setIsComposerTagOpen(false);
            setIsSortMenuOpen((prev) => !prev);
          }}
          onCloseSortMenu={() => setIsSortMenuOpen(false)}
          onSelectSortMode={(mode) => void setSortMode(mode)}
          onToggleExpenseSort={() => setExpenseSortAsc((prev) => !prev)}
        />

        {selectedDateKey !== null && (
          <div className="animate-fade-in shrink-0 px-4 pb-2 sm:px-5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] py-1 pl-3 pr-1.5 text-[13px] text-[var(--text-primary)] backdrop-blur-sm">
              <Calendar size={13} strokeWidth={1.75} className="text-[var(--accent-pin)]" />
              <span className="font-medium">
                {formatDateChipLabel(selectedDateKey, nowTick)}
              </span>
              <span className="text-[var(--text-muted)]/60" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--text-secondary)] tabular-nums">
                {activeSection === 'expense'
                  ? `¥${formatCurrency(selectedDayExpenseAmount)}`
                  : `${filteredGeneralNotes.length}条`}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                aria-label="清除日期筛选"
                className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--bg-active)]"
              >
                <X size={13} strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        <main
          {...swipeHandlers}
          className={`flex-1 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-28 pt-2 sm:px-5 ${
            isDraggingHorizontal ? 'select-none' : ''
          }`}
        >
          <div
            key={`section-${sectionFade.enterSeq}`}
            className={`min-h-full ${sectionMotion.className}`}
            style={sectionMotion.style}
          >
            {!isLoaded ? null : sectionFade.renderedKey === 'notes' ? (
              <div
                key={`notes-${noteTabFade.enterSeq}`}
                className={noteListMotion.className}
                style={noteListMotion.style}
              >
                {filteredGeneralNotes.length > 0 ? (
                  useNoteDateGrouping ? (
                    <div className="space-y-5 pt-3">
                      {groupedGeneralNotes.map((group, groupIndex) => (
                        <section key={group.key} aria-label={group.label}>
                          <h2 className="mb-2.5 px-1 text-[12px] font-medium tracking-wide text-[var(--text-group)]">
                            {group.label}
                          </h2>
                          <div className="space-y-3">
                            {group.notes.map((note, index) =>
                              renderNoteCard(
                                note,
                                index,
                                group.notes.length,
                                groupIndex === 0 && index === 0,
                              ),
                            )}
                          </div>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3 pt-8">
                      {filteredGeneralNotes.map((note, index) =>
                        renderNoteCard(note, index, filteredGeneralNotes.length, index === 0),
                      )}
                    </div>
                  )
                ) : (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 text-center">
                    {generalNotes.length > 0 || selectedDateKey !== null ? (
                      <>
                        <SearchX
                          size={36}
                          strokeWidth={1.25}
                          className="mb-3 text-[var(--text-muted)]/60"
                        />
                        <p className="text-[15px] font-medium text-[var(--text-secondary)]">
                          {selectedDateKey
                            ? `${formatDateChipLabel(selectedDateKey, nowTick)} 没有符合条件的记事`
                            : '没有找到相关记事'}
                        </p>
                        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                          {selectedDateKey &&
                          selectedDayGeneralTotal > 0 &&
                          !settings.showCompleted
                            ? `当日共写 ${selectedDayGeneralTotal} 条记事，当前已隐藏已完成项`
                            : hasActiveSearch
                              ? '试试更换关键词，或切换至全部分类查看'
                              : '当前筛选条件下暂无可显示的记事'}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          {selectedDateKey !== null && (
                            <button
                              type="button"
                              onClick={() => setSelectedDateKey(null)}
                              className="min-h-[40px] rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--card-shadow)] transition-colors active:bg-[var(--bg-active)]"
                            >
                              查看全部日期
                            </button>
                          )}
                          {noteTabFade.renderedKey !== 'all' && (
                            <button
                              type="button"
                              onClick={() => setActiveFilter('all')}
                              className="min-h-[40px] rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--card-shadow)] transition-colors active:bg-[var(--bg-active)]"
                            >
                              {hasActiveSearch ? '在全部记事中查找' : '查看全部记事'}
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <NotebookPen
                          size={36}
                          strokeWidth={1.25}
                          className="mb-3 text-[var(--text-muted)]/60"
                        />
                        <p className="text-[15px] font-medium text-[var(--text-secondary)]">
                          一片空白
                        </p>
                        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                          想到什么，在下方直接写下来
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <ExpenseDashboard
                  summary={expenseSummary}
                  period={expensePeriod}
                  selectedDateKey={selectedDateKey}
                  activeCategory={activeExpenseCategory}
                  now={nowTick}
                  onChangePeriod={setExpensePeriod}
                  onToggleCategory={(cat) =>
                    setActiveExpenseCategory((prev) => (prev === cat ? 'all' : cat))
                  }
                />

                <div
                  key={`expense-${expenseTabFade.enterSeq}`}
                  className={expenseListMotion.className}
                  style={expenseListMotion.style}
                >
                  {groupedExpenses.length > 0 ? (
                    <div className="space-y-4 pt-1">
                      {groupedExpenses.map((group, groupIndex) => (
                        <section key={group.key} aria-label={group.label}>
                          <div
                            className={`flex items-center gap-2 px-1 text-[12px] ${
                              groupIndex === 0 ? 'mb-3' : 'mb-2'
                            }`}
                          >
                            <h2 className="font-medium tracking-wide text-[var(--text-group)]">
                              {group.label}
                            </h2>
                            <span className="rounded-full bg-[var(--bg-canvas)]/75 px-2 py-0.5 text-[var(--text-secondary)] backdrop-blur-xs tabular-nums">
                              共 ¥{formatCurrency(group.totalAmount)}
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            {group.notes.map((note, index) => (
                              <ExpenseCard
                                key={note.id}
                                note={note}
                                isMenuOpen={openMenuNoteId === note.id}
                                menuPlacement={
                                  group.notes.length > 1 && index === group.notes.length - 1
                                    ? 'up'
                                    : 'down'
                                }
                                showPeekingCat={groupIndex === 0 && index === 0}
                                isDark={isDark}
                                onToggleMenu={(id) => {
                                  setIsExpenseCategoryOpen(false);
                                  setOpenMenuNoteId((prev) => (prev === id ? null : id));
                                }}
                                onCloseMenu={() => setOpenMenuNoteId(null)}
                                onCopy={(content) => void copyNote(content)}
                                onDelete={(id) => void deleteNote(id)}
                                onOpenEdit={(target) => {
                                  closeAllPopovers();
                                  setEditingExpense(target);
                                }}
                              />
                            ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <p className="text-[14px] font-medium text-[var(--text-secondary)]">
                        {hasActiveSearch
                          ? '没有找到匹配的消费记录'
                          : expenseTabFade.renderedKey !== 'all'
                            ? '该消费类型下暂无明细'
                            : '当前周期还没有消费明细'}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        {expenseTabFade.renderedKey !== 'all' && (
                          <button
                            type="button"
                            onClick={() => setActiveExpenseCategory('all')}
                            className="min-h-[38px] rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--card-shadow)] active:bg-[var(--bg-active)]"
                          >
                            查看全部类型
                          </button>
                        )}
                        {selectedDateKey === null &&
                          expensePeriod !== 'all' &&
                          expenseNotes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpensePeriod('all')}
                              className="min-h-[38px] rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-translucent)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-[var(--card-shadow)] active:bg-[var(--bg-active)]"
                            >
                              查看全部消费
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {activeSection === 'notes' ? (
          <NoteComposer
            content={composerContent}
            onContentChange={setComposerContent}
            selectedTag={activeNoteTag}
            isTagMenuOpen={isComposerTagOpen}
            onToggleTagMenu={() => {
              setOpenMenuNoteId(null);
              setIsSortMenuOpen(false);
              setIsComposerTagOpen((prev) => !prev);
            }}
            onCloseTagMenu={() => setIsComposerTagOpen(false)}
            onSelectTag={(tag) => void setLastUsedTag(tag)}
            onOpenTemplate={() => {
              closeAllPopovers();
              setIsTemplateOpen(true);
            }}
            onSubmit={handleAddGeneralNote}
          />
        ) : (
          <ExpenseComposer
            item={expenseItemDraft}
            amount={expenseAmountDraft}
            selectedCategory={settings.lastUsedExpenseCategory}
            isCategoryMenuOpen={isExpenseCategoryOpen}
            onItemChange={setExpenseItemDraft}
            onAmountChange={setExpenseAmountDraft}
            onToggleCategoryMenu={() => {
              setOpenMenuNoteId(null);
              setIsExpenseCategoryOpen((prev) => !prev);
            }}
            onCloseCategoryMenu={() => setIsExpenseCategoryOpen(false)}
            onSelectCategory={(cat) => void setLastUsedExpenseCategory(cat)}
            onOpenTemplate={() => {
              closeAllPopovers();
              setIsTemplateOpen(true);
            }}
            onSubmit={handleAddExpenseItem}
          />
        )}

        <Toast toast={toast} onDismiss={dismissToast} />

        <TemplateModal
          isOpen={isTemplateOpen}
          section={activeSection}
          initialNoteTag={activeNoteTag}
          initialExpenseCategory={settings.lastUsedExpenseCategory}
          initialDraft={activeSection === 'expense' ? expenseItemDraft : composerContent}
          initialAmountDraft={expenseAmountDraft}
          onClose={() => setIsTemplateOpen(false)}
          onSubmitNote={handleTemplateSubmitNote}
          onSubmitExpense={handleTemplateSubmitExpense}
        />

        <CalendarModal
          isOpen={isCalendarOpen}
          section={activeSection}
          selectedDateKey={selectedDateKey}
          countsByDate={
            activeSection === 'expense' ? expenseCountsByDate : noteCountsByDate
          }
          amountsByDate={expenseAmountsByDate}
          onSelectDate={(dateKey) => {
            setSelectedDateKey(dateKey);
            setIsCalendarOpen(false);
          }}
          onClearDate={() => setSelectedDateKey(null)}
          onClose={() => setIsCalendarOpen(false)}
        />

        <EditModal
          note={editingNote}
          onClose={() => setEditingNote(null)}
          onSave={updateNote}
          onCopy={(content) => void copyNote(content)}
          onDelete={(id) => void deleteNote(id)}
        />

        <ExpenseEditModal
          note={editingExpense}
          onClose={() => setEditingExpense(null)}
          onSave={updateExpense}
          onCopy={(content) => void copyNote(content)}
          onDelete={(id) => void deleteNote(id)}
        />

        <ExportModal
          isOpen={isSettingsOpen}
          notes={notes}
          settings={settings}
          themeMode={themeMode}
          onChangeThemeMode={(mode) => void setThemeMode(mode)}
          onClose={() => setIsSettingsOpen(false)}
          onToggleShowCompleted={(value) => void setShowCompleted(value)}
          onToggleHaptics={(value) => void setHapticsEnabled(value)}
          onImportJson={importBackupFromJson}
          onNotify={(msg) => showToast(msg)}
        />
      </div>
    </div>
  );
}

export default App;
