import { TFile } from 'obsidian';
import { IMAGE_EXT } from '../types';
import {
  numeric,
  tierAxis,
  indexed,
  quantities,
  selection,
  format,
  range,
  mode,
  value,
  type Override,
} from '../domain/card-prices';
import { priceWarning } from '../domain/sku';
import type { Sku, SkuField } from '../types';
import { action, chooser, tint, openTiers, type Context } from './price-panel';
export function pan(el: HTMLElement) {
  let last = 0,
    start = 0,
    moved = false;
  el.onpointerdown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    last = start = e.clientX;
    moved = false;
    el.onpointermove = (ev) => {
      if (!ev.buttons) return;
      if (Math.abs(ev.clientX - start) > 6) {
        moved = true;
        el.setPointerCapture(ev.pointerId);
      }
      if (moved) el.scrollLeft += last - ev.clientX;
      last = ev.clientX;
    };
    el.onpointerup = () => {
      el.onpointermove = null;
      setTimeout(() => (moved = false), 0);
    };
  };
  el.addEventListener(
    'click',
    (e) => {
      if (moved) e.stopImmediatePropagation();
    },
    true,
  );
  el.onwheel = (e) => {
    if (e.deltaX || e.ctrlKey) return;
    const prev = el.scrollLeft;
    el.scrollLeft += e.deltaY;
    if (el.scrollLeft !== prev) e.preventDefault();
  };
}
export function renderPrices(root: HTMLElement, c: Context) {
  const { app, p, t, prefs, l, fields, actions: a } = c;
  const look = l.appearance ?? {},
    local = a?.local ?? {},
    global = a?.overrides ?? {};
  const display = mode(global.price ?? l.price);
  root.empty();
  root.hidden = !p.skus.length || display === 'none';
  if (root.hidden) return;
  root.onclick = (e) => e.stopPropagation();
  const qs = quantities(p.skus);
  const numericFields = fields.filter(numeric);
  const key = local.source ?? global.source ?? l.source ?? 'tmallPrice';
  const main = numericFields.find((f) => f.key === key);
  const extra = [...new Set(local.secondary ?? global.secondary ?? look.secondary ?? [])]
    .flatMap((k) => numericFields.filter((f) => f.key === k && k !== key))
    .slice(0, 2);
  const change = () =>
    chooser(
      app,
      fields,
      { ...l, source: key, appearance: { ...look, secondary: extra.map((f) => f.key) } },
      local,
      qs,
      (next) => {
        delete local.source;
        delete local.secondary;
        Object.assign(local, next);
        renderPrices(root, c);
      },
      true,
    );
  const head = root.createEl('div', { cls: 'pl-price-heading' });
  action(head, (main?.label ?? '价格来源不可用，重新选择') + ' ⌄', change, 'pl-source');
  if (!main) return;
  const groups = p.skus.map((s, n) => ({
    s,
    n,
    g: indexed(s),
    rows: s.rows.map((row, i) => ({ s, i, warning: l.warnings === false ? '' : priceWarning(row, fields) })),
  }));
  const issues = l.warnings === false ? [] : groups.flatMap(({ rows }) => rows.filter((r) => r.warning));
  if (issues.length) {
    const b = action(
      head,
      '⚠ ' + issues.length + ' 档异常',
      (b) => openTiers(c, main, issues, b, '异常档位'),
      'pl-risk',
    );
    tint(b, prefs, 'low', 'var(--text-warning)');
  }
  let q = selection(qs, look.preferred, local.qty ?? global.qty);
  const matrix = display === 'matrix',
    summaryOnly = display === 'min' || display === 'range';
  const shownFields = [main, ...extra];
  const footer = root.createEl('div', { cls: 'pl-rate-body' });
  const strip = root.createEl('div', { cls: 'pl-qty-strip' });
  root.insertBefore(strip, footer);
  const track = strip.createEl('div', { cls: 'pl-qty-track' });
  const marker = track.createEl('span', { cls: 'pl-qty-marker' });
  tint(marker, prefs, 'segment', 'var(--background-primary)', 'background-color');
  const tabs: HTMLButtonElement[] = [];
  if (!matrix && !summaryOnly) {
    if (qs.length > 1 || !qs.includes(q)) {
      pan(strip);
      const qty = qs.includes(q) ? qs : [...qs, q].sort((a, b) => a - b);
      qty.forEach((n, i) => {
        const b = action(track, n + ' 件', (btn) => {
          q = local.qty = n;
          update();
          btn.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        });
        b.dataset.qty = String(n);
        b.onkeydown = (e) => {
          if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
          e.preventDefault();
          const next = tabs[i + (e.key === 'ArrowLeft' ? -1 : 1)];
          next?.focus();
          next?.click();
        };
        tabs.push(b);
      });
      track.style.setProperty('--cols', String(qty.length));
    } else head.createEl('small', { text: q + ' 件' });
  }
  strip.hidden = !tabs.length;
  function update() {
    tabs.forEach((b, i) => {
      const on = Number(b.dataset.qty) === q;
      b.setAttribute('aria-pressed', String(on));
      if (on) {
        marker.style.transform = 'translateX(' + 100 * i + '%)';
        tint(b, prefs, 'selected');
      } else {
        b.classList.remove('pl-tone');
        b.style.color = '';
      }
    });
    footer.empty();
    const entries = matrix || !look.hideEmpty ? groups : groups.filter((x) => x.g.has(q));
    if (!entries.length && !summaryOnly && look.hideEmpty) footer.createEl('small', { text: q + ' 件 · 无此档' });
    if (look.summary || summaryOnly) {
      const flat = groups.flatMap(({ rows, g }) =>
        matrix || summaryOnly ? rows : (g.get(q) ?? []).map((i) => rows[i]),
      );
      const nums = flat.map(({ s, i }) => value(s, i, main!)).filter((v): v is number => typeof v === 'number');
      const min = Math.min(...nums),
        max = Math.max(...nums);
      const text = nums.length
        ? format(min, main!, t, prefs) +
          (min !== max && display !== 'min' ? ' ～ ' + format(max, main!, t, prefs) : '')
        : '待填写';
      const b = action(
        footer,
        (matrix || summaryOnly ? '全档 · ' : q + '件 · ') + text,
        (b) => {
          if (flat.length) openTiers(c, main!, flat, b, main!.label);
        },
        'pl-summary-price',
      );
      tint(b, prefs, main!.key);
      if (summaryOnly) return;
    }
    const count = l.skuLimit ?? 3;
    const visible = count ? entries.slice(0, count) : entries;
    const box = footer.createEl('div', { cls: matrix ? 'pl-matrix-wrap' : 'pl-rate-list' });
    if (matrix) pan(box);
    const dimension = fields.find((f) => !f.removed && f.key === prefs.dimension)?.key;
    const axis = matrix && dimension ? tierAxis(p.skus, dimension) : undefined;
    function draw(expanded = false) {
      box.empty();
      const cols = matrix ? (look.maxQty && !expanded ? qs.slice(0, look.maxQty) : qs) : [q];
      const bands =
        axis?.filter((x) => cols.includes(x.q)) ?? cols.map((q) => ({ q, suffix: '', indices: undefined }));
      const grid = box.createEl('div', { cls: matrix ? 'pl-matrix' : 'pl-segment-list' });
      if (matrix) {
        grid.style.setProperty('--cols', String(bands.length));
        for (const label of ['规格', ...bands.map((x) => x.q + ' 件' + x.suffix)])
          grid.createEl('span', { cls: 'pl-col-title', text: label });
      }
      for (const { s, n, g, rows } of visible) {
        const line = matrix ? grid : grid.createEl('div', { cls: 'pl-rate-line' });
        const name = s.spec || 'SKU ' + (n + 1);
        const spec = action(
          line,
          '',
          (b) =>
            openTiers(
              c,
              main!,
              s.rows.map((_, i) => ({ s, i })),
              b,
              name,
            ),
          'pl-spec-name',
        );
        const photo = fields.find((f) => f.scope === 'sku' && f.thumbnail);
        if (photo) {
          const path = String(Reflect.get(s, photo.key) ?? '').split('\n')[0];
          const file = path && app.vault.getAbstractFileByPath?.(path);
          if (file instanceof TFile && IMAGE_EXT.includes(file.extension.toLowerCase()))
            spec.createEl('img', {
              cls: 'pl-spec-photo',
              attr: { alt: name, src: app.vault.adapter.getResourcePath(file.path), loading: 'lazy' },
            });
        }
        tint(spec.createEl('strong', { text: name }), prefs, 'spec');
        const codes = [
          l.code !== false && fields.some((f) => f.key === 'code') && s.code,
          l.barcode && fields.some((f) => f.key === 'barcode') && s.barcode,
        ].filter(Boolean);
        if (codes.length)
          tint(spec.createEl('small', { text: codes.join(' · ') }), prefs, 'code', 'var(--text-muted)');
        for (const band of bands) {
          const num = band.q;
          const indices = band.indices?.(s) ?? g.get(num) ?? [];
          const cell = line.createEl('div', { cls: 'pl-rate-cell' });
          if (!indices.length) {
            cell.createEl('span', { text: '—', attr: { title: '无对应档位' } });
            continue;
          }
          const items = indices.map((i) => rows[i]);
          const warnings = [...new Set(items.map((r) => r.warning).filter(Boolean))];
          for (const f of shownFields) {
            const text = range(s, indices, f, t, prefs);
            const b = action(
              cell,
              (main === f ? '' : f.label + ' ') + text,
              (b) => openTiers(c, f, items, b, name + ' · ' + num + '件 · ' + f.label),
              main === f ? 'pl-rate-value' : 'pl-rate-sub',
            );
            b.setAttribute('aria-label', [name, num + '件', f.label, text].join(' '));
            const loss = f.key === 'AF' && indices.some((i) => (s.rows[i].AF ?? 0) < 0);
            const positive = f.key === 'AF' && indices.every((i) => (s.rows[i].AF ?? 0) > 0);
            const warning = f.key === 'tmallPrice' ? warnings.join('') : '';
            const tone = loss
              ? 'loss'
              : warning.includes('待定价')
                ? 'missing'
                : warning.includes('低于')
                  ? 'low'
                  : positive && prefs.styles?.positive
                    ? 'positive'
                    : f.key;
            tint(
              b,
              prefs,
              tone,
              loss
                ? 'var(--text-error)'
                : warning.includes('低于') || warning.includes('待定价')
                  ? 'var(--text-warning)'
                  : main === f
                    ? 'var(--text-normal)'
                    : 'var(--text-muted)',
            );
          }
          if (indices.length > 1)
            action(
              cell,
              indices.length + ' 个档位 ›',
              (b) => openTiers(c, main!, items, b, name + ' · ' + num + '件'),
              'pl-rate-count',
            );
          if (warnings.length) {
            const msg = warnings.join(' / ');
            const b = action(
              cell,
              msg,
              (b) =>
                openTiers(
                  c,
                  main!,
                  items.filter((x) => x.warning),
                  b,
                  name + ' · ' + num + '件',
                ),
              'pl-rate-issue',
            );
            tint(
              b,
              prefs,
              msg.includes('亏损') ? 'loss' : msg.includes('低于') ? 'low' : 'missing',
              msg.includes('亏损') ? 'var(--text-error)' : 'var(--text-warning)',
            );
          }
        }
      }
      if (cols.length < qs.length && matrix) action(box, '展开全部件数', () => draw(true), 'pl-rate-count');
    }
    draw();
    if (visible.length < entries.length)
      action(
        footer,
        '查看全部 ' + entries.length + ' 个 SKU ›',
        (b) => {
          const list = entries.flatMap(({ rows }) => rows);
          openTiers(c, main!, list, b, main!.label + ' · 全部件数');
        },
        'pl-show-skus',
      );
  }
  update();
  if (tabs.length && tabs[0].dataset.qty !== String(q))
    requestAnimationFrame(() => {
      const b = tabs.find((b) => b.dataset.qty === String(q));
      if (b) strip.scrollLeft = b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2;
    });
}
