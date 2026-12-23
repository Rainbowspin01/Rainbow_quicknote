export type NoteTag = 'todo' | 'idea' | 'expense' | 'memo';

export type GeneralNoteTag = 'todo' | 'idea' | 'memo';

export type AppSection = 'notes' | 'expense';

export type FilterTag = 'all' | GeneralNoteTag;

export type ExpenseCategory =
  | 'food'
  | 'daily'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'other';

export type ExpenseFilterCategory = 'all' | ExpenseCategory;

export type ExpensePeriod = 'today' | 'week' | 'month' | 'all';

export type SortMode = 'default' | 'date_desc' | 'date_asc';

export interface ExpenseMeta {
  amount: number;
  category: ExpenseCategory;
  note?: string;
}

export interface NoteItem {
  id: string;
  content: string;
  tag: NoteTag;
  isPinned: boolean;
  isDone: boolean;
  createdAt: number;
  updatedAt: number;
  expense?: ExpenseMeta;
}

export interface AppSettings {
  lastUsedTag: NoteTag;
  lastUsedExpenseCategory: ExpenseCategory;
  showCompleted: boolean;
  sortMode: SortMode;
  hapticsEnabled: boolean;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: number;
  notes: NoteItem[];
  settings: AppSettings;
}

export interface StorageService {
  loadNotes(): Promise<NoteItem[]>;
  saveNotes(notes: NoteItem[]): Promise<void>;
  loadSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
}

export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
  total: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export interface TagMeta {
  key: NoteTag;
  label: string;
  dotColor: string;
  softBg: string;
  softText: string;
}

export interface ExpenseCategoryMeta {
  key: ExpenseCategory;
  label: string;
  color: string;
  softBg: string;
  softText: string;
}

export const NOTE_TAGS: readonly NoteTag[] = ['todo', 'idea', 'expense', 'memo'] as const;

export const GENERAL_NOTE_TAGS: readonly GeneralNoteTag[] = ['todo', 'idea', 'memo'] as const;

export const TAG_META: Record<NoteTag, TagMeta> = {
  todo: {
    key: 'todo',
    label: '待办',
    dotColor: '#4B7BEC',
    softBg: 'var(--tag-todo-bg)',
    softText: 'var(--tag-todo-text)',
  },
  idea: {
    key: 'idea',
    label: '灵感',
    dotColor: '#D98A2B',
    softBg: 'var(--tag-idea-bg)',
    softText: 'var(--tag-idea-text)',
  },
  expense: {
    key: 'expense',
    label: '消费',
    dotColor: '#3E9B72',
    softBg: 'var(--tag-expense-bg)',
    softText: 'var(--tag-expense-text)',
  },
  memo: {
    key: 'memo',
    label: '备忘',
    dotColor: '#8C8881',
    softBg: 'var(--tag-memo-bg)',
    softText: 'var(--tag-memo-text)',
  },
};

export const FILTER_OPTIONS: readonly { key: FilterTag; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'todo', label: '待办' },
  { key: 'idea', label: '灵感' },
  { key: 'memo', label: '备忘' },
] as const;

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'food',
  'daily',
  'transport',
  'shopping',
  'entertainment',
  'other',
] as const;

export const EXPENSE_CATEGORY_META: Record<ExpenseCategory, ExpenseCategoryMeta> = {
  food: {
    key: 'food',
    label: '餐饮',
    color: '#D98A2B',
    softBg: 'var(--exp-food-bg)',
    softText: 'var(--exp-food-text)',
  },
  daily: {
    key: 'daily',
    label: '日用',
    color: '#3E9B72',
    softBg: 'var(--exp-daily-bg)',
    softText: 'var(--exp-daily-text)',
  },
  transport: {
    key: 'transport',
    label: '交通',
    color: '#4B7BEC',
    softBg: 'var(--exp-transport-bg)',
    softText: 'var(--exp-transport-text)',
  },
  shopping: {
    key: 'shopping',
    label: '购物',
    color: '#8E6CA8',
    softBg: 'var(--exp-shopping-bg)',
    softText: 'var(--exp-shopping-text)',
  },
  entertainment: {
    key: 'entertainment',
    label: '娱乐',
    color: '#CC6B5A',
    softBg: 'var(--exp-entertainment-bg)',
    softText: 'var(--exp-entertainment-text)',
  },
  other: {
    key: 'other',
    label: '其他',
    color: '#8C8881',
    softBg: 'var(--exp-other-bg)',
    softText: 'var(--exp-other-text)',
  },
};

export const EXPENSE_FILTER_OPTIONS: readonly { key: ExpenseFilterCategory; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'food', label: '餐饮' },
  { key: 'daily', label: '日用' },
  { key: 'transport', label: '交通' },
  { key: 'shopping', label: '购物' },
  { key: 'entertainment', label: '娱乐' },
  { key: 'other', label: '其他' },
] as const;

export const EXPENSE_PERIOD_OPTIONS: readonly { key: ExpensePeriod; label: string }[] = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本周' },
  { key: 'month', label: '本月' },
  { key: 'all', label: '全部' },
] as const;

export const SORT_MODES: readonly SortMode[] = ['default', 'date_desc', 'date_asc'] as const;

export const SORT_OPTIONS: readonly { key: SortMode; shortLabel: string; label: string }[] = [
  { key: 'default', shortLabel: '默认', label: '默认（未完成优先）' },
  { key: 'date_desc', shortLabel: '最新', label: '日期最新' },
  { key: 'date_asc', shortLabel: '最早', label: '日期最早' },
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  lastUsedTag: 'todo',
  lastUsedExpenseCategory: 'food',
  showCompleted: true,
  sortMode: 'default',
  hapticsEnabled: true,
};
