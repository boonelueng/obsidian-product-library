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

  constructor(app: App, private groups: FilterGroup[], private filter: FilterState,
    private matched: number, private apply: (filter: FilterState) => number, private dismissed: () => void) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText('筛选产品');
    this.modalEl.addClass('pl-filter-modal');
    const root = this.contentEl;
    root.addClass('pl-panel');
    this.search = root.createEl('input', {
      type: 'search', attr: { placeholder: '搜索品牌、品类等选项', 'aria-label': '搜索筛选选项' },
    });
    this.search.oninput = () => this.renderGroups();
    this.incomplete = root.createEl('button', { text: '仅看资料待核对', cls: 'pl-option' });
    this.incomplete.onclick = () => {
      this.filter.incomplete = !this.filter.incomplete;
      this.sync(true);
    };
    this.list = root.createEl('div', { cls: 'pl-option-list' });
    const footer = root.createEl('div', { cls: 'pl-panel-footer' });
    this.clear = footer.createEl('button', { text: '清除筛选', cls: 'pl-clear' });
    this.clear.onclick = () => {
      this.filter = emptyFilter();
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
    this.renderGroups();
  }

  private renderGroups(changed = false): void {
    this.list.empty();
    this.options = [];
    const query = compareKey(this.search.value);
    for (const group of this.groups) {
      const values = group.options.filter(v => compareKey(v).includes(query) || compareKey(group.label).includes(query));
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
