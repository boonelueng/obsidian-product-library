import { App, Menu, setIcon } from 'obsidian';
import { type Setup, type Layout, templateFor, selected } from '../domain/config';
import { FACES, type Product, type ViewMode, type SkuField } from '../types';
import { normalizeFaceImages, copyProduct, missingFields } from '../domain/product';
import { isCustom } from '../domain/fields';
import { filterFields } from '../domain/filter';
import { priceWarning, entryValue } from '../domain/sku';
import { resolveSrc } from './media';

function limitItems(parent: HTMLElement, items: HTMLElement[], max = 0) {
  if (!max || items.length <= max) return;
  const button = parent.createEl('button', { cls: 'pl-more-items' });
  const toggle = (open: boolean) => {
    items.slice(max).forEach((e) => (e.hidden = !open));
    button.setText(open ? '收起' : '+' + (items.length - max));
    button.setAttribute('aria-expanded', String(open));
    button.onclick = (e) => {
      e.stopPropagation();
      toggle(!open);
    };
  };
  toggle(false);
}

function prices(parent: HTMLElement, p: Product, fields: SkuField[], l: Layout) {
  const mode = l.price ?? 'both';
  if (!p.skus.length || mode === 'none') return;
  const source = fields.find((f) => f.key === (l.source ?? 'tmallPrice'));
  const has = (key: string) => fields.some((f) => f.key === key);
  const data = p.skus.map((s) => s.rows.map((r) => (source ? entryValue(r, source) : null)));
  const valid = (v: unknown): v is number => typeof v === 'number' && (source?.key !== 'tmallPrice' || v > 0);
  const values = data.flat().filter(valid);
  const box = parent.createEl('div', { cls: 'pl-price pl-price-sku-list' });
  if (source && ['both', 'min', 'range'].includes(mode)) {
    const main = box.createEl('div', { cls: 'pl-price-main', attr: { title: source.label } });
    if (values.length) {
      const min = Math.min(...values),
        max = Math.max(...values);
      main.createEl('span', { cls: 'pl-price-value', text: '¥' + min });
      if (max > min && mode !== 'min') main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + max });
    } else main.createEl('span', { text: '暂无售价' });
  }
  if (['min', 'range'].includes(mode)) {
    if (l.warnings !== false) {
      const alerts = [
        ...new Set(p.skus.flatMap((s) => s.rows.map((r) => priceWarning(r, fields))).filter(Boolean)),
      ];
      if (alerts.length) box.createEl('span', { cls: 'pl-alert', text: alerts.join(' / ') });
    }
    return;
  }
  const list = box.createEl('div', { cls: 'pl-sku-prices' });
  const items = p.skus.map((s, i) => {
    const val = data[i].filter(valid);
    const row = list.createEl('div', { cls: 'pl-sku-price-row' });
    const label = row.createEl('span', { cls: 'pl-sku-price-label' });
    const parts = [
      s.spec,
      l.code !== false && has('code') && s.code,
      l.barcode && has('barcode') && s.barcode,
    ].filter(Boolean);
    label.createEl('span', { cls: 'pl-sku-price-name', text: parts.join(' · ') || 'SKU ' + (i + 1) });
    const alerts = [...new Set(s.rows.map((r) => priceWarning(r, fields)).filter(Boolean))];
    if (alerts.length && l.warnings !== false)
      label.createEl('span', { cls: 'pl-alert', text: alerts.join(' / ') });
    if (source) {
      const text =
        mode === 'all'
          ? data[i]
              .map((v, j) => (l.quantity !== false ? s.rows[j].qty + '件 ' : '') + (v == null ? '—' : '¥' + v))
              .join(' / ')
          : val.length
            ? (l.quantity ? s.rows[data[i].indexOf(Math.min(...val))].qty + '件 ' : '') +
              '¥' +
              Math.min(...val) +
              (Math.max(...val) > Math.min(...val) ? ' 起' : '')
            : '暂无售价';
      row.createEl('span', { cls: 'pl-sku-price-val', text });
    }
    return row;
  });
  limitItems(list, items, l.skuLimit);
}

export function renderCard(
  root: HTMLElement,
  app: App,
  product: Product,
  settings: Setup,
  mode: ViewMode,
  handlers?: { edit(p: Product): void; detail(p: Product): void; remove(p: Product): void },
) {
  const t = templateFor(settings.config, product),
    l = settings.config.layouts[mode] ?? {};
  const fields = selected(settings.fields, t, l);
  const sku = selected(settings.skuFields, t);
  const card = root.createEl('div', { cls: 'pl-card', attr: { 'data-id': product.id } });
  const media = card.createEl('div', { cls: 'pl-card-media' });
  const gallery =
    l.image === false
      ? []
      : FACES.flatMap((f) => normalizeFaceImages(product.images[f.key]).map((src) => ({ src, label: f.label })));
  if (gallery.length) {
    const img = media.createEl('img', { attr: { loading: 'lazy', draggable: 'false' } });
    const total = gallery.length;
    let idx = 0;
    const info = media.createEl('span', { cls: 'pl-gallery-info' });
    const show = (): void => {
      const it = gallery[idx];
      img.alt = product.name + ' · ' + it.label;
      img.src = resolveSrc(app, it.src);
      info.setText(`${it.label} ${idx + 1}/${total}`);
    };
    const prev = media.createEl('button', {
      cls: 'pl-media-nav pl-media-prev',
      text: '‹',
      attr: { title: '上一张（手动切换）', 'aria-label': '上一张' },
    });
    const next = media.createEl('button', {
      cls: 'pl-media-nav pl-media-next',
      text: '›',
      attr: { title: '下一张（手动切换）', 'aria-label': '下一张' },
    });
    prev.addEventListener('click', (e) => {
      e.stopPropagation();
      idx = (idx - 1 + total) % total;
      show();
    });
    next.addEventListener('click', (e) => {
      e.stopPropagation();
      idx = (idx + 1) % total;
      show();
    });
    if (total <= 1) {
      prev.style.display = 'none';
      next.style.display = 'none';
      info.style.display = 'none';
    }
    show();
  } else {
    const ph = media.createEl('div', { cls: 'pl-card-ph', attr: { title: '暂无图片' } });
    setIcon(ph.createEl('span'), 'package');
  }

  const skuCount = product.skus.length;
  const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
  card.dataset.density = l.density ?? 'normal';
  if (l.count !== false && !skuCount && !gallery.length)
    media.createEl('span', { cls: 'pl-badge', text: '暂无 SKU' });
  if (l.count !== false && skuCount)
    media.createEl('span', { cls: 'pl-badge', text: skuCount + ' SKU · ' + rowCount + ' 档' });
  if (product.video) media.createEl('span', { cls: 'pl-badge pl-badge-video', text: '▶ 视频' });

  const body = card.createEl('div', { cls: 'pl-card-body' });
  const heading = body.createEl('div', { cls: 'pl-card-heading' });
  const name = product.name || '未命名产品';
  heading.createEl('button', { cls: 'pl-card-name', text: name });
  const tools = heading.createEl('div', {
    cls: 'pl-card-tools',
    attr: { role: 'group', 'aria-label': name + '的操作' },
  });
  const actions = [
    { label: '编辑', icon: 'pencil', run: () => handlers?.edit(product) },
    {
      label: '复制',
      icon: 'copy',
      title: '复制产品，保留 SKU 编码和条形码',
      run: () => handlers?.edit(copyProduct(product)),
    },
    { label: '删除', icon: 'trash-2', run: () => void handlers?.remove(product), danger: true },
  ];
  for (const { label, icon, title, run, danger } of actions) {
    const button = tools.createEl('button', {
      cls: danger ? 'pl-tools-btn pl-tools-del' : 'pl-tools-btn',
      attr: { title: title ?? label + '产品', 'aria-label': label + '「' + name + '」' },
    });
    setIcon(button.createEl('span'), icon);
    button.onclick = (event) => {
      event.stopPropagation();
      run();
    };
  }

  const meta = body.createEl('div', { cls: 'pl-card-meta' });
  for (const { key, label } of l.tags === false ? [] : l.hidden ? fields : filterFields(fields)) {
    const value = product[key];
    if (value)
      meta.createEl('span', {
        cls: 'pl-meta-chip' + (key === 'status' ? ' is-status' : ''),
        text: isCustom(key) ? label + ' · ' + value : value,
        attr: { title: label },
      });
  }

  limitItems(meta, Array.from(meta.children) as HTMLElement[], l.limit);
  const missing = missingFields(product, fields, sku);
  if (missing.length)
    body.createEl('div', {
      cls: 'pl-hint pl-missing' + (l.missing ? ' pl-always' : ''),
      text: '请核对：' + missing.join('、'),
    });
  prices(body, product, sku, l);
  if (!handlers) {
    card.inert = true;
    return card;
  }

  card.addEventListener('click', () => handlers?.detail(product));
  card.addEventListener('contextmenu', (e) => {
    const menu = new Menu();
    menu.addItem((item) =>
      item
        .setTitle('查看详情')
        .setIcon('info')
        .onClick(() => handlers?.detail(product)),
    );
    for (const { label, icon, run } of actions) {
      menu.addItem((item) =>
        item
          .setTitle(label + '产品')
          .setIcon(icon)
          .onClick(run),
      );
    }
    menu.showAtMouseEvent(e);
  });
  return card;
}
