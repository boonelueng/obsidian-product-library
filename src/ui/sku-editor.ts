import { Modal, Notice, type App } from 'obsidian';
import type { PriceRow, Sku, SkuField } from '../types';
import { copyRow, copySku, emptyRow, emptySku } from '../domain/product';
import { displayValue, enabled, parseValue, priceWarning, SKU_FIELDS, unit, visibleFields } from '../domain/sku';

export class SkuEditor {
  private nav: HTMLElement;
  private main: HTMLElement;
  private blank: HTMLElement;
  private active?: Sku;
  private panels = new Map<Sku, HTMLElement>();
  private links = new Map<Sku, HTMLButtonElement>();

  constructor(private app: App, root: HTMLElement, private skus: Sku[], private fields = SKU_FIELDS) {
    root.addClass('pl-sku-editor');
    const bar = root.createEl('div', { cls: 'pl-sku-bar' });
    bar.createEl('span', { cls: 'pl-hint', text: '各档独立手填，留空表示未填写。可在设置的 SKU 标签管理字段。' });
    bar.createEl('button', { cls: 'pl-btn mod-cta', text: '+ 添加 SKU' }).onclick = () => this.insert(emptySku(), skus.length);
    this.blank = root.createEl('div', { cls: 'pl-sku-blank', text: '暂无 SKU，可以直接保存产品。' });
    const layout = root.createEl('div', { cls: 'pl-sku-layout' });
    this.nav = layout.createEl('nav', { cls: 'pl-sku-nav', attr: { 'aria-label': '选择 SKU' } });
    this.main = layout.createEl('div', { cls: 'pl-sku-main' });
    this.refresh(skus[0]);
  }

  validate(): boolean {
    for (const [sku, panel] of this.panels) {
      if (panel.querySelector('input:invalid')) {
        this.select(sku);
        return this.check(panel);
      }
    }
    return true;
  }

  private check(parent: HTMLElement) {
    const invalid = parent.querySelector<HTMLInputElement>('input:invalid');
    if (!invalid) return true;
    invalid.focus();
    invalid.reportValidity();
    return false;
  }

  private insert(sku: Sku, index: number) {
    this.skus.splice(index, 0, sku);
    this.refresh(sku);
    this.panels.get(sku)?.querySelector<HTMLInputElement>('input')?.select();
  }

  private refresh(selected?: Sku) {
    this.nav.empty();
    this.links.clear();
    this.blank.hidden = !!selected;
    this.nav.parentElement!.hidden = !selected;
    for (const sku of this.skus) {
      const button = this.nav.createEl('button');
      button.onclick = () => this.select(sku);
      button.onkeydown = event => {
        const offset = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 0;
        if (!offset) return;
        event.preventDefault();
        const next = this.skus[this.skus.indexOf(sku) + offset];
        if (!next) return;
        this.select(next);
        this.links.get(next)?.focus();
      };
      this.links.set(sku, button);
      this.label(sku);
    }
    this.select(selected);
  }

  private label(sku: Sku) {
    const button = this.links.get(sku)!;
    const code = enabled('code', this.fields) ? sku.code.trim() : '';
    const index = this.skus.indexOf(sku) + 1;
    button.empty();
    button.createEl('strong', { text: index + ' · ' + (sku.spec.trim() || '未填规格') });
    button.createEl('small', { text: (code ? code + ' · ' : '') + sku.rows.length + ' 档' });
    button.title = [sku.spec, code].filter(Boolean).join(' · ');
  }

  private select(sku?: Sku) {
    if (this.active) {
      this.links.get(this.active)?.removeAttribute('aria-current');
      const prev = this.panels.get(this.active);
      if (prev) prev.hidden = true;
    }
    this.active = sku;
    if (!sku) return;
    const button = this.links.get(sku)!;
    button.setAttribute('aria-current', 'true');
    if (this.panels.size && (this.nav.scrollWidth > this.nav.clientWidth || this.nav.scrollHeight > this.nav.clientHeight)) {
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!this.panels.has(sku)) this.render(sku);
    this.panels.get(sku)!.hidden = false;
  }

  private render(sku: Sku) {
    const panel = this.main.createEl('div');
    this.panels.set(sku, panel);
    const bar = panel.createEl('div', { cls: 'pl-sku-bar' });
    bar.createEl('strong', { text: '规格资料' });
    bar.createEl('button', { text: '复制 SKU', attr: { title: '连同编码、条形码和所有价格档复制' } }).onclick = () => {
      if (this.check(panel)) this.insert(copySku(sku), this.skus.indexOf(sku) + 1);
    };
    bar.createEl('button', { cls: 'pl-btn-danger', text: '删除 SKU' }).onclick = () => {
      const modal = new Modal(this.app);
      modal.titleEl.setText('删除 SKU 和全部价格档？');
      modal.contentEl.createEl('p', { text: '将移除「' + (sku.spec || 'SKU ' + (this.skus.indexOf(sku) + 1)) + '」及其 ' + sku.rows.length + ' 个价格档。保存产品后生效。' });
      const actions = modal.contentEl.createEl('div', { cls: 'pl-editor-actions' });
      actions.createEl('button', { text: '取消' }).onclick = () => modal.close();
      actions.createEl('button', { cls: 'mod-warning', text: '确认删除' }).onclick = () => {
        modal.close();
        const index = this.skus.indexOf(sku);
        this.skus.splice(index, 1);
        panel.remove();
        this.panels.delete(sku);
        this.refresh(this.skus[index] ?? this.skus[index - 1]);
        if (this.active) this.links.get(this.active)?.focus();
        else this.blank.parentElement?.querySelector<HTMLButtonElement>('.pl-sku-bar button')?.focus();
      };
      modal.open();
    };
    const info = panel.createEl('div', { cls: 'pl-spec-grid' });
    for (const f of visibleFields('sku', this.fields)) {
      this.input(info, sku, f, () => this.label(sku));
    }
    const tools = panel.createEl('div', { cls: 'pl-sku-bar' });
    tools.createEl('strong', { text: '价格档' });
    const add = tools.createEl('button', { text: '+ 新增档位' });
    const tips = panel.createEl('div', { cls: 'pl-tier-tips', attr: { 'aria-live': 'polite' } });
    const scroll = panel.createEl('div', { cls: 'pl-tier-scroll', attr: { tabindex: '0', 'aria-label': '手填价格档' } });
    const table = scroll.createEl('table', { cls: 'pl-tiers' });
    const header = table.createEl('thead').createEl('tr');
    const columns = visibleFields('row', this.fields);
    for (const f of columns) {
      header.createEl('th', { text: f.label + (unit(f) ? ' (' + unit(f) + ')' : ''), attr: { scope: 'col' } });
    }
    header.createEl('th', { text: '操作', attr: { scope: 'col' } });
    const body = table.createEl('tbody');

    const update = () => {
      const counts = new Map<number, number>();
      for (const row of sku.rows) counts.set(row.qty, (counts.get(row.qty) ?? 0) + 1);
      const repeated = [...counts].filter(([, count]) => count > 1).map(([qty]) => qty + ' 件');
      tips.setText(repeated.length ? repeated.join('、') + ' 有重复档位，仍可保存。' : '');
      sku.rows.forEach((row, i) => {
        const tr = body.rows[i];
        tr.classList.toggle('is-repeat', counts.get(row.qty)! > 1);
        const remove = tr.querySelector<HTMLButtonElement>('.pl-btn-danger')!;
        remove.disabled = sku.rows.length === 1;
        remove.title = remove.disabled ? '每个 SKU 至少保留一档' : '删除此价格档';
        tr.querySelector<HTMLElement>('.pl-alert')!.setText(priceWarning(row, this.fields));
      });
      this.label(sku);
    };
    const addLine = (row: PriceRow, index: number) => {
      const tr = body.insertRow(index);
      for (const f of columns) {
        this.input(tr.createEl('td'), row, f, () => {
          if (f.key === 'qty') update();
          else tr.querySelector<HTMLElement>('.pl-alert')!.setText(priceWarning(row, this.fields));
        });
      }
      const actions = tr.createEl('td', { cls: 'pl-tier-actions' });
      actions.createEl('span', { cls: 'pl-alert' });
      actions.createEl('button', { text: '复制', attr: { 'aria-label': '复制此价格档' } }).onclick = () => {
        if (this.check(tr)) insertRow(copyRow(row), sku.rows.indexOf(row) + 1);
      };
      actions.createEl('button', { text: '删除', cls: 'pl-btn-danger', attr: { 'aria-label': '删除此价格档' } }).onclick = () => {
        if (sku.rows.length < 2) return;
        const index = sku.rows.indexOf(row);
        sku.rows.splice(index, 1);
        tr.remove();
        update();
        body.rows[Math.min(index, sku.rows.length - 1)].querySelector('input')?.focus();
      };
      return tr;
    };
    const insertRow = (row: PriceRow, index: number) => {
      sku.rows.splice(index, 0, row);
      const tr = addLine(row, index);
      update();
      scroll.scrollLeft = 0;
      tr.querySelector('input')?.select();
    };
    sku.rows.forEach(addLine);
    add.onclick = () => insertRow(emptyRow(), sku.rows.length);
    update();
  }

  private input(parent: HTMLElement, record: PriceRow | Sku, f: SkuField, change: () => void) {
    const label = parent.createEl('label');
    label.createEl('span', { text: f.label });
    const input = label.createEl('input', { type: 'text', attr: { 'aria-label': f.label, 'data-field': f.key } });
    input.value = displayValue(record, f);
    input.placeholder = f.kind === 'discount' ? '如 8折' : f.kind === 'percent' ? '如 5%' : unit(f) || '—';
    if (f.kind !== 'text') input.inputMode = f.kind === 'count' ? 'numeric' : 'decimal';
    input.oninput = () => {
      try {
        Reflect.set(record, f.key, parseValue(input.value, f));
        input.setCustomValidity('');
        input.removeAttribute('aria-invalid');
      } catch (error) {
        input.setCustomValidity(error instanceof Error ? error.message : '格式有误');
        input.setAttribute('aria-invalid', 'true');
        return;
      }
      change();
    };
    input.onblur = () => {
      if (input.validity.valid) input.value = displayValue(record, f);
      else new Notice(f.label + ' · ' + input.validationMessage);
    };
    input.onkeydown = e => {
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.isComposing) return;
      const tr = input.closest('tr');
      const target = e.shiftKey ? tr?.previousElementSibling : tr?.nextElementSibling;
      target?.querySelector<HTMLInputElement>('[data-field="' + f.key + '"]')?.select();
    };
  }
}
