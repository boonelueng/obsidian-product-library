import { tierAxis } from '../domain/card-prices';
import type { Setup } from '../domain/config';
import { fieldValue } from '../domain/sku';
import type { Product, Sku, SkuField } from '../types';

export type Layout = {
  id: string;
  name: string;
  keys: string[];
  aliases: Record<string, string>;
  byQty: boolean;
  quantities: number[];
  hideEmpty: boolean;
  pattern: string;
  filename: string;
};
export type ExportSettings = { templates: Layout[]; initial: string; favorites: string[] };
export function defaults(s: Setup): ExportSettings {
  const base: Layout = {
    id: 'full',
    name: '完整产品资料',
    keys: catalog(s).map((f) => f.key),
    aliases: {},
    byQty: false,
    quantities: [],
    hideEmpty: false,
    pattern: '{件数}件{字段}',
    filename: '产品库_{模板}_{日期}_{时间}',
  };
  return {
    templates: [
      base,
      {
        ...base,
        id: 'quote',
        name: '对外报价',
        keys: ['name', 'spec', s.config.pricing?.external ?? 'tmallPrice'],
        aliases: {},
        quantities: [],
      },
    ],
    initial: 'full',
    favorites: ['full', 'quote'],
  };
}
export function validateExports(c: ExportSettings) {
  const check = (v: unknown) => {
    if (!v) throw Error('导出模板无效，请检查名称、字段、件数和命名规则');
  };
  const text = (v: unknown) => typeof v === 'string' && !!v.trim() && !/[\r\n\t]/.test(v);
  const unique = (a: unknown[]) => Array.isArray(a) && new Set(a).size === a.length;
  check(c && Array.isArray(c.templates) && c.templates.length);
  const ids = c.templates.map((t) => t.id);
  check(
    unique(ids) &&
      ids.includes(c.initial) &&
      unique(c.favorites) &&
      c.favorites.length <= 3 &&
      c.favorites.every((k) => ids.includes(k)),
  );
  for (const t of c.templates) {
    check(
      text(t.id) &&
        text(t.name) &&
        text(t.filename) &&
        text(t.pattern) &&
        unique(t.keys) &&
        t.keys.length &&
        t.keys.every(text),
    );
    check(
      typeof t.hideEmpty === 'boolean' &&
        typeof t.byQty === 'boolean' &&
        unique(t.quantities) &&
        t.quantities.every((n) => Number.isSafeInteger(n) && n > 0),
    );
    check(
      t.aliases &&
        typeof t.aliases === 'object' &&
        !Array.isArray(t.aliases) &&
        Object.values(t.aliases).every(text),
    );
  }
  check(unique(c.templates.map((t) => t.name.trim())));
}
export type Field = { key: string; label: string; scope: 'product' | 'sku' | 'row'; def?: SkuField };
export function catalog(s: Setup): Field[] {
  return [
    { key: 'name', label: '产品名称', scope: 'product' },
    ...s.fields.filter((f) => !f.removed).map((f) => ({ key: f.key, label: f.label, scope: 'product' as const })),
    { key: 'description', label: '描述', scope: 'product' },
    ...s.skuFields
      .filter((f) => !f.removed && f.key !== 'qty')
      .map((def) => ({ key: def.key, label: def.label, scope: def.scope, def })),
  ];
}
export const levels = { product: '产品', sku: 'SKU', row: '价格档' };
function safe(v: unknown) {
  const raw = String(v ?? '');
  return typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" + raw : raw;
}
function encode(text: string) {
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}
export const line = (cells: string[]) => cells.map(encode).join(',');
type Entry = { p: Product; s?: Sku };
type Column = { label: string; field: Field; band?: ReturnType<typeof tierAxis>[number]; slot?: number };
function cell(e: Entry, c: Column) {
  const f = c.field;
  if (!f.def) return Reflect.get(e.p, f.key);
  if (!e.s) return null;
  if (f.scope === 'sku') return fieldValue(e.s, f.def);
  const i = c.band?.indices(e.s)[c.slot!];
  return i === undefined ? null : fieldValue(e.s.rows[i], f.def);
}
export function matrix(products: Product[], s: Setup, t: Layout) {
  if (!products.length) throw Error('没有可导出的产品');
  const fields = new Map(catalog(s).map((f) => [f.key, f]));
  const selected = t.keys.flatMap((k) => fields.get(k) ?? []);
  const missing = t.keys.filter((k) => !fields.has(k));
  const prices = selected.filter((f) => f.scope === 'row');
  const split = selected.some((f) => f.scope !== 'product');
  const dimension = selected.find((f) => f.key === s.config.pricing?.dimension)?.key;
  const bands = prices.length
    ? tierAxis(
        products.flatMap((p) => p.skus),
        dimension,
        t.quantities,
      )
    : [];
  const rows: Entry[] = [];
  let skus = 0;
  for (const p of products) {
    skus += p.skus.length;
    if (!split || !p.skus.length) {
      rows.push({ p });
      continue;
    }
    for (const sku of p.skus) rows.push({ p, s: sku });
  }
  const counts = new Map<string, number>();
  for (const f of selected) counts.set(f.label, (counts.get(f.label) ?? 0) + 1);
  const label = (f: Field) =>
    (Object.prototype.hasOwnProperty.call(t.aliases, f.key) ? t.aliases[f.key] : '') ||
    (counts.get(f.label)! > 1 ? levels[f.scope] + '·' : '') + f.label;
  const cols: Column[] = [];
  const expand = (field: Field, band: (typeof bands)[number]) => {
    const { q: qty, count: n } = band;
    for (let slot = 0; slot < n; slot++) {
      const name = t.pattern.replace(/\{(件数|字段)\}/g, (_, k) => (k === '件数' ? String(qty) : label(field)));
      cols.push({ field, band, slot, label: name + band.suffix + (n > 1 ? ' #' + (slot + 1) : '') });
    }
  };
  for (const field of selected) {
    if (field.scope !== 'row') cols.push({ field, label: label(field) });
    else if (!t.byQty) for (const q of bands) expand(field, q);
    else if (field === prices[0]) for (const q of bands) for (const f of prices) expand(f, q);
  }
  const columns = t.hideEmpty
    ? cols.filter((c) =>
        rows.some((e) => {
          const v = cell(e, c);
          return v != null && v !== '';
        }),
      )
    : cols;
  if (!columns.length) throw Error('没有可导出的列，请选择有效字段或调整件数');
  const headers = columns.map((c) => safe(c.label.trim()));
  const seen = new Set<string>();
  for (const h of headers) {
    if (!h || seen.has(h)) throw Error('列名为空或重复，请调整别名或命名规则 ' + h);
    seen.add(h);
  }
  return {
    headers,
    numbered: columns.some(c => c.band && c.band.count > 1),
    noSku: products.filter(p => !p.skus.length).length,
    missing,
    skus,
    rows: rows.length,
    identified: columns.some((c) => ['name', 'code', 'barcode', 'spec'].includes(c.field.key)),
    row: (i: number) => columns.map((c) => safe(cell(rows[i], c))),
    numeric: columns.map((c) => !!c.field.def && c.field.def.kind !== 'text'),
  };
}
export type Matrix = ReturnType<typeof matrix>;
export async function csvBlob(m: Matrix, progress: (rows: number) => void, cancelled: () => boolean) {
  const chunks: BlobPart[] = ['\uFEFF', line(m.headers)];
  const size = Math.max(1, Math.min(200, Math.floor(12000 / m.headers.length)));
  for (let i = 0; i < m.rows; ) {
    if (cancelled()) return;
    const part = [];
    const end = Math.min(i + size, m.rows);
    while (i < end) part.push(line(m.row(i++)));
    chunks.push('\r\n' + part.join('\r\n'));
    if (i < m.rows) {
      progress(i);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  if (!cancelled()) return new Blob(chunks, { type: 'text/csv;charset=utf-8' });
}
export function filename(t: Layout, products: Product[], now = new Date()) {
  const digits = (n: number) => String(n).padStart(2, '0');
  const one = (key: 'name' | 'brand' | 'category', many: string) =>
    t.keys.includes(key) && products.every((p) => p[key] === products[0]?.[key])
      ? products[0]?.[key] || many
      : many;
  const vars = new Map([
    ['模板', t.name],
    ['日期', now.getFullYear() + digits(now.getMonth() + 1) + digits(now.getDate())],
    ['时间', [now.getHours(), now.getMinutes(), now.getSeconds()].map(digits).join('')],
    ['数量', String(products.length)],
    ['产品名称', one('name', '多产品')],
    ['品牌', one('brand', '多品牌')],
    ['品类', one('category', '多品类')],
  ]);
  return (
    (t.filename
      .replace(/\{([^{}]+)\}/g, (all, k) => vars.get(k) ?? all)
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .trim()
      .replace(/\.csv$/i, '')
      .slice(0, 160) || '产品库') + '.csv'
  );
}
