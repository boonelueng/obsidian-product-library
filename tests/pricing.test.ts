import { expect, it, vi } from 'vitest';
import { copySku, emptyProduct, emptyRow, emptySku, normalizeCurrentProduct } from '../src/domain/product';
import { displayValue, parseValue, priceWarning, readSkuFields, SKU_FIELDS } from '../src/domain/sku';
import { checkProductData, createDefaultData, loadAndMigrate, normalizeStoredProduct } from '../src/storage/migration';
import { filterProducts, emptyFilter } from '../src/domain/filter';
import { Repository } from '../src/storage/repository';
import { MemIO } from './helpers/memio';
import { buildExportCsv, parseCsv } from './helpers/csv';
import { sheetLayout, tableLines } from '../src/ui/table';

const size = { key: 'extra_size', scope: 'sku', label: '尺寸', kind: 'text' } as const;
const cost = { key: 'extra_cost', scope: 'row', label: '包装费用', kind: 'number' } as const;
const get = (key: string) => SKU_FIELDS.find(f => f.key === key)!;
const fields = [...SKU_FIELDS, size, cost];
const product = () => ({ ...emptyProduct(), skus: [{ ...emptySku(), extra_size: '090X', rows: [
  { ...emptyRow(), extra_cost: 0, tmallPrice: 20, AC: 90, AF: 12.5, AG: -1.25, profitRate: -12, afterRate: 0 },
  { ...emptyRow(), extra_cost: 8, tmallPrice: 30, AF: null },
] }] });

it('新增档位只有件数，空白、零和负值在保存后保持不同', () => {
  const blank = emptyRow();
  expect(blank).toEqual({ id:expect.any(String), qty: 1, shipping: null, coupon: null, redLine: null, tmallPrice: null, discount: null, commission: null, overrides: {} });
  const p = product();
  const sku = copySku(p.skus[0]);
  sku.rows[0].tmallPrice = 0;
  sku.supplyPrice = 87;
  const reloaded = normalizeCurrentProduct(JSON.parse(JSON.stringify({ ...p, skus: [sku] })));
  expect(reloaded.skus[0].rows[0]).toMatchObject({ AC: 90, tmallPrice: 0, AF: 12.5, AG: -1.25, profitRate: -12, afterRate: 0 });
  expect(reloaded.skus[0].rows[1].AF).toBeNull();
  expect(p.skus[0].rows[0].tmallPrice).toBe(20);
  expect(reloaded.skus[0].rows.map(r => r.qty)).toEqual([1, 1]);
});

it.each([0, 1, 2])('版本 %i 升级与导入均只保留旧输入，原计算列为空，备份逐字一致', async schemaVersion => {
  const row = { ...emptyRow(), qty: 2, shipping: 15, commission: .05, discount: .8, tmallPrice: 38,
    AF: 33, AC: 82, profitRate: 50, overrides: { AF: { mode: 'div' } } };
  const p = { ...emptyProduct(), skus: [{ ...emptySku(), code: '001', supplyPrice: 9, rows: [row] }] };
  const raw = JSON.stringify({ schemaVersion, products: [p] });
  const io = new MemIO({ data: raw });
  const result = await loadAndMigrate(io, 'data', 'backup');
  expect(result.status).toBe('migrated');
  expect(await io.read(result.backupPath!)).toBe(raw);
  const saved = result.data!.products[0];
  expect(saved).toEqual(normalizeStoredProduct(p, schemaVersion));
  expect(saved.skus[0].rows[0]).toEqual({ ...emptyRow(), id:row.id, qty: 2, shipping: 15, commission: .05,
    discount: .8, tmallPrice: 38, overrides: row.overrides });
  expect((await loadAndMigrate(io, 'data', 'backup')).data).toEqual(result.data);
});

it.each([
  ['discount', '8折', .8, '8折'], ['discount', '8.5', .85, '8.5折'], ['discount', '10', 1, '10折'],
  ['commission', '5％', .05, '5%'], ['commission', '7.5', .075, '7.5%'],
  ['profitRate', '-13.4%', -13.4, '-13.4%'], ['afterRate', '0', 0, '0%'],
  ['AF', '', null, ''], ['AC', '0', 0, '0'], ['qty', '8', 8, '8'], ['barcode', '001', '001', '001'],
] as const)('录入 %s 的 %s', (key, input, value, expected) => {
  const f = get(key);
  expect(parseValue(input, f)).toBe(value);
  expect(displayValue({ ...emptyRow(), [key]: value }, f)).toBe(expected);
});

it('拦截小数件数、超限折扣、错误后缀和非法数字', () => {
  for (const s of ['0', '2.5', '-3', '', '3件']) expect(() => parseValue(s, get('qty'))).toThrow();
  for (const s of ['11折', '-1', '8%', '8折折']) expect(() => parseValue(s, get('discount'))).toThrow();
  for (const s of ['101%', 'NaN', '1e999', '%', '=5+1']) expect(() => parseValue(s, get('commission'))).toThrow();
});

it('两级自定义字段增删改保持原值，重载、复制、筛选、表格和导出同步', async () => {
  const io = new MemIO();
  const repo = new Repository(createDefaultData(), data => io.write('data', JSON.stringify(data)));
  for (const f of [size, cost]) expect(await repo.saveField(f)).toBe(true);
  await repo.updateProduct(product());
  const updated = { ...size, label: '外盒尺寸' };
  expect(await repo.saveField(updated)).toBe(true);
  expect(await repo.saveField({ ...updated, removed: true })).toBe(true);
  const { products, skuFields } = repo.data;
  expect(filterProducts(products, emptyFilter(), '090x', undefined, skuFields)).toHaveLength(0);
  expect(buildExportCsv(products, undefined, skuFields)).not.toContain('090X');
  expect(await repo.saveField(updated)).toBe(true);
  await repo.setViewMode('table');
  const data = (await loadAndMigrate(io, 'data', 'backup')).data!;
  expect(filterProducts(data.products, emptyFilter(), '090x', undefined, data.skuFields)).toHaveLength(1);
  const columns = sheetLayout([], data.skuFields).columns;
  const lines = tableLines(data.products, [], data.skuFields);
  expect(lines.map(l => l.cells[columns.indexOf('包装费用')])).toEqual([0, 8]);
  const csv = parseCsv(buildExportCsv(data.products, data.fields, data.skuFields));
  expect(csv[1][csv[0].indexOf('外盒尺寸')]).toBe('090X');
  expect(csv[1][csv[0].indexOf('1件利润 #2')]).toBe('');
  expect(csv[1][csv[0].indexOf('1件利润率 #1')]).toBe('-12');
  expect(copySku(data.products[0].skus[0]).rows[1].extra_cost).toBe(8);
  const imported = new Repository(createDefaultData(), async () => {});
  expect(await imported.importProducts(data.products, data.fields, data.skuFields)).toBe(true);
  expect(imported.data.skuFields).toEqual(data.skuFields);
});

it('移除原利润后停止预警，隐藏价格不造成待定价，重命名保留原依据', () => {
  const row = { ...emptyRow(), AF: -10 };
  const renamed = SKU_FIELDS.map(f => f.key === 'AF' ? { ...f, label: '余额' } : f);
  expect(priceWarning(row, renamed)).toContain('亏损');
  const removed = renamed.map(f => ['AF', 'tmallPrice'].includes(f.key) ? { ...f, removed: true } : f);
  expect(priceWarning(row, removed)).toBe('');
  expect(sheetLayout([], removed).columns).not.toContain('余额');
});

it('拒绝删除规格或件数、重复字段、伪造类型、无定义或跨层级的值', async () => {
  const write = vi.fn(async () => {});
  const repo = new Repository({ ...createDefaultData(), skuFields: fields }, write);
  for (const key of ['spec', 'qty']) expect(await repo.saveField({ ...get(key), removed: true })).toBe(false);
  for (const label of ['件数', '天猫售价', '=2+3', ' ']) expect(await repo.saveField({ ...cost, label })).toBe(false);
  expect(await repo.saveField({ ...cost, kind: 'text' })).toBe(false);
  expect(await repo.saveField({ key: 'custom_size', label: '品牌' })).toBe(false);
  expect(write).not.toHaveBeenCalled();
  expect(() => readSkuFields([...fields, { ...size, key: '__proto__' }], [])).toThrow();
  const data = { ...createDefaultData(), products: [product()], skuFields: fields };
  expect(checkProductData(data).status).toBe('valid');
  expect(checkProductData({ ...data, skuFields: SKU_FIELDS }).status).toBe('error');
  for (const invalid of [{ extra_cost: 'abc' }, { extra_size: '跨层' }, { AF: '1x' }, { qty: 1.5 }]) {
    const p = product();
    Object.assign(p.skus[0].rows[0], invalid);
    expect(checkProductData({ ...data, products: [p] }).status).toBe('error');
  }
});

it('空库切换视图并重启后，仍从完整 JSON 恢复内置字段名称和移除状态', async () => {
  const io = new MemIO({ data: JSON.stringify({ ...createDefaultData(), viewMode: 'table' }) });
  const { data } = await loadAndMigrate(io, 'data', 'backup');
  const repo = new Repository(data!, async () => {});
  const attrs = data!.fields!.map(f => f.key === 'brand' ? { ...f, label: '品牌名称' } : f);
  const incoming = fields.map(f => f.key === 'code' ? { ...f, label: '货品编码' }
    : f.key === 'shipping' ? { ...f, removed: true } : f);
  expect(await repo.importProducts([product()], attrs, incoming)).toBe(true);
  expect(repo.data.fields).toEqual(attrs);
  expect(repo.data.skuFields).toEqual(incoming);
  expect(await repo.importProducts([], attrs, fields)).toBe(true);
  expect(repo.data.skuFields).toEqual(incoming);
});

it('拒绝无法重载的旧档件数，保持原文不动', async () => {
  const raw = JSON.stringify({ schemaVersion: 2, products: [{ skus: [{ rows: [{ qty: 1.25 }] }] }] });
  const io = new MemIO({ data: raw });
  const result = await loadAndMigrate(io, 'data', 'backup');
  expect(result.status).toBe('error');
  expect(await io.read('data')).toBe(raw);
  expect(await io.listFiles('backup')).toEqual([]);
});

it('表格使用折和百分点，CSV 延用小数存储，文本不会执行公式', () => {
  const sku = { ...emptySku(), extra_size: '=1+1', rows: [{ ...emptyRow(), discount: 0.85, commission: .07, AF: -7.5 }] };
  const p = { ...emptyProduct(), skus: [sku] };
  const {columns} = sheetLayout([], fields);
  const cells = tableLines([p], [], fields)[0].cells;
  expect(cells[columns.indexOf('单品立减折扣 (折)')]).toBe(8.5);
  expect(cells[columns.indexOf('平台扣点 (%)')]).toBe(7);
  const [header, values] = parseCsv(buildExportCsv([p], [], fields));
  expect(values[header.indexOf('1件单品立减折扣')]).toBe('0.85');
  expect(values[header.indexOf('1件平台扣点')]).toBe('0.07');
  expect(values[header.indexOf('尺寸')]).toBe("'=1+1");
  expect(values[header.indexOf('1件利润')]).toBe('-7.5');
});
