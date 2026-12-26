import { describe, expect, it, vi } from 'vitest';
import { copyProduct, copyRow, copySku, emptyProduct, emptyRow, emptySku, missingFields } from '../src/domain/product';
import { priceWarning, SKU_FIELDS } from '../src/domain/sku';
import { emptyFilter, filterProducts, isFilterActive } from '../src/domain/filter';
import { Repository } from '../src/storage/repository';
import { createDefaultData } from '../src/storage/migration';
import { copyText, tableLines } from '../src/ui/table';

function sample() {
  const p = { ...emptyProduct(), name: '茶', category: '茶饮', brand: 'A' };
  p.images.front.push('a.jpg');
  const sku = { ...emptySku(), code: '001', barcode: '234', spec: '单盒', supplyPrice: 25 };
  sku.rows = [{ ...emptyRow(), tmallPrice: 50, overrides: { AG: { promoRate: 0.1 } } },
    { ...emptyRow(), qty: 2, tmallPrice: 100 }];
  p.skus.push(sku);
  return p;
}

describe('独立草稿', () => {
  it('替换产品和 SKU ID，保留媒体引用、手填值、编码及条形码', () => {
    const source = sample();
    const copy = copyProduct(source);
    expect(copy.id).not.toBe(source.id);
    expect(copy.skus[0].id).not.toBe(source.skus[0].id);
    expect(copy.skus[0]).toMatchObject({ spec: '单盒', code: '001', barcode: '234', rows: source.skus[0].rows.map(r=>({...r,id:expect.any(String)})) });
    expect(copy.images).toEqual(source.images);
    copy.images.front.pop();
    copy.skus[0].rows[0].tmallPrice = 1;
    expect(source.images.front).toEqual(['a.jpg']);
    expect(source.skus[0].rows[0].tmallPrice).toBe(50);
    expect(copyProduct(emptyProduct()).skus).toEqual([]);
  });

  it('复制件数档、SKU 后不共享历史公式参数', () => {
    const sku = sample().skus[0];
    expect(copySku(sku)).toMatchObject({ code: '001', barcode: '234' });
    const r = sku.rows[0];
    for (const row of [copyRow(r), copySku(sku).rows[0]]) {
      expect(row.overrides.AG).not.toBe(r.overrides.AG);
      expect(row.id).not.toBe(r.id);
      expect(row).toEqual({...r,id:row.id});
    }
  });
});

describe('核对和表格', () => {
  it('资料筛选可以与搜索、属性组合，不拦截零 SKU 产品的保存', () => {
    const p = sample();
    const incomplete = { ...emptyProduct(), name: '奶茶', brand: 'A' };
    const filter = { ...emptyFilter(), incomplete: true };
    expect(isFilterActive(filter)).toBe(true);
    expect(missingFields(p)).toEqual([]);
    expect(missingFields(incomplete)).toEqual(['品类', '图片', 'SKU']);
    expect(filterProducts([p, incomplete], { ...filter, brand: 'a' }, '茶')).toEqual([incomplete]);
    expect(filterProducts([p, incomplete], filter, '其他')).toEqual([]);
    p.skus[0].rows[1].tmallPrice = 0;
    expect(missingFields(p)).toEqual(['售价']);
  });

  it('件数档逐行展示，零 SKU 保留空行，复制不引入公式或额外行', () => {
    const p = sample();
    p.name = '=1+1\n茶\tA';
    const lines = tableLines([emptyProduct(), p]);
    expect(lines.length).toBe(3);
    expect(lines[0].cells.slice(4, 12)).toEqual(Array(8).fill(null));
    expect(lines[1].cells[6]).toBe(50);
    expect(lines[2].cells[6]).toBe(100);
    const text = copyText(lines).split('\r\n');
    expect(text.length).toBe(4);
    expect(text.every(line => line.split('\t').length === 6 + SKU_FIELDS.length)).toBe(true);
    expect(text[2].startsWith("'=1+1 茶 A")).toBe(true);
  });

  it('不根据售价和成本推算亏损或利润率', () => {
    const p = sample();
    p.skus[0].rows[0].AC = 900;
    expect(tableLines([p])[0].cells.slice(8,12)).toEqual([null, null, null, null]);
    expect(priceWarning(emptyRow())).toBe('待定价');
    expect(priceWarning(p.skus[0].rows[0])).toBe('');
  });

  it('仅手填利润 AF 为负触发亏损提醒，扣费后 AG 为负不触发', () => {
    const base = { ...emptyRow(), tmallPrice: 60, AF: 2, AG: -8 };
    expect(priceWarning(base)).toBe('');
    expect(priceWarning({ ...base, redLine: 65 })).toBe('低于红线价');
    const loss = { ...base, tmallPrice: 30, redLine: 35, AF: -1 };
    expect(priceWarning(loss)).toBe('亏损 · 低于红线价');
    expect(priceWarning({ ...loss, overrides: { AF: { mode: 'div' } } })).toBe('亏损 · 低于红线价');
  });
});

describe('批量修改', () => {
  it('先备份，再写一次，只更新勾选产品，保留 SKU', async () => {
    const p = sample(), other = sample();
    const log: string[] = [];
    const repo = new Repository({ ...createDefaultData(), products: [p, other] },
      async data => { log.push('write:' + data.products[0].brand); },
      async data => { log.push('backup:' + data.products[0].brand); });
    expect(await repo.updateSelected([p], 'brand', ' B ')).toBe(true);
    expect(log).toEqual(['backup:A', 'write:B']);
    expect(repo.data.products[0].skus).toEqual(p.skus);
    expect(repo.data.products[1]).toEqual(other);
  });

  it('备份失败、过期预览、重复选择和空白值都不可写入', async () => {
    const p = sample(), writer = vi.fn(async () => {});
    const backup = vi.fn(async () => { throw Error('无法备份'); });
    const repo = new Repository({ ...createDefaultData(), products: [p] }, writer, backup);
    for (const items of [[p, p], [{ ...p, status: '下架' }], [sample()], [p]]) {
      expect(await repo.updateSelected(items, 'status', '暂停')).toBe(false);
    }
    expect(await repo.updateSelected([p], 'status', ' ')).toBe(false);
    expect(repo.data.products[0]).toEqual(p);
    expect(backup).toHaveBeenCalledTimes(1);
    expect(writer).not.toHaveBeenCalled();
  });

  it('排队等待时若同一字段被改动，旧预览不覆盖新值', async () => {
    const p = sample();
    const repo = new Repository({ ...createDefaultData(), products: [p] }, async () => {}, async () => {});
    const first = repo.updateSelected([p], 'brand', '新品牌');
    const second = repo.updateSelected([p], 'brand', '过期品牌');
    expect(await Promise.all([first, second])).toEqual([true, false]);
    expect(repo.data.products[0].brand).toBe('新品牌');
  });
});

it('批量写盘失败仍保留原数据，可以重试', async () => {
  const original = sample();
  const writer = vi.fn(async () => {}).mockRejectedValueOnce(new Error('磁盘已满'));
  const repo = new Repository({ ...createDefaultData(), products: [original] }, writer, async () => {});
  expect(await repo.updateSelected([original], 'category', '饮品')).toBe(false);
  expect(repo.data.products[0]).toEqual(original);
  expect(await repo.updateSelected([original], 'category', '饮品')).toBe(true);
  expect(repo.data.products[0].category).toBe('饮品');
});

it('产品 ID 重复时不允许批量覆盖错误记录', async () => {
  const original = sample();
  const writer = vi.fn(async () => {});
  const repo = new Repository({ ...createDefaultData(), products: [original, { ...original }] }, writer, async () => {});
  expect(await repo.updateSelected([original], 'status', '下架')).toBe(false);
  expect(writer).not.toHaveBeenCalled();
});
