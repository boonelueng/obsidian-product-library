import type { PriceRow, Sku, SkuField, Product } from '../types';
import type { Config, Layout, Template } from './config';
import { entryValue, unit, priceWarning } from './sku';

export const formats = {
  auto: '跟随字段',
  plain: '数字',
  cny: '人民币 ¥',
  usd: '美元 $',
  jpy: '日元 JP¥',
  percent: '百分比',
  custom: '自定义前后缀',
};
export const copyModes = {
  number: '仅数字',
  money: '带单位',
  sku: '规格与价格',
  product: '产品、规格与价格',
  tiers: '本规格全部售价',
  all: '全部规格售价',
};
export const tones = {
  name: '产品名称',
  spec: '规格名称',
  code: '编码',
  segment: '选中背景',
  selected: '选中文字',
  loss: '亏损',
  low: '低于红线价',
  missing: '待定价',
  positive: '正利润',
};
export const sizes = {
  width: [230, 600, 300],
  radius: [0, 40, 18],
  gap: [4, 40, 16],
  titleSize: [12, 28, 16],
  skuSize: [11, 22, 14],
  priceSize: [12, 32, 18],
  subSize: [10, 20, 12],
};
export type Look = {
  light?: string;
  dark?: string;
  format?: keyof typeof formats;
  prefix?: string;
  suffix?: string;
};
export type Pricing = {
  dimension?: string;
  styles?: Record<string, Look>;
  details?: string[];
  quick?: string[];
  copy?: keyof typeof copyModes;
  external?: string;
};
export type Appearance = Partial<Record<keyof typeof sizes, number>> & {
  ratio?: string;
  fit?: string;
  shadow?: boolean;
  bold?: boolean;
  motion?: boolean;
  hideEmpty?: boolean;
  summary?: boolean;
  preferred?: number;
  secondary?: string[];
  description?: string;
  maxQty?: number;
};
export type Override = { price?: string; source?: string; secondary?: string[]; qty?: number };
export const numeric = (f: SkuField) => !f.removed && !['count', 'text'].includes(f.kind);
export const quantities = (skus: Sku[]) =>
  [...new Set(skus.flatMap((s) => s.rows.map((r) => r.qty)))].sort((a, b) => a - b);
export function selection(q: number[], preferred?: number, forced?: number) {
  return forced ?? (preferred && q.includes(preferred) ? preferred : q[0]);
}
export function indexed(s: Sku) {
  const groups = new Map<number, number[]>();
  s.rows.forEach((r, i) => {
    let group = groups.get(r.qty);
    if (!group) groups.set(r.qty, (group = []));
    group.push(i);
  });
  return groups;
}
export function mode(price?: string) {
  return price === 'all' ? 'matrix' : !price || price === 'both' || price === 'spec' ? 'segment' : price;
}
export function migrateCards(c: Config) {
  for (const key of ['masonry', 'grid', 'list'] as const) {
    const l = c.layouts[key];
    if (l) {
      l.price = mode(l.price);
      l.skuLimit ??= 0;
    }
  }
  return c;
}
export function validatePricing(c: Config, fields: SkuField[]) {
  const fail = () => {
    throw Error('价格显示配置无效');
  };
  const obj = (v: unknown) => v && typeof v === 'object' && !Array.isArray(v);
  const keys = fields.map((f) => f.key);
  const field = (key: string) => keys.includes(key);
  const known = (x: object, k: string) => Object.prototype.hasOwnProperty.call(x, k);
  const list = (v: string[] | undefined) =>
    v === undefined || (Array.isArray(v) && v.every(field) && new Set(v).size === v.length);
  const p = c.pricing;
  if (p !== undefined) {
    if (
      !obj(p) ||
      Object.keys(p).some((k) => !['styles', 'quick', 'details', 'external', 'copy', 'dimension'].includes(k)) ||
      !list(p.quick) ||
      !list(p.details) ||
      (p.copy !== undefined && !known(copyModes, p.copy)) ||
      (p.external !== undefined &&
        !fields.some((f) => f.key === p.external && f.scope === 'row' && f.kind === 'number'))
    )
      fail();
    if (
      p.dimension !== undefined &&
      !fields.some((f) => f.key === p.dimension && f.scope === 'row' && f.kind === 'text')
    )
      fail();
    if (p.styles !== undefined && !obj(p.styles)) fail();
    for (const [key, l] of Object.entries(p.styles ?? {})) {
      if (!obj(l) || (!field(key) && !known(tones, key))) fail();
      for (const [k, v] of Object.entries(l)) {
        if (
          typeof v !== 'string' ||
          !(['light', 'dark'].includes(k)
            ? /^#[\da-f]{6}$/i.test(v)
            : k === 'format'
              ? known(formats, v)
              : ['prefix', 'suffix'].includes(k) && v.length <= 32)
        )
          fail();
      }
    }
  }
  for (const l of Object.values(c.layouts)) {
    const a = l.appearance;
    if (a === undefined) continue;
    if (!obj(a) || !list(a.secondary) || (a.secondary?.length ?? 0) > 2) fail();
    for (const [key, val] of Object.entries(a)) {
      if (val === undefined || key === 'secondary') continue;
      if (key === 'description') {
        if (!fields.some((f) => f.key === val && f.scope === 'row' && f.kind === 'text')) fail();
        continue;
      }
      if (known(sizes, key)) {
        const [min, max] = sizes[key as keyof typeof sizes];
        if (typeof val !== 'number' || !Number.isFinite(val) || val < min || val > max) fail();
      } else if (['motion', 'shadow', 'bold', 'hideEmpty', 'summary'].includes(key)) {
        if (typeof val !== 'boolean') fail();
      } else if (['preferred', 'maxQty'].includes(key)) {
        if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < 0) fail();
      } else if (key === 'ratio') {
        if (!['1/1', '4/3', '16/9', 'auto'].includes(String(val))) fail();
      } else if (key === 'fit') {
        if (!['cover', 'contain'].includes(String(val))) fail();
      } else fail();
    }
  }
}
export function numberText(n: number, digits?: number) {
  if (digits != null) return n.toFixed(digits);
  if (Number.isInteger(n)) return String(n);
  const s = n.toFixed(2);
  return Number(s) === n ? s : String(n);
}
export function format(n: number, f: SkuField, t: Template, p: Pricing = {}, bare = false) {
  const look = p.styles?.[f.key],
    rule = t.rules[f.key],
    fmt = look?.format ?? 'auto';
  const amount = numberText(Math.abs(n), rule?.digits),
    sign = n < 0 ? '-' : '';
  if (bare) return sign + amount;
  let prefix = '',
    suffix = '';
  if (fmt === 'auto') {
    prefix = f.prefix ?? '';
    suffix = f.suffix || rule?.unit || unit(f);
    if (!suffix && f.kind === 'number' && !f.key.startsWith('extra_')) prefix = '¥';
  } else if (fmt === 'custom') {
    prefix = look?.prefix ?? '';
    suffix = look?.suffix ?? '';
  } else if (fmt === 'percent') suffix = '%';
  else prefix = { plain: '', cny: '¥', usd: '$', jpy: 'JP¥' }[fmt];
  return sign + prefix + amount + suffix;
}
export function value(s: Sku, i: number, f: SkuField) {
  return entryValue(f.scope === 'sku' ? s : s.rows[i], f);
}
export function range(s: Sku, indices: number[], f: SkuField, t: Template, p: Pricing) {
  if (!indices.length) return '—';
  const v = indices.map((i) => value(s, i, f)).filter((x): x is number => typeof x === 'number');
  if (!v.length) return '待填写';
  const a = Math.min(...v),
    b = Math.max(...v);
  return format(a, f, t, p) + (a === b ? '' : '～' + format(b, f, t, p));
}
export function quote(product: Product, skus: Sku[], field: SkuField, t: Template, p: Pricing) {
  if (field.scope !== 'row' || field.kind !== 'number' || field.key !== (p.external ?? 'tmallPrice'))
    throw Error('请先确认对外售价字段');
  return [
    product.name,
    field.label,
    ...skus.map((s) => [s.spec, ...s.rows.map((r, i) => r.qty + '件 ' + range(s, [i], field, t, p))].join('\n')),
  ].join('\n\n');
}

export function tierAxis(skus: Sku[], key?: string, fixed: number[] = []) {
  const counts = new Map<number, Map<string, number>>(fixed.map((q) => [q, new Map()]));
  const indexes = new Map<Sku, Map<number, Map<string, number[]>>>();
  for (const sku of skus) {
    const groups = new Map<number, Map<string, number[]>>();
    indexes.set(sku, groups);
    sku.rows.forEach((row, i) => {
      const q = row.qty;
      if (fixed.length && !counts.has(q)) return;
      const tag = key ? String(Reflect.get(row, key) ?? '').trim() : '';
      if (!groups.has(q)) groups.set(q, new Map());
      const group = groups.get(q)!;
      if (!group.has(tag)) group.set(tag, []);
      const n = group.get(tag)!.push(i);
      if (!counts.has(q)) counts.set(q, new Map());
      const sizes = counts.get(q)!;
      sizes.set(tag, Math.max(n, sizes.get(tag) ?? 0));
    });
  }
  return [...counts.keys()]
    .sort((a, b) => a - b)
    .flatMap((q) => {
      const sizes = counts.get(q)!;
      if (!sizes.size) sizes.set('', 1);
      let blank = '未填写';
      while (sizes.has(blank)) blank = '（' + blank + '）';
      return [...sizes].map(([tag, count]) => ({
        q,
        count,
        suffix: key ? ' · ' + (tag || blank) : '',
        indices: (sku: Sku) => indexes.get(sku)?.get(q)?.get(tag) ?? [],
      }));
    });
}
