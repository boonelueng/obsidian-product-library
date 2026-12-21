import { bindColumns } from './columns';
import { setup, ordered, templateFor, scope, valueOf, clone, type Field } from '../domain/config';
import { DraftModal } from './draft';
import { Notice, type App } from 'obsidian';
import { entryValue, priceWarning, SKU_FIELDS, unit } from '../domain/sku';
import { missingFields } from '../domain/product';
import type { BatchField, Repository } from '../storage/repository';
import { activeFields, isCustom } from '../domain/fields';
import { PRODUCT_TEXT_FIELDS, type ProductField, type Product } from '../types';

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
type Line = { product: Product; cells: Cell[] };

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
    sorted?(ids: string[]): void;
  },
): (visible: Product[]) => void {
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
  const lines: Line[] = [];
  for (const p of products) {
    const t = templateFor(s.config, p);
    const missing = missingFields(p, fields, s.skuFields).join('、');
    for (const sku of p.skus.length ? p.skus : [undefined])
      for (const row of sku?.rows.length ? sku.rows : [undefined]) {
        const values = visibleFields.map((f) => {
          const record = 'scope' in f ? (f.scope === 'sku' ? sku : row) : p;
          return record && !t.hidden?.includes(f.key) ? (valueOf(record, f) ?? null) : null;
        });
        lines.push({ product: p, cells: [p.name, ...values, row ? priceWarning(row, s.skuFields) : '', missing] });
      }
  }
  const editable = fields.filter(
    (f) => ['status', 'brand', 'category'].includes(f.key) || (isCustom(f.key) && !f.wide),
  );
  const selected = new Set<Product>();
  let visible = new Set(products);
  let countRows = lines.length;
  const bar = root.createEl('div', { cls: 'pl-sheet-tools' });
  bar.createEl('span', { text: '按产品勾选 · 点击列名排序' });
  const count = bar.createEl('span', { attr: { 'aria-live': 'polite' } });
  const copy = bar.createEl('button', { cls: 'pl-btn' });
  const batch = bar.createEl('button', { cls: 'pl-btn', text: '批量修改' });
  const wrap = root.createEl('div', {
    cls: 'pl-sheet-scroll',
    attr: { tabindex: '0', 'aria-label': '产品与价格档' },
  });
  const table = wrap.createEl('table', { cls: 'pl-sheet' });
  const header = table.createEl('thead').createEl('tr');
  const master = header
    .createEl('th')
    .createEl('input', { type: 'checkbox', attr: { 'aria-label': '全选当前结果中的产品' } });
  const body = table.createEl('tbody');
  const checks = new Map<Product, HTMLInputElement[]>();
  const sync = () => {
    master.checked = selected.size === visible.size;
    master.indeterminate = !!selected.size && !master.checked;
    batch.disabled = !selected.size || !editable.length;
    count.setText(countRows + ' 行 · 已选 ' + selected.size + ' 件产品');
    copy.setText(selected.size ? '复制所选' : '复制表格');
  };
  const select = (p: Product, checked: boolean) => {
    if (actions.selection?.()) actions.pick?.(p, checked);
    if (checked) selected.add(p);
    else selected.delete(p);
    for (const box of checks.get(p) || []) box.checked = checked;
  };
  master.onchange = () => {
    visible.forEach((p) => select(p, master.checked));
    sync();
  };
  copy.onclick = async () => {
    const include = selected.size ? selected : visible;
    const rows = lines.filter((line) => include.has(line.product));
    try {
      await navigator.clipboard.writeText(copyText(rows, columns));
      new Notice('已复制 ' + rows.length + ' 行，可粘贴到 Excel');
    } catch {
      new Notice('剪贴板不可用，请改用导出表格');
    }
  };
  batch.onclick = () => editSelected(app, repo, [...selected], editable);
  const trs = new Map<Line, HTMLElement>();
  for (const line of lines) {
    const p = line.product;
    const tr = body.createEl('tr');
    trs.set(line, tr);
    const check = tr
      .createEl('td')
      .createEl('input', { type: 'checkbox', attr: { 'aria-label': '选择产品 ' + p.name } });
    if (!checks.has(p)) checks.set(p, []);
    checks.get(p)!.push(check);
    check.onchange = () => {
      select(p, check.checked);
      sync();
    };
    line.cells.forEach((value, i) => {
      const cell = tr.createEl('td');
      if (i === 0) {
        cell.createEl('button', { text: p.name || '未命名产品', attr: { title: p.name } }).onclick = () =>
          actions.detail(p);
        cell.createEl('button', { text: '编辑', attr: { 'aria-label': '编辑 ' + p.name } }).onclick = () =>
          actions.edit(p);
      } else {
        cell.setText(String(value ?? '') || '—');
        if (typeof value === 'number') cell.addClass('pl-number');
        if (columns[i] === '预警' && value) cell.addClass('pl-alert');
      }
    });
  }
  let sorted = -1,
    direction = 1;
  const collator = new Intl.Collator('zh-CN', { numeric: true });
  columns.forEach((label, i) => {
    const th = header.createEl('th');
    th.createEl('button', { text: label }).onclick = () => {
      direction = sorted === i ? -direction : 1;
      sorted = i;
      header.querySelector('[aria-sort]')?.removeAttribute('aria-sort');
      th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
      lines.sort((a, b) => {
        const x = a.cells[i],
          y = b.cells[i];
        if (x === null || y === null) return Number(x === null) - Number(y === null);
        return (
          direction *
          (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)))
        );
      });
      for (const line of lines) body.appendChild(trs.get(line)!);
      actions.sorted?.([...new Set(lines.map(l => l.product.id))]);
      wrap.scrollTop = 0;
    };
  });
  bindColumns(table, ['', 'name', ...visibleFields.map((f) => f.key), '', ''], layout, async () => {
    if (!(await repo.saveLayout('table', layout))) new Notice('表格布局保存失败');
  });
  return (matches) => {
    visible = new Set(matches);
    const ids = actions.selection?.();
    selected.clear();
    for (const [p, boxes] of checks) {
      const checked = visible.has(p) && !!ids?.has(p.id);
      if (checked) selected.add(p);
      for (const box of boxes) box.checked = checked;
    }
    bar.hidden = wrap.hidden = !matches.length;
    countRows = 0;
    for (const [line, tr] of trs) {
      const hidden = !visible.has(line.product);
      if (tr.hidden !== hidden) tr.hidden = hidden;
      if (!hidden) countRows++;
    }
    sync();
  };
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
