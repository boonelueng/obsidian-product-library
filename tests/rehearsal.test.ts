import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '../src/types';
import { loadAndMigrate } from '../src/storage/migration';
import type { MigrationIO } from '../src/storage/migration';
import { collectProductMediaPaths } from '../src/domain/product';

const REAL_DATA = 'E:/obsidian/A_vault/.obsidian/plugins/product-library/data.json';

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

function counts(products: Array<{ skus: Array<{ rows: unknown[] }> }>) {
  return {
    products: products.length,
    skus: products.reduce((n, p) => n + p.skus.length, 0),
    rows: products.reduce((n, p) => n + p.skus.reduce((m, s) => m + s.rows.length, 0), 0),
  };
}

const dataExists = fs.existsSync(REAL_DATA);

describe.skipIf(!dataExists)('发布前演练：真实脱敏副本升级与恢复', () => {
  it('升级前后产品/SKU/件数档/附件引用一致，备份可恢复原文且旧版可读', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-rehearsal-'));
    try {
      const dataPath = path.join(tmp, 'data.json');
      const backupsDir = path.join(tmp, 'backups');
      const originalText = fs.readFileSync(REAL_DATA, 'utf8');
      const original = JSON.parse(originalText) as { products: Array<{ skus: Array<{ rows: unknown[] }>; images?: Record<string, unknown>; video?: string }> };
      fs.writeFileSync(dataPath, originalText, 'utf8');

      const before = counts(original.products);
      const beforeRefs = original.products.flatMap((p) => {
        const imgs = p.images && typeof p.images === 'object' ? p.images : {};
        void imgs;
        return collectProductMediaPaths(p as never);
      });

      const io = fsIO();
      const res = await loadAndMigrate(io, dataPath, backupsDir);
      expect(res.status).toBe('migrated');
      expect(res.data?.schemaVersion).toBe(SCHEMA_VERSION);
      const written = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      expect(written.schemaVersion).toBe(SCHEMA_VERSION);

      const after = counts(written.products);
      expect(after).toEqual(before);
      const afterRefs = written.products.flatMap((p: never) => collectProductMediaPaths(p));
      expect(afterRefs).toEqual(beforeRefs);

      // 备份与原文逐字节一致
      expect(res.backupPath).toBeTruthy();
      const backupText = fs.readFileSync(res.backupPath!, 'utf8');
      expect(backupText).toBe(originalText);

      // 演练回退：恢复备份为 data.json，旧版结构可读
      fs.writeFileSync(dataPath, backupText, 'utf8');
      const restoredText = fs.readFileSync(dataPath, 'utf8');
      expect(restoredText).toBe(originalText);
      const restored = JSON.parse(restoredText);
      expect(restored.schemaVersion).toBeUndefined();
      expect(restored.products.length).toBe(before.products);
      expect(restored.products[0].skus.length).toBe(original.products[0].skus.length);

      // 当前版本再次加载不重复备份
      const backupCount = fs.readdirSync(backupsDir).length;
      await io.write(dataPath, JSON.stringify(written, null, 2));
      const res2 = await loadAndMigrate(io, dataPath, backupsDir);
      expect(res2.status).toBe('ok');
      expect(fs.readdirSync(backupsDir).length).toBe(backupCount);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
