import { expect, it } from 'vitest';
import { type FieldExtras, type SkuField, type ProductField } from '../src/types';
import { formatError, formatted, fieldColor, normalizedInput } from '../src/domain/fields';
import { clone, convertValues, setup, validateSetup, ruleError, mergeSetup } from '../src/domain/config';
import { displayValue, parseValue, SKU_FIELDS } from '../src/domain/sku';
import { emptyProduct, emptySku, emptyRow } from '../src/domain/product';

const pct: SkuField = {
  key: 'extra_pct',
  label: '百分比',
  scope: 'row',
  kind: 'number',
  format: 'percent',
  digits: 2,
};
it('自定义百分比按百分数原值，内置扣点和原始精度不变', () => {
  const row = { ...emptyRow(), extra_pct: 15.6789 };
  expect(parseValue('15％', pct)).toBe(15);
  expect(parseValue('154', pct)).toBe(154);
  expect(parseValue('-25%', pct)).toBe(-25);
  expect(parseValue('5%', SKU_FIELDS.find((f) => f.key === 'commission')!)).toBe(0.05);
  expect(displayValue(row, pct)).toBe('15.6789%');
  expect(formatted(pct, row.extra_pct)).toBe('15.68%');
  expect(normalizedInput(pct, ' 12% ')).toBe('12');
  for (const v of ['%', '15%%']) expect(ruleError(normalizedInput(pct, v), {}, pct)).toBeTruthy();
  expect(ruleError('15%', { max: 14 }, pct)).toBeTruthy();
  expect(ruleError(0, { required: true }, pct)).toBe('');
  expect(() => parseValue('%%', pct)).toThrow();
});
it('三层格式配置及临时指令可验证，外部设置不能注入写入操作', () => {
  const s = setup({});
  const extras: FieldExtras = {
    format: 'multi',
    options: ['A', 'B'],
    inactive: ['B'],
    optionColors: { A: '#0022ff' },
  };
  s.fields.push({ ...extras, key: 'custom_src', label: '来源' });
  s.skuFields.push({ ...extras, key: 'extra_src', label: '来源', scope: 'sku', kind: 'text' }, pct);
  s.changes = [{ key: 'custom_src', fill: 'A' }];
  const d = validateSetup(s);
  expect(d.changes).toEqual(s.changes);
  expect(mergeSetup(setup({}), { ...s, format: 'product-library-settings/1' }).changes).toBeUndefined();
  expect(d.skuFields.find((f) => f.key === 'extra_src')).toMatchObject(extras);
  expect(formatError('A、B', extras)).toBeTruthy();
  expect(fieldColor(extras, 'A')).toBe('#0022ff');
  expect(fieldColor(extras, 'toString')).toBeUndefined();
  const bad = clone(s);
  bad.skuFields[bad.skuFields.length - 1].conditions = [{ op: 'eq', value: 1, color: 'red' }];
  expect(() => validateSetup(bad)).toThrow();
  s.fields[s.fields.length - 1].inactive = ['C'];
  expect(() => validateSetup(s)).toThrow();
});
it('颜色按原值判断，前后缀和小数位仅用于显示', () => {
  const n: ProductField = {
    key: 'custom_mass',
    label: '重量',
    format: 'number',
    digits: 2,
    prefix: '约',
    suffix: 'g',
    conditions: [{ op: 'gt', value: 5, color: '#112233' }],
  };
  expect(formatted(n, '5.001')).toBe('约5.00g');
  expect(fieldColor(n, '5.001')).toBe('#112233');
  expect(formatted(n, 0)).toBe('约0.00g');
  expect(formatted(n, null)).toBe('');
  expect(fieldColor(n, '')).toBeUndefined();
});
it('日期、年月、日期时间和多图路径执行格式校验', () => {
  const f: ProductField = { key: 'custom_time', label: '时间', format: 'datetime', dateStyle: 'cn' };
  expect(formatted(f, '2024-02-29T18:05')).toBe('2024年02月29日 18:05');
  expect(formatted({ ...f, dateStyle: 'slash' }, '2024-02-29T18:05')).toBe('2024/02/29 18:05');
  expect(formatError('2025-02-29T18:05', f)).toBeTruthy();
  expect(formatError('2024-02-29T24:00', f)).toBeTruthy();
  expect(formatError('2025-13', { format: 'month' })).toBeTruthy();
  expect(formatError('a.png\nb.jpg', { format: 'images' })).toBe('');
  expect(formatError('a.png\n../b.jpg', { format: 'images' })).toBeTruthy();
});
it('转换检查覆盖产品及规格，空白数字归一为 null', () => {
  const old = setup({});
  old.fields.push({ key: 'custom_id', label: '编号' });
  old.skuFields.push({ key: 'extra_empty', label: '小计', kind: 'text', scope: 'sku' });
  const next = clone(old);
  next.fields[next.fields.length - 1].format = 'number';
  next.skuFields[next.skuFields.length - 1].kind = 'number';
  const p = emptyProduct();
  p.custom_id = '001';
  p.skus = [{ ...emptySku(), extra_empty: '' }];
  expect(() => convertValues([p], old, next)).toThrow(/001/);
  p.custom_id = '12';
  expect(convertValues([p], old, next, true)).toBe(2);
  expect(p.skus[0].extra_empty).toBeNull();
  expect(p.custom_id).toBe('12');
});
