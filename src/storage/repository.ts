import { readSkuFields, SKU_FIELDS } from '../domain/sku';
import type { SkuField } from '../types';
import { customValues, isCustom, readFields } from '../domain/fields';
import type { PluginData, Product, ProductField, CustomKey } from '../types';
import { SCHEMA_VERSION, PRODUCT_TEXT_FIELDS } from '../types';

export type BatchField = 'status' | 'brand' | 'category' | CustomKey;
export type DataWriter = (data: PluginData) => Promise<void>;

export function cloneData(data: PluginData): PluginData {
  try {
    return JSON.parse(JSON.stringify(data)) as PluginData;
  } catch {
    return { ...data, products: [...data.products] };
  }
}

/**
 * 统一读写仓储：
 * - 内部只保存「最近一次成功写入」的快照；
 * - 所有修改串行排队，每次基于队列执行时的最新成功快照生成候选数据；
 * - 写入成功才替换快照，写入失败快照不变，且失败不会阻塞后续重试或其它写入；
 * - 产品与视图偏好都走同一队列，避免并发覆盖。
 */
export class Repository {
  private snapshot: PluginData;
  private queue: Promise<void> = Promise.resolve();
  private _lastError: unknown = null;

  constructor(initial: PluginData, private writer: DataWriter, private backup?: DataWriter) {
    this.snapshot = cloneData(initial);
  }

  get data(): PluginData {
    return this.snapshot;
  }

  get lastError(): unknown {
    return this._lastError;
  }

  /** 串行执行一次修改；返回 true 表示写盘成功并已更新快照。失败不会抛出。 */
  mutate(mutator: (draft: PluginData) => PluginData | void, beforeWrite?: DataWriter): Promise<boolean> {
    const task = async (): Promise<boolean> => {
      const draft = cloneData(this.snapshot);
      try {
        const result = mutator(draft) || draft;
        const next = normalizeCandidate(result);
        if (beforeWrite) await beforeWrite(this.snapshot);
        await this.writer(next);
        this.snapshot = next;
        this._lastError = null;
        return true;
      } catch (e) {
        this._lastError = e;
        return false;
      }
    };
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  // ---- 常用操作（均串行、幂等）----

  updateProduct(product: Product): Promise<boolean> {
    return this.mutate((draft) => {
      const idx = draft.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) draft.products[idx] = product;
      else draft.products.unshift(product);
    });
  }

  updateSelected(products: Product[], field: BatchField, value: string): Promise<boolean> {
    const expected = new Map(products.map(p => [p.id, p[field]]));
    if (!this.backup || !value.trim() || !expected.size || expected.size !== products.length) {
      return Promise.resolve(false);
    }
    return this.mutate(draft => {
      const matched = draft.products.filter(p => expected.has(p.id));
      if (matched.length !== expected.size || new Set(matched.map(p => p.id)).size !== expected.size) {
        throw new Error('待修改产品缺失或 ID 重复');
      }
      const now = Date.now();
      for (const p of matched) {
        if (expected.get(p.id) !== p[field]) throw new Error('待修改的字段已变更，请刷新后重试');
        p[field] = value.trim();
        p.updatedAt = now;
      }
    }, this.backup);
  }

  deleteProduct(id: string): Promise<boolean> {
    return this.mutate((draft) => {
      draft.products = draft.products.filter((p) => p.id !== id);
    });
  }

  setViewMode(viewMode: PluginData['viewMode']): Promise<boolean> {
    return this.mutate((draft) => {
      draft.viewMode = viewMode;
    });
  }

  replaceProducts(products: Product[]): Promise<boolean> {
    return this.mutate((draft) => {
      draft.products = products;
    });
  }

  saveField(field: ProductField | SkuField): Promise<boolean> {
    return this.mutate(draft => {
      const fields = readFields(draft.fields);
      if ('scope' in field) {
        const list = readSkuFields(draft.skuFields, fields);
        const prev = list.find(f => f.key === field.key);
        if (prev && (prev.scope !== field.scope || prev.kind !== field.kind)) throw new Error('已保存字段不能变更类型或层级');
        if (prev) Object.assign(prev, field, { removed: !!field.removed });
        else list.push(field);
        draft.skuFields = readSkuFields(list, fields);
        return;
      }
      const index = fields.findIndex(f => f.key === field.key);
      if (index < 0) fields.push(field);
      else fields[index] = field;
      draft.fields = readFields(fields);
      readSkuFields(draft.skuFields, draft.fields);
    });
  }

  importProducts(incoming: Product[], fields?: ProductField[], skuFields?: SkuField[]): Promise<boolean> {
    return this.mutate((draft) => {
      const local = readFields(draft.fields);
      if (fields) {
        const additions = fields.filter(f => isCustom(f.key) && !local.some(l => l.key === f.key));
        draft.fields = readFields(!draft.products.length && JSON.stringify(local) === JSON.stringify(PRODUCT_TEXT_FIELDS)
          ? fields : local.concat(additions));
      }
      const attrs = readFields(draft.fields);
      const merged = readSkuFields(draft.skuFields, attrs);
      const defaults = !draft.products.length && JSON.stringify(merged) === JSON.stringify(SKU_FIELDS);
      for (const field of skuFields ?? []) {
        const prev = merged.find(f => f.key === field.key);
        if (!prev) merged.push(field);
        else if (prev.kind !== field.kind || prev.scope !== field.scope) throw new Error('SKU 字段类型冲突');
      }
      draft.skuFields = readSkuFields(defaults && skuFields ? skuFields : merged, attrs);
      const map = new Map(draft.products.map((p) => [p.id, p]));
      for (const p of incoming) {
        const old = map.get(p.id);
        map.set(p.id, old ? { ...customValues(old), ...p } : p);
      }
      draft.products = Array.from(map.values());
    });
  }
}

function normalizeCandidate(result: PluginData): PluginData {
  const schemaVersion =
    typeof result.schemaVersion === 'number' ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    fields: result.fields,
    skuFields: result.skuFields,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || 'masonry',
  };
}
