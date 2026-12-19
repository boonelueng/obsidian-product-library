import { describe, expect, it } from 'vitest';
import {
  emptyProduct,
  emptyRow,
  emptySku,
  normalizeCurrentProduct,
  normalizeLegacyProduct,
} from '../src/domain/product';

describe('M1 / Q1 / Q8 零 SKU 产品生命周期', () => {
  it('新建默认零 SKU；添加 SKU、删除末项后仍可保存并重启保持零 SKU 与产品属性', () => {
    // 第一次编辑：新建 -> 未添加 SKU -> 保存
    const draft = emptyProduct();
    expect(draft.skus).toEqual([]);
    draft.name = '零 SKU 产品';
    draft.status = '预售';
    draft.priority = 'S';
    draft.description = '说明';
    draft.images.front = ['attachments/a.png'];
    draft.video = 'attachments/v.mp4';

    const saved1 = normalizeCurrentProduct(draft);
    expect(saved1.skus).toEqual([]);

    // 模拟重启：JSON 序列化 -> 归一化
    const restart1 = normalizeCurrentProduct(JSON.parse(JSON.stringify(saved1)));
    expect(restart1.skus).toEqual([]);
    expect(restart1.name).toBe('零 SKU 产品');
    expect(restart1.status).toBe('预售');
    expect(restart1.priority).toBe('S');
    expect(restart1.images.front).toEqual(['attachments/a.png']);
    expect(restart1.video).toBe('attachments/v.mp4');

    // 第二次编辑：添加 SKU 再删除末项 -> 保存 -> 重启
    restart1.skus.push(emptySku());
    restart1.skus.splice(0, 1);
    const saved2 = normalizeCurrentProduct(restart1);
    expect(saved2.skus).toEqual([]);
    const restart2 = normalizeCurrentProduct(JSON.parse(JSON.stringify(saved2)));
    expect(restart2.skus).toEqual([]);
    expect(restart2.name).toBe('零 SKU 产品');
    expect(restart2.status).toBe('预售');
    expect(restart2.images.front).toEqual(['attachments/a.png']);
    expect(restart2.video).toBe('attachments/v.mp4');
  });

  it('显式空数组代表零 SKU，不会因旧标签规格生成 SKU', () => {
    const legacy = normalizeLegacyProduct({
      name: '显式零 SKU',
      tags: ['在售', '36粒', '16粒'],
      skus: [],
    });
    expect(legacy.skus).toEqual([]);
    expect(legacy.status).toBe('在售');
  });

  it('缺少 skus 时仅在有规格证据时生成 SKU', () => {
    const noEvidence = normalizeLegacyProduct({ name: '无规格', tags: ['在售', 'OTC', 'A'] });
    expect(noEvidence.skus).toEqual([]);
    expect(noEvidence.priority).toBe('A');
    expect(noEvidence.category).toBe('OTC');

    const withTags = normalizeLegacyProduct({ name: '有规格', tags: ['在售', '36粒', '16粒'] });
    expect(withTags.skus.map((s) => s.spec)).toEqual(['36粒', '16粒']);

    const withFields = normalizeLegacyProduct({ name: '旧字段', code: 'C1', spec: '袋装', barcode: '123' });
    expect(withFields.skus).toHaveLength(1);
    expect(withFields.skus[0].code).toBe('C1');
    expect(withFields.skus[0].spec).toBe('袋装');
    expect(withFields.skus[0].barcode).toBe('123');
  });
});

describe('M2 旧数据兼容：显式优先、标签补缺、混合状态、幂等', () => {
  it('显式属性优先，仅缺失项用旧标签补缺', () => {
    const p = normalizeLegacyProduct({
      name: '混合',
      brand: '自定义品牌',
      priority: '',
      tags: ['在售', 'A', 'OTC', '喜蛙', '丸剂', '内服', '成人'],
      skus: [],
    });
    expect(p.brand).toBe('自定义品牌'); // 显式保留，即使标签是喜蛙
    expect(p.priority).toBe('A');
    expect(p.category).toBe('OTC');
    expect(p.form).toBe('丸剂');
    expect(p.usage).toBe('内服');
    expect(p.audience).toBe('成人');
    expect('tags' in (p as unknown as Record<string, unknown>)).toBe(false);
  });

  it('混合状态 SKU：任一在售则产品在售', () => {
    const p = normalizeLegacyProduct({
      name: '混合状态',
      skus: [
        { id: 'a', status: '下架', spec: '16粒', code: '858B', rows: [{ qty: 1, tmallPrice: 108 }] },
        { id: 'b', status: '在售', spec: '36粒', code: '858A', rows: [{ qty: 1, tmallPrice: 138 }] },
      ],
    });
    expect(p.status).toBe('在售');
    expect(p.skus.map((s) => s.code)).toEqual(['858B', '858A']);
    expect(p.skus.every((s) => !('status' in (s as unknown as Record<string, unknown>)))).toBe(true);
  });

  it('全部下架时产品为下架', () => {
    const p = normalizeLegacyProduct({
      name: '全下架',
      skus: [{ id: 'a', status: '下架', spec: 'x', code: 'c', rows: [{ qty: 1 }] }],
    });
    expect(p.status).toBe('下架');
  });

  it('自定义产品状态与旧标签冲突时用户值优先', () => {
    const p = normalizeLegacyProduct({
      name: '冲突',
      status: '预售中',
      tags: ['下架', 'A'],
      skus: [{ id: 'a', status: '下架', code: 'c', rows: [{ qty: 1 }] }],
    });
    expect(p.status).toBe('预售中');
    expect(p.priority).toBe('A');
  });

  it('显式清空的产品属性不会从旧标签回填（当前格式再次读取不重填）', () => {
    const p = normalizeCurrentProduct({
      name: '已迁移',
      status: '在售',
      brand: '',
      tags: ['喜蛙'],
      skus: [],
    });
    expect(p.brand).toBe('');
    expect(p.skus).toEqual([]);
    const again = normalizeCurrentProduct(JSON.parse(JSON.stringify(p)));
    expect(again.brand).toBe('');
    expect(again.skus).toEqual([]);
  });

  it('保留已有 SKU 编码、件数档与历史公式特例，重复转换无额外变化', () => {
    const raw = {
      id: 'excel-001',
      name: '醉解清',
      tags: ['在售', 'A', 'OTC'],
      createdAt: 1700000000000,
      updatedAt: 1700000000001,
      skus: [
        {
          id: 's1',
          status: '在售',
          spec: '16粒',
          code: '858',
          barcode: '1234567890123',
          supplyPrice: 20,
          rows: [
            { qty: 1, redLine: 80, coupon: 10, discount: 0.8, tmallPrice: 90, shipping: 5, commission: 0.05, overrides: {} },
            { qty: 2, redLine: 160, coupon: 10, discount: 0.8, tmallPrice: 180, shipping: 5, commission: 0.05, overrides: { AF: { mode: 'div', divisor: 0.8 } } },
          ],
        },
        {
          id: 's2',
          status: '下架',
          spec: '36粒',
          code: '858B',
          rows: [{ qty: 1, tmallPrice: 108, overrides: { AG: { promoRefValue: 50, promoRate: 0.2 }, AL: { mode: 'akMinusAd' } } }],
        },
      ],
    };
    const once = normalizeLegacyProduct(raw);
    expect(once.skus[0].code).toBe('858');
    expect(once.skus[0].rows).toHaveLength(2);
    expect(once.skus[0].rows[1].overrides).toEqual({ AF: { mode: 'div', divisor: 0.8 } });
    expect(once.skus[1].code).toBe('858B');
    expect(once.skus[1].rows[0].overrides).toEqual({
      AG: { promoRefValue: 50, promoRate: 0.2 },
      AL: { mode: 'akMinusAd' },
    });
    // 二次转换（当前格式）不再变化
    const twice = normalizeCurrentProduct(JSON.parse(JSON.stringify(once)));
    expect(twice).toEqual(once);
    // 旧迁移再次运行也不变
    const againLegacy = normalizeLegacyProduct(JSON.parse(JSON.stringify(raw)));
    expect(againLegacy).toEqual(once);
  });

  it('图片字符串迁移为数组并去重', () => {
    const p = normalizeLegacyProduct({
      name: '图',
      images: { front: 'a.png', back: ['b.png', 'b.png', '  '], left: '  c.png  ' },
      skus: [],
    });
    expect(p.images.front).toEqual(['a.png']);
    expect(p.images.back).toEqual(['b.png']);
    expect(p.images.left).toEqual(['c.png']);
    expect(p.images.right).toEqual([]);
  });

  it('空产品归一化不崩溃', () => {
    const p = normalizeCurrentProduct(undefined);
    expect(p.skus).toEqual([]);
    expect(p.status).toBe('在售');
    expect(p.images.front).toEqual([]);
  });

  it('P0：标准化遇到异常 SKU 结构直接抛错，不静默清空', () => {
    expect(() => normalizeCurrentProduct({ name: 'x', skus: { bad: true } })).toThrow(/SKU/);
    expect(() => normalizeCurrentProduct({ name: 'x', skus: ['bad'] })).toThrow(/SKU/);
    expect(() => normalizeCurrentProduct({ name: 'x', skus: [{ id: 's', rows: 'bad' }] })).toThrow(/件数档/);
    expect(() => normalizeCurrentProduct({ name: 'x', skus: [{ id: 's' }] })).toThrow(/件数档/);
    expect(() => normalizeLegacyProduct({ name: 'x', tags: ['36粒'], skus: 'oops' })).toThrow(/SKU/);
    expect(() => normalizeLegacyProduct({ name: 'x', tags: ['36粒'], skus: [{ rows: 'bad' }] })).toThrow(/件数档/);
    // 合法零 SKU 不受影响
    expect(normalizeCurrentProduct({ name: 'x', skus: [] }).skus).toEqual([]);
  });
});

void emptyRow;
