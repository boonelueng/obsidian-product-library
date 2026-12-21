import type { Field } from '../domain/config';
import { Modal, type App } from 'obsidian';
import { compareKey, emptyFilter, isFilterActive, type FilterGroup } from '../domain/filter';
import type { FilterState } from '../types';

export class FilterPanel extends Modal {
  private list!: HTMLElement;
  private search!: HTMLInputElement;
  private incomplete!: HTMLButtonElement;
  private count!: HTMLElement;
  private clear!: HTMLButtonElement;
  private options: Array<{ group: FilterGroup; value: string; button: HTMLButtonElement }> = [];

  constructor(
    app: App,
    private groups: FilterGroup[],
    private filter: FilterState,
    private matched: number,
    private apply: (filter: FilterState) => number,
    private dismissed: () => void,
    private available: () => Field[],
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('筛选产品');
    this.modalEl.addClass('pl-filter-modal');
    const root = this.contentEl;
    root.addClass('pl-panel');
    this.search = root.createEl('input', {
      type: 'search',
      attr: { placeholder: '搜索品牌、品类等选项', 'aria-label': '搜索筛选选项' },
    });
    this.search.oninput = () => this.renderGroups();
    this.incomplete = root.createEl('button', { text: '仅看资料待核对', cls: 'pl-option' });
    this.incomplete.onclick = () => {
      this.filter.incomplete = !this.filter.incomplete;
      this.sync(true);
    };
    const advanced = root.createEl('details', { cls: 'pl-advanced' });
    advanced.createEl('summary', { text: '高级筛选 · 同一规格和档位' });
    this.rules = advanced.createEl('div');
    this.advanced();
    this.list = root.createEl('div', { cls: 'pl-option-list' });
    const footer = root.createEl('div', { cls: 'pl-panel-footer' });
    this.clear = footer.createEl('button', { text: '清除筛选', cls: 'pl-clear' });
    this.clear.onclick = () => {
      this.filter = emptyFilter();
      this.advanced();
      this.search.value = '';
      this.renderGroups(true);
      this.search.focus();
    };
    this.count = footer.createEl('span', { attr: { 'aria-live': 'polite' } });
    footer.createEl('button', { text: '完成', cls: 'mod-cta' }).onclick = () => this.close();
    this.renderGroups();
    this.search.focus();
  }

  refresh(groups: FilterGroup[], filter: FilterState, matched: number): void {
    this.matched = matched;
    this.groups = groups;
    this.filter = filter;
    this.advanced();
    this.renderGroups();
  }

  private rules!: HTMLElement;
  private advanced() {
    const root = this.rules;
    root.empty();
    const fields = this.available();
    const rows = (this.filter.conditions ??= []);
    rows.forEach((c, i) => {
      const line = root.createEl('div', { cls: 'pl-flex' });
      const field = line.createEl('select', { attr: { 'aria-label': '条件字段' } });
      for (const f of fields)
        field.add(
          new Option(('scope' in f ? (f.scope === 'sku' ? '规格 · ' : '价格档 · ') : '产品 · ') + f.label, f.key),
        );
      field.value = c.key;
      const numeric = fields.some((f) => f.key === c.key && 'kind' in f && f.kind !== 'text');
      const op = line.createEl('select', { attr: { 'aria-label': '比较方式' } });
      for (const s of [
        ...(numeric ? ['等于', '大于', '小于', '区间'] : ['包含', '不包含', '等于']),
        '已填写',
        '未填写',
      ])
        op.add(new Option(s, s));
      if (!c.op) c.op = op.value;
      op.value = c.op;
      const redraw = () => {
        this.advanced();
        this.sync(true);
      };
      field.onchange = () => {
        Object.assign(c, { key: field.value, value: '', end: '', op: '' });
        redraw();
      };
      op.onchange = () => {
        c.op = op.value;
        c.end = '';
        if (c.op.endsWith('填写')) c.value = '';
        redraw();
      };
      for (const k of ['value', 'end'] as const) {
        if (c.op.endsWith('填写') || (k === 'end' && c.op !== '区间')) continue;
        const input = line.createEl('input', {
          type: numeric ? 'number' : 'text',
          attr: { placeholder: k === 'end' ? '上限' : '条件值' },
        });
        input.value = c[k];
        input.oninput = () => {
          c[k] = input.value;
          this.sync(true);
        };
      }
      line.createEl('button', { text: '×', attr: { 'aria-label': '移除条件' } }).onclick = () => {
        rows.splice(i, 1);
        redraw();
      };
    });
    if (fields.length)
      root.createEl('button', { text: '＋ 添加条件' }).onclick = () => {
        rows.push({ key: fields[0].key, op: '', value: '', end: '' });
        this.advanced();
        this.sync(true);
      };
  }

  private renderGroups(changed = false): void {
    this.list.empty();
    this.options = [];
    const query = compareKey(this.search.value);
    for (const group of this.groups) {
      const values = group.options.filter(
        (v) => compareKey(v).includes(query) || compareKey(group.label).includes(query),
      );
      if (!values.length) continue;
      const section = this.list.createEl('section', { attr: { 'aria-label': group.label } });
      section.createEl('h4', { text: group.label });
      for (const value of values) {
        const button = section.createEl('button', { cls: 'pl-option', text: value });
        button.onclick = () => {
          this.filter[group.key] = this.filter[group.key] === value ? '' : value;
          this.sync(true);
        };
        this.options.push({ group, value, button });
      }
    }
    if (!this.options.length) this.list.createEl('p', { text: query ? '没有匹配的选项' : '暂无可筛选的属性值' });
    this.sync(changed);
  }

  private sync(changed: boolean): void {
    this.incomplete.setAttribute('aria-pressed', String(!!this.filter.incomplete));
    for (const { group, value, button } of this.options) {
      button.setAttribute('aria-pressed', String(this.filter[group.key] === value));
    }
    this.clear.disabled = !isFilterActive(this.filter);
    if (changed) this.matched = this.apply(this.filter);
    this.count.setText('匹配 ' + this.matched + ' 件');
  }

  onClose(): void {
    this.dismissed();
    this.contentEl.empty();
  }
}
