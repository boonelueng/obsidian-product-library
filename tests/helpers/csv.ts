import { matrix, defaults, line } from '../../src/export/csv';
import { setup } from '../../src/domain/config';
import type { Product, ProductField, SkuField } from '../../src/types';
export function buildExportCsv(products: Product[], fields?: ProductField[], skuFields?: SkuField[]) {
  const s = setup({});
  if (fields) s.fields = fields;
  if (skuFields) s.skuFields = skuFields;
  const m = matrix(products, s, defaults(s).templates[0]);
  return '\uFEFF' + [m.headers, ...Array.from({ length: m.rows }, (_, i) => m.row(i))].map(line).join('\r\n');
}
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
