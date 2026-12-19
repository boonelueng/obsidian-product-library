import { describe, expect, it } from 'vitest';
import { calcRow, fmt, num, roundDown0 } from '../src/domain/pricing';
import type { PriceRow } from '../src/types';

function row(partial: Partial<PriceRow> = {}): PriceRow {
  return {
    qty: 1,
    redLine: 0,
    coupon: 0,
    discount: 0.8,
    tmallPrice: 0,
    shipping: 15,
    commission: 0.05,
    overrides: {},
    ...partial,
  };
}

describe('pricing P1 基准与历史特例', () => {
  it('基准样例（件数2 红线80 供货20 运税费5 扣点0.05 优惠券10 折扣0.8 天猫售价90）', () => {
    const c = calcRow(
      row({ qty: 2, redLine: 80, coupon: 10, discount: 0.8, tmallPrice: 90, shipping: 5, commission: 0.05 }),
      { supplyPrice: 20 }
    );
    expect(c.U).toBe(40);
    expect(c.AB).toBe(125);
    expect(c.AC).toBe(49.5);
    expect(c.AE).toBe(45);
    expect(c.AF).toBe(40.5);
    expect(c.AG).toBe(9);
    expect(c.AH).toBe(22.5);
    expect(c.AK).toBe(110);
    expect(c.AL).toBe(15);
    expect(c.AM).toBe(-75);
  });

  it('零折扣时 AB 为 0，不发生除零', () => {
    const c = calcRow(row({ qty: 1, discount: 0, tmallPrice: 90, coupon: 10 }), { supplyPrice: 20 });
    expect(c.AB).toBe(0);
    expect(c.AK).toBe(0);
    expect(c.AL).toBe(0);
    expect(c.AM).toBe(-90);
    expect(Number.isFinite(c.AB)).toBe(true);
  });

  it('负值舍入与正负 AM 随 AL 变化', () => {
    expect(roundDown0(12.9)).toBe(12);
    expect(roundDown0(-12.9)).toBe(-12);
    // tmall=-10 coupon=0 discount=0.8 -> AB=-12.5 -> AK=ceil(-11)=-11 -> AL=-1.5 -> AM=8.5
    const c = calcRow(row({ qty: 1, tmallPrice: -10, coupon: 0, discount: 0.8 }), { supplyPrice: 0 });
    expect(c.AB).toBe(-12.5);
    expect(c.AK).toBe(-11);
    expect(c.AL).toBe(-1.5);
    expect(c.AM).toBe(8.5);
  });

  it('AF 历史特例 AD/0.8', () => {
    const c = calcRow(
      row({ qty: 1, tmallPrice: 90, discount: 0.8, overrides: { AF: { mode: 'div', divisor: 0.8 } } }),
      { supplyPrice: 20 }
    );
    expect(c.AF).toBe(112.5);
    // 其它列不受影响
    expect(c.AC).toBe(20 + 15 + 90 * 0.05);
  });

  it('AF 特例除数缺省时回退 0.8', () => {
    const c = calcRow(row({ tmallPrice: 100, overrides: { AF: { mode: 'div' } } }), { supplyPrice: 0 });
    expect(c.AF).toBe(125);
  });

  it('AG 历史特例按绝对引用值计算推广费', () => {
    const c = calcRow(
      row({
        qty: 2,
        tmallPrice: 90,
        coupon: 10,
        discount: 0.8,
        shipping: 5,
        commission: 0.05,
        overrides: { AG: { promoRefValue: 50, promoRate: 0.2 } },
      }),
      { supplyPrice: 20 }
    );
    expect(c.AC).toBe(49.5);
    expect(c.AG).toBe(90 - 49.5 - 9 - 10);
  });

  it('AG 特例 promoRate 缺省为 25%', () => {
    const c = calcRow(
      row({ qty: 2, tmallPrice: 90, coupon: 10, shipping: 5, commission: 0.05, overrides: { AG: { promoRefValue: 50 } } }),
      { supplyPrice: 20 }
    );
    expect(c.AG).toBe(90 - 49.5 - 9 - 12.5);
  });

  it('AL 历史特例 akMinusAd 且 AM 随 AL 正确变化', () => {
    const c = calcRow(
      row({ tmallPrice: 90, coupon: 10, discount: 0.8, overrides: { AL: { mode: 'akMinusAd' } } }),
      { supplyPrice: 20 }
    );
    expect(c.AK).toBe(110);
    expect(c.AL).toBe(20); // AK - AD = 110 - 90
    expect(c.AM).toBe(-70); // AL - AD = 20 - 90
    expect(c.AL).not.toBe(c.AB - c.AK);
  });

  it('qty 缺失或为 0 时按 1 处理', () => {
    const c = calcRow(row({ qty: 0, redLine: 30, tmallPrice: 90 }), { supplyPrice: 10 });
    expect(c.Y).toBe(1);
    expect(c.U).toBe(30);
    expect(c.AE).toBe(90);
  });

  it('fmt 显示精度与降尾零', () => {
    expect(fmt(49.5)).toBe('49.5');
    expect(fmt(40)).toBe('40');
    expect(fmt(1 / 3)).toBe('0.33');
    expect(fmt(1.005, 1)).toBe('1');
    expect(fmt(undefined)).toBe('');
    expect(num('1,234.5')).toBe(1234.5);
    expect(num('abc')).toBe(0);
  });
});
