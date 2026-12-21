import { isCustom } from '../domain/fields';
import { FACES, PRODUCT_TEXT_FIELDS, type ProductField } from '../types';
import type { Product, PriceRow, Sku, SkuField } from '../types';
import { fieldValue, SKU_FIELDS } from '../domain/sku';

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
 * 默认导出 38 列，自定义字段追加在右侧。
 * 零 SKU 产品输出一行产品级数据，规格/编码/条形码（6-8）与件数及价格列（18-35）留空，
 * 不生成虚拟 SKU，不把空价格写成 0。
 * 多 SKU × 多件数档：每个 SKU 的每个件数档一行。
 */
export function buildExportCsv(products: Product[], fields: ProductField[] = PRODUCT_TEXT_FIELDS, skuFields?: SkuField[]): string {
  type Column = {
    scope?: string;
    label: string;
    get: (product: Product, sku?: Sku, row?: PriceRow) => unknown;
  };
  const fixed = new Map<string, Column['get']>([
    ['产品', p => p.name], ['描述', p => p.description], ['六面图', facesText], ['视频', p => p.video],
  ]);
  const active = (skuFields ?? SKU_FIELDS).filter(f => !f.removed);
  const columns: Column[] = [];
  function addSku(f: SkuField, label = f.label) {
    columns.push({ label, scope: f.scope === 'sku' ? 'SKU' : '价格档', get: (_, sku, row) => {
      const record = f.scope === 'sku' ? sku : row;
      return record ? fieldValue(record, f) : null;
    } });
  }
  for (const header of CSV_HEADERS) {
    const get = fixed.get(header);
    if (get) {
      columns.push({ label: header, get });
      continue;
    }
    const attr = PRODUCT_TEXT_FIELDS.find(f => f.label === header);
    if (attr) {
      const field = fields.find(f => f.key === attr.key && !f.removed);
      if (field) columns.push({ label: field.label, get: p => p[field.key] });
      continue;
    }
    const key = header === '利润含提成推广费' ? 'AG' : SKU_FIELDS.find(f => f.label === header)?.key;
    const field = active.find(f => f.key === key);
    if (field) addSku(field, skuFields ? field.label : header);
  }
  for (const f of fields) {
    if (!f.removed && isCustom(f.key)) columns.push({ label: f.label, get: p => p[f.key] });
  }
  if (skuFields) for (const f of active) {
    if (f.kind === 'rate' || f.key.startsWith('extra_')) addSku(f);
  }
  const labels = columns.map(c => c.label.toLowerCase());
  const lines = [columns.map((c,i) => csvCell(labels.indexOf(labels[i]) !== labels.lastIndexOf(labels[i])
    ? (c.scope ?? '产品') + '·' + c.label : c.label)).join(',')];
  for (const p of products) {
    const append = (sku?: Sku, row?: PriceRow) => {
      const values = columns.map(c => c.get(p, sku, row));
      lines.push(values.map(v => csvCell(typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" + v : v)).join(','));
    };
    if (!p.skus.length) append();
    for (const sku of p.skus) {
      if (!sku.rows.length) append(sku);
      for (const row of sku.rows) append(sku, row);
    }
  }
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
