import type { Sku } from '../types';
import { enabled, SKU_FIELDS } from '../domain/sku';

export function renderPriceSummary(head: HTMLElement, skus: Sku[], layout: 'card' | 'detail', fields = SKU_FIELDS) {
  const rows = skus.flatMap(sku => sku.rows);
  if (enabled('tmallPrice', fields)) {
    const prices = rows.map(r => r.tmallPrice).filter((p): p is number => p != null && p > 0);
    const main = head.createEl('div', { cls: 'pl-price-main' });
    if (prices.length) {
      const min = Math.min(...prices), max = Math.max(...prices);
      main.createEl('span', { cls: 'pl-price-value', text: '¥' + min + (max > min ? ' 起' : '') });
      if (max > min) main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + max });
    } else {
      main.createEl('span', { cls: 'pl-price-empty', text: '暂无售价' });
    }
  }
  const sub = head.createEl('div', { cls: 'pl-price-sub' });
  sub.createEl('span', { cls: 'pl-price-count', text: skus.length + ' SKU' + (layout === 'detail' ? ' · ' + rows.length + ' 档' : '') });
}
