import { App, Modal } from 'obsidian';
import { ENUMS, FACES } from '../types';
import type { Product } from '../types';
import { normalizeCurrentProduct } from '../domain/product';
import { calcRow, fmt } from '../domain/pricing';
import { resolveSrc } from './media';

export class ProductDetailModal extends Modal {
  private product: Product;
  private onEdit?: (p: Product) => void;

  constructor(app: App, product: Product, onEdit?: (p: Product) => void) {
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
    const editBtn = top.createEl('button', { cls: 'pl-btn pl-btn-primary', text: '✎ 编辑此产品' });
    editBtn.addEventListener('click', () => {
      this.close();
      if (this.onEdit) this.onEdit(normalizeCurrentProduct(p));
    });

    this.section('概览', (body) => {
      const meta = body.createEl('div', { cls: 'pl-detail-meta' });
      [p.status]
        .concat([p.priority, p.category, p.brand, p.form, p.unit, p.audience, p.usage])
        .filter(Boolean)
        .forEach((v, i) => {
          meta.createEl('span', {
            cls: 'pl-meta-chip' + (i === 0 ? ' is-status' : ''),
            text: v,
          });
        });
    });

    this.section('功效使用说明', (body) => {
      const box = body.createEl('div', { cls: 'pl-detail-text' });
      box.setText(p.description || '（未填写）');
    });

    this.section('产品属性', (body) => {
      const rows: Array<[string, string]> = [
        ['状态', p.status],
        ['优先级', p.priority],
        ['品类', p.category],
        ['品牌', p.brand],
        ['有效期(天)', p.shelfLife],
        ['剂型', p.form],
        ['计量单位', p.unit],
        ['人群', p.audience],
        ['服用方式', p.usage],
        ['适用症状', p.symptom],
        ['功效', p.effect],
        ['成分(中文)', p.ingredient],
        ['用法用量', p.dosage],
      ].filter((r) => r[1]) as Array<[string, string]>;
      if (!rows.length) {
        body.createEl('div', { cls: 'pl-detail-label', text: '（未填写产品属性）' });
        return;
      }
      const table = body.createEl('table', { cls: 'pl-detail-table' });
      rows.forEach(([k, v]) => {
        const tr = table.createEl('tr');
        tr.createEl('td', { cls: 'pl-detail-key', text: k });
        tr.createEl('td', { cls: 'pl-detail-val', text: String(v) });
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
          const preview = cell.createEl('div', { cls: 'pl-face-preview' });
          const img = preview.createEl('img');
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

    this.section('价格汇总', (body) => {
      const prices: number[] = [];
      const profits: number[] = [];
      p.skus.forEach((s) =>
        s.rows.forEach((r) => {
          const c = calcRow(r, s);
          if (c.AD > 0) prices.push(c.AD);
          profits.push(c.AF);
        })
      );
      const box = body.createEl('div', { cls: 'pl-price' });
      const main = box.createEl('div', { cls: 'pl-price-main' });
      if (prices.length) {
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        main.createEl('span', {
          cls: 'pl-price-value',
          text: prices.length > 1 ? '¥' + fmt(min) + ' 起' : '¥' + fmt(min),
        });
        if (max > min) main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + fmt(max) });
      } else {
        main.createEl('span', { cls: 'pl-price-empty', text: '暂无售价' });
      }
      const sub = box.createEl('div', { cls: 'pl-price-sub' });
      if (profits.length) {
        const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
        sub.createEl('span', {
          cls: 'pl-profit ' + (avg >= 0 ? 'pl-profit-pos' : 'pl-profit-neg'),
          text: '平均利润 ' + (avg >= 0 ? '+' : '') + fmt(avg),
        });
      }
      const rowCount = p.skus.reduce((n, s) => n + s.rows.length, 0);
      sub.createEl('span', { cls: 'pl-price-count', text: p.skus.length + ' SKU · ' + rowCount + ' 档' });
    });

    this.section('SKU 明细（' + p.skus.length + '）', (body) => {
      if (!p.skus.length) {
        body.createEl('span', { cls: 'pl-ph', text: '暂无 SKU' });
        return;
      }
      p.skus.forEach((s, si) => {
        const sku = body.createEl('div', { cls: 'pl-detail-sku' });
        const head = sku.createEl('div', { cls: 'pl-sku-head' });
        head.createEl('span', {
          cls: 'pl-sku-title',
          text: `SKU ${si + 1}${s.spec ? ' · ' + s.spec : ''}${s.code ? ' · ' + s.code : ''}`,
        });
        const info = sku.createEl('div', { cls: 'pl-detail-sku-info' });
        ([
          ['规格', s.spec],
          ['编码', s.code],
          ['条形码', s.barcode],
          ['供货价', s.supplyPrice != null ? fmt(s.supplyPrice) : ''],
        ] as Array<[string, string]>)
          .filter((r) => r[1])
          .forEach(([k, v]) => {
            info.createEl('span', { cls: 'pl-meta-chip', text: `${k}: ${v}` });
          });

        const table = sku.createEl('table', { cls: 'pl-detail-table pl-detail-price-table' });
        const thead = table.createEl('thead');
        const htr = thead.createEl('tr');
        [
          '件数', '红线价', '优惠券', '折扣', '天猫售价', '红线均价', '单品宝标价',
          '成本', '天猫均价', '利润', '利润含提成推广费', '推广成本', '折后价',
          '折让额', '最终差额',
        ].forEach((h) => htr.createEl('th', { text: h }));
        const tbody = table.createEl('tbody');
        s.rows.forEach((r) => {
          const c = calcRow(r, s);
          const tr = tbody.createEl('tr');
          [
            c.Y, c.T, c.Z, c.AA, c.AD, fmt(c.U), fmt(c.AB), fmt(c.AC), fmt(c.AE),
            fmt(c.AF), fmt(c.AG), fmt(c.AH), c.AK, fmt(c.AL), fmt(c.AM),
          ].forEach((v) => tr.createEl('td', { text: String(v) }));
        });
      });
    });
  }

  private section(title: string, build: (body: HTMLElement) => void): void {
    const sec = this.contentEl.createEl('div', { cls: 'pl-section' });
    sec.createEl('div', { cls: 'pl-section-title', text: title });
    const body = sec.createEl('div', { cls: 'pl-section-body' });
    build(body);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

void ENUMS;
