import { describe, expect, it } from 'vitest';
import { CSV_HEADERS, buildExportCsv, parseCsv } from '../src/export/csv';
import { emptyProduct, emptyRow, emptySku, normalizeCurrentProduct } from '../src/domain/product';

function zeroSkuProduct() {
  const p = emptyProduct();
  p.id = 'zero';
  p.name = '零 SKU 产品';
  p.status = '在售';
  p.priority = 'A';
  p.category = 'OTC';
  p.brand = '喜蛙';
  p.shelfLife = '730';
  p.form = '丸剂';
  p.unit = '盒';
  p.audience = '成人';
  p.usage = '内服';
  p.symptom = '症状';
  p.effect = '功效';
  p.ingredient = '成分';
  p.dosage = '用法';
  p.description = '零 SKU 描述';
  p.images.front = ['front.png', 'front2.png'];
  p.video = 'video.mp4';
  p.skus = [];
  return normalizeCurrentProduct(p);
}

function twoSkuProduct() {
  const p = emptyProduct();
  p.id = 'two';
  p.name = '双 SKU 产品';
  p.status = '下架';
  p.priority = 'B';
  p.category = '保健品';
  p.brand = '东光';
  p.description = '描述,含逗号';
  const mk = (code: string, spec: string, prices: number[]) => {
    const s = emptySku();
    s.code = code;
    s.spec = spec;
    s.supplyPrice = 20;
    s.rows = prices.map((price, i) => {
      const r = emptyRow();
      r.qty = i + 1;
      r.redLine = price * 1.2;
      r.tmallPrice = price;
      r.coupon = 10;
      r.discount = 0.8;
      r.shipping = 5;
      r.commission = 0.05;
      return r;
    });
    return s;
  };
  p.skus = [mk('C1', '16粒', [90, 180]), mk('C2', '36粒', [120, 240])];
  return normalizeCurrentProduct(p);
}

describe('E1 导出 38 列与零 SKU 行', () => {
  it('表头为 38 列且顺序固定', () => {
    expect(CSV_HEADERS).toHaveLength(38);
    const csv = buildExportCsv([]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual(CSV_HEADERS);
  });

  it('零 SKU 产品 1 行 + 两个 SKU 各两档 4 行 = 5 行数据，每行 38 列', () => {
    const zero = zeroSkuProduct();
    const two = twoSkuProduct();
    const csv = buildExportCsv([zero, two]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('\r\n');
    const rows = parseCsv(csv);
    // 表头 + 5 行
    expect(rows).toHaveLength(6);
    rows.forEach((r) => expect(r).toHaveLength(38));

    // 零 SKU 行（索引 1）
    const z = rows[1];
    // 1-5 产品信息
    expect(z.slice(0, 5)).toEqual(['零 SKU 产品', '在售', 'A', 'OTC', '喜蛙']);
    // 6-8 规格/编码/条形码为空
    expect(z.slice(5, 8)).toEqual(['', '', '']);
    // 9-17 属性保留
    expect(z.slice(8, 17)).toEqual(['730', '丸剂', '盒', '成人', '内服', '症状', '功效', '成分', '用法']);
    // 18-35 件数与价格列全部为空（不是 0）
    expect(z.slice(17, 35)).toEqual(new Array(18).fill(''));
    // 36-38 描述/六面图/视频保留
    expect(z.slice(35, 38)).toEqual(['零 SKU 描述', 'front.png | front2.png', 'video.mp4']);

    // SKU 行（索引 2-5）
    const skuRows = rows.slice(2);
    expect(skuRows.map((r) => r[5])).toEqual(['16粒', '16粒', '36粒', '36粒']);
    expect(skuRows.map((r) => r[6])).toEqual(['C1', 'C1', 'C2', 'C2']);
    expect(skuRows.map((r) => r[17])).toEqual(['1', '2', '1', '2']);
    // 供货价列 21（0-based 20）
    expect(skuRows.map((r) => r[20])).toEqual(['20', '20', '20', '20']);
    // 天猫售价列 28（0-based 27）
    expect(skuRows.map((r) => r[27])).toEqual(['90', '180', '120', '240']);
    // 手填之前，原计算列均为空
    expect(skuRows[0].slice(28,35)).toEqual(Array(7).fill(''));
    two.skus[0].rows[0].AM = -17.5;
    expect(parseCsv(buildExportCsv([two]))[1][34]).toBe('-17.5');
  });

  it('零 SKU 产品不生成虚拟 SKU 行', () => {
    const csv = buildExportCsv([zeroSkuProduct()]);
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1].slice(5, 8)).toEqual(['', '', '']);
  });
});

describe('E2 CSV 转义与往返', () => {
  it('含逗号、换行、引号和中文的资料解析后原文一致', () => {
    const p = zeroSkuProduct();
    p.name = '产品,"特殊"\n名称';
    p.description = '第一行\n第二行,带逗号 "引号"';
    p.symptom = '症状,含\n换行';
    p.brand = '中文品牌';
    p.images.front = ['路径/图 "1".png'];
    const csv = buildExportCsv([p]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.endsWith('\r\n') || csv.includes('\r\n')).toBe(true);
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(2);
    const r = rows[1];
    expect(r).toHaveLength(38);
    expect(r[0]).toBe('产品,"特殊"\n名称');
    expect(r[35]).toBe('第一行\n第二行,带逗号 "引号"');
    expect(r[13]).toBe('症状,含\n换行');
    expect(r[4]).toBe('中文品牌');
    expect(r[36]).toBe('路径/图 "1".png');
    // 引号转义为双引号
    expect(csv).toContain('""特殊""');
    // 行分隔符为 CRLF
    expect(csv.split('\r\n').length).toBeGreaterThan(1);
  });

  it('空值不写成 0（SKU 价格列为空时保留空字符串）', () => {
    const p = emptyProduct();
    p.name = '空值';
    const s = emptySku();
    s.rows = [{ qty: 1, redLine: 0, coupon: 0, discount: 0, tmallPrice: 0, shipping: 0, commission: 0, overrides: {} }];
    p.skus = [s];
    const rows = parseCsv(buildExportCsv([normalizeCurrentProduct(p)]));
    const r = rows[1];
    expect(r.slice(25, 28)).toEqual(['', '', '0']);
    expect(r).toHaveLength(38);
    expect(r[5]).toBe('');
    expect(r[17]).toBe('1');
  });
});
