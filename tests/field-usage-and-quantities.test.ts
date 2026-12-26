import { describe, expect, it } from 'vitest';
import { fieldUsage } from '../src/domain/config';
import { copyQuantities, emptyProduct, emptyRow, emptySku, missingQuantities } from '../src/domain/product';

describe('字段使用统计与件数结构', () => {
  it('按实际填写值分层统计，零值计入、空白忽略、同一上级只计一次', () => {
    const a = emptyProduct();
    a.brand = '茶';
    const b = emptyProduct();
    b.brand = '  ';
    b.skus = [
      {
        ...emptySku(),
        code: '001',
        rows: [{ ...emptyRow(), tmallPrice: 0 }, { ...emptyRow(), tmallPrice: 12 }, emptyRow()],
      },
      { ...emptySku(), code: ' ', rows: [{ ...emptyRow(), tmallPrice: 8 }] },
    ];
    expect(fieldUsage([a, b], { key: 'brand', label: '品牌' })).toEqual({ products: 1, skus: 0, rows: 0 });
    expect(fieldUsage([a, b], { scope: 'sku', key: 'code', kind: 'text', label: '编码' })).toEqual({
      products: 1,
      skus: 1,
      rows: 0,
    });
    expect(fieldUsage([a, b], { scope: 'row', key: 'tmallPrice', kind: 'number', label: '售价' })).toEqual({
      products: 1,
      skus: 2,
      rows: 3,
    });
  });

  it('仅复制件数会保留顺序与重复次数，生成独立的空白档位', () => {
    const source = {
      ...emptySku(),
      spec: '常规',
      code: '001',
      barcode: '002',
      supplyPrice: 2,
      rows: [2, 1, 2].map((qty) => ({ ...emptyRow(), qty, tmallPrice: 10, extra_channel: 'A' })),
    };
    const copy = copyQuantities(source);
    expect(copy.id).not.toBe(source.id);
    expect(copy).toMatchObject({ spec: '', code: '', barcode: '', supplyPrice: null });
    expect(copy.rows.map((r) => r.qty)).toEqual([2, 1, 2]);
    expect(new Set([...source.rows, ...copy.rows].map((r) => r.id)).size).toBe(6);
    for (const row of copy.rows) {
      expect(row.tmallPrice).toBeNull();
      expect(row).not.toHaveProperty('extra_channel');
    }
  });

  it('跨规格补齐只追加同件数缺少的档，保留原价、其他件数和顺序，重复操作幂等', () => {
    const source = { ...emptySku(), rows: [1, 2, 1, 5].map((qty) => ({ ...emptyRow(), qty })) };
    const target = emptySku();
    target.rows = [1, 7, 7].map((qty) => ({ ...emptyRow(), qty, tmallPrice: 20 }));
    const missing = missingQuantities(source, target);
    expect(missing).toEqual([2, 1, 5]);
    expect(target.rows.map((r) => [r.qty, r.tmallPrice])).toEqual([
      [1, 20],
      [7, 20],
      [7, 20],
    ]);
    target.rows.push(...missing.map((qty) => ({ ...emptyRow(), qty })));
    expect(missingQuantities(source, target)).toEqual([]);
  });
});
