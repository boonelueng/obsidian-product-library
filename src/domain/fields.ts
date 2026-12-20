import { PRODUCT_ATTR_KEYS, PRODUCT_TEXT_FIELDS, type CustomKey, type ProductField } from '../types';

export function isCustom(key: string): key is CustomKey {
  return /^custom_[A-Za-z0-9_-]+$/.test(key);
}

export function activeFields(fields: ProductField[] = PRODUCT_TEXT_FIELDS): ProductField[] {
  return fields.filter(f => !f.removed);
}

// 显示名只用于界面，产品始终按固定键保存。
export function readFields(raw: unknown): ProductField[] {
  if (raw === undefined) return PRODUCT_TEXT_FIELDS.map(f => ({ ...f }));
  if (!Array.isArray(raw)) throw new Error('产品属性配置必须是数组');
  const keys = new Set<string>();
  const names = new Set([
    '产品名称', '功效使用说明', '产品', '描述', '视频', '六面图', '规格', '编码', '条形码', '件数',
    '红线价', '红线均价', '供货价', '运税费', '平台扣点', '优惠券', '单品立减折扣', '单品宝标价',
    '成本', '售价', '天猫售价', '天猫均价', '利润', '利润率', '扣费后利润', '扣费后利润率',
    '利润含提成推广费', '推广成本', '折后价', '折让额', '最终差额', '预警', '资料待核对',
  ]);
  const result: ProductField[] = [];
  for (const f of raw) {
    if (!f || typeof f.key !== 'string' || (!PRODUCT_ATTR_KEYS.includes(f.key) && !isCustom(f.key))
        || keys.has(f.key) || (f.wide !== undefined && typeof f.wide !== 'boolean')
        || (f.removed !== undefined && typeof f.removed !== 'boolean')) {
      throw new Error('属性标识重复或配置无效');
    }
    const label = typeof f.label === 'string' ? f.label.trim() : '';
    if (!label || /[\r\n\t]/.test(label)) throw new Error('请填写单行属性名称');
    if (/^[=+@-]/.test(label)) throw new Error('名称不能以 =、+、- 或 @ 开头');
    if (names.has(label.toLowerCase())) throw new Error('名称已存在，请换个名称或重新启用同名属性');
    names.add(label.toLowerCase());
    keys.add(f.key);
    result.push({ key: f.key, label, ...(f.wide && { wide: true }), ...(f.removed && { removed: true }) });
  }
  if (PRODUCT_ATTR_KEYS.some(key => !keys.has(key))) throw new Error('内置属性配置不完整');
  return result;
}

export function customValues(raw: object): Record<CustomKey, string> {
  const values: Record<CustomKey, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith('custom_')) continue;
    if (!isCustom(key) || typeof value !== 'string') throw new Error('自定义属性数据无效');
    values[key] = value;
  }
  return values;
}
