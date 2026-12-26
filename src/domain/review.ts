import type { Product } from '../types';
import { allFields, ruleError, selected, templateFor, valueOf, type Setup } from './config';

export function review(products: Product[], setup: Setup) {
  const issues: {
    product: Product;
    skuId?: string;
    index?: number;
    key: string;
    label: string;
    reason: string;
  }[] = [];
  const fields = allFields(setup);
  const byTemplate = new Map(
    setup.config.templates.map((t) => [
      t,
      selected(fields, t).filter((f) => t.rules[f.key] || ('format' in f && f.format)),
    ]),
  );
  const duplicates = new Map<string, Map<unknown, number>>();
  // 重复规则只提示当前模板启用的字段，比较范围与编辑器一致，覆盖全库。
  for (const f of fields) {
    if (f.removed || !setup.config.templates.some((t) => t.rules[f.key]?.duplicate)) continue;
    const counts = new Map<unknown, number>();
    for (const p of products) {
      const records = !('scope' in f) ? [p] : f.scope === 'sku' ? p.skus : p.skus.flatMap((s) => s.rows);
      for (const record of records) {
        const v = valueOf(record, f);
        if (v != null && String(v).trim()) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
    }
    duplicates.set(f.key, counts);
  }
  for (const product of products) {
    const t = templateFor(setup.config, product);
    for (const f of byTemplate.get(t)!) {
      const rule = t.rules[f.key] ?? {};
      function check(record: object, prefix = '', skuId?: string, index?: number) {
        const v = valueOf(record, f);
        const reason =
          ruleError(v, rule, f) || (rule.duplicate && (duplicates.get(f.key)?.get(v) ?? 0) > 1 ? '值重复' : '');
        if (reason) issues.push({ product, skuId, index, key: f.key, label: prefix + f.label, reason });
      }
      if (!('scope' in f)) check(product);
      else
        product.skus.forEach((sku, i) => {
          const label = (sku.spec || '规格 ' + (i + 1)) + ' · ';
          if (f.scope === 'sku') check(sku, label, sku.id);
          else sku.rows.forEach((r, j) => check(r, label + r.qty + ' 件 · 第 ' + (j + 1) + ' 档 · ', sku.id, j));
        });
    }
  }
  return issues;
}
