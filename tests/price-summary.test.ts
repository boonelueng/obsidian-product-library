import { expect, it } from 'vitest';
import { emptyRow, emptySku } from '../src/domain/product';
import { renderPriceSummary } from '../src/ui/price';

it('卡片和详情共用价格范围，不再自动生成平均利润', () => {
  const labels: string[] = [];
  const head = {
    createEl(_tag: string, options: { text?: string }) {
      if (options.text) labels.push(options.text);
      return this;
    },
  } as unknown as HTMLElement;
  const sku = { ...emptySku(), rows: [20, 40].map(tmallPrice => ({ ...emptyRow(), tmallPrice })) };
  for (const layout of ['card', 'detail'] as const) {
    labels.length = 0;
    renderPriceSummary(head, [sku, emptySku()], layout);
    expect(labels).toEqual(['¥20', '— ¥40', ...(layout === 'card' ? [] : ['2 SKU · 3 档'])]);
  }
  labels.length = 0;
  renderPriceSummary(head, [], 'detail');
  expect(labels).toEqual(['暂无售价', '0 SKU · 0 档']);
});
