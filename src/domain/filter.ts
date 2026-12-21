import { entryValue, SKU_FIELDS, fieldValue } from './sku';
import { missingFields } from './product';
import { isCustom } from './fields';
import { PRODUCT_TEXT_FIELDS, type CustomKey, type ProductField, type FilterState, type Product } from '../types';

export const ATTRIBUTE_FILTER_KEYS = ['status', 'priority', 'category', 'brand', 'form', 'audience'] as const;
export type AttributeFilterKey = (typeof ATTRIBUTE_FILTER_KEYS)[number] | CustomKey;

export function filterFields(fields: ProductField[]) {
  return fields.filter(
    (f): f is ProductField & { key: AttributeFilterKey } =>
      !f.removed && (isCustom(f.key) ? !f.wide : ATTRIBUTE_FILTER_KEYS.some((k) => k === f.key)),
  );
}

export function emptyFilter(): FilterState {
  return { status: '', priority: '', category: '', brand: '', form: '', audience: '', skuQuery: '' };
}

// Q3：忽略首尾空白与英文字母大小写
export function compareKey(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.trim().toLowerCase();
}

export function isFilterActive(f: FilterState): boolean {
  return !!f.conditions?.length || !!f.incomplete || Object.values(f).some((v) => compareKey(v) !== '');
}

// 候选值只来自全库产品，搜索和其他条件不改变可选范围。
export function collectFilterOptions(products: Product[], key: AttributeFilterKey): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (raw: unknown): void => {
    if (typeof raw !== 'string') return;
    const display = raw.trim();
    if (!display) return;
    const k = compareKey(display);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(display);
  };
  products.forEach((p) => add(p[key]));
  return out;
}

export function currentFilters(products: Product[], fields: ProductField[], previous: FilterState) {
  const filter = emptyFilter();
  filter.skuQuery = previous.skuQuery;
  if (previous.conditions) filter.conditions = previous.conditions;
  if (previous.incomplete) filter.incomplete = true;
  const groups = filterFields(fields).map((field) => {
    const options = collectFilterOptions(products, field.key);
    const active = compareKey(previous[field.key]);
    if (active) filter[field.key] = options.find((v) => compareKey(v) === active) ?? '';
    return { ...field, options };
  });
  return { filter, groups };
}

export type FilterGroup = ReturnType<typeof currentFilters>['groups'][number];

export function productMatchesAttributes(
  product: Product,
  filter: FilterState,
  fields: ProductField[] = PRODUCT_TEXT_FIELDS,
  skuFields = SKU_FIELDS,
): boolean {
  for (const { key, removed } of fields) {
    if (removed || !(key in filter)) continue;
    const wanted = compareKey(filter[key as AttributeFilterKey]);
    if (!wanted) continue;
    const actual = compareKey(product[key]);
    if (actual !== wanted) return false;
  }
  if (filter.conditions?.length && !matchesConditions(product, filter.conditions, skuFields)) return false;
  if (filter.incomplete && !missingFields(product, fields, skuFields).length) return false;
  if (filter.skuQuery) {
    const q = compareKey(filter.skuQuery);
    if (!q) return true;
    if (!skuSearch(product, skuFields).includes(q)) return false;
  }
  return true;
}

function skuSearch(product: Product, fields: typeof SKU_FIELDS) {
  const searchable = fields.filter((f) => !f.removed && (f.kind === 'text' || f.key.startsWith('extra_')));
  return product.skus
    .flatMap((s) =>
      searchable.flatMap((f) => (f.scope === 'sku' ? [fieldValue(s, f)] : s.rows.map((r) => fieldValue(r, f)))),
    )
    .join(' ')
    .toLowerCase();
}

// 全文搜索包括已启用的自定义属性。
export function productMatchesText(
  product: Product,
  query: string,
  fields: ProductField[] = PRODUCT_TEXT_FIELDS,
  skuFields = SKU_FIELDS,
): boolean {
  const q = compareKey(query);
  if (!q) return true;
  const skuText = skuSearch(product, skuFields);
  const attrs = fields.filter((f) => !f.removed && (f.key === 'brand' || f.key === 'category' || isCustom(f.key)));
  const hay = [product.name, product.description, ...attrs.map((f) => product[f.key]), skuText]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

export function filterProducts(
  products: Product[],
  filter: FilterState,
  query = '',
  fields: ProductField[] = PRODUCT_TEXT_FIELDS,
  skuFields = SKU_FIELDS,
): Product[] {
  return products.filter(
    (p) =>
      productMatchesText(p, query, fields, skuFields) && productMatchesAttributes(p, filter, fields, skuFields),
  );
}

type Condition = NonNullable<FilterState['conditions']>[number];
export function matchesConditions(p: Product, conditions: Condition[], fields = SKU_FIELDS) {
  const tests = conditions.map((c) => ({ c, f: fields.find((f) => f.key === c.key) }));
  const match = (v: unknown, c: Condition) => {
    const text = String(v ?? '')
        .trim()
        .toLowerCase(),
      wanted = compareKey(c.value);
    if (c.op === '未填写') return !text;
    if (c.op === '已填写') return !!text;
    if (!wanted) return true;
    if (c.op === '包含') return text.includes(wanted);
    if (c.op === '不包含') return !text.includes(wanted);
    if (typeof v !== 'number') return text === wanted;
    return c.op === '大于'
      ? v > Number(wanted)
      : c.op === '小于'
        ? v < Number(wanted)
        : c.op === '区间'
          ? v >= Number(wanted) && (!c.end || v <= Number(c.end))
          : v === Number(wanted);
  };
  if (!tests.every(({ f, c }) => f || match(Reflect.get(p, c.key), c))) return false;
  const sku = tests.filter((t) => t.f?.scope === 'sku'),
    row = tests.filter((t) => t.f?.scope === 'row');
  if (!sku.length && !row.length) return true;
  return (p.skus.length ? p.skus : [undefined]).some(
    (s) =>
      sku.every(({ f, c }) => match(s ? entryValue(s, f!) : null, c)) &&
      (!row.length ||
        (s?.rows.length ? s.rows : [undefined]).some((r) =>
          row.every(({ f, c }) => match(r ? entryValue(r, f!) : null, c)),
        )),
  );
}
