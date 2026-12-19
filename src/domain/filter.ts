import type { FilterState, Product } from '../types';

export const ATTRIBUTE_FILTER_KEYS = ['status', 'priority', 'category', 'brand', 'form', 'audience'] as const;
export type AttributeFilterKey = (typeof ATTRIBUTE_FILTER_KEYS)[number];

export function emptyFilter(): FilterState {
  return { status: '', priority: '', category: '', brand: '', form: '', audience: '', skuQuery: '' };
}

// Q3：忽略首尾空白与英文字母大小写
export function compareKey(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.trim().toLowerCase();
}

export function isFilterActive(f: FilterState): boolean {
  return ATTRIBUTE_FILTER_KEYS.some((k) => compareKey(f[k]) !== '') || compareKey(f.skuQuery) !== '';
}

/**
 * 属性菜单选项：按比较值去重，保留首个显示文本（trim 后显示），空白无独立选项；
 * fallback（原枚举默认值）在未见过的比较值后追加，显示文本沿用默认值。
 */
export function collectFilterOptions(
  products: Product[],
  key: AttributeFilterKey,
  fallback: string[] = []
): string[] {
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
  products.forEach((p) => add((p as unknown as Record<string, unknown>)[key]));
  fallback.forEach((v) => add(v));
  return out;
}

export function productMatchesAttributes(product: Product, filter: FilterState): boolean {
  for (const key of ATTRIBUTE_FILTER_KEYS) {
    const wanted = compareKey(filter[key]);
    if (!wanted) continue;
    const actual = compareKey((product as unknown as Record<string, unknown>)[key]);
    if (actual !== wanted) return false;
  }
  if (filter.skuQuery) {
    const q = compareKey(filter.skuQuery);
    if (!q) return true;
    const hay = product.skus
      .map((s) => [s.code, s.barcode, s.spec].join(' '))
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

// 全文搜索保持原有范围：名称、描述、品牌、品类、SKU 编码/条形码/规格
export function productMatchesText(product: Product, query: string): boolean {
  const q = compareKey(query);
  if (!q) return true;
  const skuText = product.skus.map((s) => [s.code, s.barcode, s.spec].join(' ')).join(' ');
  const hay = [product.name, product.description, product.brand, product.category, skuText]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

export function filterProducts(products: Product[], filter: FilterState, query = ''): Product[] {
  return products.filter((p) => productMatchesText(p, query) && productMatchesAttributes(p, filter));
}
