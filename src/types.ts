export const VIEW_TYPE = 'product-library-view';

export const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'];
export const VIDEO_EXT = ['mp4', 'webm', 'mov', 'm4v', 'ogv'];

export const FACES = [
  { key: 'front', label: '正面' },
  { key: 'back', label: '背面' },
  { key: 'left', label: '左侧' },
  { key: 'right', label: '右侧' },
  { key: 'top', label: '顶部' },
  { key: 'bottom', label: '底部' },
] as const;

export type FaceKey = (typeof FACES)[number]['key'];
export type FaceImages = Record<FaceKey, string[]>;

export const FACE_KEYS: FaceKey[] = FACES.map((f) => f.key);

// 仅用于识别旧版标签，不能作为筛选候选值。
export const ENUMS: Record<string, string[]> = {
  status: ['在售', '下架'],
  priority: ['A', 'B', 'C'],
  category: ['OTC', '保健品', '中成药', '维生素'],
  brand: ['喜蛙', '皇漢堂', '皇汉堂', '东光', '药仙'],
  form: ['丸剂', '软膏', '栓剂', '颗粒'],
  unit: ['盒', '瓶', '支'],
  audience: ['成人', '15岁及以上', '12岁及以上', '11岁及以上', '3岁及以上'],
  usage: ['内服', '外用'],
};

export type CustomKey = `custom_${string}`;
export type ProductAttrKey = (typeof PRODUCT_ATTR_KEYS)[number] | CustomKey;
export const productFormats = {
  number: '数字', percent: '百分比', date: '日期', month: '年月', datetime: '日期时间',
  url: '网页链接', single: '单选', multi: '多选', toggle: '是 / 否', color: '颜色',
  image: '单图片', images: '多图片',
};
export interface FieldExtras {
  wide?: boolean;
  format?: keyof typeof productFormats;
  options?: string[];
  optionColors?: Record<string, string>;
  inactive?: string[];
  prefix?: string;
  suffix?: string;
  digits?: number;
  dateStyle?: string;
  linkLabel?: string;
  conditions?: {op:'lt'|'eq'|'gt'; value:number; color:string}[];
  thumbnail?: boolean;
}
export interface ProductField extends FieldExtras {
  key: ProductAttrKey;
  label: string;
  removed?: boolean;
}

export const PRODUCT_TEXT_FIELDS: ProductField[] = [
  { key: 'status', label: '状态' },
  { key: 'priority', label: '优先级' },
  { key: 'category', label: '品类' },
  { key: 'brand', label: '品牌' },
  { key: 'shelfLife', label: '有效期(天)' },
  { key: 'form', label: '剂型' },
  { key: 'unit', label: '计量单位' },
  { key: 'audience', label: '人群' },
  { key: 'usage', label: '服用方式' },
  { key: 'symptom', label: '适用症状', wide: true },
  { key: 'effect', label: '功效', wide: true },
  { key: 'ingredient', label: '成分(中文)', wide: true },
  { key: 'dosage', label: '用法用量', wide: true },
];

// 产品级文本属性键（不含名称与功效使用说明）
export const PRODUCT_ATTR_KEYS = [
  'status', 'priority', 'category', 'brand', 'shelfLife', 'form', 'unit',
  'audience', 'usage', 'symptom', 'effect', 'ingredient', 'dosage',
] as const;

export type SkuScope = 'sku' | 'row';
export interface SkuField extends FieldExtras {
  scope: SkuScope;
  key: string;
  label: string;
  kind: 'text' | 'number' | 'count' | 'discount' | 'percent' | 'rate';
  removed?: boolean;
}

export type ViewMode = 'masonry' | 'grid' | 'list' | 'table';
export const VIEW_MODES: ViewMode[] = ['masonry', 'grid', 'list', 'table'];

export const SCHEMA_VERSION = 7;

export interface RowOverrides {
  [key: string]: unknown;
}

export interface PriceRow {
  id?: string;
  [key: `extra_${string}`]: string | number | null | undefined;
  U?: number | null;
  AB?: number | null;
  AC?: number | null;
  AE?: number | null;
  AF?: number | null;
  AG?: number | null;
  AH?: number | null;
  AK?: number | null;
  AL?: number | null;
  AM?: number | null;
  profitRate?: number | null;
  afterRate?: number | null;
  qty: number;
  redLine: number | null;
  coupon: number | null;
  discount: number | null;
  tmallPrice: number | null;
  shipping: number | null;
  commission: number | null;
  overrides: RowOverrides;
}

export interface Sku {
  [key: `extra_${string}`]: string | number | null | undefined;
  id: string;
  spec: string;
  code: string;
  barcode: string;
  supplyPrice: number | null;
  rows: PriceRow[];
}

export interface Product {
  templateId?: string;
  [key: CustomKey]: string | undefined;
  id: string;
  name: string;
  description: string;
  status: string;
  images: FaceImages;
  video: string;
  priority: string;
  category: string;
  brand: string;
  shelfLife: string;
  form: string;
  unit: string;
  audience: string;
  usage: string;
  symptom: string;
  effect: string;
  ingredient: string;
  dosage: string;
  skus: Sku[];
  createdAt: number;
  updatedAt: number;
}

export interface PluginData {
  config?: import("./domain/config").Config;
  fields?: ProductField[];
  skuFields?: SkuField[];
  schemaVersion: number;
  products: Product[];
  viewMode: ViewMode;
}

export interface FilterState {
  [key: CustomKey]: string | undefined;
  status: string;
  priority: string;
  category: string;
  brand: string;
  form: string;
  audience: string;
  skuQuery: string;
  incomplete?: boolean;
  conditions?: {key:string; op:string; value:string; end:string}[];
}
