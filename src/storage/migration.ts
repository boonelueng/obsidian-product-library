import {migrateCards} from '../domain/card-prices';
import { validateSetup, type Config } from '../domain/config';
import { readSkuFields } from '../domain/sku';
import type { SkuField, SkuScope } from '../types';
import { readFields, customValues } from '../domain/fields';
import { SCHEMA_VERSION, VIEW_MODES } from '../types';
import type { PluginData, Product, ProductField, ViewMode } from '../types';
import {
  normalizeCurrentProduct,
  normalizeLegacyProduct,
  validateRawProducts,
} from '../domain/product';

export interface MigrationIO {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
  remove(path: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  /** 返回目录下的文件名列表（不含目录本身）；目录不存在返回空数组 */
  listFiles(dir: string): Promise<string[]>;
}

export type MigrationStatus = 'fresh' | 'ok' | 'migrated' | 'error';

export interface MigrationResult {
  status: MigrationStatus;
  data?: PluginData;
  error?: string;
  backupPath?: string;
  removedBackups?: string[];
}

export const MAX_BACKUPS = 5;
export const BACKUP_NAME_RE = /^data-v(\d+)-to-v(\d+)-(\d+)(?:-(\d+))?\.json$/;

export function createDefaultData(): PluginData {
  return { schemaVersion: SCHEMA_VERSION, products: [], viewMode: 'masonry' };
}

function normalizeViewMode(v: unknown): ViewMode {
  return typeof v === 'string' && (VIEW_MODES as string[]).includes(v) ? (v as ViewMode) : 'masonry';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function normalizeStoredProduct(raw: unknown, version: number): Product {
  const product = version === 0 ? normalizeLegacyProduct(raw) : normalizeCurrentProduct(raw);
  if (version < 3) {
    for (const sku of product.skus) for (const row of sku.rows) {
      for (const key of ['U', 'AB', 'AC', 'AE', 'AF', 'AG', 'AH', 'AK', 'AL', 'AM', 'profitRate', 'afterRate'] as const) {
        delete row[key];
      }
    }
  }
  return product;
}

export function validateProducts(products: Product[]): string | null {
  for (const p of products) {
    if (!isRecord(p)) return '产品数据不是对象';
    if (typeof p.id !== 'string' || !p.id) return '产品缺少 id';
    if (typeof p.name !== 'string') return '产品名称格式错误';
    if (typeof p.status !== 'string') return '产品状态格式错误';
    if (!Array.isArray(p.skus)) return `产品 ${p.name || p.id} 的 SKU 列表格式错误`;
    for (const s of p.skus) {
      if (!isRecord(s)) return `产品 ${p.name || p.id} 的 SKU 格式错误`;
      if (!Array.isArray(s.rows)) return `产品 ${p.name || p.id} 的件数档格式错误`;
    }
  }
  return null;
}

function backupTime(name: string): { ts: number; seq: number } {
  const m = BACKUP_NAME_RE.exec(name);
  if (!m) return { ts: -1, seq: 0 };
  return { ts: Number(m[3]), seq: Number(m[4] || 0) };
}

function normalizeData(checked: Extract<ReturnType<typeof checkProductData>, { status: 'valid' }>): PluginData {
  const { version, config, products: rawProducts, fields, skuFields, viewMode } = checked;
  const products = rawProducts.map(p => normalizeStoredProduct(p, version));
  const invalid = validateProducts(products);
  if (invalid) throw new Error(invalid);
  return { schemaVersion: SCHEMA_VERSION, products, viewMode, fields, skuFields, config };
}

// 手动刷新只读，旧库升级仍由启动流程先备份再处理。
export function readCurrentData(raw: unknown): PluginData {
  if (raw == null) throw new Error('未找到产品库数据文件');
  const checked = checkProductData(raw);
  if (checked.status === 'error') throw new Error(checked.error);
  if (checked.version !== SCHEMA_VERSION) throw new Error('发现旧版数据，请重新加载插件以备份并升级');
  const invalid = validateProducts(checked.products as Product[]);
  if (invalid) throw new Error('数据文件结构损坏：' + invalid);
  return normalizeData(checked);
}

/**
 * 加载 data.json 并按版本迁移：
 * - 文件不存在：返回 fresh 默认数据，不写盘。
 * - schemaVersion 高于当前/JSON 损坏/结构非法：返回 error，绝不覆盖原文件。
 * - 当前版本：归一化读取，不备份、不写盘。
 * - 旧版本（无 schemaVersion 或低于当前）：先备份原文并回读核对，成功才写新版本并回读验证；
 *   备份失败停止迁移；写入失败回滚原文；成功后仅清理插件自己生成的旧备份，保留最新 5 份。
 */
export async function loadAndMigrate(
  io: MigrationIO,
  dataPath: string,
  backupsDir: string,
  options: { now?: () => number } = {}
): Promise<MigrationResult> {
  const now = options.now || (() => Date.now());
  let raw: string;
  try {
    if (!(await io.exists(dataPath))) {
      return { status: 'fresh', data: createDefaultData() };
    }
    raw = await io.read(dataPath);
  } catch (e) {
    return {
      status: 'error',
      error: `读取数据文件失败：${errorMessage(e)}`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return {
      status: 'error',
      error: `数据文件损坏（JSON 无法解析）：${errorMessage(e)}`,
    };
  }

  const checked = checkProductData(parsed);
  if (checked.status === 'error') return checked;
  const { version } = checked;
  let candidate: PluginData;
  try {
    candidate = normalizeData(checked);
  } catch (e) {
    return { status: 'error', error: '数据文件结构损坏：' + errorMessage(e) };
  }
  if (version === SCHEMA_VERSION) return { status: 'ok', data: candidate };

  // 1) 备份原文（失败即停止，不修改原文件）
  let backupPath = '';
  try {
    if (!(await io.exists(backupsDir))) await io.mkdir(backupsDir);
    const stamp = now();
    let seq = 0;
    let name = '';
    do {
      name = `data-v${version}-to-v${SCHEMA_VERSION}-${stamp}${seq ? '-' + seq : ''}.json`;
      seq++;
      backupPath = joinPath(backupsDir, name);
    } while (await io.exists(backupPath));
    await io.write(backupPath, raw);
    const back = await io.read(backupPath);
    if (back !== raw) throw new Error('备份回读内容与原文件不一致');
    const latest = joinPath(backupsDir, 'before-upgrade.json');
    await io.write(latest, raw);
    if ((await io.read(latest)) !== raw) throw new Error('升级前备份回读校验失败');
  } catch (e) {
    // 清理可能写了一半的备份（原文未动）
    if (backupPath) {
      try {
        await io.remove(backupPath);
      } catch {
        /* ignore */
      }
    }
    return {
      status: 'error',
      error: `备份失败，已停止迁移且未修改原数据：${errorMessage(e)}`,
    };
  }

  // 2) 写入新版本并回读验证；失败回滚原文
  const nextText = JSON.stringify(candidate, null, 2);
  try {
    await io.write(dataPath, nextText);
    const writtenText = await io.read(dataPath);
    if (writtenText !== nextText) throw new Error('写入后回读内容不一致');
    const verified = JSON.parse(writtenText) as PluginData;
    if (!isRecord(verified) || verified.schemaVersion !== SCHEMA_VERSION) {
      throw new Error('写入后版本号校验失败');
    }
  } catch (e) {
    let rollbackMsg = '';
    try {
      await io.write(dataPath, raw);
      const restored = await io.read(dataPath);
      if (restored !== raw) rollbackMsg = '（回滚后内容校验不一致）';
    } catch (re) {
      rollbackMsg = `（回滚失败：${errorMessage(re)}）`;
    }
    return {
      status: 'error',
      error: `写入新版本失败，已尝试恢复原数据${rollbackMsg}：${errorMessage(e)}`,
      backupPath,
    };
  }

  // 3) 轮换备份：仅清理插件生成的旧备份，保留最新 MAX_BACKUPS 份
  let removedBackups: string[] = [];
  try {
    const names = (await io.listFiles(backupsDir)).filter((n) => BACKUP_NAME_RE.test(n));
    names.sort((a, b) => {
      const ta = backupTime(a);
      const tb = backupTime(b);
      return ta.ts - tb.ts || ta.seq - tb.seq || a.localeCompare(b);
    });
    const keep = new Set(names.slice(-MAX_BACKUPS));
    const toRemove = names.filter((n) => !keep.has(n));
    removedBackups = [];
    for (const n of toRemove) {
      try {
        await io.remove(joinPath(backupsDir, n));
        removedBackups.push(n);
      } catch {
        /* 清理旧备份失败不影响迁移结果 */
      }
    }
  } catch {
    /* 备份轮换失败不影响迁移结果 */
  }

  return { status: 'migrated', data: candidate, backupPath, removedBackups };
}

function joinPath(dir: string, name: string): string {
  return dir.replace(/\/+$/, '') + '/' + name.replace(/^\/+/, '');
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function checkProductData(parsed: unknown):
  | { status: 'error'; error: string }
  | { status: 'valid'; config?:Config; version: number; products: unknown[]; viewMode: ViewMode; fields: ProductField[]; skuFields: SkuField[] } {
  if (!isRecord(parsed) || !Array.isArray(parsed.products)) {
    return { status: 'error', error: '数据文件结构损坏：缺少 products 数组' };
  }

  let version: number;
  if (parsed.schemaVersion === undefined) {
    version = 0;
  } else if (
    typeof parsed.schemaVersion === 'number' &&
    Number.isInteger(parsed.schemaVersion) &&
    parsed.schemaVersion >= 0
  ) {
    version = parsed.schemaVersion;
  } else {
    return { status: 'error', error: '数据文件结构损坏：schemaVersion 非法' };
  }

  if (version > SCHEMA_VERSION) {
    return {
      status: 'error',
      error: `数据版本 ${version} 高于当前插件支持的版本 ${SCHEMA_VERSION}，已停止加载并拒绝覆盖`,
    };
  }

  const rawProducts = parsed.products;

  // 标准化前先校验原始结构：区分合法零 SKU（skus: []）与损坏 SKU 数据
  const rawShapeError = validateRawProducts(rawProducts, {
    requireSkus: version > 0,
    requireRows: version > 0,
  });
  if (rawShapeError) {
    return { status: 'error', error: `数据文件结构损坏：${rawShapeError}` };
  }

  try {
    const fields = readFields(parsed.fields);
    const skuFields = readSkuFields(parsed.skuFields, fields);
    const config=parsed.config===undefined ? undefined : validateSetup({fields,skuFields,config:parsed.config as Config}).config;
    if(config&&version<5)migrateCards(config);
    const definitions = new Map(skuFields.map(f => [f.key, f]));
    function checkValues(record: Record<string, unknown>, scope: SkuScope) {
      for (const [key, v] of Object.entries(record)) {
        const f = definitions.get(key);
        if (version < 3 && key === 'qty' && v != null && v !== '') {
          const qty = typeof v === 'string' ? Number(v.replace(/,/g, '')) : v;
          if (!Number.isSafeInteger(qty)) throw new Error('旧库存在无效件数，已停止升级，请核对原数据');
        }
        if (!key.startsWith('extra_') && (!f || version < 3)) continue;
        if (!f || f.scope !== scope) throw new Error('SKU 字段缺少定义或层级不符');
        if (f.kind === 'count' ? !Number.isSafeInteger(v) || Number(v) < 1 :
          v !== null && (f.kind === 'text' ? typeof v !== 'string' : !Number.isFinite(v))) {
          throw new Error('SKU 字段「' + f.label + '」的值无效');
        }
      }
    }
    const keys = new Set<string>(fields.map(f => f.key));
    for (const p of rawProducts) {
      for (const sku of p.skus ?? []) {
        checkValues(sku, 'sku');
        for (const row of sku.rows ?? []) checkValues(row, 'row');
      }
      if (Object.keys(customValues(p)).some(k => !keys.has(k))) throw new Error('自定义属性缺少字段定义');
    }
    return { status: 'valid', config, version, products: rawProducts, fields, skuFields, viewMode: normalizeViewMode(parsed.viewMode) };
  } catch (e) {
    return { status: 'error', error: errorMessage(e) };
  }
}
