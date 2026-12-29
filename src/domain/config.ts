import type { Override } from './card-prices';
import { validateExports, type ExportSettings } from '../export/csv';
import { validatePricing, type Appearance, type Pricing } from './card-prices';
import {
  VIEW_MODES,
  type FilterState,
  type ViewMode,
  PluginData,
  Product,
  ProductField,
  SkuField,
  PriceRow,
  Sku,
} from '../types';
import { formatError, readFields, normalizedInput } from './fields';
import { readSkuFields, structural, parseValue, entryValue } from './sku';
import { emptyRow, emptySku } from './product';

export type Field = ProductField | SkuField;
export const scope = (f: Field) => ('scope' in f ? f.scope : 'product');
export const views = {
  masonry: '卡片',
  grid: '网格',
  list: '列表',
  table: '表格',
  detail: '详情',
  filter: '筛选',
  tier: '价格档',
  simple: '常用列',
};
export type View = keyof typeof views;
export type Rule = {
  group?: string;
  initial?: string;
  required?: boolean;
  duplicate?: boolean;
  hint?: string;
  help?: string;
  min?: number;
  max?: number;
  digits?: number;
  unit?: string;
};
export type Layout = {
  appearance?: Appearance;
  order?: string[];
  hidden?: string[];
  widths?: Record<string, number>;
  freeze?: number;
  right?: boolean;
  image?: boolean;
  count?: boolean;
  tags?: boolean;
  warnings?: boolean;
  missing?: boolean;
  code?: boolean;
  barcode?: boolean;
  quantity?: boolean;
  limit?: number;
  skuLimit?: number;
  density?: string;
  price?: string;
  source?: string;
};
export type Template = Layout & {
  id: string;
  name: string;
  categories: string[];
  rules: Record<string, Rule>;
  groups: string[];
};
export type SavedView = {
  sort?: { key: string; desc: boolean };
  density?: string;
  image?: boolean;
  id: string;
  name: string;
  query: string;
  filter: FilterState;
  mode: ViewMode;
  prices: Override;
};
export type Config = {
  savedViews?: SavedView[];
  exports?: ExportSettings;
  pricing?: Pricing;
  templates: Template[];
  fallback: string;
  layouts: Partial<Record<View, Layout>>;
  compact: boolean;
};
export type Setup = {
  fields: ProductField[];
  skuFields: SkuField[];
  config: Config;
  changes?: { key: string; copyFrom?: string; fill?: string; rename?: Record<string, string> }[];
};
export const fresh = (): Config => ({
  templates: [{ id: 'base', name: '通用模板', categories: [], rules: {}, groups: [] }],
  fallback: 'base',
  layouts: {},
  compact: false,
});
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export function setup(data: Partial<PluginData>): Setup {
  const fields = readFields(data.fields);
  return { fields, skuFields: readSkuFields(data.skuFields, fields), config: clone(data.config ?? fresh()) };
}
export const allFields = (s: Setup): Field[] => [...s.fields, ...s.skuFields];
export function templateFor(c: Config, p: Product, creating = false) {
  return (
    c.templates.find((t) => t.id === p.templateId) ??
    (!p.templateId ? c.templates.find((t) => t.categories.includes(p.category.trim())) : undefined) ??
    (creating ? c.templates.find((t) => t.id === c.fallback) : undefined) ??
    c.templates[0]
  );
}
export function ordered<T extends { key: string; removed?: boolean }>(
  fields: T[],
  layout?: Layout,
  showHidden = false,
) {
  const rank = new Map(layout?.order?.map((key, i) => [key, i]));
  return fields
    .filter((f) => !f.removed && (showHidden || structural(f.key) || !layout?.hidden?.includes(f.key)))
    .sort((a, b) => (rank.get(a.key) ?? Infinity) - (rank.get(b.key) ?? Infinity));
}
export function grouped<T extends Field>(fields: T[], t: Template) {
  return [...t.groups, '']
    .map((name) => ({ name, items: fields.filter((f) => (t.rules[f.key]?.group || '') === name) }))
    .filter((g) => g.items.length);
}
export function selected<T extends Field>(fields: T[], t: Template, l?: Layout) {
  return ordered(
    grouped(ordered(fields, t), t).flatMap((g) => g.items),
    l,
  );
}
export const common = ['qty', 'tmallPrice', 'AC', 'AF', 'profitRate'];
export function simpleLayout(fields: SkuField[], c: Config): Layout {
  return (
    c.layouts.simple ?? {
      hidden: fields.filter((f) => f.scope === 'row' && !common.includes(f.key)).map((f) => f.key),
    }
  );
}
export function applyDefaults(record: Product | Sku | PriceRow, fields: Field[], t: Template) {
  for (const f of ordered(fields, t)) {
    const value = t.rules[f.key]?.initial;
    if (
      value &&
      (Reflect.get(record, f.key) == null ||
        Reflect.get(record, f.key) === '' ||
        f.key === 'status' ||
        f.key === 'qty')
    )
      Reflect.set(record, f.key, 'scope' in f ? parseValue(value, f) : normalizedInput(f, value));
  }
}
export function batchSkus(names: string, counts: string, existing: Sku[]) {
  const specs = [
    ...new Set(
      names
        .split(/[\n,，、]+/)
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  const nums = [
    ...new Set(
      counts
        .trim()
        .split(/[\s,，、]+/)
        .map(Number),
    ),
  ];
  if (!specs.length || nums.some((n) => !Number.isSafeInteger(n) || n < 1)) throw Error('请填写规格和正整数件数');
  if (specs.length * nums.length > 2000) throw Error('一次最多生成 2000 档，请分批添加');
  return specs
    .filter((spec) => !existing.some((s) => s.spec.trim() === spec))
    .map((spec) => ({
      ...emptySku(),
      spec,
      rows: nums.map((qty) => ({ ...emptyRow(), qty })),
    }));
}
export function fieldUsage(products: Product[], field: Field) {
  const used = (record: object) => String(valueOf(record, field) ?? '').trim() !== '';
  const result = { products: 0, skus: 0, rows: 0 };
  for (const product of products) {
    if (!('scope' in field)) {
      if (used(product)) result.products++;
      continue;
    }
    const before = result.skus;
    for (const sku of product.skus) {
      if (field.scope === 'sku') {
        if (used(sku)) result.skus++;
      } else {
        const previous = result.rows;
        for (const row of sku.rows) if (used(row)) result.rows++;
        if (result.rows > previous) result.skus++;
      }
    }
    if (result.skus > before) result.products++;
  }
  return result;
}
export function valueOf(record: object, f: Field) {
  return 'scope' in f ? entryValue(record as Sku, f) : Reflect.get(record, f.key);
}
export function ruleError(v: unknown, r: Rule, field?: Field) {
  if (v == null || String(v).trim() === '') return r.required ? '不能为空' : '';
  if (field?.format && !(typeof v === 'number' && (field.format === 'number' || field.format === 'percent'))) {
    const error = formatError(String(v).trim(), field);
    if (error) return error;
    if (field.format === 'number' || field.format === 'percent') v = Number(normalizedInput(field, String(v)));
  }
  if (typeof v === 'number') {
    if (r.min != null && v < r.min) return '最小值为 ' + r.min;
    if (r.max != null && v > r.max) return '最大值为 ' + r.max;
  }
  return '';
}
export function validateSetup(s: Setup) {
  const fields = readFields(s.fields),
    sku = readSkuFields(s.skuFields, fields);
  const defs = new Map<string, Field>([...fields, ...sku].map((f) => [f.key, f]));
  const c = s.config;
  function assert(ok: unknown, msg = '配置格式错误') {
    if (!ok) throw Error(msg);
  }
  const object = (o: unknown) => !!o && typeof o === 'object' && !Array.isArray(o);
  const strings = (a: string[]) =>
    Array.isArray(a) && a.every((x) => typeof x === 'string' && x.trim()) && new Set(a).size === a.length;
  assert(
    Object.keys(c).every((k) =>
      ['templates', 'fallback', 'layouts', 'compact', 'pricing', 'exports', 'savedViews'].includes(k),
    ),
  );
  assert(
    Array.isArray(c.templates) &&
      c.templates[0]?.id === 'base' &&
      typeof c.compact === 'boolean' &&
      object(c.layouts),
  );
  assert(
    strings(c.templates.map((t) => t.id)) &&
      strings(c.templates.map((t) => t.name.trim())) &&
      c.templates.some((t) => t.id === c.fallback),
    '模板名称、标识或默认模板无效',
  );
  if (c.savedViews !== undefined) {
    const list = c.savedViews;
    assert(
      Array.isArray(list) && strings(list.map((x) => x.id)) && strings(list.map((x) => x.name.trim())),
      '视图名称不能重复',
    );
    for (const x of list) {
      const a = x.prices;
      assert(x.density === undefined || ['normal', 'tight', 'loose'].includes(x.density));
      assert(x.image === undefined || typeof x.image === 'boolean');
      assert(
        x.sort === undefined ||
          (object(x.sort) &&
            typeof x.sort.desc === 'boolean' &&
            (defs.has(x.sort.key) || ['name', 'warning', 'missing'].includes(x.sort.key))),
      );
      assert(
        x.name.trim() !== '全部产品' &&
          typeof x.query === 'string' &&
          VIEW_MODES.includes(x.mode) &&
          object(x.filter) &&
          object(a),
        '视图配置无效',
      );
      assert(
        Object.entries(x.filter).every(([key, v]) =>
          key === 'conditions'
            ? Array.isArray(v) &&
              v.every(
                (t) =>
                  object(t) &&
                  defs.has(t.key) &&
                  ['包含', '不包含', '等于', '大于', '小于', '区间', '已填写', '未填写'].includes(t.op) &&
                  [t.op, t.value, t.end].every((w) => typeof w === 'string'),
              )
            : key === 'incomplete'
              ? typeof v === 'boolean'
              : (key === 'skuQuery' || fields.some((f) => f.key === key)) && typeof v === 'string',
        ),
      );
      assert(
        ['status', 'category', 'brand', 'form', 'priority', 'audience', 'skuQuery'].every(
          (k) => typeof Reflect.get(x.filter, k) === 'string',
        ),
      );
      assert(a.price === undefined || ['matrix', 'segment', 'range', 'min', 'none'].includes(a.price));
      assert(a.qty === undefined || (Number.isSafeInteger(a.qty) && a.qty > 0));
      assert(a.secondary === undefined || (strings(a.secondary) && a.secondary.length <= 2));
      for (const key of [a.source, ...(a.secondary ?? [])])
        assert(key === undefined || sku.some((f) => f.key === key && !['text', 'count'].includes(f.kind)));
    }
  }
  assert(strings(c.templates.flatMap((t) => t.categories)), '一个品类只能关联一个模板');
  for (const t of c.templates) {
    assert(strings(t.categories) && strings(t.groups) && object(t.rules));
    for (const [key, r] of Object.entries(t.rules)) {
      const f = defs.get(key);
      if (!f || !object(r)) throw Error('规则引用未知字段');
      for (const [k, v] of Object.entries(r)) {
        assert(
          ['initial', 'group', 'hint', 'help', 'unit'].includes(k)
            ? typeof v === 'string'
            : ['duplicate', 'required'].includes(k)
              ? typeof v === 'boolean'
              : ['min', 'max', 'digits'].includes(k) && Number.isFinite(v),
        );
      }
      assert(!r.group || t.groups.includes(r.group));
      assert(
        r.digits == null || (Number.isInteger(r.digits) && r.digits >= 0 && r.digits <= 12),
        '小数位应为 0～12',
      );
      assert(r.min == null || r.max == null || r.min <= r.max, '最小值不能超过最大值');
      if (r.initial && !('scope' in f)) assert(!ruleError(r.initial, r, f), f.label + '默认值不符合填写规则');
      if (r.initial && 'scope' in f) {
        const record = { [key]: parseValue(r.initial, f) };
        assert(!ruleError(valueOf(record, f), r, f), f.label + '默认值超出范围');
      }
    }
  }
  for (const key of Object.keys(c.layouts)) assert(Object.hasOwnProperty.call(views, key));
  for (const l of [...c.templates, ...Object.values(c.layouts)]) {
    assert(object(l));
    const allowed = [
      'appearance',
      'order',
      'hidden',
      'widths',
      'freeze',
      'right',
      'image',
      'count',
      'tags',
      'warnings',
      'missing',
      'code',
      'barcode',
      'quantity',
      'limit',
      'skuLimit',
      'density',
      'price',
      'source',
    ];
    if (c.templates.includes(l as Template)) allowed.push('id', 'name', 'categories', 'rules', 'groups');
    assert(
      Object.keys(l).every((k) => allowed.includes(k)),
      '设置中存在未识别的项目',
    );
    for (const a of [l.order, l.hidden]) if (a !== undefined) assert(strings(a) && a.every((k) => defs.has(k)));
    if (l.widths !== undefined)
      assert(
        object(l.widths) &&
          Object.entries(l.widths).every(
            ([k, v]) => (defs.has(k) || k === 'name') && Number.isFinite(v) && v >= 60 && v <= 1200,
          ),
      );
    for (const v of [l.limit, l.skuLimit, l.freeze])
      assert(v === undefined || (Number.isSafeInteger(v) && v >= 0 && v <= 1000), '显示数量应为 0～1000 的整数');
    for (const v of [l.right, l.image, l.count, l.tags, l.warnings, l.missing, l.code, l.barcode, l.quantity])
      assert(v === undefined || typeof v === 'boolean');
    assert(l.source === undefined || sku.some((f) => !['count', 'text'].includes(f.kind) && f.key === l.source));
    assert(
      l.price === undefined ||
        ['matrix', 'segment', 'both', 'range', 'min', 'spec', 'all', 'none'].includes(l.price),
    );
    assert(l.density === undefined || ['normal', 'tight', 'loose'].includes(l.density));
  }
  if (s.changes !== undefined) {
    assert(Array.isArray(s.changes));
    for (const change of s.changes) {
      assert(object(change) && defs.has(change.key), '待应用的操作引用了未知字段');
      if (change.copyFrom !== undefined)
        assert(
          defs.has(change.copyFrom) && scope(defs.get(change.key)!) === scope(defs.get(change.copyFrom)!),
          '只能在同一层级复制字段值',
        );
      if (change.fill !== undefined) assert(typeof change.fill === 'string', '填充值无效');
      if (change.rename !== undefined)
        assert(
          object(change.rename) && Object.values(change.rename).every((x) => typeof x === 'string' && x.trim()),
          '选项替换无效',
        );
    }
  }
  validatePricing(c, sku);
  if (c.exports !== undefined) validateExports(c.exports);
  return { fields, skuFields: sku, config: c, ...(s.changes && { changes: s.changes }) };
}
export function mergeSetup(local: Setup, raw: unknown): Setup {
  if (!raw || typeof raw !== 'object' || !('format' in raw) || raw.format !== 'product-library-settings/1')
    throw Error('请选择产品库设置 JSON');
  const incoming = raw as unknown as Setup;
  if (!Array.isArray(incoming.fields) || !Array.isArray(incoming.skuFields)) throw Error('缺少字段定义');
  const next = validateSetup({ fields: incoming.fields, skuFields: incoming.skuFields, config: incoming.config });
  for (const f of allFields(local)) {
    const other = allFields(next).find((g) => g.key === f.key);
    if (!other) {
      if ('scope' in f) next.skuFields.push(clone(f));
      else next.fields.push(clone(f));
    } else if (scope(f) !== scope(other) || ('kind' in f && 'kind' in other && f.kind !== other.kind))
      throw Error(f.label + ' 类型或层级冲突');
  }
  return validateSetup(next);
}

// 只接受可以逐字往返的转换，编码前导零和精度不允许丢失。
export function convertValues(products: Product[], before: Setup, after: Setup, apply = false) {
  const conflicts = new Set<string>();
  let changed = 0;
  const fields = new Map(allFields(after).map((f) => [f.key, f]));
  for (const old of allFields(before)) {
    const f = fields.get(old.key);
    if (!f || scope(f) !== scope(old)) throw Error('不能删除字段定义或变更所属层级');
    const changeKind = 'kind' in old && 'kind' in f && old.kind !== f.kind;
    if (!changeKind && f.format === old.format) continue;
    if (changeKind && !old.key.startsWith('extra_')) throw Error('不能变更内置规格字段类型');
    for (const p of products) {
      const records = !('scope' in f) ? [p] : f.scope === 'sku' ? p.skus : p.skus.flatMap((s) => s.rows);
      for (const obj of records) {
        const v = Reflect.get(obj, f.key);
        if (v == null) continue;
        if (v === '') {
          if (changeKind && 'kind' in f && f.kind === 'number') {
            changed++;
            if (apply) Reflect.set(obj, f.key, null);
          }
          continue;
        }
        const text = String(v);
        const next = changeKind ? ('kind' in f && f.kind === 'number' ? Number(v) : text) : v;
        const numeric = f.format === 'number' || f.format === 'percent' || typeof next === 'number';
        if ((numeric && (!Number.isFinite(Number(v)) || String(Number(v)) !== text)) || formatError(text, f)) {
          const sku = p.skus.find((s) => s === obj || s.rows.includes(obj as PriceRow));
          conflicts.add([p.name || p.id, sku?.spec || sku?.id, f.label + '：' + text].filter(Boolean).join(' / '));
          continue;
        }
        changed++;
        if (apply && next !== v) Reflect.set(obj, f.key, next);
      }
    }
  }
  if (conflicts.size) throw Error('无法无损转换，请先核对以下产品：\n' + [...conflicts].join('\n'));
  return changed;
}

export function dependencies(s: Setup, key: string) {
  const c = s.config,
    p = c.pricing;
  const uses = (l: Layout) =>
    l.order?.includes(key) ||
    l.hidden?.includes(key) ||
    l.appearance?.secondary?.includes(key) ||
    l.appearance?.description === key ||
    l.source === key ||
    l.widths?.[key] != null;
  const result: string[] = [];
  for (const t of c.templates) if (t.rules[key] || uses(t)) result.push('产品模板 · ' + t.name);
  for (const [v, l] of Object.entries(c.layouts)) if (uses(l)) result.push('显示设置 · ' + views[v as View]);
  if (
    p?.dimension === key ||
    p?.external === key ||
    p?.quick?.includes(key) ||
    p?.details?.includes(key) ||
    p?.styles?.[key]
  )
    result.push('价格显示');
  for (const t of c.exports?.templates ?? []) if (t.keys.includes(key)) result.push('导出模板 · ' + t.name);
  for (const v of c.savedViews ?? [])
    if (
      v.sort?.key === key ||
      Reflect.get(v.filter, key) ||
      v.filter.conditions?.some((t) => t.key === key) ||
      v.prices.source === key ||
      v.prices.secondary?.includes(key)
    )
      result.push('已保存视图 · ' + v.name);
  if (
    key === 'tmallPrice' &&
    (!p?.external || ['masonry', 'grid', 'list'].some((v) => !c.layouts[v as View]?.source))
  )
    result.push('默认售价');
  return result;
}
