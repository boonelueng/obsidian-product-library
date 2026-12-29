import { expect, it, vi } from 'vitest';
import { clone, setup } from '../src/domain/config';
import { emptyProduct, emptySku } from '../src/domain/product';
import { Repository, applySetupChanges } from '../src/storage/repository';
import { createDefaultData, readCurrentData, loadAndMigrate } from '../src/storage/migration';
import { MemIO } from './helpers/memio';

function sample() {
  const a = emptyProduct(),
    b = emptyProduct();
  a.name = '甲';
  b.name = '乙';
  const p = emptySku();
  p.code = '00021';
  p.rows[0].tmallPrice = 0;
  b.skus = [p];
  const data = { ...createDefaultData(), ...setup({}), products: [a, b] };
  const write = vi.fn(async () => {}),
    backup = vi.fn(async () => {});
  const repo = new Repository(data, write, backup);
  const before = setup(data),
    next = clone(before);
  next.fields.push({ key: 'custom_source', label: '来源' });
  next.skuFields.push({ key: 'extra_code', label: '副本编码', scope: 'sku', kind: 'text' });
  next.skuFields.push({ key: 'extra_price', label: '副本价格', scope: 'row', kind: 'number' });
  next.changes = [
    { key: 'custom_source', fill: '默认' },
    { key: 'extra_code', copyFrom: 'code' },
    { key: 'extra_price', copyFrom: 'tmallPrice', fill: '9' },
  ];
  return { repo, before, next, write, backup, a, b };
}

it('产品与设置仅提交一次，不再对当前产品应用已处理的操作，保留零值和前导零', async () => {
  const { repo, before, next, write, backup, a } = sample();
  const release = repo.beginEdit();
  const p = clone(a);
  applySetupChanges([p], before, next);
  expect(p.custom_source).toBe('默认');
  p.custom_source = '';
  expect(await repo.saveProductWithSetup(p, a, next, before)).toBe(true);
  release();
  expect(repo.data.products[0].custom_source).toBe('');
  expect(repo.data.products[1]).toMatchObject({
    custom_source: '默认',
    skus: [{ extra_code: '00021', rows: [{ extra_price: 0 }] }],
  });
  expect(repo.data).not.toHaveProperty('changes');
  expect(backup).toHaveBeenCalledWith(expect.anything(), 'field');
  expect(write).toHaveBeenCalledTimes(1);
  expect(readCurrentData(repo.data).products[1].skus[0].extra_code).toBe('00021');
});

it('同层级多选迁移处理重复选项，不覆盖其他值', async () => {
  const { before, b } = sample();
  before.fields.push({ key: 'custom_channel', label: '渠道', format: 'multi', options: ['甲', '乙', '丙'] });
  b.custom_channel = '甲、乙、丙';
  const repo = new Repository(
    { ...createDefaultData(), ...before, products: [b] },
    async () => {},
    vi.fn(async () => {}),
  );
  const next = setup(repo.data);
  const expected = JSON.stringify(next);
  next.fields.find((f) => f.key === 'custom_channel')!.options = ['乙', '丙'];
  next.changes = [
    { key: 'custom_channel', rename: { 甲: '过渡' } },
    { key: 'custom_channel', rename: { 过渡: '乙' } },
  ];
  expect(await repo.saveSetup(next, expected)).toBe(true);
  expect(repo.data.products[0].custom_channel).toBe('乙、丙');
});

it('允许其他窗口的独立布局更新，阻止旧配置及同一产品的过期写入', async () => {
  const { repo, before, next, a, b, write } = sample();
  await repo.saveLayout('grid', { price: 'matrix' });
  expect(await repo.saveProductWithSetup({ ...a, name: '改' }, a, next, before)).toBe(true);
  expect(repo.data.config?.layouts.grid?.price).toBe('matrix');
  expect(await repo.saveProductWithSetup(b, b, next, before)).toBe(false);
  const now = setup(repo.data);
  expect(await repo.saveProductWithSetup({ ...a, name: '旧' }, a, now, now)).toBe(false);
  expect(write).toHaveBeenCalledTimes(2);
});

it('备份或写入失败后不发布配置、数据和任何视图事件', async () => {
  const { repo, before, next, a, write, backup } = sample();
  const old = clone(repo.data),
    notify = vi.fn();
  repo.subscribe(notify);
  backup.mockRejectedValueOnce(Error('备份失败'));
  expect(await repo.saveProductWithSetup(a, a, next, before)).toBe(false);
  expect(write).not.toHaveBeenCalled();
  write.mockRejectedValueOnce(Error('写入拒绝'));
  expect(await repo.saveProductWithSetup(a, a, next, before)).toBe(false);
  expect(repo.data).toEqual(old);
  expect(notify).not.toHaveBeenCalled();
});

it('升级前另存并核对原文，写入备份失败时保留旧库', async () => {
  const raw = JSON.stringify({ products: [] });
  const io = new MemIO({ 'data.json': raw });
  io.failWrite = (p) => p.endsWith('before-upgrade.json');
  expect((await loadAndMigrate(io, 'data.json', 'backups')).status).toBe('error');
  expect(await io.read('data.json')).toBe(raw);
  io.failWrite = () => false;
  expect((await loadAndMigrate(io, 'data.json', 'backups')).status).toBe('migrated');
  expect(await io.read('backups/before-upgrade.json')).toBe(raw);
});

it('草稿打开时可保存独立字段配置，旧产品草稿不得覆盖', async () => {
  const { repo, before, next, a, backup } = sample();
  const release = repo.beginEdit();
  expect(await repo.saveSetup(next, JSON.stringify(before))).toBe(true);
  expect(await repo.updateProduct(a, a, before)).toBe(false);
  expect(backup).toHaveBeenCalledTimes(1);
  release();
});

it('拒绝与新字段配置不匹配的产品输入，不产生写入', async () => {
  const { repo, before, next, b, write } = sample();
  const invalid = clone(b);
  invalid.skus[0].rows[0].extra_price = '12';
  expect(await repo.saveProductWithSetup(invalid, b, next, before)).toBe(false);
  expect(write).not.toHaveBeenCalled();
});
