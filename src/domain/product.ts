import { enabled, SKU_FIELDS } from './sku';
import { customValues } from './fields';
import { PRODUCT_TEXT_FIELDS, ENUMS, FACES, type ProductField } from '../types';
import type { FaceImages, PriceRow, Product, Sku } from '../types';

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function emptyRow(): PriceRow {
  return {
    id: uid(),
    qty: 1,
    redLine: null,
    coupon: null,
    discount: null,
    tmallPrice: null,
    shipping: null,
    commission: null,
    overrides: {},
  };
}

export function emptySku(): Sku {
  return {
    id: uid(),
    spec: '',
    code: '',
    barcode: '',
    supplyPrice: null,
    rows: [emptyRow()],
  };
}

// Q8：新建产品默认零个 SKU，手动添加
export function emptyProduct(): Product {
  return {
    id: uid(),
    name: '',
    description: '',
    status: '在售',
    images: emptyImages(),
    video: '',
    priority: '',
    category: '',
    brand: '',
    shelfLife: '',
    form: '',
    unit: '',
    audience: '',
    usage: '',
    symptom: '',
    effect: '',
    ingredient: '',
    dosage: '',
    skus: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function emptyImages(): FaceImages {
  const images = {} as FaceImages;
  FACES.forEach((f) => {
    images[f.key] = [];
  });
  return images;
}

export function normalizeFaceImages(val: unknown): string[] {
  if (Array.isArray(val)) {
    const out: string[] = [];
    val.forEach((v) => {
      if (typeof v === 'string') {
        const s = v.trim();
        if (s && !out.includes(s)) out.push(s);
      }
    });
    return out;
  }
  if (typeof val === 'string') {
    const s = val.trim();
    if (s) return [s];
  }
  return [];
}

export function normalizeImages(raw: unknown): FaceImages {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = {} as FaceImages;
  FACES.forEach((f) => {
    out[f.key] = normalizeFaceImages(src[f.key]);
  });
  return out;
}

export function collectProductMediaPaths(p: Product): string[] {
  const out: string[] = [];
  FACES.forEach((f) => {
    (p.images[f.key] || []).forEach((v) => {
      if (v && !out.includes(v)) out.push(v);
    });
  });
  if (p.video) out.push(p.video);
  return out;
}

// 读取一个 old/current 产品对象中的旧标签文本（仅迁移时使用）
export function readLegacyTags(raw: Record<string, unknown>): string[] {
  if (!Array.isArray(raw.tags)) return [];
  return raw.tags.filter((t): t is string => typeof t === 'string');
}

export function pickTag(tags: string[], candidates: string[]): string {
  for (const c of candidates) {
    if (tags.includes(c)) return c;
  }
  return '';
}

export function pickSpecs(tags: string[]): string[] {
  return tags.filter((t) => /\d+\s*(粒|片|包|克|g|ml|条|袋|支|盒|锭)/i.test(t));
}

// 旧数据状态迁移规则：任一 SKU 在售 -> 在售，其次取首个有效旧状态，默认在售
export function deriveStatusFromSkus(rawSkus: unknown): string {
  if (!Array.isArray(rawSkus)) return '';
  const valid: string[] = [];
  rawSkus.forEach((s) => {
    if (s && typeof s === 'object') {
      const st = (s as Record<string, unknown>).status;
      if (typeof st === 'string' && ['在售', '下架'].includes(st.trim())) valid.push(st.trim());
    }
  });
  if (valid.includes('在售')) return '在售';
  return valid[0] || '';
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function cloneOverrides(raw: unknown): PriceRow['overrides'] {
  if (!isObject(raw)) return {};
  try {
    return JSON.parse(JSON.stringify(raw)) as PriceRow['overrides'];
  } catch {
    return {};
  }
}

function storedNumber(v: unknown): number | null {
  if (typeof v === 'string' && v.trim()) v = Number(v.replace(/,/g, ''));
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function extras(src: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(src).filter(([key]) => /^extra_[\w-]+$/.test(key)));
}

export function normalizeRow(raw: unknown): PriceRow {
  const src = isObject(raw) ? raw : {};
  const row = emptyRow();
  if(typeof src.id==='string' && src.id.trim())row.id=src.id;
  const qty = storedNumber(src.qty);
  if (qty && qty > 0) row.qty = qty;
  for (const f of SKU_FIELDS) {
    if (f.scope === 'row' && f.key !== 'qty' && f.key in src) Reflect.set(row, f.key, storedNumber(src[f.key]));
  }
  row.overrides = cloneOverrides(src.overrides);
  return Object.assign(row, extras(src));
}

function normalizeTiers(raw:unknown,skuId:string){
 const rows=Array.isArray(raw)&&raw.length?raw.map(normalizeRow):[emptyRow()];
 const seen=new Set<string>();
 rows.forEach((row,i)=>{
 if(!Array.isArray(raw)||typeof raw[i]?.id!=='string'||!raw[i].id.trim())row.id=skuId+'-tier-'+i;
 while(!row.id||seen.has(row.id))row.id=uid();
 seen.add(row.id)
 });
 return rows;
}

export function normalizeSku(raw: unknown): Sku {
  const src = isObject(raw) ? raw : {};
  const id=typeof src.id === 'string' && src.id ? src.id : uid();
  return {
    ...extras(src),
    id,
    spec: typeof src.spec === 'string' ? src.spec : '',
    code: typeof src.code === 'string' ? src.code : '',
    barcode: typeof src.barcode === 'string' ? src.barcode : '',
    supplyPrice: storedNumber(src.supplyPrice),
    rows: normalizeTiers(src.rows,id),
  };
}

export interface RawShapeOptions {
  /** 当前格式要求必须存在 skus 数组；旧格式允许缺少（由旧字段/标签推断） */
  requireSkus: boolean;
  /** 当前格式要求每个 SKU 必须带件数档数组；旧格式允许缺失 */
  requireRows: boolean;
  labelPrefix?: string;
}

/**
 * 标准化前的原始结构校验：
 * - 明确区分合法零 SKU（skus: []）与损坏数据（skus 缺失/非数组、SKU 非对象、件数档非数组等）。
 * - 发现损坏返回错误信息，由调用方拒绝加载/迁移，绝不静默清空。
 */
export function validateRawProductShape(raw: unknown, opts: RawShapeOptions): string | null {
  if (!isObject(raw)) return `${opts.labelPrefix || '产品'}记录不是对象`;
  const label =
    (typeof raw.id === 'string' && raw.id) ||
    (typeof raw.name === 'string' && raw.name) ||
    '未知产品';
  const prefix = `${opts.labelPrefix || '产品'} ${label}`;
  if (!('skus' in raw)) {
    if (opts.requireSkus) return `${prefix} 缺少 SKU 列表（数据损坏；合法零 SKU 应为空数组）`;
    return null;
  }
  if (!Array.isArray(raw.skus)) {
    return `${prefix} 的 SKU 列表不是数组（数据损坏）`;
  }
  for (let i = 0; i < raw.skus.length; i++) {
    const sku = raw.skus[i];
    if (!isObject(sku)) return `${prefix} 的第 ${i + 1} 个 SKU 不是对象（数据损坏）`;
    if ('rows' in sku) {
      if (!Array.isArray(sku.rows)) {
        return `${prefix} 的第 ${i + 1} 个 SKU 件数档不是数组（数据损坏）`;
      }
      for (let j = 0; j < sku.rows.length; j++) {
        if (!isObject(sku.rows[j])) {
          return `${prefix} 的第 ${i + 1} 个 SKU 第 ${j + 1} 个件数档不是对象（数据损坏）`;
        }
      }
    } else if (opts.requireRows) {
      return `${prefix} 的第 ${i + 1} 个 SKU 缺少件数档数组（数据损坏）`;
    }
  }
  return null;
}

export function validateRawProducts(products: unknown[], opts: RawShapeOptions): string | null {
  for (const raw of products) {
    const err = validateRawProductShape(raw, opts);
    if (err) return err;
  }
  return null;
}

/**
 * 当前格式归一化（普通读取/编辑/导入当前版本）：不做旧标签回填。
 * - skus 显式为数组（含空数组）时原样保留，空数组代表零 SKU。
 * - skus 非数组 / SKU 结构损坏时抛出异常，不静默清空。
 * - 缺少 skus 属性仅允许空白对象（内部/兼容构造），由迁移层负责旧格式。
 */
export function normalizeCurrentProduct(raw: unknown): Product {
  const src = isObject(raw) ? raw : {};
  const shapeError = validateRawProductShape(src, { requireSkus: false, requireRows: true });
  if (shapeError) throw new Error(shapeError);
  const base = emptyProduct();
  const str = (k: keyof Product): string =>
    typeof src[k] === 'string' ? (src[k] as string) : '';

  let skus: Sku[];
  if (Array.isArray(src.skus)) {
    skus = src.skus.map(normalizeSku);
  } else {
    skus = [];
  }

  let status = typeof src.status === 'string' ? src.status.trim() : '';
  if (!status) status = deriveStatusFromSkus(src.skus) || '在售';

  return {
    id: typeof src.id === 'string' && src.id ? src.id : base.id,
    ...customValues(src),
    ...(typeof src.templateId === 'string' ? { templateId: src.templateId } : {}),
    name: str('name'),
    description: str('description'),
    status,
    images: normalizeImages(src.images),
    video: str('video'),
    priority: str('priority'),
    category: str('category'),
    brand: str('brand'),
    shelfLife: str('shelfLife'),
    form: str('form'),
    unit: str('unit'),
    audience: str('audience'),
    usage: str('usage'),
    symptom: str('symptom'),
    effect: str('effect'),
    ingredient: str('ingredient'),
    dosage: str('dosage'),
    skus,
    createdAt: typeof src.createdAt === 'number' && Number.isFinite(src.createdAt) ? src.createdAt : base.createdAt,
    updatedAt: typeof src.updatedAt === 'number' && Number.isFinite(src.updatedAt) ? src.updatedAt : base.updatedAt,
  };
}

/**
 * 旧格式迁移归一化（仅 storage/migration 调用）：
 * - 显式填写值优先，旧 tags 仅用于补缺；
 * - 缺少 skus 时检查旧字段（spec/code/barcode）与标签，有规格证据才生成 SKU，否则零 SKU；
 * - 已有 SKU 的编码、件数档和历史公式特例 overrides 完整保留；
 * - 状态：显式产品状态优先；否则按旧 SKU 状态规则推导；再否则旧标签；默认在售。
 */
export function normalizeLegacyProduct(raw: unknown): Product {
  const src = isObject(raw) ? raw : {};
  // 旧格式允许缺少 skus，但只要 skus 存在就必须是数组且结构合法，避免损坏数据被标签补缺覆盖
  const shapeError = validateRawProductShape(src, {
    requireSkus: false,
    requireRows: false,
    labelPrefix: '旧数据产品',
  });
  if (shapeError) throw new Error(shapeError);
  const tags = readLegacyTags(src);
  const explicit = (k: string): string => (typeof src[k] === 'string' ? (src[k] as string).trim() : '');

  const p = normalizeCurrentProduct({ ...src, status: '', skus: [] });

  // 属性：显式优先，旧标签补缺
  const attrKeys = ['priority', 'category', 'brand', 'form', 'unit', 'audience', 'usage'] as const;
  attrKeys.forEach((key) => {
    const explicitVal = explicit(key);
    (p as unknown as Record<string, string>)[key] = explicitVal || pickTag(tags, ENUMS[key] || []);
  });
  // 其他文本属性（symptom/effect/ingredient/dosage/shelfLife）保留显式值
  (['shelfLife', 'symptom', 'effect', 'ingredient', 'dosage'] as const).forEach((k) => {
    (p as unknown as Record<string, string>)[k] = explicit(k);
  });

  // 状态：显式 -> 旧 SKU 规则 -> 旧标签 -> 默认
  const explicitStatus = explicit('status');
  p.status =
    explicitStatus ||
    deriveStatusFromSkus(src.skus) ||
    pickTag(tags, ENUMS.status || []) ||
    '在售';

  // SKU：显式数组（含空数组）原样保留；缺失时检查旧字段与标签
  if (Array.isArray(src.skus)) {
    p.skus = src.skus.map(normalizeSku);
  } else {
    const specs = pickSpecs(tags);
    if (specs.length) {
      p.skus = specs.map((spec) => ({ ...emptySku(), spec }));
    } else {
      const oldSpec = explicit('spec');
      const oldCode = explicit('code');
      const oldBarcode = explicit('barcode');
      if (oldSpec || oldCode || oldBarcode) {
        const s = emptySku();
        s.spec = oldSpec;
        s.code = oldCode;
        s.barcode = oldBarcode;
        p.skus = [s];
      } else {
        p.skus = [];
      }
    }
  }

  return normalizeCurrentProduct(p);
}

export function copySku(sku: Sku): Sku {
  return { ...sku, id: uid(), rows: sku.rows.map(copyRow) };
}

export function copyQuantities(source: Sku): Sku {
  return { ...emptySku(), rows: source.rows.map(({ qty }) => ({ ...emptyRow(), qty })) };
}

export function missingQuantities(source: Sku, target: Sku) {
  const counts = new Map<number, number>();
  for (const { qty } of target.rows) counts.set(qty, (counts.get(qty) ?? 0) + 1);
  const missing: number[] = [];
  for (const { qty } of source.rows) {
    const remaining = counts.get(qty) ?? 0;
    if (remaining) counts.set(qty, remaining - 1);
    else missing.push(qty);
  }
  return missing;
}

export function copyRow(row: PriceRow): PriceRow {
  return { ...row, id: uid(), overrides: cloneOverrides(row.overrides) };
}

export function copyProduct(product: Product): Product {
  const now = Date.now();
  return {
    ...product, id: uid(), name: product.name + '（副本）', createdAt: now, updatedAt: now,
    images: normalizeImages(product.images), skus: product.skus.map(copySku),
  };
}

export function missingFields(p: Product, fields: ProductField[] = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS): string[] {
  const missing: string[] = [];
  if (!p.name.trim()) missing.push('名称');
  for (const field of fields) {
    if ((field.key === 'brand' || field.key === 'category') && !field.removed && !p[field.key].trim()) {
      missing.push(field.label);
    }
  }
  if (!FACES.some(f => p.images[f.key].length)) missing.push('图片');
  const label = (key: string, original: string) => {
    const f = skuFields.find(f => f.key === key);
    return f && f.label !== SKU_FIELDS.find(d => d.key === key)?.label ? f.label : original;
  };
  if (enabled('code', skuFields) && p.skus.some(s => !s.code.trim())) missing.push(label('code', 'SKU 编码'));
  if (enabled('supplyPrice', skuFields) && p.skus.some(s => (s.supplyPrice ?? 0) <= 0)) missing.push(label('supplyPrice', '供货价'));
  if (enabled('tmallPrice', skuFields) && p.skus.some(s => !s.rows.length || s.rows.some(r => (r.tmallPrice ?? 0) <= 0))) missing.push(label('tmallPrice', '售价'));
  return missing;
}
