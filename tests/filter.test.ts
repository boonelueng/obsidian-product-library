import { describe, expect, it } from 'vitest';
import {
  collectFilterOptions,
  compareKey,
  currentFilters,
  emptyFilter,
  filterProducts,
  isFilterActive,
  productMatchesAttributes,
} from '../src/domain/filter';
import { emptyProduct } from '../src/domain/product';
import { PRODUCT_TEXT_FIELDS, type Product } from '../src/types';

function product(partial: Partial<Product>): Product {
  return { ...emptyProduct(), id: Math.random().toString(36), ...partial };
}

describe('F1 属性比较忽略空白与大小写、选项去重', () => {
  const products = [
    product({ name: 'p1', brand: 'ABC' }),
    product({ name: 'p2', brand: 'abc' }),
    product({ name: 'p3', brand: ' ABC ' }),
    product({ name: 'p4', brand: '' }),
    product({ name: 'p5', brand: '   ' }),
  ];

  it('compareKey 去首尾空白并忽略英文大小写', () => {
    expect(compareKey('  AbC ')).toBe('abc');
    expect(compareKey('')).toBe('');
    expect(compareKey('中文 Brand')).toBe('中文 brand');
  });

  it('只有一个 ABC 选项，空白不生成选项，产品原文不变', () => {
    const options = collectFilterOptions(products, 'brand');
    expect(options).toEqual(['ABC']);
    expect(products.map((p) => p.brand)).toEqual(['ABC', 'abc', ' ABC ', '', '   ']);
  });

  it('选择该选项能匹配前三项且不匹配空白值', () => {
    const f = { ...emptyFilter(), brand: 'ABC' };
    const matched = products.filter((p) => productMatchesAttributes(p, f)).map((p) => p.name);
    expect(matched).toEqual(['p1', 'p2', 'p3']);
  });

  it('任意大小写/空白的筛选值等价', () => {
    for (const v of ['ABC', 'abc', '  AbC  ']) {
      const f = { ...emptyFilter(), brand: v };
      expect(products.filter((p) => productMatchesAttributes(p, f)).map((p) => p.name)).toEqual(['p1', 'p2', 'p3']);
    }
    expect(isFilterActive({ ...emptyFilter(), brand: '   ' })).toBe(false);
  });

  it('没有产品时品牌和品类没有预设项，改名后旧品牌不会回来', () => {
    expect(currentFilters([], PRODUCT_TEXT_FIELDS, emptyFilter()).groups.every(g => !g.options.length)).toBe(true);
    const selected = { ...emptyFilter(), brand: '喜蛙', category: '茶叶', incomplete: true, skuQuery: '01' };
    const p = product({ brand: '新品牌', category: '茶叶' });
    const { groups, filter } = currentFilters([p], PRODUCT_TEXT_FIELDS, selected);
    expect(groups.find(g => g.key === 'brand')?.options).toEqual(['新品牌']);
    expect(filter).toEqual({ ...selected, brand: '' });
    expect(selected.brand).toBe('喜蛙');
  });

  it('只移除不再使用的值或不再可筛选的字段，名称用全库首个实际写法', () => {
    const origin = { key: 'custom_origin', label: '产地' } as const;
    const fields = [...PRODUCT_TEXT_FIELDS, origin];
    const selected = { ...emptyFilter(), brand: ' abc ', custom_origin: '浙江' };
    const p = product({ brand: 'ABC', custom_origin: '浙江' });
    const another = product({ brand: '新品牌' });
    const state = currentFilters([another, p], fields, selected);
    expect(state.filter).toMatchObject({ brand: 'ABC', custom_origin: '浙江' });
    expect(currentFilters([another], fields, state.filter).filter.custom_origin).toBe('');
    expect(currentFilters([p], PRODUCT_TEXT_FIELDS, state.filter).filter.custom_origin).toBeUndefined();
    expect(isFilterActive(currentFilters([], fields, selected).filter)).toBe(false);
  });
});

describe('F2 组合筛选与重置', () => {
  const p1 = product({
    id: '1',
    name: '醉解清',
    status: '在售',
    brand: '喜蛙',
    skus: [
      {
        id: 's1', spec: '16粒', code: '858', barcode: '111', supplyPrice: 1,
        rows: [{ qty: 1, redLine: 0, coupon: 0, discount: 0.8, tmallPrice: 10, shipping: 0, commission: 0, overrides: {} }],
      },
    ],
  });
  const p2 = product({ id: '2', name: '零 SKU', status: '下架', brand: '喜蛙', skus: [] });
  const p3 = product({
    id: '3', name: '别的', status: '在售', brand: '东光', skus: [],
  });
  const all = [p1, p2, p3];

  it('品牌 + 状态 + SKU 编码组合取交集', () => {
    const f = { ...emptyFilter(), brand: '喜蛙', status: '在售', skuQuery: '858' };
    expect(filterProducts(all, f).map((p) => p.id)).toEqual(['1']);
    const f2 = { ...emptyFilter(), brand: '喜蛙', status: '在售' };
    expect(filterProducts(all, f2).map((p) => p.id)).toEqual(['1']);
    const f3 = { ...emptyFilter(), brand: '喜蛙', status: '下架' };
    expect(filterProducts(all, f3).map((p) => p.id)).toEqual(['2']);
  });

  it('无 SKU 产品可按属性查找，SKU 搜索不匹配无 SKU 产品', () => {
    const f = { ...emptyFilter(), brand: '喜蛙' };
    expect(filterProducts(all, f).map((p) => p.id)).toEqual(['1', '2']);
    expect(productMatchesAttributes(p2, { ...emptyFilter(), skuQuery: '858' })).toBe(false);
    expect(productMatchesAttributes(p2, { ...emptyFilter(), skuQuery: '' })).toBe(true);
  });

  it('全文搜索保持原有范围（名称/描述/品牌/品类/SKU）', () => {
    expect(filterProducts(all, emptyFilter(), '醉解清').map((p) => p.id)).toEqual(['1']);
    expect(filterProducts(all, emptyFilter(), '858').map((p) => p.id)).toEqual(['1']);
    expect(filterProducts(all, emptyFilter(), '东光').map((p) => p.id)).toEqual(['3']);
  });

  it('重置后恢复全部', () => {
    const reset = emptyFilter();
    expect(filterProducts(all, reset).map((p) => p.id)).toEqual(['1', '2', '3']);
  });
});
