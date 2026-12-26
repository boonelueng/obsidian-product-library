import { it, expect } from 'vitest';
import { setup, validateSetup, ruleError } from '../src/domain/config';
import { review } from '../src/domain/review';
import { emptySku, emptyProduct, emptyRow, missingFields } from '../src/domain/product';
import { matrix, defaults } from '../src/export/csv';
import type { ProductField } from '../src/types';
it('按模板定位重复、缺失与越界，空 SKU 无虚构缺项', () => {
  const s = setup({});
  s.config.templates[0].rules = { brand: { required: true }, code: { duplicate: true }, tmallPrice: { min: 1 } };
  const p = emptyProduct();
  expect(missingFields(p)).not.toContain('SKU');
  expect(review([p], s).map((x) => x.key)).toEqual(['brand']);
  p.brand = '茶';
  p.skus = [emptySku(), emptySku()];
  for (const x of p.skus) x.code = '001';
  p.skus[1].rows[0].tmallPrice = 0;
  const items = review([p], s);
  expect(items.filter((x) => x.reason === '值重复')).toHaveLength(2);
  expect(items.find((x) => x.index === 0)).toMatchObject({ key: 'tmallPrice', skuId: p.skus[1].id });
  s.config.templates[0].hidden = ['code'];
  expect(review([p], s)).toHaveLength(1);
});
it('自定义属性保留字符串且选项配置受校验', () => {
  const s = setup({});
  const f: ProductField = { key: 'custom_abc', label: '渠道', format: 'multi', options: ['甲', '乙'] };
  s.fields.push(f);
  expect(validateSetup(s).fields[s.fields.length - 1].options).toEqual(['甲', '乙']);
  expect(ruleError('甲、乙', {}, f)).toBe('');
  expect(ruleError('甲、甲', {}, f)).toBeTruthy();
  expect(ruleError('0', { min: 1 }, { ...f, format: 'number' })).toBeTruthy();
  for (const [format, v] of [
    ['date', '2025-02-29'],
    ['color', '#F'],
    ['toggle', '未知'],
    ['url', 'javascript:x'],
    ['single', '丙'],
  ] as const)
    expect(ruleError(v, {}, { ...f, format })).toBeTruthy();
  f.options = ['甲', '甲'];
  expect(() => validateSetup(s)).toThrow();
});
it('导出对重复档和零规格分别给出统计', () => {
  const s = setup({}),
    p = emptyProduct(),
    a = emptySku();
  a.rows.push(emptyRow());
  p.skus = [a];
  const m = matrix([p, emptyProduct()], s, defaults(s).templates[1]);
  expect(m).toMatchObject({ numbered: true, noSku: 1, rows: 2 });
});
it('仓库图片使用相对路径，禁止外部地址与越界路径', () => {
  const field: ProductField = { key: 'custom_photo', label: '配图', format: 'image' };
  expect(ruleError('图片/礼盒.jpg', {}, field)).toBe('');
  for (const raw of ['../外部.png', 'https://外部/a.png', 'file:///a.jpg', 'a.txt'])
    expect(ruleError(raw, {}, field)).toBeTruthy();
});
