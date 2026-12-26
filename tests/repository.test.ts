import { setup } from '../src/domain/config';
import { describe, expect, it } from 'vitest';
import { Repository } from '../src/storage/repository';
import type { PluginData, Product } from '../src/types';
import { SCHEMA_VERSION } from '../src/types';
import { emptyProduct } from '../src/domain/product';

function baseData(): PluginData {
  return { schemaVersion: SCHEMA_VERSION, products: [], viewMode: 'masonry' };
}

function makeProduct(id: string, name: string): Product {
  const p = emptyProduct();
  p.id = id;
  p.name = name;
  return p;
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
}
function deferred<T>(): Deferred<T> {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

class ManualWriter {
  calls: Array<{ data: PluginData; d: Deferred<void> }> = [];
  writer = (data: PluginData): Promise<void> => {
    const d = deferred<void>();
    this.calls.push({ data: JSON.parse(JSON.stringify(data)), d });
    return d.promise;
  };
  async settle(index: number, ok: boolean): Promise<void> {
    const c = this.calls[index];
    if (!c) throw new Error('missing call ' + index);
    if (ok) c.d.resolve();
    else c.d.reject(new Error('write failed'));
    // 让队列继续推进
    await Promise.resolve();
    await Promise.resolve();
  }
}

async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
}

describe('S1 统一仓储：串行、成功才更新快照、失败可重试', () => {
  it('延迟写盘期间不提前返回成功，且第二次写入基于第一次成功后的最新快照', async () => {
    const w = new ManualWriter();
    const repo = new Repository(baseData(), w.writer);
    const p = makeProduct('p1', '产品一');

    let firstSettled = false;
    const first = repo.updateProduct(p).then((ok) => {
      firstSettled = true;
      return ok;
    });
    // 视图偏好同时修改，进入同一队列
    const pref = repo.setViewMode('grid');

    await flush();
    expect(w.calls).toHaveLength(1);
    expect(firstSettled).toBe(false); // 写盘未完成前没有提前成功
    expect(repo.data.products).toEqual([]); // 快照未变
    expect(repo.data.viewMode).toBe('masonry');

    // 第一次写盘成功
    await w.settle(0, true);
    expect(await first).toBe(true);
    expect(repo.data.products).toHaveLength(1);
    expect(repo.data.viewMode).toBe('masonry'); // 偏好尚未写入

    // 第二次偏好写入才会开始，并基于已包含产品的快照
    await flush();
    expect(w.calls).toHaveLength(2);
    expect(w.calls[1].data.products).toHaveLength(1);
    expect(w.calls[1].data.viewMode).toBe('grid');
    await w.settle(1, true);
    expect(await pref).toBe(true);
    expect(repo.data.products).toHaveLength(1);
    expect(repo.data.viewMode).toBe('grid');
  });

  it('双击保存不产生重复产品', async () => {
    const w = new ManualWriter();
    const repo = new Repository(baseData(), w.writer);
    const p = makeProduct('p1', '产品一');
    const first = repo.updateProduct(p);
    const second = repo.updateProduct(p); // 双击第二次进入队列
    await flush();
    expect(w.calls).toHaveLength(1);

    await w.settle(0, true);
    expect(await first).toBe(true);
    await flush();
    expect(w.calls).toHaveLength(2);
    await w.settle(1, true);
    expect(await second).toBe(true);
    expect(repo.data.products).toHaveLength(1);
    expect(w.calls[1].data.products).toHaveLength(1);
  });

  it('首次写入失败：快照不变、不阻塞后续偏好写入，重试成功后保留偏好', async () => {
    const w = new ManualWriter();
    const repo = new Repository(baseData(), w.writer);
    const p = makeProduct('p1', '产品一');

    const first = repo.updateProduct(p);
    const pref = repo.setViewMode('grid');
    await flush();
    expect(w.calls).toHaveLength(1);

    // 第一次失败
    await w.settle(0, false);
    expect(await first).toBe(false);
    expect(repo.data.products).toEqual([]);
    expect(repo.lastError).toBeTruthy();

    // 失败不阻塞偏好写入；第二次基于未含产品的快照
    await flush();
    expect(w.calls).toHaveLength(2);
    expect(w.calls[1].data.products).toEqual([]);
    expect(w.calls[1].data.viewMode).toBe('grid');
    await w.settle(1, true);
    expect(await pref).toBe(true);
    expect(repo.data.products).toEqual([]);
    expect(repo.data.viewMode).toBe('grid');

    // 重试产品保存成功，且保留已写入的偏好
    const retry = repo.updateProduct(p);
    await flush();
    expect(w.calls).toHaveLength(3);
    expect(w.calls[2].data.viewMode).toBe('grid');
    await w.settle(2, true);
    expect(await retry).toBe(true);
    expect(repo.data.products).toHaveLength(1);
    expect(repo.data.viewMode).toBe('grid');
  });

  it('失败不会阻塞后续重试：连续两次提交，第一次失败第二次成功', async () => {
    const w = new ManualWriter();
    const repo = new Repository(baseData(), w.writer);
    const p = makeProduct('p1', '产品一');
    const first = repo.updateProduct(p);
    const second = repo.updateProduct(p);
    await flush();
    await w.settle(0, false);
    expect(await first).toBe(false);
    await flush();
    expect(w.calls).toHaveLength(2);
    await w.settle(1, true);
    expect(await second).toBe(true);
    expect(repo.data.products).toHaveLength(1);
  });

  it('修改器不会污染已成功快照（写盘失败时快照保持原值）', async () => {
    const initial = baseData();
    initial.products = [makeProduct('old', '旧产品')];
    const w = new ManualWriter();
    const repo = new Repository(initial, w.writer);
    const before = JSON.stringify(repo.data);
    const p2 = makeProduct('new', '新产品');
    const p = repo.updateProduct(p2);
    await flush();
    expect(w.calls[0].data.products).toHaveLength(2);
    await w.settle(0, false);
    expect(await p).toBe(false);
    expect(JSON.stringify(repo.data)).toBe(before);
  });

  it('视图切换走同一队列：产品保存失败期间切换视图不会覆盖双方', async () => {
    const w = new ManualWriter();
    const repo = new Repository(baseData(), w.writer);
    const p = makeProduct('p1', '产品一');
    const pref1 = repo.setViewMode('list');
    const prod = repo.updateProduct(p);
    const pref2 = repo.setViewMode('grid');
    await flush();
    await w.settle(0, true); // pref1
    await flush();
    await w.settle(1, true); // prod
    await flush();
    await w.settle(2, true); // pref2
    expect(await pref1).toBe(true);
    expect(await prod).toBe(true);
    expect(await pref2).toBe(true);
    expect(repo.data.viewMode).toBe('grid');
    expect(repo.data.products.map((x) => x.id)).toEqual(['p1']);
  });
});

it('表格保存时检查字段配置，拒绝用旧规则覆盖数据', async () => {
  const p = makeProduct('cell', '商品');
  const repo = new Repository({ ...baseData(), products: [p] }, async () => {});
  const old = setup(repo.data);
  expect(await repo.saveLayout('grid', { price: 'matrix' })).toBe(true);
  expect(await repo.updateProduct({ ...p, name: '修改' }, p, old)).toBe(false);
  expect(repo.data.products[0].name).toBe('商品');
  expect(await repo.updateProduct({ ...p, name: '修改' }, p, setup(repo.data))).toBe(true);
});

it('单格修改保留其他产品引用，已保存的数据与输入草稿分离',async()=>{
 const repo=new Repository({...baseData(),products:[makeProduct('a','甲'),makeProduct('b','乙')]},async()=>{});
 const previous=repo.data, next={...previous.products[0],name:'新名称'};
 expect(await repo.updateProduct(next,previous.products[0])).toBe(true);
 next.name='已放弃的草稿';
 expect(repo.data.products[0].name).toBe('新名称');
 expect(previous.products[0].name).toBe('甲');
 expect(repo.data.products[1]).toBe(previous.products[1]);
});
