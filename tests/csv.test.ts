import { expect, it } from 'vitest';
import { parseCsv } from './helpers/csv';
import { defaults, matrix, filename, csvBlob, validateExports } from '../src/export/csv';
import { setup } from '../src/domain/config';
import { MemIO } from './helpers/memio';
import { loadAndMigrate } from '../src/storage/migration';
import { emptyProduct, emptyRow, emptySku, normalizeCurrentProduct } from '../src/domain/product';

function zeroSkuProduct() {
  const p = emptyProduct();
  p.id = 'zero';
  p.name = '零 SKU 产品';
  p.status = '在售';
  p.priority = 'A';
  p.category = 'OTC';
  p.brand = '喜蛙';
  p.shelfLife = '730';
  p.form = '丸剂';
  p.unit = '盒';
  p.audience = '成人';
  p.usage = '内服';
  p.symptom = '症状';
  p.effect = '功效';
  p.ingredient = '成分';
  p.dosage = '用法';
  p.description = '零 SKU 描述';
  p.images.front = ['front.png', 'front2.png'];
  p.video = 'video.mp4';
  p.skus = [];
  return normalizeCurrentProduct(p);
}

function twoSkuProduct() {
  const p = emptyProduct();
  p.id = 'two';
  p.name = '双 SKU 产品';
  p.status = '下架';
  p.priority = 'B';
  p.category = '保健品';
  p.brand = '东光';
  p.description = '描述,含逗号';
  const mk = (code: string, spec: string, prices: number[]) => {
    const s = emptySku();
    s.code = code;
    s.spec = spec;
    s.supplyPrice = 20;
    s.rows = prices.map((price, i) => {
      const r = emptyRow();
      r.qty = i + 1;
      r.redLine = price * 1.2;
      r.tmallPrice = price;
      r.coupon = 10;
      r.discount = 0.8;
      r.shipping = 5;
      r.commission = 0.05;
      return r;
    });
    return s;
  };
  p.skus = [mk('C1', '16粒', [90, 180]), mk('C2', '36粒', [120, 240])];
  return normalizeCurrentProduct(p);
}

const s = setup({}),
  basic = defaults(s).templates[1];
it('矩阵排除媒体，零 SKU 保留空白，原始数值不换算', () => {
  const p = twoSkuProduct();
  p.skus[0].rows[0].AF = -5;
  const m = matrix([zeroSkuProduct(), p], s, {
    ...basic,
    keys: ['name', 'spec', 'tmallPrice', 'commission', 'AF'],
  });
  expect(m.rows).toBe(3);
  expect(m.headers.slice(2, 4)).toEqual(['1件天猫售价', '2件天猫售价']);
  expect(m.row(0).slice(1)).toEqual(Array(7).fill(''));
  expect(m.row(1).slice(1)).toEqual(['16粒', '90', '180', '0.05', '0.05', '-5', '']);
  expect(m.row(2).slice(2, 4)).toEqual(['120', '240']);
  expect(defaults(s).templates[0].keys.filter((k) => ['video', 'images'].includes(k))).toEqual([]);
});
it('产品粒度与空规格', () => {
  const p = twoSkuProduct();
  p.skus[0].rows = [];
  expect(matrix([p], s, { ...basic, keys: ['name'] }).rows).toBe(1);
  expect(matrix([p], s, basic).row(0).slice(-2)).toEqual(['', '']);
});
it('重复件数、按件数排列、保留零和空列', () => {
  const p = twoSkuProduct();
  p.skus[0].rows.push({ ...emptyRow(), tmallPrice: 0 });
  const t = { ...basic, keys: ['spec', 'tmallPrice', 'AF'], byQty: true, quantities: [6, 1] };
  const m = matrix([p], s, t);
  expect(m.headers).toEqual([
    '规格',
    '1件天猫售价 #1',
    '1件天猫售价 #2',
    '1件利润 #1',
    '1件利润 #2',
    '6件天猫售价',
    '6件利润',
  ]);
  expect(m.row(0).slice(1, 3)).toEqual(['90', '0']);
  expect(matrix([p], s, { ...t, hideEmpty: true }).headers).toHaveLength(3);
});
it('CSV 表头和文本防公式，数字编码及引号换行保留', async () => {
  const p = twoSkuProduct();
  p.name = '=1';
  p.description = '中文,"备注"\n换行';
  p.skus[0].code = '000123456789012345';
  const m = matrix([p], s, { ...basic, keys: ['name', 'description', 'code'], aliases: { name: '@标题' } });
  const blob = (await csvBlob(
    m,
    () => {},
    () => false,
  ))!;
  expect([...new Uint8Array(await blob.slice(0, 3).arrayBuffer())]).toEqual([239, 187, 191]);
  const rows = parseCsv(await blob.text());
  expect(rows[0][0]).toBe("'@标题");
  expect(rows[1]).toEqual(["'=1", p.description, p.skus[0].code]);
});
it('拒绝重名、空数据、错误模板', () => {
  expect(() => matrix([], s, basic)).toThrow();
  expect(() => matrix([twoSkuProduct()], s, { ...basic, pattern: '售价' })).toThrow();
  expect(() => validateExports({ ...defaults(s), favorites: ['bad'] })).toThrow();
});
it('文件名仅引用所选字段', () => {
  const p = zeroSkuProduct();
  expect(filename({ ...basic, filename: '{品牌}/{数量}' }, [p])).toBe('多品牌_1.csv');
});
it('分批取消后无残缺文件', async () => {
  const m = matrix(Array(250).fill(zeroSkuProduct()), s, basic);
  let stop = false;
  expect(
    await csvBlob(
      m,
      () => (stop = true),
      () => stop,
    ),
  ).toBeUndefined();
  expect(stop).toBe(true);
});
it('v5 备份后迁移，导出配置可恢复', async () => {
  const raw = JSON.stringify({ ...s, schemaVersion: 5, products: [twoSkuProduct()], viewMode: 'grid' });
  const io = new MemIO({ 'data.json': raw });
  const x = await loadAndMigrate(io, 'data.json', 'backups');
  expect(x.status).toBe('migrated');
  expect(await io.read(x.backupPath!)).toBe(raw);
  expect(x.data!.schemaVersion).toBe(7);
  x.data!.config!.exports = defaults(s);
  await io.write('data.json', JSON.stringify(x.data));
  expect((await loadAndMigrate(io, 'data.json', 'backups')).data?.config?.exports).toEqual(defaults(s));
});
