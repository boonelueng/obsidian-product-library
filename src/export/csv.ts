import { FACES } from '../types';
import type { Product } from '../types';
import { calcRow, fmt } from '../domain/pricing';

export const CSV_HEADERS: string[] = [
  '产品', '状态', '优先级', '品类', '品牌', '规格', '编码', '条形码',
  '有效期(天)', '剂型', '计量单位', '人群', '服用方式', '适用症状', '功效',
  '成分(中文)', '用法用量', '件数', '红线价', '红线均价', '供货价',
  '运税费', '平台扣点', '优惠券', '单品立减折扣', '单品宝标价',
  '成本', '天猫售价', '天猫均价', '利润', '利润含提成推广费',
  '推广成本', '折后价', '折让额', '最终差额', '描述', '六面图', '视频',
];

export function csvCell(v: unknown): string {
  const s = v == null ? '' : String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function facesText(p: Product): string {
  return FACES
    .map((f) => (p.images[f.key] || []).join(' | '))
    .filter(Boolean)
    .join(' | ');
}

/**
 * 统一导出 38 列。
 * 零 SKU 产品输出一行产品级数据，规格/编码/条形码（6-8）与件数及价格列（18-35）留空，
 * 不生成虚拟 SKU，不把空价格写成 0。
 * 多 SKU × 多件数档：每个 SKU 的每个件数档一行。
 */
export function buildExportCsv(products: Product[]): string {
  const lines: string[] = [CSV_HEADERS.map(csvCell).join(',')];

  products.forEach((p) => {
    const productHead = [
      p.name, p.status, p.priority, p.category, p.brand,
    ];
    const productTail = [
      p.shelfLife, p.form, p.unit, p.audience, p.usage, p.symptom, p.effect,
      p.ingredient, p.dosage,
    ];
    const docCols = [p.description, facesText(p), p.video];

    if (!p.skus.length) {
      // 零 SKU：列 6-8 空、18-35 空
      const cells = [
        ...productHead, '', '', '',
        ...productTail,
        '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
        ...docCols,
      ];
      lines.push(cells.map(csvCell).join(','));
      return;
    }

    p.skus.forEach((sku) => {
      const rows = sku.rows.length ? sku.rows : [null];
      rows.forEach((row) => {
        if (!row) {
          const cells = [
            ...productHead, sku.spec, sku.code, sku.barcode,
            ...productTail,
            '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
            ...docCols,
          ];
          lines.push(cells.map(csvCell).join(','));
          return;
        }
        const c = calcRow(row, sku);
        const cells = [
          ...productHead, sku.spec, sku.code, sku.barcode,
          ...productTail,
          row.qty, c.T, fmt(c.U), c.V, c.W, c.X, c.Z, c.AA,
          fmt(c.AB), fmt(c.AC), c.AD, fmt(c.AE), fmt(c.AF), fmt(c.AG), fmt(c.AH),
          c.AK, fmt(c.AL), fmt(c.AM),
          ...docCols,
        ];
        lines.push(cells.map(csvCell).join(','));
      });
    });
  });

  return '\uFEFF' + lines.join('\r\n');
}

// 简单 CSV 解析器，仅用于测试/内部核对（支持引号转义、CRLF/LF、BOM）
export function parseCsv(text: string): string[][] {
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\r' && s[i + 1] === '\n') {
      row.push(cur);
      cur = '';
      rows.push(row);
      row = [];
      i++;
    } else if (ch === '\n') {
      row.push(cur);
      cur = '';
      rows.push(row);
      row = [];
    } else {
      cur += ch;
    }
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}
