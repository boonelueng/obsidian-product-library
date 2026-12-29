import { normalizedInput } from './fields';
import { allFields, ruleError, scope, templateFor, valueOf, type Setup } from './config';
import { parseValue, structural } from './sku';
import type { PriceRow, Product, Sku } from '../types';

export type BatchEdit = { key: string; mode: 'replace' | 'fill' | 'clear'; value: string; qty?: number };
type Target = Product | Sku | PriceRow;
export function batchFields(s: Setup) {
  return allFields(s).filter((f) => !f.removed && ('scope' in f ? !structural(f.key) : !f.wide));
}

// 预览和写入均按同一规则筛选，只有写入队列内的副本会被修改。
export function planBatch(s: Setup, products: Product[], edit: BatchEdit, all: Product[]) {
  const { key, mode, qty } = edit;
  const field = batchFields(s).find((f) => f.key === key);
  if (!field) throw Error('字段不可批量修改');
  if (!['replace', 'fill', 'clear'].includes(mode)) throw Error('未知批量操作');
  const level = scope(field);
  if (level === 'row' && (!Number.isSafeInteger(qty) || !qty || qty < 1)) throw Error('请选择要修改的件数');
  const text = mode === 'clear' ? '' : edit.value.trim();
  if (/[\r\n]/.test(text)) throw Error('请输入单行内容');
  if (mode !== 'clear' && !text) throw Error('请输入新值');
  if (key === 'status' && !text) throw Error('状态不能为空');
  const value = 'scope' in field ? parseValue(text, field) : normalizedInput(field,text);
  const after = valueOf({ [key]: value }, field);
  const changes: { record: Target; path: string; before: unknown }[] = [];
  const affected = new Set<Product>();
  let checkDuplicate = false;
  let rows = 0;
  let skipped = 0;
  for (const product of products) {
    const template = templateFor(s.config, product);
    if (template.hidden?.includes(key)) {
      skipped++;
      continue;
    }
    const rule = template.rules[key] ?? {};
    const add = (record: Target, path: string, lines: number) => {
      const before = valueOf(record, field);
      const blank = before == null || String(before).trim() === '';
      if ((mode === 'fill' && !blank) || (mode === 'clear' && blank) || before === after) return;
      if (key === 'category' && templateFor(s.config, { ...product, category: text }).id !== template.id)
        throw Error(path + ' 变更品类会切换模板，请单独编辑');
      const issue = ruleError(after, rule, field);
      if (issue) throw Error(path + ' · ' + field.label + ' ' + issue);
      if (rule.duplicate && text) checkDuplicate = true;
      changes.push({ record, path, before });
      affected.add(product);
      rows += lines;
    };
    if (level === 'product') {
      add(product, product.name, product.skus.reduce((n, x) => n + Math.max(1, x.rows.length), 0) || 1);
      continue;
    }
    product.skus.forEach((sku, i) => {
      const path = product.name + ' · ' + (sku.spec || '未命名规格') + ' #' + (i + 1);
      if (level === 'sku') add(sku, path, Math.max(1, sku.rows.length));
      else
        sku.rows.forEach((row, j) => {
          if (row.qty === qty) add(row, path + ' · ' + qty + '件 · 第' + (j + 1) + '档', 1);
        });
    });
  }
  const same = (record: Target) => Reflect.get(record, key) === value;
  const duplicate =
    checkDuplicate &&
    (changes.length > 1 ||
      all.some((p) =>
        level === 'product' ? same(p) : p.skus.some((sku) => (level === 'sku' ? same(sku) : sku.rows.some(same))),
      ));
  return { changes, affected, rows, skipped, value, after, duplicate };
}
