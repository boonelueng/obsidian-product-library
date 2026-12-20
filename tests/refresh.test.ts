import { expect, it, vi } from 'vitest';
import { emptyProduct } from '../src/domain/product';
import { currentFilters, emptyFilter } from '../src/domain/filter';
import { activeFields } from '../src/domain/fields';
import { createDefaultData } from '../src/storage/migration';
import { Repository } from '../src/storage/repository';
import { SCHEMA_VERSION } from '../src/types';

const item = (brand = '喜蛙') => ({ ...emptyProduct(), name: '样品', brand });
const data = () => ({ ...createDefaultData(), products: [item(), item()] });

it('只有保存成功才通知各分栏，不向其他窗口强制同步视图偏好，关闭后不再通知', async () => {
  const write = vi.fn(async () => {}).mockRejectedValueOnce(new Error('只读'));
  const repo = new Repository(data(), write, async () => {});
  const one = vi.fn();
  const two = vi.fn();
  const stop = repo.subscribe(one);
  repo.subscribe(two);
  const [first, second] = repo.data.products;
  expect(await repo.deleteProduct(first.id)).toBe(false);
  expect(await repo.setViewMode('list')).toBe(true);
  expect(one).not.toHaveBeenCalled();
  expect(two).not.toHaveBeenCalled();
  expect(await repo.deleteProduct(first.id)).toBe(true);
  stop();
  expect(await repo.updateSelected([second], 'brand', '新牌')).toBe(true);
  expect(await repo.saveField({key: 'brand', label: '厂牌'})).toBe(true);
  expect(await repo.importProducts([item()])).toBe(true);
  expect(one).toHaveBeenCalledTimes(1);
  expect(two).toHaveBeenCalledTimes(4);
});

it('同一品牌的最后一件被改名、删除或批改后才清除条件', async () => {
  for (const action of ['update', 'delete', 'batch']) {
    const repo = new Repository(data(), async () => {}, async () => {});
    let state = currentFilters(repo.data.products, activeFields(), { ...emptyFilter(), brand: '喜蛙', status: '在售' });
    repo.subscribe(() => {
      state = currentFilters(repo.data.products, activeFields(repo.data.fields), state.filter);
    });
    const [first, second] = repo.data.products;
    await repo.updateProduct({ ...first, brand: '保留' });
    expect(state.filter.brand).toBe('喜蛙');
    if (action === 'update') await repo.updateProduct({ ...second, brand: '' });
    if (action === 'delete') await repo.deleteProduct(second.id);
    if (action === 'batch') await repo.updateSelected([second], 'brand', '保留');
    expect(state.filter).toMatchObject({ brand: '', status: '在售' });
    expect(state.groups.find(g => g.key === 'brand')?.options).toEqual(['保留']);
  }
});

it('磁盘刷新与写入串行，加载前校验，刷新本身不写盘，后续修改基于刷新后的内容', async () => {
  const sequence: string[] = [];
  const repo = new Repository(data(), async next => { sequence.push('写' + next.products.length); });
  const external = data();
  external.products[0].brand = '新品牌';
  const changed = vi.fn();
  repo.subscribe(changed);
  const saving = repo.updateProduct(item());
  const refresh = repo.refresh(async () => {
    sequence.push('读' + repo.data.products.length);
    return external;
  });
  const after = repo.deleteProduct(external.products[1].id);
  expect(await Promise.all([saving, refresh, after])).toEqual([true, true, true]);
  expect(sequence).toEqual(['写3', '读3', '写1']);
  expect(repo.data.products.map(p => p.brand)).toEqual(['新品牌']);
  expect(changed).toHaveBeenCalledTimes(3);
});

it('旧版、未来版、缺失、类型错误、损坏的文件及读取失败均保留原内容', async () => {
  const write = vi.fn(async () => {});
  const repo = new Repository(data(), write);
  const before = repo.data;
  const publish = vi.fn();
  repo.subscribe(publish);
  for (const invalid of [null, {}, {products: []}, { ...data(), schemaVersion: SCHEMA_VERSION + 1 },
    { ...data(), products: [{ skus: {} }] }, { ...data(), products: [{ skus: [] }] }, { ...data(), fields: {} }]) {
    expect(await repo.refresh(async () => invalid)).toBe(false);
    expect(repo.data).toBe(before);
  }
  expect(await repo.refresh(async () => { throw Error('损坏'); })).toBe(false);
  expect(repo.data).toBe(before);
  expect(await repo.setViewMode('table')).toBe(false);
  expect(await repo.updateProduct(item())).toBe(false);
  expect(write).not.toHaveBeenCalled();
  expect(publish).not.toHaveBeenCalled();
  expect(await repo.refresh(async () => createDefaultData())).toBe(true);
  expect(repo.data.products).toHaveLength(0);
  expect(repo.lastError).toBeNull();
  expect(await repo.updateProduct(item())).toBe(true);
});

it('产品、字段或批量编辑中拒绝刷新，读取时新打开的草稿也受保护', async () => {
  const repo = new Repository(data(), async () => {});
  const read = vi.fn(async () => createDefaultData());
  const closeA = repo.beginEdit();
  const closeB = repo.beginEdit();
  closeA();
  closeA();
  expect(await repo.refresh(read)).toBe(false);
  expect(read).not.toHaveBeenCalled();
  closeB();
  let closeC = () => {};
  expect(await repo.refresh(async () => {
    closeC = repo.beginEdit();
    return createDefaultData();
  })).toBe(false);
  expect(repo.data.products.length).toBe(2);
  closeC();
  expect(await repo.refresh(read)).toBe(true);
});

it('过期草稿不能覆盖其他分栏的新值或重新创建已删除的产品', async () => {
  const repo = new Repository(data(), async () => {});
  const [old] = repo.data.products;
  expect(await repo.updateProduct({ ...old, brand: '新品牌' }, old)).toBe(true);
  expect(await repo.updateProduct(old, old)).toBe(false);
  expect(repo.data.products[0].brand).toBe('新品牌');
  await repo.deleteProduct(old.id);
  expect(await repo.updateProduct(old, old)).toBe(false);
  expect(repo.data.products).toHaveLength(1);
});

it('空库首次刷新没有数据文件时仍可创建首件产品', async () => {
  const repo = new Repository(createDefaultData(), async () => {});
  expect(await repo.refresh(async () => null)).toBe(true);
  expect(await repo.updateProduct(item())).toBe(true);
  expect(repo.data.products).toHaveLength(1);
});
