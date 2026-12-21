import { it, expect } from 'vitest';
import { emptySku, emptyProduct, emptyRow } from '../src/domain/product';
import { setup, validateSetup } from '../src/domain/config';
import { SKU_FIELDS } from '../src/domain/sku';
import { loadAndMigrate } from '../src/storage/migration';
import { MemIO } from './helpers/memio';
import { quantities, selection, indexed, range, quote, format, mode } from '../src/domain/card-prices';
const t = setup({}).config.templates[0],
  f = SKU_FIELDS.find((x) => x.key === 'tmallPrice')!;
const sku = {
  ...emptySku(),
  rows: [8, 2, 8, 3].map((qty, i) => ({ ...emptyRow(), qty, tmallPrice: [10, 0, 15, null][i] })),
};
it('groups duplicate quantities without changing source indices', () => {
  expect(quantities([sku])).toEqual([2, 3, 8]);
  expect(indexed(sku).get(8)).toEqual([0, 2]);
  expect(quantities([])).toEqual([]);
});
it('uses preferred, minimum or explicit selection', () => {
  expect(selection([2, 3], 3)).toBe(3);
  expect(selection([2, 3], 1)).toBe(2);
  expect(selection([2, 3], 1, 7)).toBe(7);
});
it('distinguishes missing, blank, zero and ranges', () => {
  expect([[], [3], [1], [0, 2]].map((ids) => range(sku, ids, f, t, {}))).toEqual([
    '—',
    '待填写',
    '¥0',
    '¥10～¥15',
  ]);
});
it('formats negative prices and raw clipboard values', () => {
  expect(format(-1.5, f, t, { styles: { tmallPrice: { format: 'usd' } } })).toBe('-$1.50');
  expect(format(0, f, t, {}, true)).toBe('0');
});
it('limits whole quotes to the selected sales field', () => {
  expect(quote(emptyProduct(), [sku], f, t, {})).toContain('8件 ¥15');
  expect(() => quote(emptyProduct(), [sku], f, t, { external: 'other' })).toThrow();
});
it('rejects invalid field colors', () => {
  const s = setup({});
  s.config.pricing = { styles: { tmallPrice: { light: 'red;' } } };
  expect(() => validateSetup(s)).toThrow();
});
it('maps legacy modes', () =>
  expect(['all', 'spec', 'both', 'min', 'none'].map(mode)).toEqual([
    'matrix',
    'segment',
    'segment',
    'min',
    'none',
  ]));
it('backs up v4 and preserves manual values', async () => {
  const s = setup({});
  s.config.layouts.grid = { price: 'all', skuLimit: 2 };
  const products = [{ ...emptyProduct(), name: '测试', skus: [sku] }];
  const raw = JSON.stringify({ ...s, products, schemaVersion: 4, viewMode: 'grid' });
  const io = new MemIO({ 'data.json': raw });
  const result = await loadAndMigrate(io, 'data.json', 'backups');
  expect(result.status).toBe('migrated');
  expect(await io.read(result.backupPath!)).toBe(raw);
  expect(result.data!.products).toEqual(products);
  expect(result.data!.config!.layouts.grid).toMatchObject({ price: 'matrix', skuLimit: 2 });
});
