import {
  IMAGE_EXT,
  productFormats,
  PRODUCT_ATTR_KEYS,
  PRODUCT_TEXT_FIELDS,
  type CustomKey,
  type ProductField,
} from '../types';

export function isCustom(key: string): key is CustomKey {
  return /^custom_[A-Za-z0-9_-]+$/.test(key);
}

export function activeFields(fields: ProductField[] = PRODUCT_TEXT_FIELDS): ProductField[] {
  return fields.filter((f) => !f.removed);
}

// 显示名只用于界面，产品始终按固定键保存。
export function readFields(raw: unknown): ProductField[] {
  if (raw === undefined) return PRODUCT_TEXT_FIELDS.map((f) => ({ ...f }));
  if (!Array.isArray(raw)) throw new Error('产品属性配置必须是数组');
  const keys = new Set<string>();
  const names = new Set(['产品名称', '功效使用说明', '产品', '描述', '视频', '六面图', '预警', '资料待核对']);
  const result: ProductField[] = [];
  for (const f of raw) {
    if (
      !f ||
      typeof f.key !== 'string' ||
      (!PRODUCT_ATTR_KEYS.includes(f.key) && !isCustom(f.key)) ||
      keys.has(f.key) ||
      (f.wide !== undefined && typeof f.wide !== 'boolean') ||
      (f.removed !== undefined && typeof f.removed !== 'boolean')
    ) {
      throw new Error('属性标识重复或配置无效');
    }
    const label = typeof f.label === 'string' ? f.label.trim() : '';
    if (!label || /[\r\n\t]/.test(label)) throw new Error('请填写单行属性名称');
    if (/^[=+@-]/.test(label)) throw new Error('名称不能以 =、+、- 或 @ 开头');
    if (names.has(label.toLowerCase())) throw new Error('名称已存在，请换个名称或重新启用同名属性');
    names.add(label.toLowerCase());
    keys.add(f.key);
    const format = f.format;
    if (
      format !== undefined &&
      (!isCustom(f.key) ||
        f.wide ||
        typeof format !== 'string' ||
        !Object.prototype.hasOwnProperty.call(productFormats, format))
    )
      throw Error('属性填写方式无效');
    const opts = f.options;
    if (format === 'single' || format === 'multi') {
      if (
        !Array.isArray(opts) ||
        !opts.length ||
        new Set(opts).size !== opts.length ||
        opts.some((x) => typeof x !== 'string' || !x.trim() || x.trim() !== x || /[、,，\r\n\t]/.test(x))
      )
        throw Error('请填写不重复的有效选项');
    } else if (opts !== undefined) throw Error('当前填写方式不需要选项');
    result.push({
      key: f.key,
      label,
      ...(format && { format }),
      ...(opts && { options: [...opts] }),
      ...(f.wide && { wide: true }),
      ...(f.removed && { removed: true }),
    });
  }
  if (PRODUCT_ATTR_KEYS.some((key) => !keys.has(key))) throw new Error('内置属性配置不完整');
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

export function formatError(text: string, f: ProductField) {
  if (!text) return '';
  switch (f.format) {
    case 'number':
      return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) && Number.isFinite(Number(text)) ? '' : '请填写数字';
    case 'date': {
      const d = new Date(text + 'T00:00:00Z');
      return /^\d{4}-\d{2}-\d{2}$/.test(text) &&
        Number.isFinite(d.valueOf()) &&
        d.toISOString().startsWith(text + 'T')
        ? ''
        : '请填写有效日期 YYYY-MM-DD';
    }
    case 'url': {
      try {
        if (/^https?:\/\//i.test(text) && new URL(text).hostname) return '';
      } catch {}
      return '请填写 HTTP 或 HTTPS 网页地址';
    }
    case 'image':
      return !/[:\\?#]|^\/|(?:^|\/)\.\.?(?:\/|$)/.test(text) &&
        text.includes('.') &&
        IMAGE_EXT.includes(text.split('.').pop()!.toLowerCase())
        ? ''
        : '请填写仓库内图片的相对路径';
    case 'color':
      return /^#[0-9a-f]{6}$/i.test(text) ? '' : '请填写 #RRGGBB 颜色值';
    case 'toggle':
      return ['是', '否'].includes(text) ? '' : '请选择是或否';
    case 'single':
      return f.options?.includes(text) ? '' : '请从选项中选择';
    case 'multi': {
      const items = text.split('、');
      return new Set(items).size === items.length && items.every((x) => f.options?.includes(x))
        ? ''
        : '请用顿号分隔有效选项，不要重复';
    }
    default:
      return '';
  }
}
