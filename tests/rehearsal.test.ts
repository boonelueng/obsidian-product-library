import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '../src/types';
import { loadAndMigrate, type MigrationIO } from '../src/storage/migration';
import { collectProductMediaPaths } from '../src/domain/product';
import type { Product } from '../src/types';

const FIXTURE = path.join(__dirname, 'fixtures', 'legacy-sample.json');
// 可选：通过环境变量对真实数据副本执行升级演练，不再硬编码本机路径
const ENV_DATA_PATH = process.env.PRODUCT_LIBRARY_REHEARSAL_DATA || '';

function fsIO(): MigrationIO {
  return {
    exists: async (p) => fs.existsSync(p),
    read: async (p) => fs.readFileSync(p, 'utf8'),
    write: async (p, data) => {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, data, 'utf8');
    },
    remove: async (p) => fs.rmSync(p, { force: true }),
    mkdir: async (p) => {
      fs.mkdirSync(p, { recursive: true });
    },
    listFiles: async (dir) => {
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir).filter((n) => fs.statSync(path.join(dir, n)).isFile());
    },
  };
}

interface LegacyLike {
  skus?: Array<{ rows?: unknown[] }>;
  images?: Record<string, unknown>;
  video?: string;
}

function counts(products: LegacyLike[]) {
  const skus = products.reduce((n, p) => n + (Array.isArray(p.skus) ? p.skus.length : 0), 0);
  const rows = products.reduce(
    (n, p) =>
      n +
      (Array.isArray(p.skus) ? p.skus.reduce((m, s) => m + (Array.isArray(s.rows) ? s.rows.length : 0), 0) : 0),
    0
  );
  return { products: products.length, skus, rows };
}

function mediaRefs(products: LegacyLike[]): string[] {
  const refs: string[] = [];
  products.forEach((p) => {
    const imgs = p.images && typeof p.images === 'object' ? p.images : {};
    Object.values(imgs).forEach((v) => {
      if (Array.isArray(v)) v.forEach((x) => typeof x === 'string' && refs.push(x));
      else if (typeof v === 'string' && v) refs.push(v);
    });
    if (typeof p.video === 'string' && p.video) refs.push(p.video);
  });
  return refs;
}

async function rehearse(sourceText: string) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-rehearsal-'));
  try {
    const dataPath = path.join(tmp, 'data.json');
    const backupsDir = path.join(tmp, 'backups');
    fs.writeFileSync(dataPath, sourceText, 'utf8');
    const io = fsIO();
    const res = await loadAndMigrate(io, dataPath, backupsDir);
    const backupText = res.backupPath && fs.existsSync(res.backupPath) ? fs.readFileSync(res.backupPath, 'utf8') : '';
    const writtenText = fs.existsSync(dataPath) ? fs.readFileSync(dataPath, 'utf8') : '';

    // 模拟回退：把备份写回 data.json，原文逐字节恢复
    let restoredText = '';
    if (res.backupPath) {
      fs.writeFileSync(dataPath, backupText, 'utf8');
      restoredText = fs.readFileSync(dataPath, 'utf8');
      // 恢复后写入当前版本内容以便再次加载检查幂等
      fs.writeFileSync(dataPath, writtenText, 'utf8');
    }
    const backupsBeforeSecond = fs.existsSync(backupsDir) ? fs.readdirSync(backupsDir).length : 0;
    const res2 = res.status === 'migrated' ? await loadAndMigrate(io, dataPath, backupsDir) : null;
    const backupsAfterSecond = fs.existsSync(backupsDir) ? fs.readdirSync(backupsDir).length : 0;

    return {
      res,
      res2,
      writtenText,
      backupText,
      restoredText,
      backupsBeforeSecond,
      backupsAfterSecond,
    };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

describe('升级与恢复演练（测试样本，不依赖本机路径）', () => {
  it('测试样本：备份逐字节一致、可恢复原文、旧版仅升级一次、零 SKU 与已有 SKU 均正确', async () => {
    const source = fs.readFileSync(FIXTURE, 'utf8');
    const original = JSON.parse(source) as { products: Array<LegacyLike & { id: string; tags?: string[] }> };
    const out = await rehearse(source);

    expect(out.res.status).toBe('migrated');
    expect(out.res.data?.schemaVersion).toBe(SCHEMA_VERSION);
    // 备份与原文逐字节一致，恢复后原文可读
    expect(out.backupText).toBe(source);
    expect(out.restoredText).toBe(source);
    expect(JSON.parse(out.restoredText).products).toHaveLength(original.products.length);

    const written = JSON.parse(out.writtenText) as { schemaVersion: number; products: Array<Product & { tags?: unknown }> };
    expect(written.schemaVersion).toBe(SCHEMA_VERSION);
    expect(written.products).toHaveLength(original.products.length);
    // 迁移后不再保留旧 tags
    expect(written.products.some((p) => 'tags' in p)).toBe(false);
    // 扁平旧产品按标签规格生成 36粒/16粒 两个 SKU
    expect(written.products[0].skus.map((s) => s.spec)).toEqual(['36粒', '16粒']);
    expect(written.products[0].status).toBe('在售');
    // 已有 SKU 的产品保留编码、件数档与历史 overrides
    expect(written.products[1].skus.map((s) => s.code)).toEqual(['858B', '858A']);
    expect(written.products[1].skus.map((s) => s.rows.length)).toEqual([1, 1]);
    expect(written.products[1].skus[0].rows[0].overrides).toEqual({ AF: { mode: 'div', divisor: 0.8 } });
    expect(written.products[1].status).toBe('在售');
    // 显式零 SKU 与自定义状态保留
    expect(written.products[2].skus).toEqual([]);
    expect(written.products[2].status).toBe('预售中');

    // 当前版本再次加载：不重复备份、不改写
    expect(out.res2?.status).toBe('ok');
    expect(out.backupsAfterSecond).toBe(out.backupsBeforeSecond);
    expect(out.res2?.data).toEqual(out.res.data);
  });
});

// 可选真实数据演练：PRODUCT_LIBRARY_REHEARSAL_DATA=<data.json 路径> npm test
if (ENV_DATA_PATH && fs.existsSync(ENV_DATA_PATH)) {
  describe('升级与恢复演练（环境变量指定的数据副本）', () => {
    it('升级前后产品数、SKU 数、件数档、附件引用一致，且备份可恢复原文', async () => {
      const source = fs.readFileSync(ENV_DATA_PATH, 'utf8');
      const original = JSON.parse(source) as { products: Array<LegacyLike & Product> };
      const out = await rehearse(source);
      expect(out.res.status).toBe('migrated');
      expect(out.backupText).toBe(source);
      expect(out.restoredText).toBe(source);
      const written = JSON.parse(out.writtenText) as { schemaVersion: number; products: Array<LegacyLike & Product> };
      expect(written.schemaVersion).toBe(SCHEMA_VERSION);
      expect(counts(written.products)).toEqual(counts(original.products));
      expect(written.products.flatMap((p) => collectProductMediaPaths(p))).toEqual(mediaRefs(original.products));
      expect(out.res2?.status).toBe('ok');
      expect(out.backupsAfterSecond).toBe(out.backupsBeforeSecond);
    });
  });
}
