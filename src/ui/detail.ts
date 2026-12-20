import { App, Modal, setIcon } from 'obsidian';
import { FACES, PRODUCT_TEXT_FIELDS, type ProductField } from '../types';
import type { Product } from '../types';
import { missingFields, normalizeCurrentProduct } from '../domain/product';
import { renderPriceSummary } from './price';
import { displayValue, priceWarning, SKU_FIELDS, visibleFields } from '../domain/sku';
import { resolveSrc } from './media';

export class ProductDetailModal extends Modal {
  private product: Product;
  private onEdit?: () => void;

  constructor(app: App, product: Product, onEdit?: () => void, private fields: ProductField[] = PRODUCT_TEXT_FIELDS, private skuFields = SKU_FIELDS) {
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
    top.createEl('span', { text: p.skus.length + ' SKU · ' + p.skus.reduce((n, sku) => n + sku.rows.length, 0) + ' 个价格档' });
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
        if (['status', 'priority', 'category', 'brand', 'form', 'unit', 'audience', 'usage'].includes(key) && p[key]) {
          meta.createEl('span', { cls: 'pl-meta-chip' + (key === 'status' ? ' is-status' : ''), text: p[key] });
        }
      }
    });

    this.section('功效使用说明', (body) => {
      const box = body.createEl('div', { cls: 'pl-detail-text' });
      box.setText(p.description || '（未填写）');
    });

    if (this.fields.length) this.section('产品属性', (body) => {
      const rows = this.fields.filter(f => p[f.key]);
      if (!rows.length) {
        body.createEl('div', { cls: 'pl-detail-label', text: '（未填写产品属性）' });
        return;
      }
      const table = body.createEl('table', { cls: 'pl-detail-table' });
      rows.forEach(({ key, label }) => {
        const tr = table.createEl('tr');
        tr.createEl('td', { cls: 'pl-detail-key', text: label });
        tr.createEl('td', { cls: 'pl-detail-val', text: p[key] });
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
            cls: 'pl-face-preview', attr: { 'aria-label': '放大' + it.label },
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

    this.section('价格汇总', (body) =>
      renderPriceSummary(body.createEl('div', { cls: 'pl-price' }), p.skus, 'detail', this.skuFields)
    );

    this.section('SKU 明细（' + p.skus.length + '）', (body) => {
      if (!p.skus.length) {
        body.createEl('span', { cls: 'pl-ph', text: '暂无 SKU' });
        return;
      }
      p.skus.forEach((s, si) => {
        const sku = body.createEl('div', { cls: 'pl-detail-sku' });
        const head = sku.createEl('div', { cls: 'pl-sku-head' });
        head.createEl('span', { cls: 'pl-sku-title', text: 'SKU ' + (si + 1) + (s.spec ? ' · ' + s.spec : '') });
        const info = sku.createEl('div', { cls: 'pl-detail-sku-info' });
        for (const field of visibleFields('sku', this.skuFields)) {
          const value = displayValue(s, field);
          if (value) info.createEl('span', { cls: 'pl-meta-chip', text: field.label + ' ' + value });
        }
        const columns = visibleFields('row', this.skuFields);
        const wrap = sku.createEl('div', { cls: 'pl-tier-scroll', attr: { tabindex: '0' } });
        const table = wrap.createEl('table', { cls: 'pl-detail-table pl-detail-price-table' });
        const header = table.createEl('thead').createEl('tr');
        for (const f of columns) header.createEl('th', { text: f.label });
        header.createEl('th', { text: '预警' });
        const tbody = table.createEl('tbody');
        for (const row of s.rows) {
          const tr = tbody.createEl('tr');
          for (const f of columns) tr.createEl('td', { text: displayValue(row, f) || '—' });
          tr.createEl('td', { text: priceWarning(row, this.skuFields) });
        }
      });
    });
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
