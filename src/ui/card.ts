import { App, Menu, setIcon } from 'obsidian';
import { type Setup, type Layout, templateFor, selected } from '../domain/config';
import { FACES, type Product, type ViewMode, type SkuField } from '../types';
import { normalizeFaceImages, copyProduct, missingFields } from '../domain/product';
import { isCustom, formatted, fieldColor } from '../domain/fields';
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

import { renderPrices } from './card-price';
import { tint, type CardActions } from './price-panel';
import { galleryModal, gestures } from './gallery';
export function renderCard(
  root: HTMLElement,
  app: App,
  product: Product,
  settings: Setup,
  mode: ViewMode,
  handlers?: CardActions,
) {
  const t = templateFor(settings.config, product),
    base = settings.config.layouts[mode] ?? {},
    active = handlers?.active,
    l = active ? { ...base, density: active.density ?? base.density, image: active.image ?? base.image } : base;
  const fields = selected(settings.fields, t, l);
  const sku = selected(settings.skuFields, t);
  const card = root.createEl('div', { cls: 'pl-card', attr: { 'data-id': product.id } });
  const a = l.appearance ?? {},
    prefs = settings.config.pricing ?? {};
  const size = (name: string, n?: number) => {
    if (n) card.style.setProperty('--pl-' + name, n + 'px');
  };
  size('title', a.titleSize);
  size('spec', a.skuSize);
  size('money', a.priceSize);
  size('aux', a.subSize);
  if (a.radius != null) card.style.borderRadius = a.radius + 'px';
  if (a.shadow === false) card.classList.add('pl-flat');
  if (a.motion === false) card.classList.add('pl-static');
  if (a.bold === false) card.style.setProperty('--pl-weight', '400');
  const media = card.createEl('div', { cls: 'pl-card-media' });
  const gallery =
    l.image === false
      ? []
      : FACES.flatMap((f) => normalizeFaceImages(product.images[f.key]).map((src) => ({ src, label: f.label })));
  if (gallery.length) {
    const img = media.createEl('img', { attr: { loading: 'lazy', draggable: 'false' } });
    img.style.objectFit = a.fit === 'cover' ? 'cover' : 'contain';
    if (a.ratio && mode !== 'list') media.style.aspectRatio = a.ratio;
    if (a.ratio === 'auto' && mode !== 'list') img.style.height = 'auto';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    const total = gallery.length;
    let idx = 0;
    const info = media.createEl('span', { cls: 'pl-gallery-info' });
    const show = (): void => {
      const it = gallery[idx];
      img.alt = product.name + ' · ' + it.label;
      img.src = resolveSrc(app, it.src);
      info.setText(
        total <= 6 ? gallery.map((_, i) => (i === idx ? '●' : '○')).join(' ') : idx + 1 + ' / ' + total,
      );
      img.title = '放大查看 · ' + it.label;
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
    gestures(img, (dir) => {
      idx = (idx + dir + total) % total;
      show();
    });
    img.onclick = (e) => {
      e.stopPropagation();
      galleryModal(app, product.name, gallery, idx, (i) => {
        idx = i;
        show();
      });
    };
    img.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        img.click();
      }
    };
    show();
  } else {
    const ph = media.createEl('div', { cls: 'pl-card-ph', attr: { title: '暂无图片' } });
    setIcon(ph.createEl('span'), 'package');
  }

  const skuCount = product.skus.length;
  const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
  card.dataset.density = l.density ?? 'normal';
  if (l.count !== false && !skuCount) media.createEl('span', { cls: 'pl-badge', text: '暂无 SKU' });
  if (l.count !== false && skuCount)
    media.createEl('span', { cls: 'pl-badge', text: skuCount + ' SKU · ' + rowCount + ' 档' });
  if (product.video) media.createEl('span', { cls: 'pl-badge pl-badge-video', text: '▶ 视频' });

  const body = card.createEl('div', { cls: 'pl-card-body' });
  const heading = body.createEl('div', { cls: 'pl-card-heading' });
  const name = product.name || '未命名产品';
  tint(heading.createEl('button', { cls: 'pl-card-name', text: name }), prefs, 'name');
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
  for (const field of l.tags === false ? [] : l.hidden ? fields : filterFields(fields)) {
    const { key, label } = field;
    const value = product[key];
    if (value) {
      const active = handlers?.filterable.has(key);
      const chip = meta.createEl(active ? 'button' : 'span', {
        cls: 'pl-meta-chip' + (key === 'status' ? ' is-status' : ''),
        text: isCustom(key) ? label + ' · ' + formatted(field, value) : value,
        attr: { title: active ? '筛选 · ' + label : label },
      });
      if (field.conditions || field.optionColors) chip.style.color = fieldColor(field, value) ?? '';
      if (active)
        chip.onclick = (e) => {
          e.stopPropagation();
          handlers?.filter(key, value);
        };
    }
  }

  limitItems(meta, Array.from(meta.children) as HTMLElement[], l.limit);
  const missing = missingFields(product, fields, sku);
  if (missing.length)
    body.createEl('div', {
      cls: 'pl-hint pl-missing' + (l.missing ? ' pl-always' : ''),
      text: '请核对：' + missing.join('、'),
    });
  const target = body.createEl('div', { cls: 'pl-rates' });
  const paint = () => renderPrices(target, { p: product, app, t, fields: sku, prefs, l, actions: handlers });
  if (handlers?.defer && product.skus.length) handlers.defer(target, paint);
  else paint();
  if (!handlers) {
    card.inert = true;
    return card;
  }

  card.addEventListener('click', () => handlers?.detail(product));
  card.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const menu = new Menu();
    menu.addItem((item) =>
      item
        .setTitle('查看详情')
        .setIcon('info')
        .onClick(() => handlers?.detail(product)),
    );
    menu.addItem((item) =>
      item
        .setTitle('导出 CSV')
        .setIcon('download')
        .onClick(() => handlers.exportCsv?.(product)),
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
