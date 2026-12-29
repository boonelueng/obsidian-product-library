import { expect, it } from 'vitest';
import { setup, validateSetup, ruleError, valueOf } from '../src/domain/config';
import { emptyProduct, emptySku } from '../src/domain/product';
import { normalizedInput } from '../src/domain/fields';
import { parseValue } from '../src/domain/sku';
import type { FieldExtras, SkuField } from '../src/types';
import { checkProductData } from '../src/storage/migration';
import { defaults, matrix } from '../src/export/csv';
const cases: [FieldExtras, string][] = [
  [{}, '00123'],
  [{ wide: true }, '行一\n行二'],
  [{ format: 'number' }, '12.3456'],
  [{ format: 'percent' }, '-15.625%'],
  [{ format: 'single', options: ['甲', '乙'] }, '甲'],
  [{ format: 'multi', options: ['甲', '乙'] }, '甲、乙'],
  [{ format: 'date' }, '2028-02-29'],
  [{ format: 'month' }, '2027-12'],
  [{ format: 'datetime' }, '2027-12-12T14:25'],
  [{ format: 'url' }, 'https://example.org/a'],
  [{ format: 'color' }, '#AABBCC'],
  [{ format: 'image' }, '图/a.png'],
  [{ format: 'images' }, '图/a.png\n图/b.jpg'],
];
it.each(cases)('三层字段填写、存储校验和导出 %j', (extra, text) => {
  const s = setup({}),
    p = emptyProduct(),
    sku = emptySku(),
    row = sku.rows[0];
  p.name = '测试';
  p.skus = [sku];
  s.fields.push({ ...extra, key: 'custom_a', label: '甲属性' });
  p.custom_a = normalizedInput(extra, text);
  for (const scope of ['sku', 'row'] as const) {
    const field: SkuField = {
      ...extra,
      key: 'extra_' + scope,
      label: scope,
      scope,
      kind: ['number', 'percent'].includes(extra.format ?? '') ? 'number' : 'text',
    };
    s.skuFields.push(field);
    const target = scope === 'sku' ? sku : row;
    Reflect.set(target, field.key, parseValue(text, field));
    expect(ruleError(valueOf(target, field), { required: true }, field)).toBe('');
  }
  const validated = validateSetup(s);
  const result = checkProductData(
    JSON.parse(JSON.stringify({ ...validated, products: [p], schemaVersion: 7, viewMode: 'table' })),
  );
  expect(result.status).not.toBe('error');
  const m = matrix([p], validated, {
    ...defaults(validated).templates[0],
    keys: ['custom_a', 'extra_sku', 'extra_row'],
  });
  expect(m.row(0).map((x) => String(x).replace(/^'/, ''))).toEqual(Array(3).fill(normalizedInput(extra, text)));
});
