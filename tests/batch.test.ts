import { expect, it, vi } from 'vitest';
import { planBatch, type BatchEdit } from '../src/domain/batch';
import { setup } from '../src/domain/config';
import { emptyProduct, emptyRow, emptySku } from '../src/domain/product';
import { createDefaultData } from '../src/storage/migration';
import { Repository } from '../src/storage/repository';

function sample() {
  const p = emptyProduct();
  p.name = '茶';
  p.skus = [
    {
      ...emptySku(),
      code: '001',
      spec: '盒',
      rows: [
        { ...emptyRow(), qty: 1, tmallPrice: 50 },
        { ...emptyRow(), qty: 2, tmallPrice: 0 },
        { ...emptyRow(), qty: 2 },
      ],
    },
    { ...emptySku(), spec: '袋' },
  ];
  const products = [p, emptyProduct()];
  const s = setup({});
  const write = vi.fn(async () => {});
  const backup = vi.fn(async () => {});
  const repo = () => new Repository({ ...createDefaultData(), ...s, products }, write, backup);
  return { products, s, repo, write, backup };
}

it('只填指定件数下的空白价，保留 0、重复档、零 SKU 和其他件数；清空不删除档位', async () => {
  const { products, s, repo, write, backup } = sample();
  const request: BatchEdit = { key: 'tmallPrice', mode: 'fill', qty: 2, value: '68.5' };
  const plan = planBatch(s, products, request, products);
  expect(plan.changes).toHaveLength(1);
  expect(plan.rows).toBe(1);
  const store = repo();
  expect(await store.applyBatch(products, request, s)).toBe(true);
  const prices = () => store.data.products[0].skus[0].rows.map((r) => r.tmallPrice);
  expect(prices()).toEqual([50, 0, 68.5]);
  expect(store.data.products[1].skus).toHaveLength(0);
  expect(await store.applyBatch(store.data.products, { ...request, mode: 'clear' }, s)).toBe(true);
  expect(prices()).toEqual([50, null, null]);
  expect(write).toHaveBeenCalledTimes(2);
  expect(backup).toHaveBeenCalledTimes(2);
});

it('SKU 只修改一次，保留前导零，提醒重复且要求显式确认', async () => {
  const { products, s, repo, backup } = sample();
  s.config.templates[0].rules.code = { duplicate: true };
  const store = repo();
  const edit: BatchEdit = { key: 'code', mode: 'replace', value: '0009' };
  const preview = planBatch(s, products, edit, products);
  expect(preview.changes).toHaveLength(2);
  expect(preview.rows).toBe(4);
  expect(await store.applyBatch(products, edit, s)).toBe(false);
  expect(backup).not.toHaveBeenCalled();
  expect(await store.applyBatch(products, edit, s, true)).toBe(true);
  expect(store.data.products[0].skus.map((x) => x.code)).toEqual(['0009', '0009']);
});

it('隐藏字段跳过，必填、结构列、无效数字、品类切换、未知件数及无效格式在备份前拦截', async () => {
  const { products, s, repo, write, backup } = sample();
  const t = s.config.templates[0];
  t.rules = { brand: { required: true }, commission: { min: 5, max: 10 } };
  t.hidden = ['code'];
  products[0].brand = 'A';
  s.fields.push({ key: 'custom_color', label: '色值', format: 'color' });
  s.config.templates.push({ ...t, id: 'new', categories: ['饮品'] });
  const store = repo();
  for (const [key, value] of [
    ['spec', 'x'],
    ['qty', '3'],
    ['code', '002'],
    ['brand', ''],
    ['category', '饮品'],
    ['status', ''],
    ['custom_color', '红'],
    ['commission', '20%'],
    ['commission', 'NaN'],
  ]) {
    expect(await store.applyBatch(products, { key, mode: value ? 'replace' : 'clear', value, qty: 2 }, s)).toBe(
      false,
    );
  }
  expect(await store.applyBatch(products, { key: 'tmallPrice', mode: 'replace', value: '5' }, s)).toBe(false);
  expect(write).not.toHaveBeenCalled();
  expect(backup).not.toHaveBeenCalled();
  expect(await store.applyBatch(products, { key: 'commission', mode: 'replace', value: '8%', qty: 2 }, s)).toBe(
    true,
  );
  expect(store.data.products[0].skus[0].rows.map((r) => r.commission)).toEqual([null, 0.08, 0.08]);
});

it('预览后档位、模板或数据变更时拒绝整批写入', async () => {
  const { products, s, repo, backup } = sample();
  const store = repo();
  const edit: BatchEdit = { key: 'tmallPrice', mode: 'replace', value: '80', qty: 2 };
  const stale = structuredClone(s);
  stale.config.templates[0].rules.tmallPrice = { required: true };
  expect(await store.applyBatch(products, edit, stale)).toBe(false);
  await store.mutate((d) => {
    d.products[0].skus[0].rows.pop();
  });
  expect(await store.applyBatch(products, edit, s)).toBe(false);
  expect(backup).not.toHaveBeenCalled();
});
