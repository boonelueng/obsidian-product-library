import type { PriceRow, Sku } from '../types';

export function num(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (v == null || v === '') return 0;
  const n = Number.parseFloat(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function roundDown0(x: number): number {
  return x >= 0 ? Math.floor(x) : Math.ceil(x);
}

export function fmt(v: unknown, digits?: number): string {
  if (v == null || (typeof v === 'number' && !Number.isFinite(v))) return '';
  if (typeof v !== 'number') return String(v);
  const d = typeof digits === 'number' ? digits : 2;
  return Number(v.toFixed(d)).toString();
}

export interface CalcResult {
  T: number;
  U: number;
  V: number;
  W: number;
  X: number;
  Y: number;
  Z: number;
  AA: number;
  AB: number;
  AC: number;
  AD: number;
  AE: number;
  AF: number;
  AG: number;
  AH: number;
  AK: number;
  AL: number;
  AM: number;
}

function overrideObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

// ============ 价格公式计算引擎（严格对应表格 T:AM）============
// T 红线价, U 红线均价, V 供货价, W 运税费, X 平台扣点, Y sku件数,
// Z 优惠券, AA 折扣, AB 单品宝标价, AC 成本, AD 天猫售价,
// AE 天猫均价, AF 利润, AG 利润含提成推广费, AH 推广成本,
// AK = ROUNDDOWN(AB*0.88,0), AL = AB-AK, AM = AL-AD
export function calcRow(row: PriceRow, sku: Pick<Sku, 'supplyPrice'>): CalcResult {
  const Y = num(row.qty) || 1;
  const T = num(row.redLine);
  const V = num(sku.supplyPrice);
  const W = num(row.shipping);
  const X = num(row.commission);
  const Z = num(row.coupon);
  const AA = num(row.discount);
  const AD = num(row.tmallPrice);

  const U = Y ? T / Y : 0;
  const AB = AA ? (AD + Z) / AA : 0;
  const AC = V * Y + W + AD * X;
  const AE = Y ? AD / Y : 0;

  const ov = overrideObj(row.overrides);
  const ovAF = overrideObj(ov.AF);
  const ovAG = overrideObj(ov.AG);
  const ovAL = overrideObj(ov.AL);

  // 历史例外：AF 部分行 = AD/0.8，用 overrides.AF = { mode:'div', divisor:0.8 }
  const AF = ovAF.mode === 'div' ? AD / (num(ovAF.divisor) || 0.8) : AD - AC;
  const AH = AD * 0.25;
  // 历史例外：AG 部分行推广费用绝对引用 $AD$108，用 overrides.AG.promoRefValue
  const promoBase = typeof ovAG.promoRefValue === 'number' ? ovAG.promoRefValue : AD;
  const promoRate = typeof ovAG.promoRate === 'number' ? ovAG.promoRate : 0.25;
  const AG = AD - AC - AD * 0.1 - promoBase * promoRate;

  const AK = roundDown0(AB * 0.88);
  // 历史例外：AL36 = AK-AD，用 overrides.AL = { mode:'akMinusAd' }
  const AL = ovAL.mode === 'akMinusAd' ? AK - AD : AB - AK;
  const AM = AL - AD;

  return { T, U, V, W, X, Y, Z, AA, AB, AC, AD, AE, AF, AG, AH, AK, AL, AM };
}
