import { planBatch, type BatchEdit } from '../domain/batch';
import {
  convertValues,
  templateFor,
  setup,
  clone,
  validateSetup,
  type Config,
  type Setup,
  type View,
  type Layout,
} from '../domain/config';
import { readCurrentData } from './migration';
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
  private listeners = new Set<() => void>();
  private drafts = new Set<symbol>();
  private invalidFile = false;
  private queue: Promise<void> = Promise.resolve();
  private _lastError: unknown = null;

  constructor(
    initial: PluginData,
    private writer: DataWriter,
    private backup?: DataWriter,
  ) {
    this.snapshot = cloneData(initial);
  }

  get data(): PluginData {
    return this.snapshot;
  }

  get lastError(): unknown {
    return this._lastError;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  beginEdit(): () => void {
    const key = Symbol();
    this.drafts.add(key);
    return () => this.drafts.delete(key);
  }

  private enqueue(operation: () => Promise<PluginData>, notify = true): Promise<boolean> {
    const task = async (): Promise<boolean> => {
      try {
        this.snapshot = await operation();
        this._lastError = null;
      } catch (e) {
        this._lastError = e;
        return false;
      }
      // 视图异常不能把已成功落盘的修改误报为保存失败。
      if (notify)
        for (const listener of this.listeners) {
          try {
            listener();
          } catch (e) {
            console.error('产品库视图更新失败', e);
          }
        }
      return true;
    };
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  refresh(read: () => Promise<unknown>): Promise<boolean> {
    const checkDrafts = () => {
      if (this.drafts.size) throw new Error('有编辑窗口尚未关闭，请先保存或取消编辑');
    };
    return this.enqueue(async () => {
      checkDrafts();
      let next: PluginData;
      try {
        const raw = await read();
        const empty = !this.snapshot.products.length && !this.snapshot.fields && !this.snapshot.skuFields;
        next = raw == null && empty ? this.snapshot : readCurrentData(raw);
      } catch (e) {
        // 防止切换视图等后续写入用旧快照覆盖无法读取的文件。
        this.invalidFile = true;
        const reason = e instanceof Error ? e.message : '读取失败';
        throw new Error(reason + '。已暂停写入，请检查文件后再次刷新');
      }
      checkDrafts();
      this.invalidFile = false;
      return next;
    });
  }

  private async save(next: PluginData, beforeWrite?: DataWriter): Promise<PluginData> {
    if (this.invalidFile) throw new Error('上次刷新未成功，请修复数据文件并再次刷新后保存');
    if (beforeWrite) await beforeWrite(this.snapshot);
    await this.writer(next);
    return next;
  }

  mutate(mutator: (draft: PluginData) => PluginData | void, beforeWrite?: DataWriter): Promise<boolean> {
    return this.enqueue(async () => {
      const draft = cloneData(this.snapshot);
      return this.save(normalizeCandidate(mutator(draft) || draft), beforeWrite);
    });
  }

  updateProduct(product: Product, expected?: Product, expectedSetup?: Setup): Promise<boolean> {
    return this.enqueue(async () => {
      const current = this.snapshot;
      if (expectedSetup && JSON.stringify(setup(current)) !== JSON.stringify(expectedSetup))
        throw Error('字段配置已变化，请重新打开核对');
      const idx = current.products.findIndex((p) => p.id === product.id);
      if (expected && JSON.stringify(current.products[idx]) !== JSON.stringify(expected)) {
        throw new Error('此产品已变更或删除，请重新打开核对后保存');
      }
      // 保留未修改产品的引用，表格可跳过这些行。
      const products = current.products.slice();
      const saved = clone(product);
      if (idx >= 0) products[idx] = saved;
      else products.unshift(saved);
      return this.save(normalizeCandidate({ ...current, products }));
    });
  }

  updateSelected(products: Product[], field: BatchField, value: string): Promise<boolean> {
    return this.applyBatch(products, { key: field, mode: 'replace', value }, setup(this.snapshot));
  }

  applyBatch(products: Product[], request: BatchEdit, config: Setup, allowDuplicate = false): Promise<boolean> {
    const expected = new Map(products.map((p) => [p.id, JSON.stringify(p)]));
    const settings = JSON.stringify(config);
    const edit = { ...request };
    return this.mutate((draft) => {
      if (!this.backup) throw Error('无法备份，已停止批量修改');
      const current = setup(draft);
      if (JSON.stringify(current) !== settings) throw Error('字段配置已变化，请重新打开核对');
      const matched = draft.products.filter((p) => expected.has(p.id));
      if (
        !expected.size ||
        expected.size !== products.length ||
        matched.length !== expected.size ||
        new Set(matched.map((p) => p.id)).size !== expected.size
      )
        throw Error('待修改产品缺失或 ID 重复');
      if (matched.some((p) => expected.get(p.id) !== JSON.stringify(p)))
        throw Error('待修改产品已变更，请重新核对');
      const plan = planBatch(current, matched, edit, draft.products);
      if (!plan.changes.length) throw Error('没有可修改的内容');
      if (plan.duplicate && !allowDuplicate) throw Error('有重复值，请重新核对');
      const now = Date.now();
      for (const { record } of plan.changes) Reflect.set(record, edit.key, plan.value);
      for (const p of plan.affected) p.updatedAt = now;
    }, this.backup);
  }

  deleteProduct(id: string): Promise<boolean> {
    return this.mutate((draft) => {
      draft.products = draft.products.filter((p) => p.id !== id);
    });
  }

  setViewMode(viewMode: PluginData['viewMode']): Promise<boolean> {
    return this.enqueue(() => this.save({ ...this.snapshot, viewMode }), false);
  }

  replaceProducts(products: Product[]): Promise<boolean> {
    return this.mutate((draft) => {
      draft.products = products;
    });
  }

  saveField(field: ProductField | SkuField): Promise<boolean> {
    return this.mutate((draft) => {
      const fields = readFields(draft.fields);
      if ('scope' in field) {
        const list = readSkuFields(draft.skuFields, fields);
        const prev = list.find((f) => f.key === field.key);
        if (prev && (prev.scope !== field.scope || prev.kind !== field.kind))
          throw new Error('已保存字段不能变更类型或层级');
        if (prev) Object.assign(prev, field, { removed: !!field.removed });
        else list.push(field);
        draft.skuFields = readSkuFields(list, fields);
        return;
      }
      const index = fields.findIndex((f) => f.key === field.key);
      if (index < 0) fields.push(field);
      else fields[index] = field;
      draft.fields = readFields(fields);
      readSkuFields(draft.skuFields, draft.fields);
    });
  }

  saveSetup(next: Setup, expected: string) {
    return this.mutate((d) => {
      if (this.drafts.size) throw Error('请先关闭产品编辑窗口');
      if (JSON.stringify(setup(d)) !== expected) throw Error('设置已变化，请取消并重新打开设置');
      const checked = validateSetup(next);
      const previous = setup(d);
      const changes = convertValues(d.products, previous, checked, true);
      if (changes && !this.backup) throw Error('无法备份，已停止转换');
      for (const p of d.products) {
        const prior = templateFor(previous.config, p);
        if (prior.id !== 'base' && !checked.config.templates.some((t) => t.id === prior.id)) p.templateId = 'base';
      }
      Object.assign(d, checked);
      for (const p of d.products)
        if (p.templateId && !checked.config.templates.some((t) => t.id === p.templateId)) p.templateId = 'base';
    }, this.backup);
  }

  saveLayout(view: View, layout: Layout, compact?: boolean, simple?: Layout) {
    return this.enqueue(async () => {
      const next = setup(this.snapshot);
      next.config.layouts[view] = layout;
      if (simple) next.config.layouts.simple = simple;
      if (compact !== undefined) next.config.compact = compact;
      return this.save({ ...this.snapshot, config: validateSetup(next).config });
    }, view === 'table');
  }

  importProducts(
    incoming: Product[],
    fields?: ProductField[],
    skuFields?: SkuField[],
    config?: Config,
  ): Promise<boolean> {
    return this.mutate((draft) => {
      if (!draft.products.length && !draft.config && config) draft.config = config;
      const local = readFields(draft.fields);
      if (fields) {
        const additions = fields.filter((f) => isCustom(f.key) && !local.some((l) => l.key === f.key));
        draft.fields = readFields(
          !draft.products.length && JSON.stringify(local) === JSON.stringify(PRODUCT_TEXT_FIELDS)
            ? fields
            : local.concat(additions),
        );
      }
      const attrs = readFields(draft.fields);
      const merged = readSkuFields(draft.skuFields, attrs);
      const defaults = !draft.products.length && JSON.stringify(merged) === JSON.stringify(SKU_FIELDS);
      for (const field of skuFields ?? []) {
        const prev = merged.find((f) => f.key === field.key);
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
      if (draft.config) validateSetup(setup(draft));
    });
  }
}

function normalizeCandidate(result: PluginData): PluginData {
  const schemaVersion = typeof result.schemaVersion === 'number' ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    config: result.config,
    fields: result.fields,
    skuFields: result.skuFields,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || 'masonry',
  };
}
