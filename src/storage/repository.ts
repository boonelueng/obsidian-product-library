import type { PluginData, Product } from '../types';
import { SCHEMA_VERSION } from '../types';

export type DataWriter = (data: PluginData) => Promise<void>;

export function cloneData(data: PluginData): PluginData {
  try {
    return JSON.parse(JSON.stringify(data)) as PluginData;
  } catch {
    return { schemaVersion: data.schemaVersion, products: [...data.products], viewMode: data.viewMode };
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

  constructor(initial: PluginData, private writer: DataWriter) {
    this.snapshot = cloneData(initial);
  }

  get data(): PluginData {
    return this.snapshot;
  }

  get lastError(): unknown {
    return this._lastError;
  }

  /** 串行执行一次修改；返回 true 表示写盘成功并已更新快照。失败不会抛出。 */
  mutate(mutator: (draft: PluginData) => PluginData | void): Promise<boolean> {
    const task = async (): Promise<boolean> => {
      const draft = cloneData(this.snapshot);
      try {
        const result = mutator(draft) || draft;
        const next = normalizeCandidate(result);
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

  importProducts(incoming: Product[]): Promise<boolean> {
    return this.mutate((draft) => {
      const map = new Map(draft.products.map((p) => [p.id, p]));
      incoming.forEach((p) => map.set(p.id, p));
      draft.products = Array.from(map.values());
    });
  }
}

function normalizeCandidate(result: PluginData): PluginData {
  const schemaVersion =
    typeof result.schemaVersion === 'number' ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || 'masonry',
  };
}
