import { it, expect } from 'vitest';
import { emptyRow, emptySku, emptyProduct, copyProduct, normalizeSku } from '../src/domain/product';
import { emptyFilter } from '../src/domain/filter';
import { dependencies, setup, validateSetup, type SavedView } from '../src/domain/config';
import { tierAxis } from '../src/domain/card-prices';
import { defaults, matrix } from '../src/export/csv';
import { loadAndMigrate } from '../src/storage/migration';
import { MemIO } from './helpers/memio';

const channel = 'extra_channel';
function settings() {
  const s = setup({});
  s.skuFields.push({ key: channel, label: '渠道', kind: 'text', scope: 'row' });
  s.config.pricing = { dimension: channel };
  return s;
}
const view = (): SavedView => ({
  id: 'tea',
  name: '茶叶报价',
  query: '茶',
  mode: 'grid',
  filter: { ...emptyFilter(), brand: '甲' },
  prices: { source: 'tmallPrice', price: 'matrix', secondary: ['AF'] },
});
const tier = (tag: string, price: number) => ({ ...emptyRow(), [channel]: tag, tmallPrice: price });
function sample() {
  return {
    ...emptyProduct(),
    name: '龙井',
    skus: [
      { ...emptySku(), spec: '小盒', rows: [tier('甲店', 0), tier('乙店', 12), tier('甲店', 8)] },
      { ...emptySku(), spec: '大盒', rows: [tier('乙店', 23), tier('甲店', 21), tier('', 28)] },
    ],
  };
}

it('v6 旧库先逐字备份，再为同件数的各档补充独立标识，重载和排序后保持稳定', async () => {
  const p = { ...emptyProduct(), name: '旧产品', skus: [emptySku()] };
  p.skus[0].rows = [1, 2].map((n) => ({ ...emptyRow(), id: undefined, tmallPrice: n }));
  const raw = JSON.stringify({ ...setup({}), schemaVersion: 6, viewMode: 'grid', products: [p] });
  const io = new MemIO({ data: raw });
  const migrated = await loadAndMigrate(io, 'data', 'backup');
  expect(migrated.status).toBe('migrated');
  expect(await io.read(migrated.backupPath!)).toBe(raw);
  const sku = migrated.data!.products[0].skus[0];
  const ids = sku.rows.map((r) => r.id);
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(2);
  const reopened = await loadAndMigrate(io, 'data', 'backup');
  expect(reopened.data!.products[0].skus[0]).toEqual(sku);
  expect(normalizeSku({ ...sku, rows: [...sku.rows].reverse() }).rows.map((r) => [r.id, r.tmallPrice])).toEqual([
    [ids[1], 2],
    [ids[0], 1],
  ]);
});

it('同 SKU 内冲突的价格档标识会被修复，复制产品时所有档获得新标识', () => {
  const p = sample();
  p.skus[0].rows[1].id = p.skus[0].rows[0].id;
  const sku = normalizeSku(p.skus[0]);
  expect(new Set(sku.rows.map((r) => r.id)).size).toBe(3);
  expect(normalizeSku(sku)).toEqual(sku);
  const original = p.skus.flatMap((s) => s.rows);
  const copies = copyProduct(p).skus.flatMap((s) => s.rows);
  expect(copies.every((r) => r.id && !original.some((o) => o.id === r.id))).toBe(true);
  expect(copies.map(({ id, ...rest }) => rest)).toEqual(original.map(({ id, ...rest }) => rest));
});

it('第二维度按字段值对齐乱序档位，并保留重复、缺失和零值', () => {
  const s = settings(),
    p = sample();
  const [small, large] = p.skus;
  const bands = tierAxis(p.skus, channel);
  const a = bands.find((b) => b.suffix.includes('甲店'))!;
  expect(a.indices(small)).toEqual([0, 2]);
  expect(a.indices(large)).toEqual([1]);
  const m = matrix([p], s, { ...defaults(s).templates[1], keys: ['spec', 'tmallPrice', channel] });
  const prices = (i: number) => m.row(i).filter((_, j) => m.headers[j].includes('天猫售价'));
  expect(prices(0)).toEqual(['0', '8', '12', '']);
  expect(prices(1)).toEqual(['21', '', '23', '28']);
});

it('对外报价未选第二维度时，表头和内容均不带出分组值', () => {
  const s = settings();
  const m = matrix([sample()], s, defaults(s).templates[1]);
  expect([...m.headers, ...m.row(0), ...m.row(1)].join(',')).not.toMatch(/甲店|乙店|渠道/);
  expect(m.row(1).slice(-3)).toEqual(['23', '21', '28']);
});

it('保存视图与价格配置按字段标识跟踪依赖，改名不改变关联', () => {
  const s = settings(),
    v = view();
  v.filter.conditions = [{ key: channel, op: '等于', value: '甲店', end: '' }];
  s.config.savedViews = [v];
  s.config.exports = defaults(s);
  s.skuFields.find((f) => f.key === channel)!.label = '平台';
  const checked = validateSetup(s);
  expect(dependencies(checked, channel)).toEqual(
    expect.arrayContaining(['价格显示', '已保存视图 · 茶叶报价', '导出模板 · 完整产品资料']),
  );
  expect(dependencies(checked, 'brand')).toContain('已保存视图 · 茶叶报价');
  expect(dependencies(checked, 'AF')).toContain('已保存视图 · 茶叶报价');
});

it.each([
  { name: '全部产品' },
  { query: null },
  { prices: { qty: -1 } },
  { prices: { source: 'spec' } },
  { prices: { secondary: ['AF', 'AF'] } },
  { filter: { ...emptyFilter(), conditions: [{ key: 'lost', op: '等于', value: 'x', end: '' }] } },
])('拒绝非法保存视图 %j', (patch) => {
  const s = settings();
  s.config.savedViews = [{ ...view(), ...patch } as SavedView];
  expect(() => validateSetup(s)).toThrow();
});

it('拒绝同名视图、重复标识和错误维度字段', () => {
  const s = settings();
  s.config.savedViews = [view(), { ...view(), id: 'new' }];
  expect(() => validateSetup(s)).toThrow();
  s.config.savedViews[1] = { ...view(), name: '新视图' };
  expect(() => validateSetup(s)).toThrow();
  s.config.savedViews = [];
  s.config.pricing = { dimension: 'tmallPrice' };
  expect(() => validateSetup(s)).toThrow();
});

it('维度空值与字面文本「未填写」独立分列，不覆盖手填值', () => {
  const s = settings(),
    p = sample();
  p.skus[0].rows = [tier('未填写', 41), tier('', 42)];
  p.skus[1].rows = [tier('未填写', 51)];
  const m = matrix([p], s, { ...defaults(s).templates[1], keys: ['tmallPrice', channel] });
  expect(new Set(m.headers).size).toBe(4);
  expect(m.row(0).slice(0, 2)).toEqual(['41', '42']);
  expect(m.row(1).slice(0, 2)).toEqual(['51', '']);
});

it('拒绝在产品筛选顶层放入 SKU 或价格档字段，也拒绝未知运算符', () => {
  const s = settings(),
    v = view();
  s.config.savedViews = [v];
  for (const k of ['spec', 'tmallPrice']) {
    v.filter = { ...emptyFilter(), [k]: '错误层级' };
    expect(() => validateSetup(s)).toThrow();
  }
  v.filter = { ...emptyFilter(), conditions: [{ key: channel, op: '未知', value: '甲店', end: '' }] };
  expect(() => validateSetup(s)).toThrow();
});
