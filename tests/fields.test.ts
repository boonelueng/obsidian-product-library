import { expect, it, vi } from 'vitest';
import { PRODUCT_TEXT_FIELDS, SCHEMA_VERSION, type ProductField } from '../src/types';
import { activeFields, readFields } from '../src/domain/fields';
import { copyProduct, emptyProduct, emptySku, missingFields, normalizeCurrentProduct } from '../src/domain/product';
import { collectFilterOptions, emptyFilter, filterProducts, isFilterActive } from '../src/domain/filter';
import { buildExportCsv, parseCsv } from './helpers/csv';
import { checkProductData, createDefaultData, loadAndMigrate } from '../src/storage/migration';
import { Repository } from '../src/storage/repository';
import { copyText, sheetLayout, tableLines } from '../src/ui/table';
import { MemIO } from './helpers/memio';

const origin = { key: 'custom_origin', label: '产地' } as const;
const product = { ...emptyProduct(), name: '茶', brand: '原品牌', custom_origin: '福建' };
const initial = () => ({ ...createDefaultData(), fields: [...PRODUCT_TEXT_FIELDS, origin], products: [product] });

it('v1 升级备份原文，保留内置属性、图、SKU 和版本校验', async () => {
  const p = { ...emptyProduct(), brand: '甲', skus: [emptySku()] };
  p.images.front.push('a.jpg');
  const raw = JSON.stringify({ schemaVersion: 1, products: [p], viewMode: 'table' });
  const io = new MemIO({ data: raw });
  const result = await loadAndMigrate(io, 'data', 'backups');
  expect(result.status).toBe('migrated');
  expect(await io.read(result.backupPath!)).toBe(raw);
  expect(result.data).toMatchObject({ products: [p], fields: PRODUCT_TEXT_FIELDS, viewMode: 'table' });
  expect(checkProductData({ schemaVersion: 1, products: [{ name: '旧版错误' }] }).status).toBe('error');
});

it('新增、改名、移除、重新启用都不会丢值，重载后仍可复制', async () => {
  const io = new MemIO();
  const repo = new Repository(createDefaultData(), data => io.write('data', JSON.stringify(data)));
  expect(await repo.saveField(origin)).toBe(true);
  await repo.updateProduct(product);
  const renamed = { ...origin, label: '发货地', wide: true };
  expect(await repo.saveField(renamed)).toBe(true);
  expect(await repo.saveField({ ...renamed, removed: true })).toBe(true);
  const fields = activeFields(repo.data.fields);
  expect(fields).toEqual(PRODUCT_TEXT_FIELDS);
  expect(filterProducts(repo.data.products, emptyFilter(), '福建', fields)).toEqual([]);
  expect(buildExportCsv(repo.data.products, fields)).not.toContain('福建');
  expect(await repo.saveField(renamed)).toBe(true);
  await repo.setViewMode('grid');
  const loaded = await loadAndMigrate(io, 'data', 'backups');
  expect(loaded.status).toBe('ok');
  expect(loaded.data?.fields).toContainEqual(renamed);
  expect(copyProduct(loaded.data!.products[0]).custom_origin).toBe('福建');
  expect(filterProducts(loaded.data!.products, emptyFilter(), '福建', loaded.data!.fields)).toHaveLength(1);
});

it('内置字段改名或移除同步到缺项、搜索、表格与 CSV', () => {
  const fields = activeFields(PRODUCT_TEXT_FIELDS.map(f => f.key === 'brand'
    ? { ...f, removed: true } : f.key === 'category' ? { ...f, label: '分类' } : f));
  expect(missingFields(product, fields)).toContain('分类');
  expect(missingFields(emptyProduct(), fields)).not.toContain('品牌');
  expect(filterProducts([product], emptyFilter(), '原品牌', fields)).toHaveLength(0);
  const text = copyText(tableLines([product], fields), sheetLayout(fields).columns);
  expect(text).not.toContain('原品牌');
  expect(text).toContain('分类');
  const rows = parseCsv(buildExportCsv([product], fields));
  expect(rows[0]).toContain('分类');
  expect(rows[0]).not.toContain('品牌');
  expect(rows[1]).not.toContain('原品牌');
});

it('自定义字段支持筛选、批量修改、带换行的 CSV 和表格复制', async () => {
  const repo = new Repository(initial(), async () => {}, async () => {});
  const f = { ...emptyFilter(), custom_origin: ' 福建 ' };
  expect(isFilterActive(f)).toBe(true);
  expect(collectFilterOptions([product], origin.key)).toEqual(['福建']);
  expect(filterProducts([product], f, '', initial().fields)).toHaveLength(1);
  expect(await repo.updateSelected([product], origin.key, '江苏')).toBe(true);
  expect(filterProducts(repo.data.products, f, '', repo.data.fields)).toHaveLength(0);
  const p = { ...product, custom_origin: '福建,泉州\n测试', skus: [emptySku(), emptySku()] };
  const rows = parseCsv(buildExportCsv([product, p], initial().fields));
  expect(rows.map(r => r[rows[0].indexOf('产地')])).toEqual(['产地', '福建', p.custom_origin, p.custom_origin]);
  const table = copyText(tableLines([product], initial().fields), sheetLayout(initial().fields).columns);
  expect(table).toContain('产地');
  expect(table).toContain('福建');
});

it('拒绝空白、重名、保留键、非文本和无字段定义的导入', async () => {
  const write = vi.fn(async () => {});
  const repo = new Repository(initial(), write);
  for (const label of [' ', ' 品牌 ', '产地', '=1+1']) {
    expect(await repo.saveField({ key: 'custom_new', label })).toBe(false);
  }
  expect(write).not.toHaveBeenCalled();
  expect(() => readFields([...PRODUCT_TEXT_FIELDS, { key: 'skus', label: '编号' }])).toThrow();
  expect(checkProductData({ ...initial(), products: [{ ...product, custom_origin: {} }] }).status).toBe('error');
  expect(checkProductData({ schemaVersion: SCHEMA_VERSION, products: [product] }).status).toBe('error');
});

it('完整 JSON 往返保留配置，旧格式覆盖同 ID 时保留自定义数据', async () => {
  const data = initial();
  const fields: ProductField[] = data.fields.map(f => f.key === 'form' ? { ...f, removed: true } : f);
  const imported = checkProductData(JSON.parse(JSON.stringify({ ...data, fields })));
  if (imported.status !== 'valid') throw Error(imported.error);
  const repo = new Repository(createDefaultData(), async () => {});
  expect(await repo.importProducts(imported.products.map(normalizeCurrentProduct), imported.fields)).toBe(true);
  expect(repo.data.fields).toEqual(fields);
  await repo.importProducts([{ ...emptyProduct(), id: product.id }]);
  expect(repo.data.products[0].custom_origin).toBe('福建');
});

it('写入失败不改变字段与产品，重试成功', async () => {
  const repo = new Repository(initial(), vi.fn(async () => {}).mockRejectedValueOnce(Error('只读')));
  const change = { ...origin, label: '生产地区' };
  expect(await repo.saveField(change)).toBe(false);
  expect(repo.data).toEqual(initial());
  expect(await repo.saveField(change)).toBe(true);
  expect(repo.data.fields).toContainEqual(change);
});
