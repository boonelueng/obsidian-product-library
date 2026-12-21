import { it, expect, vi } from 'vitest';
import {
  setup,
  validateSetup,
  mergeSetup,
  clone,
  batchSkus,
  templateFor,
  selected,
  convertValues,
  applyDefaults,
  ruleError,
} from '../src/domain/config';
import { emptyProduct, emptyRow, emptySku } from '../src/domain/product';
import { matchesConditions } from '../src/domain/filter';
import { Repository } from '../src/storage/repository';
import { loadAndMigrate, readCurrentData, createDefaultData } from '../src/storage/migration';
import { buildExportCsv, parseCsv } from '../src/export/csv';
import { MemIO } from './helpers/memio';

function sample() {
  const cfg = setup({});
  cfg.fields.push({ key: 'custom_notes', label: '备注' });
  cfg.skuFields.push(
    { key: 'extra_notes', label: '备注', kind: 'text', scope: 'sku' },
    { key: 'extra_fee', label: '备注', kind: 'number', scope: 'row' },
  );
  const p: import('../src/types').Product = {
    ...emptyProduct(),
    name: '样品',
    category: '茶',
    custom_notes: '甲',
    skus: [
      {
        ...emptySku(),
        spec: '原味',
        extra_notes: '012',
        rows: [
          { ...emptyRow(), tmallPrice: 8, AF: -1, extra_fee: 0 },
          { ...emptyRow(), qty: 3, tmallPrice: 21, AF: 6, extra_fee: 1 },
        ],
      },
    ],
  };
  return { ...createDefaultData(), ...cfg, products: [p, emptyProduct()] };
}
it('v3 先逐字备份再升级，保留历史手填利润、零 SKU、停用字段与媒体路径', async () => {
  const d = sample();
  d.fields[0].removed = true;
  d.products[0].images.front.push('附件/图片.jpg');
  const raw = JSON.stringify({ ...d, schemaVersion: 3, config: undefined });
  const io = new MemIO({ 'data.json': raw });
  const result = await loadAndMigrate(io, 'data.json', 'backups');
  expect(result.status).toBe('migrated');
  expect(await io.read(result.backupPath!)).toBe(raw);
  expect(result.data!.products).toEqual(d.products);
  expect(result.data!.fields).toEqual(d.fields);
  expect(result.data!.schemaVersion).toBe(4);
});
it('三个层级的备注独立导出，层内重名拒绝', () => {
  const d = sample(),
    [header, row] = parseCsv(buildExportCsv(d.products, d.fields, d.skuFields));
  expect(['产品·备注', 'SKU·备注', '价格档·备注'].map((k) => row[header.indexOf(k)])).toEqual(['甲', '012', '0']);
  d.skuFields[1].label = '备注';
  expect(() => validateSetup(d)).toThrow();
});
it('规格和价格档条件在同一条记录上匹配', () => {
  const d = sample(),
    p = d.products[0];
  p.skus.push({ ...emptySku(), spec: '其他', rows: [{ ...emptyRow(), tmallPrice: 8, AF: 6 }] });
  const conditions = [
    { key: 'spec', op: '等于', value: '原味', end: '' },
    { key: 'tmallPrice', op: '区间', value: '1', end: '10' },
    { key: 'AF', op: '大于', value: '0', end: '' },
  ];
  expect(matchesConditions(p, conditions)).toBe(false);
  conditions[1].end = '22';
  expect(matchesConditions(p, conditions)).toBe(true);
  expect(matchesConditions(d.products[1], [{ key: 'code', op: '未填写', value: '', end: '' }])).toBe(true);
});
it('批量去重跳过现有规格，不带入价格', () => {
  const p = sample().products[0];
  const before = clone(p);
  const result = batchSkus('原味，A，B，B', '1、2 3 5', p.skus);
  expect(result.flatMap((s) => s.rows)).toHaveLength(8);
  expect(result.every((s) => s.rows.every((r) => r.tmallPrice === null))).toBe(true);
  expect(p).toEqual(before);
  expect(() => batchSkus('A', '1,0', [])).toThrow();
});
it('模板自动匹配、手动优先、隐藏不删除和删除模板回退', async () => {
  const d = sample(),
    c = d.config,
    p = d.products[0];
  const t = { ...clone(c.templates[0]), name: '茶饮', id: 'tea', categories: ['茶'], hidden: ['custom_notes'] };
  c.templates.push(t);
  expect(templateFor(c, p)).toBe(t);
  expect(templateFor(c, { ...p, templateId: 'base' }).id).toBe('base');
  expect(selected(d.fields, t).some((f) => f.key === 'custom_notes')).toBe(false);
  const repo = new Repository(
    d,
    async () => {},
    async () => {},
  );
  const next = setup(d);
  next.config.templates.pop();
  expect(await repo.saveSetup(next, JSON.stringify(setup(d)))).toBe(true);
  expect(repo.data.products[0]).toMatchObject({ templateId: 'base', custom_notes: '甲' });
  expect(repo.data.products[0].skus).toEqual(p.skus);
});
it('设置不包含产品，合并保留本地独有字段，禁止字段标识冲突', () => {
  const d = sample(),
    s = setup(d),
    file = { ...setup({}), format: 'product-library-settings/1' };
  expect(JSON.stringify(s)).not.toContain('样品');
  expect(mergeSetup(s, file).fields).toEqual(d.fields);
  file.skuFields.push({ key: 'extra_notes', label: '数字', scope: 'row', kind: 'number' });
  expect(() => mergeSetup(s, file)).toThrow(/冲突/);
});
it('配置校验在读取、导入、保存时均生效', () => {
  const d = sample();
  d.config.layouts.table = { widths: { brand: -12 } };
  expect(() => readCurrentData(d)).toThrow();
  expect(() => mergeSetup(setup({}), { ...setup(d), format: 'product-library-settings/1' })).toThrow();
  d.config.layouts = {};
  d.config.templates[0].rules['qty'] = { initial: '0' };
  expect(() => validateSetup(d)).toThrow();
});
it('拒绝丢前导零的转换，无损转换先备份后提交', async () => {
  const d = sample(),
    before = setup(d),
    after = clone(before);
  after.skuFields.find((f) => f.key === 'extra_notes')!.kind = 'number';
  expect(() => convertValues(d.products, before, after)).toThrow(/样品/);
  Object.assign(d.products[0].skus[0], { extra_notes: '12' });
  const log: string[] = [];
  const repo = new Repository(
    d,
    async () => {
      log.push('write');
    },
    async () => {
      log.push('backup');
    },
  );
  expect(await repo.saveSetup(after, JSON.stringify(before))).toBe(true);
  expect(log).toEqual(['backup', 'write']);
  expect(readCurrentData(repo.data).products[0].skus[0].extra_notes).toBe(12);
});
it('写入失败、过期配置、产品编辑中均不得覆盖', async () => {
  const d = sample(),
    next = setup(d),
    base = JSON.stringify(next);
  const write = vi.fn().mockRejectedValue(Error('只读'));
  const repo = new Repository(d, write, async () => {});
  next.config.compact = true;
  const close = repo.beginEdit();
  expect(await repo.saveSetup(next, base)).toBe(false);
  close();
  expect(await repo.saveSetup(next, 'stale')).toBe(false);
  expect(await repo.saveSetup(next, base)).toBe(false);
  expect(write).toHaveBeenCalledTimes(1);
  expect(repo.data).toEqual(d);
});
it('默认值只填空白，数字零与未填写分开校验', () => {
  const s = sample(),
    t = s.config.templates[0],
    row = emptyRow();
  row.AF = 0;
  t.rules = { AF: { initial: '4' }, tmallPrice: { initial: '25' } };
  applyDefaults(
    row,
    s.skuFields.filter((f) => f.scope === 'row'),
    t,
  );
  expect(row.AF).toBe(0);
  expect(row.tmallPrice).toBe(25);
  expect(ruleError(0, { required: true })).toBe('');
  expect(ruleError(null, { required: true })).toBeTruthy();
  expect(ruleError(-1, { min: 0 })).toBeTruthy();
});
