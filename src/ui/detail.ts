import { unit } from '../domain/sku';
import { fresh, simpleLayout, type Template } from '../domain/config';
import { fieldColor, formatted } from '../domain/fields';
import { fieldLink, thumbnail } from './field-media';
import { valueOf, type Field } from '../domain/config';
import { App, Modal, setIcon } from 'obsidian';
import { FACES, IMAGE_EXT, PRODUCT_TEXT_FIELDS, type ProductField } from '../types';
import type { Product } from '../types';
import { missingFields, normalizeCurrentProduct } from '../domain/product';
import { renderPriceSummary } from './price';
import { displayValue, priceWarning, SKU_FIELDS, visibleFields } from '../domain/sku';
import { resolveSrc } from './media';

export class ProductDetailModal extends Modal {
  private product: Product;
  private onEdit?: () => void;

  constructor(
    app: App,
    product: Product,
    onEdit?: () => void,
    private fields: ProductField[] = PRODUCT_TEXT_FIELDS,
    private skuFields = SKU_FIELDS,
    private config = fresh(),
    private template?: Template,
    private exportCsv?: () => void,
  ) {
    super(app);
    this.product = normalizeCurrentProduct(product);
    this.onEdit = onEdit;
  }

  onOpen(): void {
    const { contentEl } = this;
    const p = this.product;
    this.titleEl.setText(p.name || '未命名产品');
    contentEl.addClass('pl-detail');

    const top = contentEl.createEl('div', { cls: 'pl-detail-actions' });
    top.createEl('span', {
      text: p.skus.length + ' SKU · ' + p.skus.reduce((n, sku) => n + sku.rows.length, 0) + ' 个价格档',
    });
    if (this.exportCsv) top.createEl('button', { cls: 'pl-btn', text: '导出 CSV' }).onclick = this.exportCsv;
    const editBtn = top.createEl('button', { cls: 'pl-btn pl-btn-primary' });
    setIcon(editBtn.createEl('span'), 'pencil');
    editBtn.createEl('span', { text: '编辑产品' });
    editBtn.addEventListener('click', () => {
      this.close();
      this.onEdit?.();
    });

    this.section('概览', (body) => {
      const missing = missingFields(p, this.fields, this.skuFields);
      if (missing.length) body.createEl('div', { cls: 'pl-hint', text: '建议补充或核对：' + missing.join('、') });
      const meta = body.createEl('div', { cls: 'pl-detail-meta' });
      for (const { key } of this.fields) {
        if (
          ['status', 'priority', 'category', 'brand', 'form', 'unit', 'audience', 'usage'].includes(key) &&
          p[key]
        ) {
          meta.createEl('span', { cls: 'pl-meta-chip' + (key === 'status' ? ' is-status' : ''), text: p[key] });
        }
      }
    });

    this.section('功效使用说明', (body) => {
      const box = body.createEl('div', { cls: 'pl-detail-text' });
      box.setText(p.description || '（未填写）');
    });

    if (this.fields.length)
      this.section('产品属性', (body) => {
        const rows = this.fields.filter((f) => p[f.key]);
        if (!rows.length) {
          body.createEl('div', { cls: 'pl-detail-label', text: '（未填写产品属性）' });
          return;
        }
        const table = body.createEl('table', { cls: 'pl-detail-table' });
        let group = '';
        rows.forEach((field) => {
          const { key, label } = field;
          const next = this.template?.rules[key]?.group ?? '';
          if (next !== group) {
            table.createEl('tr').createEl('th', { text: next || '未分组', attr: { colspan: '2' } });
            group = next;
          }
          const tr = table.createEl('tr');
          tr.createEl('td', { cls: 'pl-detail-key', text: label });
          this.renderValue(tr.createEl('td', { cls: 'pl-detail-val' }), p, field);
        });
      });

    this.section('图片与视频', (body) => {
      const faceItems: Array<{ label: string; src: string }> = [];
      FACES.forEach((f) => {
        const arr = p.images[f.key] || [];
        arr.forEach((src, i) => {
          faceItems.push({
            label: arr.length > 1 ? `${f.label} ${i + 1}/${arr.length}` : f.label,
            src,
          });
        });
      });
      if (faceItems.length) {
        const grid = body.createEl('div', { cls: 'pl-face-grid' });
        faceItems.forEach((it) => {
          const cell = grid.createEl('div', { cls: 'pl-face-cell' });
          cell.createEl('div', { cls: 'pl-face-title', text: it.label });
          const preview = cell.createEl('button', {
            cls: 'pl-face-preview',
            attr: { 'aria-label': '放大' + it.label },
          });
          preview.onclick = () => {
            const viewer = new Modal(this.app);
            viewer.titleEl.setText(p.name + ' · ' + it.label);
            viewer.modalEl.addClass('pl-image-viewer');
            viewer.contentEl.createEl('img', { attr: { src: img.src, alt: it.label } });
            viewer.open();
          };
          const img = preview.createEl('img', { attr: { alt: it.label, loading: 'lazy' } });
          img.src = resolveSrc(this.app, it.src);
        });
      } else {
        body.createEl('span', { cls: 'pl-ph', text: '暂无图片' });
      }
      if (p.video) {
        const video = body.createEl('video', {
          cls: 'pl-detail-video',
          attr: { controls: 'controls', playsinline: 'playsinline' },
        });
        video.src = resolveSrc(this.app, p.video);
      }
    });

    this.section(
      '价格汇总',
      (body) =>
        this.skuFields.some((f) => f.key === 'tmallPrice') &&
        renderPriceSummary(body.createEl('div', { cls: 'pl-price' }), p.skus, 'detail', this.skuFields),
    );

    this.section('SKU 明细（' + p.skus.length + '）', (body) => {
      if (!p.skus.length) {
        body.createEl('span', { cls: 'pl-ph', text: '暂无 SKU' });
        return;
      }
      const nav = body.createEl('div', { cls: 'pl-flex' });
      const panels: HTMLElement[] = [];
      const tabs: HTMLButtonElement[] = [];
      const select = (i: number) => {
        panels.forEach((panel, j) => (panel.hidden = i >= 0 && i !== j));
        tabs.forEach((btn, j) =>
          btn.setAttribute('aria-pressed', String(i < 0 ? j === tabs.length - 1 : j === i)),
        );
      };
      p.skus.forEach((s, si) => {
        const tab = nav.createEl('button', { text: s.spec || 'SKU ' + (si + 1) });
        tabs.push(tab);
        tab.onclick = () => select(si);
        const sku = body.createEl('div', { cls: 'pl-detail-sku' });
        panels.push(sku);
        const head = sku.createEl('div', { cls: 'pl-sku-head' });
        head.createEl('span', { cls: 'pl-sku-title', text: 'SKU ' + (si + 1) + (s.spec ? ' · ' + s.spec : '') });
        const info = sku.createEl('div', { cls: 'pl-detail-sku-info' });
        for (const field of visibleFields('sku', this.skuFields)) {
          const value = this.format(s, field);
          if (value) {
            const chip = info.createEl('span', { cls: 'pl-meta-chip', text: field.label + ' ' });
            this.renderValue(chip.createEl('span'), s, field);
          }
        }
        const columns = visibleFields('row', this.skuFields);
        const simple = simpleLayout(this.skuFields, this.config);
        const more = sku.createEl('button', { text: '展开全部字段' });
        const wrap = sku.createEl('div', { cls: 'pl-tier-scroll', attr: { tabindex: '0' } });
        const table = wrap.createEl('table', { cls: 'pl-detail-table pl-detail-price-table' });
        const header = table.createEl('thead').createEl('tr');
        for (const f of columns) header.createEl('th', { text: f.label });
        header.createEl('th', { text: '预警' });
        const tbody = table.createEl('tbody');
        for (const row of s.rows) {
          const tr = tbody.createEl('tr');
          for (const f of columns) this.renderValue(tr.createEl('td'), row, f);
          tr.createEl('td', { text: priceWarning(row, this.skuFields) });
        }
        let full = false;
        const update = () => {
          for (const row of Array.from(table.rows))
            columns.forEach(
              (f, i) => (row.cells[i].hidden = !full && f.key !== 'qty' && !!simple.hidden?.includes(f.key)),
            );
          more.setText(full ? '只看常用字段' : '展开全部字段');
        };
        more.onclick = () => {
          full = !full;
          update();
        };
        update();
      });
      const all = nav.createEl('button', { text: '全部展开' });
      tabs.push(all);
      all.onclick = () => select(-1);
      select(0);
    });
  }

  private renderValue(el: HTMLElement, record: Product | Parameters<typeof displayValue>[0], field: Field) {
    const val = valueOf(record, field);
    el.setText(
      ('scope' in field && !field.format
        ? this.format(record as Parameters<typeof displayValue>[0], field)
        : formatted(field, val)) || '—',
    );
    el.style.color = fieldColor(field, val) ?? '';
    if (!val) return;
    if (field.format === 'url') fieldLink(el, String(val), field.linkLabel ?? '');
    if (field.format === 'images' || field.format === 'image')
      for (const path of String(val).split('\n')) thumbnail(this.app, el, path, field.label);
  }
  private format(record: Parameters<typeof displayValue>[0], f: Parameters<typeof displayValue>[1]) {
    const value = displayValue(record, f);
    const r = this.template?.rules[f.key];
    if (!value || !r || f.kind === 'text') return value;
    const result = r.digits == null ? value : parseFloat(value).toFixed(r.digits) + unit(f);
    return result + (r.unit ?? '');
  }
  private section<T>(title: string, build: (body: HTMLElement) => T): T {
    const sec = this.contentEl.createEl('div', { cls: 'pl-section' });
    sec.createEl('div', { cls: 'pl-section-title', text: title });
    const body = sec.createEl('div', { cls: 'pl-section-body' });
    return build(body);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
