import { readExtras, formatError } from './fields';
import type { PriceRow, ProductField, Sku, SkuField, SkuScope } from '../types';

export const SKU_FIELDS: SkuField[] = [
  { scope: 'sku', key: 'spec', label: '规格', kind: 'text' },
  { scope: 'sku', key: 'code', label: '编码', kind: 'text' },
  { scope: 'sku', key: 'barcode', label: '条形码', kind: 'text' },
  { scope: 'sku', key: 'supplyPrice', label: '供货价', kind: 'number' },
  { scope: 'row', key: 'qty', label: '件数', kind: 'count' },
  { scope: 'row', key: 'tmallPrice', label: '天猫售价', kind: 'number' },
  { scope: 'row', key: 'redLine', label: '红线价', kind: 'number' },
  { scope: 'row', key: 'coupon', label: '优惠券', kind: 'number' },
  { scope: 'row', key: 'discount', label: '单品立减折扣', kind: 'discount' },
  { scope: 'row', key: 'shipping', label: '运税费', kind: 'number' },
  { scope: 'row', key: 'commission', label: '平台扣点', kind: 'percent' },
  { scope: 'row', key: 'AC', label: '成本', kind: 'number' },
  { scope: 'row', key: 'AF', label: '利润', kind: 'number' },
  { scope: 'row', key: 'profitRate', label: '利润率', kind: 'rate' },
  { scope: 'row', key: 'AG', label: '扣费后利润', kind: 'number' },
  { scope: 'row', key: 'afterRate', label: '扣费后利润率', kind: 'rate' },
  { scope: 'row', key: 'U', label: '红线均价', kind: 'number' },
  { scope: 'row', key: 'AB', label: '单品宝标价', kind: 'number' },
  { scope: 'row', key: 'AE', label: '天猫均价', kind: 'number' },
  { scope: 'row', key: 'AH', label: '推广成本', kind: 'number' },
  { scope: 'row', key: 'AK', label: '折后价', kind: 'number' },
  { scope: 'row', key: 'AL', label: '折让额', kind: 'number' },
  { scope: 'row', key: 'AM', label: '最终差额', kind: 'number' },
];

export function structural(key: string): boolean {
  return key === 'spec' || key === 'qty';
}

export function readSkuFields(raw: unknown, attrs: ProductField[]): SkuField[] {
  if (raw === undefined) raw = SKU_FIELDS;
  if (!Array.isArray(raw)) throw new Error('SKU 字段配置必须是数组');
  const keys = new Set<string>();
  const names = new Set<string>();
  const result = raw.map((f): SkuField => {
    const base = SKU_FIELDS.find((b) => b.key === f?.key);
    if (
      !f ||
      typeof f.key !== 'string' ||
      keys.has(f.key) ||
      (base
        ? f.kind !== base.kind || f.scope !== base.scope
        : !/^extra_[\w-]+$/.test(f.key) ||
          !['sku', 'row'].includes(f.scope) ||
          !['number', 'text'].includes(f.kind)) ||
      (f.removed !== undefined && typeof f.removed !== 'boolean') ||
      (structural(f.key) && f.removed)
    ) {
      throw new Error('SKU 字段标识或类型有误，规格和件数必须保留');
    }
    const label = typeof f.label === 'string' ? f.label.trim() : '';
    if (!label || /[\r\n\t]|^[=+@-]/.test(label))
      throw new Error('请填写有效的单行名称，不能以 =、+、- 或 @ 开头');
    const name = f.scope + ':' + label.toLowerCase();
    if (['产品', '描述', '视频', '六面图', '预警', '资料待核对'].includes(label) || names.has(name))
      throw new Error('名称已存在，请更名或重新启用同名字段');
    names.add(name);
    keys.add(f.key);
    const extras = readExtras(f, !base);
    if (
      (f.wide && f.kind !== 'text') ||
      extras.format === 'toggle' ||
      (extras.format && ['number', 'percent'].includes(extras.format) !== (f.kind === 'number'))
    )
      throw Error('SKU 类型与填写方式不匹配');
    return { scope: f.scope, key: f.key, label, kind: f.kind, ...extras, ...(f.removed && { removed: true }) };
  });
  if (SKU_FIELDS.some((f) => !keys.has(f.key))) throw new Error('SKU 内置字段配置不完整');
  return result;
}

export function visibleFields(scope: SkuScope, fields = SKU_FIELDS) {
  return fields
    .filter((f) => !f.removed && f.scope === scope)
    .sort((a, b) => Number(structural(b.key)) - Number(structural(a.key)));
}

export function enabled(key: string, fields = SKU_FIELDS) {
  return fields.some((f) => f.key === key && !f.removed);
}

export function fieldValue(record: PriceRow | Sku, field: SkuField): number | string | null {
  return Reflect.get(record, field.key) ?? null;
}

export function unit({ kind, format }: SkuField) {
  return kind === 'discount' ? '折' : kind === 'percent' || kind === 'rate' || format === 'percent' ? '%' : '';
}

export function entryValue(record: PriceRow | Sku, field: SkuField) {
  const v = fieldValue(record, field);
  if (typeof v !== 'number') return v;
  const scale = field.kind === 'discount' ? 10 : field.kind === 'percent' ? 100 : 1;
  return scale === 1 ? v : Number((v * scale).toPrecision(15));
}

export function displayValue(record: PriceRow | Sku, field: SkuField): string {
  const value = entryValue(record, field);
  return value === null ? '' : value + unit(field);
}

export function parseValue(input: string, field: SkuField) {
  if (field.kind === 'text') {
    const issue = formatError(input, field);
    if (issue) throw Error(issue);
    return input;
  }
  let s = input.trim().replace('％', '%');
  if (!s && field.kind !== 'count') return null;
  if (unit(field) && s.endsWith(unit(field))) s = s.slice(0, -1).trim();
  const n = Number(s);
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) || !Number.isFinite(n))
    throw new Error('请输入有效数字');
  if (field.kind === 'count' && (!Number.isSafeInteger(n) || n < 1)) throw new Error('件数应为正整数');
  if (field.kind === 'discount' || field.kind === 'percent') {
    const scale = field.kind === 'discount' ? 10 : 100;
    if (n < 0 || n > scale) throw new Error('请输入 0 到 ' + scale + unit(field));
    return n / scale;
  }
  return n;
}

export function priceWarning(row: PriceRow, fields = SKU_FIELDS): string {
  const issues = [];
  if (enabled('AF', fields) && (row.AF ?? 0) < 0) issues.push('亏损');
  if (enabled('tmallPrice', fields)) {
    if ((row.tmallPrice ?? 0) <= 0) issues.push('待定价');
    else if (enabled('redLine', fields) && (row.tmallPrice ?? 0) < (row.redLine ?? 0)) issues.push('低于红线价');
  }
  return issues.join(' · ');
}
