import {
  IMAGE_EXT,
  productFormats,
  PRODUCT_ATTR_KEYS,
  PRODUCT_TEXT_FIELDS,
  type CustomKey,
  type ProductField,
  type SkuField,
  type FieldExtras,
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
    result.push({ key: f.key, label, ...readExtras(f, isCustom(f.key)), ...(f.removed && { removed: true }) });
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

const color = (s: unknown) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export function readExtras(f: FieldExtras, custom: boolean): FieldExtras {
  const { format, options, inactive, optionColors, digits, dateStyle, conditions, thumbnail, wide } = f;
  if (wide !== undefined && typeof wide !== 'boolean') throw Error('多行标记无效');
  if (
    format !== undefined &&
    (!custom ||
      wide ||
      typeof format !== 'string' ||
      !Object.prototype.hasOwnProperty.call(productFormats, format))
  )
    throw Error('属性填写方式无效');
  const result: FieldExtras = {};
  if (wide) result.wide = true;
  if (format) result.format = format;
  if (format === 'single' || format === 'multi') {
    if (
      !Array.isArray(options) ||
      !options.length ||
      new Set(options).size !== options.length ||
      options.some((x) => typeof x !== 'string' || !x.trim() || x.trim() !== x || /[、,，\r\n\t]/.test(x))
    )
      throw Error('请填写不重复的有效选项');
    result.options = [...options];
    if (inactive !== undefined) {
      if (
        !Array.isArray(inactive) ||
        new Set(inactive).size !== inactive.length ||
        inactive.some((x) => !options.includes(x))
      )
        throw Error('停用选项无效');
      result.inactive = [...inactive];
    }
    if (optionColors !== undefined) {
      if (
        !optionColors ||
        typeof optionColors !== 'object' ||
        Array.isArray(optionColors) ||
        Object.entries(optionColors).some(([key, value]) => !options.includes(key) || !color(value))
      )
        throw Error('选项颜色无效');
      result.optionColors = { ...optionColors };
    }
  } else if (options !== undefined || inactive !== undefined || optionColors !== undefined)
    throw Error('当前填写方式不需要选项');
  for (const key of ['prefix', 'suffix', 'linkLabel'] as const) {
    const text = f[key];
    if (text !== undefined) {
      if (typeof text !== 'string' || /[\r\n\t]/.test(text)) throw Error('显示文字无效');
      result[key] = text;
    }
  }
  if (digits !== undefined) {
    if (!Number.isInteger(digits) || digits < 0 || digits > 12) throw Error('小数位应为 0～12 的整数');
    result.digits = digits;
  }
  if (dateStyle !== undefined) {
    if (!['iso', 'cn', 'slash'].includes(dateStyle)) throw Error('日期格式无效');
    result.dateStyle = dateStyle;
  }
  if (conditions !== undefined) {
    if (
      !Array.isArray(conditions) ||
      conditions.some(
        (c) => !c || !['lt', 'eq', 'gt'].includes(c.op) || !Number.isFinite(c.value) || !color(c.color),
      )
    )
      throw Error('颜色规则无效');
    result.conditions = conditions.map(({ op, value, color }) => ({ op, value, color }));
  }
  if (thumbnail !== undefined) {
    if (typeof thumbnail !== 'boolean') throw Error('图片标记无效');
    result.thumbnail = thumbnail;
  }
  return result;
}

export function normalizedInput(f: FieldExtras, text: string) {
  if (f.format !== 'percent') return text;
  const cleaned = text
    .trim()
    .replace(/[%％]$/, '')
    .trim();
  return cleaned && !/[%％]/.test(cleaned) ? cleaned : text;
}

export function formatError(text: string, f: FieldExtras): string {
  if (!text) return '';
  switch (f.format) {
    case 'percent':
    case 'number':
      text = normalizedInput(f, text);
      return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) && Number.isFinite(Number(text)) ? '' : '请填写数字';
    case 'month':
      return /^\d{4}-(?:0[1-9]|1[0-2])$/.test(text) ? '' : '请填写年月 YYYY-MM';
    case 'datetime':
      return /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(text) &&
        !formatError(text.slice(0, 10), { format: 'date' })
        ? ''
        : '请填写日期时间 YYYY-MM-DDTHH:mm';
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
    case 'images': {
      const items = text.split(/\r?\n/);
      return items.every((item) => item.trim() && !formatError(item, { format: 'image' }))
        ? ''
        : '请每行填写一条仓库内图片路径';
    }
    case 'image':
      return !/[\r\n:\\?#]|^\/|(?:^|\/)\.\.?(?:\/|$)/.test(text) &&
        text.includes('.') &&
        IMAGE_EXT.includes(text.split('.').pop()!.toLowerCase())
        ? ''
        : '请填写仓库内图片的相对路径';
    case 'color':
      return /^#[0-9a-f]{6}$/i.test(text) ? '' : '请填写 #RRGGBB 颜色值';
    case 'toggle':
      return ['是', '否'].includes(text) ? '' : '请选择是或否';
    case 'single':
      return f.options?.includes(text) && !f.inactive?.includes(text) ? '' : '请从选项中选择';
    case 'multi': {
      const items = text.split('、');
      return new Set(items).size === items.length &&
        items.every((x) => f.options?.includes(x) && !f.inactive?.includes(x))
        ? ''
        : '请用顿号分隔有效选项，不要重复';
    }
    default:
      return '';
  }
}

export function fieldColor(f: FieldExtras, value: unknown): string | undefined {
  if (value == null || !String(value).trim()) return;
  const text = String(value);
  if (f.optionColors && Object.prototype.hasOwnProperty.call(f.optionColors, text)) return f.optionColors[text];
  if (f.format === 'color' && color(text)) return text;
  if (!f.conditions?.length) return;
  const n = Number(normalizedInput(f, text));
  if (!Number.isFinite(n)) return;
  return f.conditions.find((c) => (c.op === 'lt' ? n < c.value : c.op === 'gt' ? n > c.value : n === c.value))
    ?.color;
}

export function formatted(f: ProductField | SkuField, value: unknown): string {
  if (value == null || value === '') return '';
  const text = String(value);
  if (f.format === 'url' && !formatError(text, f)) return f.linkLabel || new URL(text).hostname;
  if (f.format === 'date' || f.format === 'month' || f.format === 'datetime') {
    if (formatError(text, f)) return text;
    const [date, time] = text.split('T');
    const [year, month, day] = date.split('-');
    const label =
      f.dateStyle === 'cn'
        ? year + '年' + month + '月' + (day ? day + '日' : '')
        : f.dateStyle === 'slash'
          ? date.replace(/-/g, '/')
          : date;
    return label + (time ? ' ' + time : '');
  }
  const kind = 'kind' in f ? f.kind : undefined;
  if (f.format !== 'percent' && f.format !== 'number' && (!kind || kind === 'text')) return text;
  const raw = normalizedInput(f, text);
  const n = Number(raw);
  if (!Number.isFinite(n)) return text;
  const suffix =
    kind === 'discount' ? '折' : f.format === 'percent' || kind === 'percent' || kind === 'rate' ? '%' : '';
  return (f.prefix ?? '') + (f.digits == null ? raw : n.toFixed(f.digits)) + suffix + (f.suffix ?? '');
}
