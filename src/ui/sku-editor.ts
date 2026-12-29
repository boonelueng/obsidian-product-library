import { bindColumns } from './columns';
import {
  ordered,
  grouped,
  applyDefaults,
  batchSkus,
  fresh,
  simpleLayout,
  clone,
  valueOf,
  type Template,
} from '../domain/config';
import { fieldMedia, type Upload } from './field-media';
import { formatted, fieldColor } from '../domain/fields';
import { fieldActions, holdField, type Manage } from './field-actions';
import { attributeInput, button } from './controls';
import type { Repository } from '../storage/repository';
import { Modal, Notice, type App } from 'obsidian';
import type { PriceRow, Sku, SkuField } from '../types';
import { copyQuantities, copyRow, copySku, emptyRow, emptySku, missingQuantities } from '../domain/product';
import { displayValue, enabled, parseValue, priceWarning, SKU_FIELDS, unit, visibleFields } from '../domain/sku';

export class SkuEditor {
  private section: HTMLDetailsElement;
  private count: HTMLElement;
  private nav: HTMLElement;
  private main: HTMLElement;
  private blank: HTMLElement;
  private active?: Sku;
  private panels = new Map<Sku, HTMLElement>();
  private links = new Map<Sku, HTMLButtonElement>();

  constructor(
    private app: App,
    root: HTMLElement,
    private skus: Sku[],
    private fields = SKU_FIELDS,
    private config = fresh(),
    private template: Template = config.templates[0],
    private repo?: Repository,
    private manage?: Manage,
    state?: { id?: string; open: boolean; all: boolean },
    private upload?: Upload,
    private optionAdded?: () => void,
  ) {
    root.addClass('pl-sku-editor');
    const bar = root.createEl('div', { cls: 'pl-sku-bar' });
    bar.createEl('span', { cls: 'pl-hint', text: '各档独立手填，留空表示未填写。可在设置的 SKU 标签管理字段。' });
    bar.createEl('button', { cls: 'pl-btn mod-cta', text: '+ 添加 SKU' }).onclick = () => {
      const s = emptySku();
      this.defaults(s);
      this.insert(s, skus.length);
    };
    bar.createEl('button', { text: '批量创建' }).onclick = () => this.batch();
    this.config.layouts.tier ??= {};
    this.config.layouts.tier = clone(this.config.layouts.tier);
    this.blank = root.createEl('div', { cls: 'pl-sku-blank', text: '暂无 SKU，可以直接保存产品。' });
    this.section = root.createEl('details');
    this.section.open = true;
    this.count = this.section.createEl('summary');
    const layout = this.section.createEl('div', { cls: 'pl-sku-layout' });
    this.nav = layout.createEl('nav', { cls: 'pl-sku-nav', attr: { 'aria-label': '选择 SKU' } });
    this.main = layout.createEl('div', { cls: 'pl-sku-main' });
    this.showAll = state?.all ?? false;
    this.refresh(skus.find((x) => x.id === state?.id) ?? skus[0]);
    this.section.open = state?.open ?? true;
    if (manage) {
      const empty = root.createEl('div', { cls: 'pl-empty-fields' });
      fieldActions(empty, 'sku', manage);
      fieldActions(empty, 'row', manage);
    }
  }

  private defaults(s: Sku) {
    applyDefaults(s, visibleFields('sku', this.fields), this.template);
    for (const r of s.rows) applyDefaults(r, visibleFields('row', this.fields), this.template);
  }
  private batch() {
    const m = new Modal(this.app);
    m.titleEl.setText('批量创建规格与件数');
    const el = m.contentEl;
    el.addClass('pl-field-form');
    const names = el.createEl('textarea', { attr: { placeholder: '规格名称，换行或逗号分隔' } });
    const qty = el.createEl('input', { type: 'text', attr: { placeholder: '件数，例如 1，2，3，5' } });
    const note = el.createEl('p');
    const add = el.createEl('button', { text: '添加到草稿', cls: 'mod-cta' });
    let next: Sku[] = [];
    const update = () => {
      try {
        next = batchSkus(names.value, qty.value, this.skus);
        note.setText(
          '新增 ' +
            next.length +
            ' 个规格 · ' +
            next.reduce((n, s) => n + s.rows.length, 0) +
            ' 档。跳过同名规格，价格留空。',
        );
        add.disabled = !next.length;
      } catch (e) {
        note.setText(String(e));
        add.disabled = true;
      }
    };
    names.oninput = qty.oninput = update;
    update();
    add.onclick = () => {
      this.skus.push(...next);
      this.refresh(next[0]);
      m.close();
    };
    m.open();
  }
  private resetPanels() {
    this.panels.clear();
    this.main.empty();
    this.refresh(this.active);
  }
  state() {
    return { id: this.active?.id, open: this.section.open, all: this.showAll };
  }
  focusField(record: object, key: string) {
    const s = this.skus.find((s) => s === record || s.rows.some((r) => r === record));
    if (!s) return;
    this.showAll = true;
    this.section.open = true;
    this.active = s;
    this.resetPanels();
    const panel = this.panels.get(s)!;
    const target =
      s === record ? panel : panel.querySelectorAll('tbody tr')[s.rows.findIndex((r) => r === record)];
    const el = target?.querySelector<HTMLInputElement>('[data-field="' + key + '"]');
    const box = el?.closest('details');
    if (box) box.open = true;
    el?.focus();
  }
  private showAll = false;
  private async saveLayout() {
    if (
      this.repo &&
      !(await this.repo.saveLayout(
        'tier',
        clone(this.config.layouts.tier!),
        this.config.compact,
        this.config.layouts.simple ? clone(this.config.layouts.simple) : undefined,
      ))
    )
      new Notice('价格档布局保存失败');
  }
  validate(): boolean {
    for (const [sku, panel] of this.panels) {
      if (panel.querySelector('input:invalid,textarea:invalid')) {
        this.select(sku);
        return this.check(panel);
      }
    }
    return true;
  }

  private check(parent: HTMLElement) {
    const invalid = parent.querySelector<HTMLInputElement>('input:invalid,textarea:invalid');
    if (!invalid) return true;
    this.section.open = true;
    const group = invalid.closest('details');
    if (group) group.open = true;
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
    this.section.hidden = !selected;
    this.count.setText('规格与价格档 · ' + this.skus.length + ' 个 SKU');
    for (const sku of this.skus) {
      const button = this.nav.createEl('button');
      button.onclick = () => this.select(sku);
      button.onkeydown = (event) => {
        const offset = ['ArrowRight', 'ArrowDown'].includes(event.key)
          ? 1
          : ['ArrowLeft', 'ArrowUp'].includes(event.key)
            ? -1
            : 0;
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
    this.section.open = true;
    const button = this.links.get(sku)!;
    button.setAttribute('aria-current', 'true');
    if (
      this.panels.size &&
      (this.nav.scrollWidth > this.nav.clientWidth || this.nav.scrollHeight > this.nav.clientHeight)
    ) {
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!this.panels.has(sku)) this.render(sku);
    this.panels.get(sku)!.hidden = false;
  }

  private fillOtherSkus(source: Sku) {
    if (!this.validate()) return;
    const additions = new Map<Sku, number[]>();
    let total = 0;
    for (const target of this.skus) {
      if (target === source) continue;
      const missing = missingQuantities(source, target);
      if (missing.length) additions.set(target, missing);
      total += missing.length;
      if (total > 2000) return void new Notice('一次最多补齐 2000 档');
    }
    if (!total) return void new Notice('其他 SKU 已包含这些件数和档数');
    if (
      !confirm(
        '为 ' +
          additions.size +
          ' 个 SKU 补齐 ' +
          total +
          ' 档？仅按件数和重复次数追加，价格和其他字段留空，已有档位保留。保存产品后生效。',
      )
    )
      return;
    for (const [target, quantities] of additions) {
      for (const qty of quantities) target.rows.push({ ...emptyRow(), qty });
      this.panels.get(target)?.remove();
      this.panels.delete(target);
      this.label(target);
    }
  }

  private render(sku: Sku) {
    const panel = this.main.createEl('div');
    this.panels.set(sku, panel);
    const bar = panel.createEl('div', { cls: 'pl-sku-bar' });
    bar.createEl('strong', { text: '规格资料' });
    bar.createEl('button', { text: '复制 SKU', attr: { title: '连同编码、条形码和所有价格档复制' } }).onclick =
      () => {
        if (this.check(panel)) this.insert(copySku(sku), this.skus.indexOf(sku) + 1);
      };
    bar.createEl('button', { text: '仅复制件数', attr: { title: '新增空白 SKU，仅保留件数和档数' } }).onclick =
      () => {
        if (this.check(panel)) this.insert(copyQuantities(sku), this.skus.indexOf(sku) + 1);
      };
    bar.createEl('button', { cls: 'pl-btn-danger', text: '删除 SKU' }).onclick = () => {
      const modal = new Modal(this.app);
      modal.titleEl.setText('删除 SKU 和全部价格档？');
      modal.contentEl.createEl('p', {
        text:
          '将移除「' +
          (sku.spec || 'SKU ' + (this.skus.indexOf(sku) + 1)) +
          '」及其 ' +
          sku.rows.length +
          ' 个价格档。保存产品后生效。',
      });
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
    if (this.manage) fieldActions(panel, 'sku', this.manage);
    for (const g of grouped(visibleFields('sku', this.fields), this.template)) {
      const section = g.name ? panel.createEl('details') : panel;
      if (section instanceof HTMLDetailsElement) {
        section.open = true;
        section.createEl('summary', { text: g.name });
      }
      const info = section.createEl('div', { cls: 'pl-spec-grid' });
      for (const f of g.items) this.input(info, sku, f, () => this.label(sku));
    }
    const tools = panel.createEl('div', { cls: 'pl-sku-bar' });
    if (this.manage) {
      button(panel, '＋ 添加规格字段', () => this.manage!('sku', 'add'), 'pl-field-more').after(tools);
      fieldActions(tools, 'row', this.manage);
    } else tools.createEl('strong', { text: '价格档' });
    tools.createEl('button', { text: '补齐其他 SKU 件数' }).onclick = () => this.fillOtherSkus(sku);
    tools.createEl('button', { text: this.config.compact ? '完整模式' : '简洁模式' }).onclick = () => {
      if (!this.validate()) return;
      this.showAll = false;
      this.config.compact = !this.config.compact;
      void this.saveLayout();
      this.resetPanels();
    };
    const add = tools.createEl('button', { text: '+ 新增档位' });
    const tips = panel.createEl('div', { cls: 'pl-tier-tips', attr: { 'aria-live': 'polite' } });
    const scroll = panel.createEl('div', {
      cls: 'pl-tier-scroll',
      attr: { tabindex: '0', 'aria-label': '手填价格档' },
    });
    const table = scroll.createEl('table', { cls: 'pl-tiers' });
    const header = table.createEl('thead').createEl('tr');
    const layout = this.config.layouts.tier!;
    const all = visibleFields('row', this.fields);
    const common = simpleLayout(this.fields, this.config);
    const full = this.showAll ? all : ordered(all, layout);
    const columns = (!this.showAll && this.config.compact ? ordered(full, common) : full).sort(
      (a, b) => Number(b.key === 'qty') - Number(a.key === 'qty'),
    );
    const groups = grouped(columns, this.template).filter((g) => g.name && g.items.some((f) => f.key !== 'qty'));
    const collapse = new Set<string>();
    for (const g of groups) {
      const toggle = tools.createEl('button', { text: g.name });
      toggle.setAttribute('aria-pressed', 'true');
      toggle.onclick = () => {
        if (!this.check(panel)) return;
        if (collapse.has(g.name)) collapse.delete(g.name);
        else collapse.add(g.name);
        toggle.setAttribute('aria-pressed', String(!collapse.has(g.name)));
        update();
      };
    }
    let arrange: (() => void) | undefined;
    for (const f of columns) {
      const heading = header.createEl('th', {
        text: f.label + (this.template.rules[f.key]?.required ? ' *' : '') + (unit(f) ? ' (' + unit(f) + ')' : ''),
        attr: { scope: 'col' },
      });
      if (this.manage) holdField(heading, () => this.manage!('row', f.key));
    }
    const actionsHeader = header.createEl('th', { text: '操作', attr: { scope: 'col' } });
    if (this.manage)
      button(actionsHeader, '＋', () => this.manage!('row', 'add')).setAttribute('aria-label', '添加价格档字段');
    const body = table.createEl('tbody');

    const update = () => {
      for (const row of Array.from(table.rows))
        columns.forEach(
          (f, i) =>
            (row.cells[i].hidden = f.key !== 'qty' && collapse.has(this.template.rules[f.key]?.group ?? '')),
        );
      arrange?.();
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
      actions.createEl('button', {
        text: '删除',
        cls: 'pl-btn-danger',
        attr: { 'aria-label': '删除此价格档' },
      }).onclick = () => {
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
    add.onclick = () => {
      const row = emptyRow();
      applyDefaults(row, all, this.template);
      insertRow(row, sku.rows.length);
    };
    arrange = bindColumns(table, [...columns.map((f) => f.key), ''], layout, () => {
      if (!this.validate()) return;
      if (!this.showAll && this.config.compact && common.order)
        this.config.layouts.simple = { ...common, order: layout.order };
      void this.saveLayout();
      this.resetPanels();
    });
    update();
  }

  private input(parent: HTMLElement, record: PriceRow | Sku, f: SkuField, change: () => void) {
    const label = parent.createEl(f.format ? 'div' : 'label', { cls: 'pl-field-body' });
    const title = label.createEl('span', { text: f.label });
    if (this.manage) holdField(title, () => this.manage!(f.scope, f.key));
    const input =
      f.wide || f.format === 'images'
        ? label.createEl('textarea', { attr: { 'aria-label': f.label, 'data-field': f.key } })
        : label.createEl('input', { type: 'text', attr: { 'aria-label': f.label, 'data-field': f.key } });
    const rule = this.template.rules[f.key];
    const format = () => {
      const v = valueOf(record, f);
      if (f.format === 'number' || f.format === 'percent') return formatted(f, v);
      return typeof v === 'number' && rule?.digits != null
        ? v.toFixed(rule.digits) + unit(f)
        : displayValue(record, f);
    };
    input.value = format();
    attributeInput(label, input, f, false, this.optionAdded);
    fieldMedia(this.app, label, input, f, this.upload);
    if (f.conditions || f.optionColors) input.style.color = fieldColor(f, valueOf(record, f)) ?? '';
    input.onfocus = () => {
      if ((rule?.digits != null || f.format === 'number' || f.format === 'percent') && input.validity.valid)
        input.value = displayValue(record, f);
    };
    if (rule?.help) input.title = rule.help;
    if (rule?.unit) label.createEl('small', { text: rule.unit });
    if (rule?.required) label.firstElementChild?.append(' *');
    if (rule?.required) input.setAttribute('aria-required', 'true');
    input.placeholder = f.kind === 'discount' ? '如 8折' : f.kind === 'percent' ? '如 5%' : unit(f) || '—';
    if (rule?.hint) input.placeholder = rule.hint;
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
      if (input.validity.valid) input.value = format();
      else new Notice(f.label + ' · ' + input.validationMessage);
    };
    if (input.tagName === 'TEXTAREA') return;
    input.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.isComposing) return;
      const tr = input.closest('tr');
      const target = e.shiftKey ? tr?.previousElementSibling : tr?.nextElementSibling;
      target?.querySelector<HTMLInputElement>('[data-field="' + f.key + '"]')?.select();
    };
  }
}
