import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '../src/types';
import { BACKUP_NAME_RE, checkProductData, loadAndMigrate } from '../src/storage/migration';
import { MemIO } from './helpers/memio';

const DATA = 'vault/.obsidian/plugins/product-library/data.json';
const BACKUPS = 'vault/.obsidian/plugins/product-library/backups';
const fixtureText = fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy-sample.json'), 'utf8');

describe('M3 / B1 数据加载与迁移', () => {
  it('无数据文件时返回 fresh 默认数据，不写文件', async () => {
    const io = new MemIO();
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('fresh');
    expect(res.data?.schemaVersion).toBe(SCHEMA_VERSION);
    expect(res.data?.products).toEqual([]);
    expect(io.files.size).toBe(0);
  });

  it('旧版（无 schemaVersion）迁移一次：备份原文、写入新版本、重启后不重复备份', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    const res = await loadAndMigrate(io, DATA, BACKUPS, { now: () => 1700000000000 });
    expect(res.status).toBe('migrated');
    expect(res.backupPath).toBeTruthy();
    // 备份原文一致
    expect(await io.read(res.backupPath!)).toBe(fixtureText);
    // 写入后的版本
    const after = JSON.parse(await io.read(DATA));
    expect(after.schemaVersion).toBe(SCHEMA_VERSION);
    expect(after.viewMode).toBe('grid');
    expect(after.products).toHaveLength(3);

    const [flat, mixed, zero] = res.data!.products;
    expect(flat.skus.map((s) => s.spec)).toEqual(['36粒', '16粒']);
    expect(flat.status).toBe('在售');
    expect(flat.brand).toBe('喜蛙');
    expect(flat.images.front).toEqual(['images/f.png']);
    expect(mixed.status).toBe('在售');
    expect(mixed.brand).toBe('自定义品牌');
    expect(mixed.priority).toBe('C');
    expect(mixed.category).toBe('OTC');
    expect(mixed.skus[0].code).toBe('858B');
    expect(mixed.skus[0].rows[0].overrides).toEqual({ AF: { mode: 'div', divisor: 0.8 } });
    expect(mixed.skus[1].code).toBe('858A');
    expect(zero.skus).toEqual([]);
    expect(zero.status).toBe('预售中');

    // 当前版本再次加载：不重复备份、不改文件
    const fileBefore = await io.read(DATA);
    const backupListBefore = await io.listFiles(BACKUPS);
    const res2 = await loadAndMigrate(io, DATA, BACKUPS, { now: () => 1800000000000 });
    expect(res2.status).toBe('ok');
    expect(await io.listFiles(BACKUPS)).toEqual(backupListBefore);
    expect(await io.read(DATA)).toBe(fileBefore);
    // 数据与首次迁移结果一致（幂等）
    expect(res2.data).toEqual(res.data);
  });

  it('未来版本：拒绝加载与覆盖，不产生备份', async () => {
    const content = JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, products: [], viewMode: 'masonry' }, null, 2);
    const io = new MemIO({ [DATA]: content });
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('高于当前插件支持');
    expect(await io.read(DATA)).toBe(content);
    expect(await io.listFiles(BACKUPS)).toEqual([]);
  });

  it('损坏 JSON 与非法结构：返回错误、原文不变', async () => {
    const corrupt = '{not valid json';
    const io = new MemIO({ [DATA]: corrupt });
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('损坏');
    expect(await io.read(DATA)).toBe(corrupt);
    expect(await io.listFiles(BACKUPS)).toEqual([]);

    const badShape = JSON.stringify({ schemaVersion: 0, products: 'oops' });
    const io2 = new MemIO({ [DATA]: badShape });
    const res2 = await loadAndMigrate(io2, DATA, BACKUPS);
    expect(res2.status).toBe('error');
    expect(await io2.read(DATA)).toBe(badShape);
  });

  it('schemaVersion 非法类型：返回错误、原文不变', async () => {
    const content = JSON.stringify({ schemaVersion: '1', products: [] });
    const io = new MemIO({ [DATA]: content });
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(await io.read(DATA)).toBe(content);
  });

  it('P0：当前版本异常 SKU 结构在标准化前被拒绝，不静默清空、不备份、不改写', async () => {
    const baseProduct = { id: 'p1', name: '坏数据产品', status: '在售' };
    const badCases: Array<[string, unknown]> = [
      ['skus 是对象', { ...baseProduct, skus: { broken: true } }],
      ['skus 是 null', { ...baseProduct, skus: null }],
      ['skus 是字符串', { ...baseProduct, skus: 'oops' }],
      ['缺少 skus', { ...baseProduct }],
      ['SKU 不是对象', { ...baseProduct, skus: ['bad-sku'] }],
      ['SKU 缺少件数档', { ...baseProduct, skus: [{ id: 's1', code: 'c1' }] }],
      ['件数档不是数组', { ...baseProduct, skus: [{ id: 's1', rows: 'bad' }] }],
      ['件数档元素不是对象', { ...baseProduct, skus: [{ id: 's1', rows: ['bad'] }] }],
    ];
    for (const [label, product] of badCases) {
      const content = JSON.stringify({ schemaVersion: SCHEMA_VERSION, products: [product], viewMode: 'masonry' });
      const io = new MemIO({ [DATA]: content });
      const res = await loadAndMigrate(io, DATA, BACKUPS);
      expect(res.status, label).toBe('error');
      expect(res.error, label).toContain('数据文件结构损坏');
      expect(res.data, label).toBeUndefined();
      expect(await io.read(DATA), label).toBe(content); // 原文保持不变
      expect(await io.listFiles(BACKUPS), label).toEqual([]); // 不产生备份/不迁移
    }
  });

  it('P0：当前版本合法零 SKU（skus: []）仍正常加载', async () => {
    const content = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      products: [{ id: 'z1', name: '零 SKU', status: '在售', skus: [] }],
      viewMode: 'grid',
    });
    const io = new MemIO({ [DATA]: content });
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('ok');
    expect(res.data?.products[0].skus).toEqual([]);
    expect(await io.listFiles(BACKUPS)).toEqual([]);
    expect(await io.read(DATA)).toBe(content);
  });

  it('P0：旧版异常 skus 数据同样拒绝，不被旧标签推断结果覆盖', async () => {
    const badLegacy = [
      { id: 'l1', name: '旧坏数据', tags: ['A', '36粒'], skus: { bad: true } },
      { id: 'l2', name: '旧坏数据2', tags: ['A', '36粒'], skus: ['not-object'] },
      { id: 'l3', name: '旧坏数据3', tags: ['A', '36粒'], skus: [{ id: 's1', rows: 'bad' }] },
    ];
    const content = JSON.stringify({ products: badLegacy, viewMode: 'masonry' });
    const io = new MemIO({ [DATA]: content });
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('数据文件结构损坏');
    expect(await io.read(DATA)).toBe(content);
    expect(await io.listFiles(BACKUPS)).toEqual([]);
  });

  it('备份写入失败：停止迁移，原文不变', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    io.failWrite = (p) => p.startsWith(BACKUPS);
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('备份失败');
    expect(await io.read(DATA)).toBe(fixtureText);
    expect(io.files.has(DATA)).toBe(true);
    // 没有产生新版本内容
    expect(JSON.parse(await io.read(DATA)).schemaVersion).toBeUndefined();
  });

  it('备份目录创建失败：停止迁移，原文不变', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    io.failMkdir = () => true;
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('备份失败');
    expect(await io.read(DATA)).toBe(fixtureText);
  });

  it('写入新版本失败：可恢复原文（回滚），返回错误与备份路径', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    let failedOnce = false;
    io.failWrite = (p, content) => {
      if (p === DATA && !failedOnce && content.includes(`"schemaVersion": ${SCHEMA_VERSION}`)) {
        failedOnce = true;
        return true;
      }
      return false;
    };
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('写入新版本失败');
    expect(res.backupPath).toBeTruthy();
    expect(await io.read(DATA)).toBe(fixtureText); // 已回滚
    expect(JSON.parse(await io.read(DATA)).schemaVersion).toBeUndefined();
    // 备份仍在
    expect(await io.read(res.backupPath!)).toBe(fixtureText);
  });

  it('回滚也失败时明确报告，且原始备份仍可恢复', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    io.failWrite = (p, content) => {
      if (p === DATA) {
        // 第一次写新版本失败、回滚写原始内容也失败
        return content.includes(`"schemaVersion": ${SCHEMA_VERSION}`) || content === fixtureText;
      }
      return false;
    };
    const res = await loadAndMigrate(io, DATA, BACKUPS);
    expect(res.status).toBe('error');
    expect(res.error).toContain('回滚失败');
    expect(res.backupPath).toBeTruthy();
    expect(await io.read(res.backupPath!)).toBe(fixtureText);
  });

  it('备份轮换：连续 6 次成功迁移只保留最新 5 份，且只清理插件生成的备份', async () => {
    const io = new MemIO({ [DATA]: fixtureText, [`${BACKUPS}/unrelated.json`]: '{"keep":true}' });
    for (let i = 0; i < 6; i++) {
      await io.write(DATA, fixtureText); // 重置为旧版触发迁移
      const res = await loadAndMigrate(io, DATA, BACKUPS, { now: () => 1000 + i });
      expect(res.status).toBe('migrated');
    }
    const names = (await io.listFiles(BACKUPS)).sort();
    const generated = names.filter((n) => BACKUP_NAME_RE.test(n));
    expect(generated).toHaveLength(5);
    // 最新 5 个（1001..1005），最早的 1000 被清理
    expect(generated).toEqual([
      `data-v0-to-v${SCHEMA_VERSION}-1001.json`,
      `data-v0-to-v${SCHEMA_VERSION}-1002.json`,
      `data-v0-to-v${SCHEMA_VERSION}-1003.json`,
      `data-v0-to-v${SCHEMA_VERSION}-1004.json`,
      `data-v0-to-v${SCHEMA_VERSION}-1005.json`,
    ]);
    // 非插件生成文件保留
    expect(names).toContain('unrelated.json');
    expect(await io.read(`${BACKUPS}/unrelated.json`)).toBe('{"keep":true}');
  });

  it('备份轮换删除失败不影响迁移成功', async () => {
    const io = new MemIO({ [DATA]: fixtureText });
    io.failRemove = () => true;
    for (let i = 0; i < 6; i++) {
      if (i > 0) await io.write(DATA, fixtureText);
      const res = await loadAndMigrate(io, DATA, BACKUPS, { now: () => 2000 + i });
      expect(res.status).toBe('migrated');
    }
    // 删除失败 -> 文件可能多于 5，但数据已成功迁移
    expect(JSON.parse(await io.read(DATA)).schemaVersion).toBe(SCHEMA_VERSION);
  });
});

it('导入前整批拒绝损坏的 SKU、缺失的当前版 SKU 或未来版本，允许零 SKU 与旧数据', () => {
  const valid = { id: 'a', name: 'A', skus: [] };
  const current = { schemaVersion: SCHEMA_VERSION, products: [valid] };
  expect(checkProductData(current).status).toBe('valid');
  expect(checkProductData({ products: [{ name: 'legacy' }] }).status).toBe('valid');
  expect(checkProductData({ products: [valid, { id: 'b', skus: {} }] }).status).toBe('error');
  expect(checkProductData({ ...current, products: [{ id: 'a' }] }).status).toBe('error');
  expect(checkProductData({ ...current, schemaVersion: SCHEMA_VERSION + 1 }).status).toBe('error');
  expect(checkProductData({}).status).toBe('error');
});
