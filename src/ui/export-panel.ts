import { Modal, Notice, type App } from 'obsidian';
import { csvBlob, defaults, filename, matrix, type Layout, type Matrix } from '../export/csv';
import { clone, setup } from '../domain/config';
import type { Repository } from '../storage/repository';
import type { Product } from '../types';
import { options, fieldsEditor, names } from './export-settings';
import { button, check, flex, select } from './controls';

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  try {
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
export function backup(app: App, repo: Repository) {
  const m = new Modal(app);
  m.titleEl.setText('完整数据备份');
  m.contentEl.createEl('p', {
    text: '导出全部产品、手填价格、已停用字段的历史值、配置和媒体路径。不包含附件文件。请妥善保管，勿用作对外报价。',
  });
  const bar = flex(m.contentEl);
  button(bar, '取消', () => m.close());
  button(
    bar,
    '导出备份',
    () => {
      try {
        const d = new Date(),
          stamp = [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]
            .map((n) => String(n).padStart(2, '0'))
            .join('');
        download(
          new Blob([JSON.stringify(repo.data, null, 2)], { type: 'application/json' }),
          'product-library-backup-' + stamp.slice(0, 8) + '-' + stamp.slice(8) + '.json',
        );
        m.close();
      } catch {
        new Notice('备份生成失败，请重试');
      }
    },
    'mod-cta',
  );
  m.open();
}
type Range = 'all' | 'current' | 'picked' | 'single';
export function exportPanel(
  app: App,
  repo: Repository,
  filtered: () => Product[],
  picked: Set<string>,
  order: string[],
  single?: string,
) {
  const modal = new Modal(app),
    root = modal.contentEl;
  modal.modalEl.addClass('pl-x-modal');
  root.addClass('pl-x');
  let data = repo.data,
    s = setup(data),
    cfg = s.config.exports ?? defaults(s);
  const storage = 'product-library.csv.' + (app.vault.getName?.() ?? 'preview');
  let t = clone(cfg.templates.find((x) => x.id === cfg.initial)!);
  try {
    const last = JSON.parse(localStorage.getItem(storage) ?? 'null');
    const base = cfg.templates.find((x) => x.id === last?.id);
    if (
      base &&
      last.initial === cfg.initial &&
      last.signature === signature(base) &&
      Array.isArray(last.quantities) &&
      last.quantities.every((n: number) => Number.isSafeInteger(n) && n > 0) &&
      typeof last.filename === 'string'
    )
      t = {
        ...clone(base),
        quantities: last.quantities,
        byQty: !!last.byQty,
        hideEmpty: !!last.hideEmpty,
        filename: last.filename,
      };
  } catch {}
  function signature(x: Layout) {
    return JSON.stringify([x.quantities, x.byQty, x.hideEmpty, x.filename]);
  }
  let scope: Range = single ? 'single' : picked.size ? 'picked' : 'current';
  let sort = 'current',
    editing = false,
    stopped = false,
    stale = false,
    review = false;
  const omitted = new Set<string>();
  const ranked = new Map(order.map((id, i) => [id, i]));
  const unsubscribe = repo.subscribe(() => {
    if (repo.data === data) return;
    stopped = true;
    stale = true;
    root.empty();
    root.createEl('p', { text: '产品库已变化，请重新核对预览。具体规格和档位需重新勾选。' });
    button(root, '重新载入', () => {
      data = repo.data;
      s = setup(data);
      cfg = s.config.exports ?? defaults(s);
      omitted.clear();
      stale = false;
      review = true;
      draw();
    });
  });
  modal.onClose = () => {
    stopped = true;
    unsubscribe();
  };
  function source() {
    const products =
      scope === 'all'
        ? [...data.products]
        : scope === 'current'
          ? [...filtered()]
          : data.products.filter((p) => (single ? p.id === single : picked.has(p.id)));
    if (sort === 'current' && ranked.size)
      products.sort((a, b) => (ranked.get(a.id) ?? Infinity) - (ranked.get(b.id) ?? Infinity));
    if (sort !== 'current' && sort !== 'original') {
      const k = sort === 'brand' ? 'brand' : sort === 'category' ? 'category' : 'name';
      products.sort(
        (a, b) => (a[k] ?? '').localeCompare(b[k] ?? '', 'zh-CN', { numeric: true }) * (sort === 'desc' ? -1 : 1),
      );
    }
    return products;
  }
  const key = (p: Product, id: string, i?: string | number) => JSON.stringify([p.id, id, i]);
  function subset(products: Product[]) {
    if (!omitted.size) return products;
    return products.flatMap((p) => {
      if (!p.skus.length) return [p];
      const skus = p.skus
        .filter((x) => !omitted.has(key(p, x.id)))
        .map((x) => ({ ...x, rows: x.rows.filter((r, i) => !omitted.has(key(p, x.id, r.id ?? i))) }));
      return skus.length ? [{ ...p, skus }] : [];
    });
  }
  function draw() {
    modal.titleEl.setText(single ? '导出单个产品' : '导出 CSV');
    root.empty();
    const presets = flex(root);
    function use(next: Layout) {
      t = clone(next);
      editing = false;
      draw();
    }
    for (const id of cfg.favorites) {
      const x = cfg.templates.find((x) => x.id === id)!;
      button(presets, x.name, () => use(x)).setAttribute('aria-pressed', String(t.id === id));
    }
    select(root, '导出模板', Object.fromEntries(cfg.templates.map((x) => [x.id, x.name])), t.id, (id) =>
      use(cfg.templates.find((x) => x.id === id)!),
    );
    if (!single)
      select(
        root,
        '导出范围',
        { current: '当前筛选', all: '全部产品', picked: '已选产品 · ' + picked.size },
        scope,
        (v) => {
          scope = v as Range;
          omitted.clear();
          draw();
        },
      );
    select(
      root,
      '产品排序',
      {
        current: '跟随当前视图',
        original: '库内顺序',
        name: '名称升序',
        desc: '名称降序',
        brand: '按品牌',
        category: '按品类',
      },
      sort,
      (v) => {
        sort = v;
        draw();
      },
    );
    const products = source();
    const area = root.createEl('div');
    const tiers = root.createEl('details');
    tiers.createEl('summary', { text: '选择规格与具体价格档' });
    tiers.ontoggle = () => {
      if (!tiers.open || tiers.children.length > 1) return;
      const list = tiers.createEl('div', { cls: 'pl-x-tiers' });
      for (const p of products)
        for (const sku of p.skus) {
          const id = key(p, sku.id),
            row = list.createEl('div');
          const slots = flex(row);
          const toggle = (k: string, v: boolean) => {
            if (v) omitted.delete(k);
            else omitted.add(k);
            update();
          };
          const master = check(row, p.name + ' · ' + (sku.spec || '未命名规格'), !omitted.has(id), (v) => {
            slots.hidden = !v;
            toggle(id, v);
          });
          row.prepend(master.parentElement!);
          slots.hidden = !master.checked;
          sku.rows.forEach((r, i) => {
            const k = key(p, sku.id, r.id ?? i);
            check(slots, r.qty + '件 · 档' + (i + 1), !omitted.has(k), (v) => toggle(k, v));
          });
        }
    };
    button(root, editing ? '收起字段' : '调整字段 · ' + t.keys.length, () => {
      editing = !editing;
      draw();
    });
    const extra = root.createEl('div');
    const info = root.createEl('div', { cls: 'pl-x-info', attr: { 'aria-live': 'polite' } });
    root.createEl('small', { text: '编码保留原文。用 Excel 导入时请将长编码及条形码列设为文本。' });
    const bar = flex(root);
    const preview = button(bar, '预览数据', () => show(result!, file, count));
    const start = button(bar, '导出 CSV', () => void save(result!, file, count), 'mod-cta');
    let result: Matrix | undefined,
      file = '',
      count = 0;
    function update() {
      try {
        const rows = subset(products);
        count = rows.length;
        result = matrix(rows, s, t);
        file = filename({ ...t, keys: t.keys.filter((k) => !result!.missing.includes(k)) }, rows);
        info.setText(
          [
            file,
            summary(result, count),
            result.missing.length ? '已跳过停用或失效字段 ' + result.missing.join('、') : '',
            !result.identified ? '未选择产品或规格识别字段' : '',
            result.headers.length > 16384 || result.rows >= 1048576
              ? '超过常用表格容量，打开时可能截断'
              : result.headers.length > 200
                ? '列数较多，建议先预览'
                : '',
            review ? '数据已更新，请先预览' : '',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      } catch (err) {
        result = undefined;
        info.setText(String(err));
      }
      preview.disabled = !result;
      start.disabled = !result || review;
    }
    options(area, t, products, update);
    if (editing) {
      names(extra, t, update);
      fieldsEditor(extra, s, t, update);
    }
    update();
  }
  function summary(m: Matrix, n: number) {
    const range = { single: '当前产品', all: '全部产品', current: '当前筛选', picked: '已选产品' }[scope];
    return [
      range,
      n + ' 件产品 · ' + m.skus + ' 个规格 · ' + m.rows + ' 行 · ' + m.headers.length + ' 列',
      m.noSku ? m.noSku + ' 件产品无规格，保留产品行' : '',
      m.numbered ? '同件数同维度的重复档按录入顺序编号 #1、#2…' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function show(m: Matrix, file: string, n: number) {
    root.empty();
    modal.titleEl.setText('导出预览');
    review = false;
    const wrap = root.createEl('div', { cls: 'pl-x-scroll' }),
      table = wrap.createEl('table');
    const top = table.createEl('thead').createEl('tr');
    for (const text of m.headers) top.createEl('th', { text, attr: { title: text } });
    const body = table.createEl('tbody');
    for (let i = 0; i < Math.min(m.rows, 20); i++) {
      const tr = body.createEl('tr');
      m.row(i).forEach((text, j) => {
        const td = tr.createEl('td', { text, cls: m.numeric[j] ? 'pl-number' : '', attr: { title: text } });
        if (text.length > 12 || text.includes('\n')) {
          td.tabIndex = 0;
          td.onclick = () => td.classList.toggle('pl-x-open');
          td.onkeydown = (e) => {
            if (e.key === 'Enter') td.click();
          };
        }
      });
    }
    root.createEl('p', { text: '预览前 ' + Math.min(m.rows, 20) + ' 行 · ' + summary(m, n) });
    const bar = flex(root);
    button(bar, '返回调整', draw);
    button(bar, '确认导出', () => void save(m, file, n), 'mod-cta');
  }
  async function save(m: Matrix, file: string, n: number) {
    if (stale) return;
    stopped = false;
    root.empty();
    modal.titleEl.setText('正在生成 CSV');
    const progress = root.createEl('progress');
    progress.max = m.rows;
    progress.value = 0;
    const status = root.createEl('p');
    button(root, '取消导出', () => {
      stopped = true;
    });
    try {
      const blob = await csvBlob(
        m,
        (i) => {
          progress.value = i;
          status.setText('已生成 ' + i + ' / ' + m.rows + ' 行');
        },
        () => stopped || stale,
      );
      if (stale) return;
      if (!blob || stopped) {
        if (root.isConnected) {
          draw();
          new Notice('已取消导出');
        }
        return;
      }
      download(blob, file);
      try {
        const base = cfg.templates.find((x) => x.id === t.id);
        if (base)
          localStorage.setItem(
            storage,
            JSON.stringify({
              id: t.id,
              initial: cfg.initial,
              signature: signature(base),
              quantities: t.quantities,
              byQty: t.byQty,
              hideEmpty: t.hideEmpty,
              filename: t.filename,
            }),
          );
      } catch {}
      new Notice('CSV 已生成 · ' + file + '\n' + summary(m, n));
      modal.close();
    } catch (e) {
      new Notice('导出失败 ' + String(e));
      if (!stale) draw();
    }
  }
  draw();
  modal.open();
}
