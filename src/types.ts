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

// 筛选菜单的默认候选值（用户可手动填写任意值，筛选时以实际值为准）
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

export const PRODUCT_TEXT_FIELDS: Array<{ key: string; label: string; wide?: boolean }> = [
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

export type ProductAttrKey = (typeof PRODUCT_ATTR_KEYS)[number];

export const CALC_COLS = [
  { key: 'U', label: '红线均价', formula: '红线价 ÷ 件数' },
  { key: 'AB', label: '单品宝标价', formula: '(天猫售价 + 优惠券) ÷ 折扣' },
  { key: 'AC', label: '成本', formula: '供货价×件数 + 运税费 + 天猫售价×平台扣点' },
  { key: 'AE', label: '天猫均价', formula: '天猫售价 ÷ 件数' },
  { key: 'AF', label: '利润', formula: '天猫售价 − 成本' },
  { key: 'AG', label: '利润含提成推广费', formula: '天猫售价 − 成本 − 提成 − 推广费' },
  { key: 'AH', label: '推广成本', formula: '天猫售价 × 25%' },
  { key: 'AK', label: '折后价', formula: '单品宝标价 × 0.88 向下取整' },
  { key: 'AL', label: '折让额', formula: '单品宝标价 − 折后价' },
  { key: 'AM', label: '最终差额', formula: '折让额 − 天猫售价' },
] as const;

export type ViewMode = 'masonry' | 'grid' | 'list';
export const VIEW_MODES: ViewMode[] = ['masonry', 'grid', 'list'];

export const SCHEMA_VERSION = 1;

export interface RowOverrides {
  [key: string]: unknown;
}

export interface PriceRow {
  qty: number;
  redLine: number;
  coupon: number;
  discount: number;
  tmallPrice: number;
  shipping: number;
  commission: number;
  overrides: RowOverrides;
}

export interface Sku {
  id: string;
  spec: string;
  code: string;
  barcode: string;
  supplyPrice: number;
  rows: PriceRow[];
}

export interface Product {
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
  schemaVersion: number;
  products: Product[];
  viewMode: ViewMode;
}

export interface FilterState {
  status: string;
  priority: string;
  category: string;
  brand: string;
  form: string;
  audience: string;
  skuQuery: string;
}
