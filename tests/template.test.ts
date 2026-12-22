import { describe, expect, it } from 'vitest';
import {
  formatExpenseTemplate,
  formatIdeaTemplate,
  formatMemoTemplate,
  formatTemplateByTag,
  formatTodoTemplate,
} from '../src/utils/template';

describe('四类记事纯文本模板拼装', () => {
  it('待办模板：拼装完整字段并自动省略空项', () => {
    expect(
      formatTodoTemplate({
        task: '  整理季度复盘文档 ',
        deadline: '今天 18:00',
        note: '附上测试数据',
      }),
    ).toBe('整理季度复盘文档\n截止：今天 18:00 · 备注：附上测试数据');

    expect(formatTodoTemplate({ task: '买车票', deadline: '', note: '   ' })).toBe('买车票');
    expect(formatTodoTemplate({ task: '   ', deadline: '今天', note: '无主项' })).toBe('');
  });

  it('灵感模板：拼装场景与下一步并自动省略空项', () => {
    expect(
      formatIdeaTemplate({
        idea: '给日历加暖琥珀数字角标',
        scene: '通勤',
        nextStep: '先画线框图',
      }),
    ).toBe('给日历加暖琥珀数字角标\n场景：通勤 · 下一步：先画线框图');

    expect(formatIdeaTemplate({ idea: '做个极简倒计时', scene: '', nextStep: '' })).toBe(
      '做个极简倒计时',
    );
    expect(formatIdeaTemplate({ idea: '', scene: '阅读', nextStep: '' })).toBe('');
  });

  it('消费模板：自动清理重复货币符号并按需拼装类型和备注', () => {
    expect(
      formatExpenseTemplate({
        item: '午饭牛肉面 + 冰美式',
        amount: '¥38.5',
        category: '餐饮',
        note: '公司楼下',
      }),
    ).toBe('午饭牛肉面 + 冰美式  ¥38.5\n类型：餐饮 · 备注：公司楼下');

    expect(
      formatExpenseTemplate({
        item: '地铁',
        amount: '￥ 4',
        category: '交通',
        note: '',
      }),
    ).toBe('地铁  ¥4\n类型：交通');

    expect(
      formatExpenseTemplate({
        item: '买水果',
        amount: '',
        category: '',
        note: '',
      }),
    ).toBe('买水果');

    expect(
      formatExpenseTemplate({
        item: '   ',
        amount: '20',
        category: '餐饮',
        note: '',
      }),
    ).toBe('');
  });

  it('备忘模板：拼装主题、关键内容与补充说明', () => {
    expect(
      formatMemoTemplate({
        subject: '菜鸟驿站取件码',
        value: '3-2-1084',
        detail: '东门驿站，20:00 前取件',
      }),
    ).toBe('菜鸟驿站取件码：3-2-1084\n说明：东门驿站，20:00 前取件');

    expect(formatMemoTemplate({ subject: '地库车位 B2-048', value: '', detail: '' })).toBe(
      '地库车位 B2-048',
    );
    expect(formatMemoTemplate({ subject: '', value: '1234', detail: '' })).toBe('');
  });

  it('formatTemplateByTag 按标签分发正确', () => {
    expect(
      formatTemplateByTag('expense', {
        item: '咖啡',
        amount: '18',
        category: '餐饮',
        note: '',
      }),
    ).toBe('咖啡  ¥18\n类型：餐饮');
  });
});
