import { createGridEditor } from './grid-edit';
import { tint } from './price-panel';
import { bindColumns } from './columns';
import { setup, ordered, templateFor, scope, valueOf, clone, type Field } from '../domain/config';
import { DraftModal } from './draft';
import { Notice, type App } from 'obsidian';
import { entryValue, priceWarning, SKU_FIELDS, unit } from '../domain/sku';
import { missingFields } from '../domain/product';
import type { BatchField, Repository } from '../storage/repository';
import { activeFields, isCustom } from '../domain/fields';
import { PRODUCT_TEXT_FIELDS, type ProductField, type Product, type Sku, type PriceRow } from '../types';

export function sheetLayout(fields: ProductField[], skuFields = SKU_FIELDS) {
  const status = fields.filter((f) => f.key === 'status');
  const tail = [
    ...fields.filter((f) => f.key === 'brand'),
    ...fields.filter((f) => f.key === 'category'),
    ...fields.filter((f) => isCustom(f.key)),
  ];
  const priority = [
    'spec',
    'code',
    'qty',
    'supplyPrice',
    'tmallPrice',
    'AC',
    'AF',
    'profitRate',
    'AG',
    'afterRate',
  ];
  const active = skuFields.filter((f) => !f.removed);
  const details = [
    ...priority.flatMap((key) => active.filter((f) => f.key === key)),
    ...active.filter((f) => !priority.includes(f.key)),
  ];
  const columns = [
    '产品',
    ...status.map((f) => f.label),
    ...details.map((f) => f.label + (unit(f) ? ' (' + unit(f) + ')' : '')),
    '预警',
    ...tail.map((f) => f.label),
    '资料待核对',
  ];
  return { status, tail, columns, details };
}
type Cell = string | number | null;
export type Line = { product: Product; sku?: Sku; row?: PriceRow; cells: Cell[] };

export function tableLines(
  products: Product[],
  fields: ProductField[] = PRODUCT_TEXT_FIELDS,
  skuFields = SKU_FIELDS,
): Line[] {
  const layout = sheetLayout(fields, skuFields);
  const lines: Line[] = [];
  for (const p of products) {
    const head = [p.name, ...layout.status.map((f) => p[f.key] ?? '')];
    const tail = [...layout.tail.map((f) => p[f.key] ?? ''), missingFields(p, fields, skuFields).join('、')];
    if (!p.skus.length) {
      lines.push({ product: p, cells: [...head, ...Array(layout.details.length).fill(null), '', ...tail] });
    }
    for (const sku of p.skus) {
      for (const row of sku.rows) {
        const values = layout.details.map((f) => entryValue(f.scope === 'sku' ? sku : row, f));
        lines.push({ product: p, cells: [...head, ...values, priceWarning(row, skuFields), ...tail] });
      }
    }
  }
  return lines;
}

export function copyText(lines: Line[], columns = sheetLayout(PRODUCT_TEXT_FIELDS).columns): string {
  const values = lines.map((line) =>
    line.cells.map((v) => {
      const text = String(v ?? '').replace(/[\r\n\t]+/g, ' ');
      return typeof v === 'string' && /^\s*[=+@-]/.test(text) ? "'" + text : text;
    }),
  );
  return [columns, ...values].map((row) => row.join('\t')).join('\r\n');
}

export function renderTable(
  root: HTMLElement,
  products: Product[],
  app: App,
  repo: Repository,
  actions: {
    detail(p: Product): void;
    edit(p: Product): void;
    selection?(): Set<string> | undefined;
    pick?(p: Product, on: boolean): void;
    sort?: { key: string; desc: boolean };
    sorted?(ids: string[], sort: { key: string; desc: boolean }): void;
  },
) {
  const fields = activeFields(repo.data.fields);
  const s = setup(repo.data),
    layout = clone(s.config.layouts.table ?? {});
  const base = sheetLayout(fields, s.skuFields);
  const initial: Field[] = [...base.status, ...base.details, ...base.tail];
  if (layout.hidden) initial.push(...fields.filter((f) => !initial.includes(f)));
  const visibleFields = ordered(initial, layout);
  const columns = [
    '产品',
    ...visibleFields.map(
      (f) =>
        (visibleFields.some((g) => g !== f && g.label === f.label)
          ? { sku: 'SKU', row: '价格档', product: '产品' }[scope(f)] + ' · '
          : '') +
        f.label +
        ('kind' in f && unit(f) ? ' (' + unit(f) + ')' : ''),
    ),
    '预警',
    '资料待核对',
  ];
  const editable = fields.filter(
    (f) => ['status', 'brand', 'category'].includes(f.key) || (isCustom(f.key) && !f.wide),
  );
  const bar = root.createEl('div', { cls: 'pl-sheet-tools' });
  const count = bar.createEl('span');
  const status = bar.createEl('span', { cls: 'pl-edit-status', text: '双击编辑 · Enter 保存 · Esc 取消', attr: { role: 'status' } });
  const copy = bar.createEl('button', { cls: 'pl-btn' });
  const batch = bar.createEl('button', { cls: 'pl-btn', text: '批量修改' });
  const pager = bar.createEl('div', { cls: 'pl-sheet-page pl-flex' });
  const prev = pager.createEl('button', { text: '上一页', cls: 'pl-btn' });
  const pageText = pager.createEl('span', { attr: { 'aria-live': 'polite' } });
  const next = pager.createEl('button', { text: '下一页', cls: 'pl-btn' });
  const wrap = root.createEl('div', {
    cls: 'pl-sheet-scroll',
    attr: { tabindex: '0', 'aria-label': '产品与价格档' },
  });
  const table = wrap.createEl('table', { cls: 'pl-sheet' });
  table.dataset.density = layout.density ?? 'normal';
  const header = table.createEl('thead').createEl('tr');
  const master = header
    .createEl('th')
    .createEl('input', { type: 'checkbox', attr: { 'aria-label': '全选当前结果中的产品' } });
  const body = table.createEl('tbody');
  const editor = createGridEditor(table, repo, s, status);
  const keys = ['name', ...visibleFields.map((f) => f.key), 'warning', 'missing'];
  const selected = new Set<string>();
  let visible = new Set<string>(),
    matches: Product[] = [];
  let page = 0,
    sorted = keys.indexOf(actions.sort?.key ?? ''),
    direction = actions.sort?.desc ? -1 : 1;
  const pageSize = 200;
  type DataRow = Line & { key: string; template: ReturnType<typeof templateFor> };
  const cache = new WeakMap<Product, DataRow[]>();
  function productRows(p: Product) {
    const cached = cache.get(p);
    if (cached) return cached;
    const template = templateFor(s.config, p);
    const missing = missingFields(p, fields, s.skuFields).join('、');
    const rows: DataRow[] = [];
    for (const sku of p.skus.length ? p.skus : [undefined]) {
      for (const row of sku?.rows.length ? sku.rows : [undefined]) {
        const values = visibleFields.map((f) => {
          const record = 'scope' in f ? (f.scope === 'sku' ? sku : row) : p;
          return record && !template.hidden?.includes(f.key) ? (valueOf(record, f) ?? null) : null;
        });
        rows.push({
          product: p,
          sku,
          row,
          template,
          key: JSON.stringify([p.id, sku?.id, row?.id]),
          cells: [p.name, ...values, row ? priceWarning(row, s.skuFields) : '', missing],
        });
      }
    }
    cache.set(p, rows);
    return rows;
  }
  let lines: DataRow[] = [],
    result: DataRow[] = [];
  const mounted = new Map<string, { line: DataRow; tr: HTMLTableRowElement; check: HTMLInputElement }>();
  function sync() {
    master.checked = !!visible.size && selected.size === visible.size;
    master.indeterminate = !!selected.size && !master.checked;
    batch.disabled = !selected.size || !editable.length;
    count.setText(result.length + ' 行' + (selected.size ? ' · 已选 ' + selected.size + ' 件产品' : ''));
    copy.setText(selected.size ? '复制所选' : '复制表格');
    for (const { line, check } of mounted.values()) check.checked = selected.has(line.product.id);
  }
  function select(p: Product, on: boolean) {
    const id=p.id;
    if (actions.selection?.()) actions.pick?.(p, on);
    if (on) selected.add(id);
    else selected.delete(id);
  }
  master.onchange = () => {
    for (const p of matches) select(p, master.checked);
    sync();
  };
  copy.onclick = async () => {
    const rows = selected.size ? result.filter((l) => selected.has(l.product.id)) : result;
    try {
      await navigator.clipboard.writeText(copyText(rows, columns));
      new Notice('已复制 ' + rows.length + ' 行，可粘贴到 Excel');
    } catch {
      new Notice('剪贴板不可用，请改用导出表格');
    }
  };
  batch.onclick = () =>
    editSelected(
      app,
      repo,
      matches.filter((p) => selected.has(p.id)),
      editable,
    );
  function updateCell(td: HTMLTableCellElement, i: number, value: Cell) {
    if (i === 0) {
      const [name, detail, edit] = Array.from(td.children);
      name.textContent = String(value || '未命名产品');
      detail.setAttribute('aria-label', '查看 ' + value);
      edit.setAttribute('aria-label', '编辑 ' + value);
    } else {
      td.setText(String(value ?? '') || '—');
      td.classList.toggle('pl-number', typeof value === 'number');
      td.classList.toggle('pl-alert', keys[i] === 'warning' && !!value);
    }
  }
  function mount(data: DataRow) {
    // Keep a live binding for the editor without mutating the cached snapshot.
    const line = { ...data };
    const tr = body.createEl('tr');
    tr.dataset.rowKey = line.key;
    const check = tr
      .createEl('td')
      .createEl('input', { type: 'checkbox', attr: { 'aria-label': '选择产品 ' + line.product.name } });
    check.onchange = () => {
      select(line.product, check.checked);
      sync();
    };
    line.cells.forEach((value, i) => {
      const td = tr.createEl('td');
      td.dataset.field = keys[i];
      if (i === 0) {
        const name = td.createEl('button');
        editor.bind(name, line);
        td.createEl('button', { text: '详情' }).onclick = () => actions.detail(line.product);
        td.createEl('button', { text: '编辑' }).onclick = () => actions.edit(line.product);
      } else {
        const f = visibleFields[i - 1];
        if (
          f &&
          !line.template.hidden?.includes(f.key) &&
          (!('scope' in f) || (f.scope === 'sku' ? line.sku : line.row))
        )
          editor.bind(td, line, f);
      }
      if (s.config.pricing?.styles?.[keys[i]]) tint(td, s.config.pricing, keys[i]);
      updateCell(td, i, value);
    });
    mounted.set(line.key, { line, tr, check });
    return tr;
  }
  function paint() {
    const pages = Math.ceil(result.length / pageSize);
    page = Math.max(0, Math.min(page, pages - 1));
    pager.hidden = pages <= 1;
    prev.disabled = !page;
    next.disabled = page + 1 >= pages;
    pageText.setText(page + 1 + ' / ' + pages);
    const slice = lines.length <= pageSize ? lines : result.slice(page * pageSize, (page + 1) * pageSize);
    const keep = new Set(slice.map((l) => l.key));
    let arrange = false;
    for (const [k, item] of mounted)
      if (!keep.has(k)) {
        item.tr.remove();
        mounted.delete(k);
      }
    slice.forEach((data, i) => {
      const item = mounted.get(data.key);
      let tr: HTMLTableRowElement;
      if (!item || item.line.template !== data.template) {
        item?.tr.remove();
        tr = mount(data);
        arrange = true;
      } else {
        tr = item.tr;
        if (item.line.product !== data.product) {
          const old = item.line.cells;
          Object.assign(item.line, data);
          if (old[0] !== data.cells[0]) item.check.setAttribute('aria-label', '选择产品 ' + data.product.name);
          data.cells.forEach((v, c) => {
            if (v !== old[c]) updateCell(tr.cells[c + 1], c, v);
          });
        }
      }
      tr.hidden = !visible.has(data.product.id);
      if (body.rows[i] !== tr) body.insertBefore(tr, body.rows[i] ?? null);
    });
    bar.hidden = wrap.hidden = !matches.length;
    if (arrange) arrangeColumns();
    sync();
    editor.sync();
  }
  const collator = new Intl.Collator('zh-CN', { numeric: true });
  function sortRows() {
    if (sorted < 0) return;
    lines.sort((a, b) => {
      const x = a.cells[sorted],
        y = b.cells[sorted];
      if (x === null || y === null) return Number(x === null) - Number(y === null);
      return (
        direction *
        (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)))
      );
    });
    actions.sorted?.([...new Set(lines.map((l) => l.product.id))], { key: keys[sorted], desc: direction < 0 });
  }
  columns.forEach((label, i) => {
    const th = header.createEl('th');
    th.dataset.field = keys[i];
    if (sorted === i) th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
    th.createEl('button', { text: label }).onclick = () => {
      direction = sorted === i ? -direction : 1;
      sorted = i;
      header.querySelector('[aria-sort]')?.removeAttribute('aria-sort');
      th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
      sortRows();
      result = lines.filter((l) => visible.has(l.product.id));
      page = 0;
      paint();
      wrap.scrollTop = 0;
    };
  });
  const arrangeColumns = bindColumns(
    table,
    ['', 'name', ...visibleFields.map((f) => f.key), '', ''],
    layout,
    async () => {
      if (!(await repo.saveLayout('table', layout))) new Notice('表格布局保存失败');
    },
  );
  prev.onclick = () => {
    page--;
    paint();
    wrap.scrollTop = 0;
  };
  next.onclick = () => {
    page++;
    paint();
    wrap.scrollTop = 0;
  };
  let source: Product[] | undefined;
  function refresh(filtered: Product[]) {
    const all = source ? repo.data.products : products;
    const changed = all !== source;
    if (!changed && filtered.length !== matches.length) page = 0;
    if (changed) {
      source = all;
      lines = all.flatMap(productRows);
      sortRows();
    }
    matches = filtered;
    visible = new Set(matches.map((p) => p.id));
    result = lines.filter((l) => visible.has(l.product.id));
    const ids = actions.selection?.();
    if (!changed || ids) selected.clear();
    if (ids) for (const id of visible) if (ids.has(id)) selected.add(id);
    for (const id of selected) if (!visible.has(id)) selected.delete(id);
    if (changed && sorted >= 0) {
      const key = body.querySelector('tr:has(.pl-editable[tabindex="0"])')?.getAttribute('data-row-key');
      const at = key ? result.findIndex((l) => l.key === key) : -1;
      if (at >= 0) page = Math.floor(at / pageSize);
    }
    paint();
  }
  return Object.assign(refresh, { dispose: () => editor.dispose() });
}
function editSelected(app: App, repo: Repository, products: Product[], fields: ProductField[]): void {
  const modal = new DraftModal(app, repo);
  modal.contentEl.addClass('pl-batch');
  modal.titleEl.setText('批量修改 · ' + products.length + ' 件产品');
  const box = modal.contentEl;
  const field = box.createEl('select', { attr: { 'aria-label': '要修改的字段' } });
  for (const { key, label } of fields) {
    field.createEl('option', { text: label, value: key });
  }
  const input = box.createEl('input', { type: 'text', attr: { placeholder: '输入新值', 'aria-label': '新值' } });
  const preview = box.createEl('div', { cls: 'pl-batch-preview' });
  box.createEl('p', {
    cls: 'pl-hint',
    text: '只更新预览中的产品。写入前会覆盖插件目录中的 before-batch.json 备份。',
  });
  const save = box.createEl('button', { cls: 'pl-btn pl-btn-primary' });
  const changes = () => products.filter((p) => p[field.value as BatchField] !== input.value.trim());
  const update = () => {
    preview.empty();
    const changed = changes();
    for (const p of changed) {
      preview.createEl('div', {
        text: p.name + ' · ' + (p[field.value as BatchField] || '未填') + ' → ' + (input.value.trim() || '…'),
      });
    }
    save.disabled = !input.value.trim() || !changed.length;
    save.setText('确认修改 ' + changed.length + ' 件产品');
  };
  input.oninput = field.onchange = update;
  update();
  save.onclick = async () => {
    if (box.inert) return;
    box.inert = true;
    const ok = await repo.updateSelected(changes(), field.value as BatchField, input.value);
    box.inert = false;
    if (ok) {
      modal.close();
      new Notice('批量修改已保存');
    } else new Notice('批量修改失败，请检查备份权限及数据是否已变更');
  };
  modal.open();
}
