import type { NoteTag } from '../types/note';

export interface TodoTemplateFields {
  task: string;
  deadline: string;
  note: string;
}

export interface IdeaTemplateFields {
  idea: string;
  scene: string;
  nextStep: string;
}

export interface ExpenseTemplateFields {
  item: string;
  amount: string;
  category: string;
  note: string;
}

export interface MemoTemplateFields {
  subject: string;
  value: string;
  detail: string;
}

export type TemplateFieldsByTag = {
  todo: TodoTemplateFields;
  idea: IdeaTemplateFields;
  expense: ExpenseTemplateFields;
  memo: MemoTemplateFields;
};

export const TODO_DEADLINE_PRESETS = ['今天', '明天', '本周'] as const;
export const IDEA_SCENE_PRESETS = ['阅读', '聊天', '通勤', '工作'] as const;
export const EXPENSE_CATEGORY_PRESETS = ['餐饮', '日用', '交通', '购物', '娱乐', '其他'] as const;

export function createEmptyTemplateFields(): TemplateFieldsByTag {
  return {
    todo: { task: '', deadline: '', note: '' },
    idea: { idea: '', scene: '', nextStep: '' },
    expense: { item: '', amount: '', category: '', note: '' },
    memo: { subject: '', value: '', detail: '' },
  };
}

function cleanAmountText(raw: string): string {
  return raw.trim().replace(/^[¥￥\s]+/, '').trim();
}

export function formatTodoTemplate(fields: TodoTemplateFields): string {
  const task = fields.task.trim();
  if (!task) return '';

  const details: string[] = [];
  const deadline = fields.deadline.trim();
  const note = fields.note.trim();

  if (deadline) details.push(`截止：${deadline}`);
  if (note) details.push(`备注：${note}`);

  return details.length > 0 ? `${task}\n${details.join(' · ')}` : task;
}

export function formatIdeaTemplate(fields: IdeaTemplateFields): string {
  const idea = fields.idea.trim();
  if (!idea) return '';

  const details: string[] = [];
  const scene = fields.scene.trim();
  const nextStep = fields.nextStep.trim();

  if (scene) details.push(`场景：${scene}`);
  if (nextStep) details.push(`下一步：${nextStep}`);

  return details.length > 0 ? `${idea}\n${details.join(' · ')}` : idea;
}

export function formatExpenseTemplate(fields: ExpenseTemplateFields): string {
  const item = fields.item.trim();
  if (!item) return '';

  const amount = cleanAmountText(fields.amount);
  const firstLine = amount ? `${item}  ¥${amount}` : item;

  const details: string[] = [];
  const category = fields.category.trim();
  const note = fields.note.trim();

  if (category) details.push(`类型：${category}`);
  if (note) details.push(`备注：${note}`);

  return details.length > 0 ? `${firstLine}\n${details.join(' · ')}` : firstLine;
}

export function formatMemoTemplate(fields: MemoTemplateFields): string {
  const subject = fields.subject.trim();
  if (!subject) return '';

  const value = fields.value.trim();
  const detail = fields.detail.trim();

  const firstLine = value ? `${subject}：${value}` : subject;
  return detail ? `${firstLine}\n说明：${detail}` : firstLine;
}

export function formatTemplateByTag<T extends NoteTag>(
  tag: T,
  fields: TemplateFieldsByTag[T],
): string {
  switch (tag) {
    case 'todo':
      return formatTodoTemplate(fields as TodoTemplateFields);
    case 'idea':
      return formatIdeaTemplate(fields as IdeaTemplateFields);
    case 'expense':
      return formatExpenseTemplate(fields as ExpenseTemplateFields);
    case 'memo':
      return formatMemoTemplate(fields as MemoTemplateFields);
  }
}
