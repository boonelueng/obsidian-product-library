'use strict';

const obsidian = require('obsidian');
const {
  Plugin,
  ItemView,
  Modal,
  Notice,
  Menu,
  TFile,
  FuzzySuggestModal,
  normalizePath,
} = obsidian;

const VIEW_TYPE = 'product-library-view';

const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'];
const VIDEO_EXT = ['mp4', 'webm', 'mov', 'm4v', 'ogv'];

const FACES = [
  { key: 'front', label: '正面' },
  { key: 'back', label: '背面' },
  { key: 'left', label: '左侧' },
  { key: 'right', label: '右侧' },
  { key: 'top', label: '顶部' },
  { key: 'bottom', label: '底部' },
];

// 取值域（来自 产品库.xlsx 实际枚举）
const ENUMS = {
  status: ['在售', '下架'],
  priority: ['A', 'B', 'C'],
  category: ['OTC', '保健品', '中成药', '维生素'],
  brand: ['喜蛙', '皇漢堂', '皇汉堂', '东光', '药仙'],
  form: ['丸剂', '软膏', '栓剂', '颗粒'],
  unit: ['盒', '瓶', '支'],
  audience: ['成人', '15岁及以上', '12岁及以上', '11岁及以上', '3岁及以上'],
  usage: ['内服', '外用'],
};

// 产品级字段（表格 C-Q 中同一产品共享的列）
const PRODUCT_TEXT_FIELDS = [
  { key: 'priority', label: '优先级', enum: 'priority' },
  { key: 'category', label: '品类', enum: 'category' },
  { key: 'brand', label: '品牌', enum: 'brand' },
  { key: 'shelfLife', label: '有效期(天)' },
  { key: 'form', label: '剂型', enum: 'form' },
  { key: 'unit', label: '计量单位', enum: 'unit' },
  { key: 'audience', label: '人群', enum: 'audience' },
  { key: 'usage', label: '服用方式', enum: 'usage' },
  { key: 'symptom', label: '适用症状', wide: true },
  { key: 'effect', label: '功效', wide: true },
  { key: 'ingredient', label: '成分(中文)', wide: true },
  { key: 'dosage', label: '用法用量', wide: true },
];

// 计算列（公式逻辑来自表格，界面只显示中文名，不暴露列字母）
const CALC_COLS = [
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
];

const DEFAULT_DATA = { products: [], viewMode: 'masonry' };

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function num(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (v == null || v === '') return 0;
  const n = parseFloat(String(v).replace(/,/g, ''));
  return isFinite(n) ? n : 0;
}

function roundDown0(x) {
  return x >= 0 ? Math.floor(x) : Math.ceil(x);
}

function fmt(v, digits) {
  if (v == null || (typeof v === 'number' && !isFinite(v))) return '';
  if (typeof v !== 'number') return String(v);
  const d = typeof digits === 'number' ? digits : 2;
  return Number(v.toFixed(d)).toString();
}

function emptyRow() {
  return {
    qty: 1,
    redLine: 0,
    coupon: 0,
    discount: 0.8,
    tmallPrice: 0,
    shipping: 15,
    commission: 0.05,
    overrides: {},
  };
}

function emptySku() {
  return {
    id: uid(),
    status: '在售',
    spec: '',
    code: '',
    barcode: '',
    supplyPrice: 0,
    rows: [emptyRow()],
  };
}

function emptyProduct() {
  const images = {};
  FACES.forEach((f) => (images[f.key] = []));
  return {
    id: uid(),
    name: '',
    description: '',
    images,
    video: '',
    priority: '',
    category: '',
    brand: '',
    shelfLife: '',
    form: '',
    unit: '',
    audience: '',
    usage: '',
    symptom: '',
    effect: '',
    ingredient: '',
    dosage: '',
    skus: [emptySku()],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function normalizeRow(raw) {
  const r = Object.assign(emptyRow(), raw || {});
  ['qty', 'redLine', 'coupon', 'discount', 'tmallPrice', 'shipping', 'commission'].forEach(
    (k) => (r[k] = num(r[k]))
  );
  if (r.qty <= 0) r.qty = 1;
  r.overrides = r.overrides && typeof r.overrides === 'object' ? r.overrides : {};
  return r;
}

function normalizeSku(raw) {
  const s = Object.assign(emptySku(), raw || {});
  s.id = s.id || uid();
  s.supplyPrice = num(s.supplyPrice);
  s.status = typeof s.status === 'string' ? s.status : '';
  s.spec = typeof s.spec === 'string' ? s.spec : '';
  s.code = typeof s.code === 'string' ? s.code : '';
  s.barcode = typeof s.barcode === 'string' ? s.barcode : '';
  s.rows = Array.isArray(s.rows) && s.rows.length ? s.rows.map(normalizeRow) : [emptyRow()];
  return s;
}

function pickTag(tags, candidates) {
  for (const c of candidates) {
    if (tags.includes(c)) return c;
  }
  return '';
}

function pickSpec(tags) {
  return tags.filter((t) => /\d+\s*(粒|片|包|克|g|ml|条|袋|支|盒|锭)/i.test(t));
}

function normalizeFaceImages(val) {
  if (Array.isArray(val)) {
    const out = [];
    val.forEach((v) => {
      if (typeof v === 'string' && v.trim() && !out.includes(v.trim())) out.push(v.trim());
    });
    return out;
  }
  if (typeof val === 'string' && val.trim()) return [val.trim()];
  return [];
}

function normalizeImages(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  FACES.forEach((f) => (out[f.key] = normalizeFaceImages(src[f.key])));
  return out;
}

// 旧扁平产品 -> 当前结构（多图数组 + 产品属性），旧 tags 仅用于反推属性后丢弃
function migrateLegacy(raw) {
  const p = emptyProduct();
  p.id = raw.id || uid();
  p.name = typeof raw.name === 'string' ? raw.name : '';
  p.description = typeof raw.description === 'string' ? raw.description : '';
  p.images = normalizeImages(raw.images);
  p.video = typeof raw.video === 'string' ? raw.video : '';
  p.createdAt = num(raw.createdAt) || Date.now();
  p.updatedAt = num(raw.updatedAt) || Date.now();

  const tags = Array.isArray(raw.tags) ? raw.tags.slice() : [];
  p.priority = pickTag(tags, ENUMS.priority);
  p.category = pickTag(tags, ENUMS.category);
  p.brand = pickTag(tags, ENUMS.brand);
  p.form = pickTag(tags, ENUMS.form);
  p.unit = pickTag(tags, ENUMS.unit);
  p.audience = pickTag(tags, ENUMS.audience);
  p.usage = pickTag(tags, ENUMS.usage);
  p.shelfLife = '';

  const specs = pickSpec(tags);
  const status = pickTag(tags, ENUMS.status) || '在售';
  p.skus = specs.length
    ? specs.map((sp) => {
        const s = emptySku();
        s.status = status;
        s.spec = sp;
        return s;
      })
    : [emptySku()];
  return p;
}

function normalizeProduct(raw) {
  const p = Object.assign(emptyProduct(), raw || {});
  delete p.tags;
  p.images = normalizeImages(raw && raw.images);
  p.video = typeof p.video === 'string' ? p.video : '';
  ['name', 'description', 'priority', 'category', 'brand', 'shelfLife', 'form', 'unit',
   'audience', 'usage', 'symptom', 'effect', 'ingredient', 'dosage'].forEach((k) => {
    p[k] = typeof p[k] === 'string' ? p[k] : '';
  });
  if (!Array.isArray(raw && raw.skus) || !raw.skus.length) {
    return migrateLegacy(Object.assign({}, raw, { images: p.images }));
  }
  p.skus = p.skus.map(normalizeSku);
  p.createdAt = num(p.createdAt) || Date.now();
  p.updatedAt = num(p.updatedAt) || Date.now();
  return p;
}

// ============ 价格公式计算引擎（严格对应表格 T:AM）============
// T 红线价, U 红线均价, V 供货价, W 运税费, X 平台扣点, Y sku件数,
// Z 优惠券, AA 折扣, AB 单品宝标价, AC 成本, AD 天猫售价,
// AE 天猫均价, AF 利润, AG 利润含提成推广费, AH 推广成本,
// AK = ROUNDDOWN(AB*0.88,0), AL = AB-AK, AM = AL-AD
function calcRow(row, sku) {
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

  const ov = row.overrides || {};
  // 历史例外：AF 部分行 = AD/0.8，用 overrides.AF = { mode:'div', divisor:0.8 }
  const AF = ov.AF && ov.AF.mode === 'div' ? AD / (num(ov.AF.divisor) || 0.8) : AD - AC;
  const AH = AD * 0.25;
  // 历史例外：AG 部分行推广费用绝对引用 $AD$108，用 overrides.AG.promoRefValue
  const promoBase = ov.AG && typeof ov.AG.promoRefValue === 'number' ? ov.AG.promoRefValue : AD;
  const promoRate = ov.AG && typeof ov.AG.promoRate === 'number' ? ov.AG.promoRate : 0.25;
  const AG = AD - AC - AD * 0.1 - promoBase * promoRate;

  const AK = roundDown0(AB * 0.88);
  // 历史例外：AL36 = AK-AD，用 overrides.AL = { mode:'akMinusAd' }
  const AL = ov.AL && ov.AL.mode === 'akMinusAd' ? AK - AD : AB - AK;
  const AM = AL - AD;

  return { T, U, V, W, X, Y, Z, AA, AB, AC, AD, AE, AF, AG, AH, AK, AL, AM };
}

function resolveSrc(app, src) {
  if (!src || typeof src !== 'string') return '';
  const s = src.trim();
  if (!s) return '';
  if (/^(https?:\/\/|data:|blob:|file:\/\/|app:\/\/)/i.test(s)) return s;
  try {
    const file = app.vault.getAbstractFileByPath(normalizePath(s));
    if (file instanceof TFile) return app.vault.adapter.getResourcePath(file.path);
  } catch (e) {
    /* fall through */
  }
  return s;
}

// ---------- 本地上传到仓库 ----------
function sanitizeFileName(name) {
  const base = String(name || 'file')
    .replace(/[\\/:*?"<>|#^\[\]]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return base || 'file';
}

function getUploadFolder(app) {
  let cfg = '';
  try {
    cfg = app.vault.getConfig ? app.vault.getConfig('attachmentFolderPath') : '';
  } catch (e) {
    /* ignore */
  }
  cfg = typeof cfg === 'string' ? cfg.trim() : '';
  if (!cfg || cfg === '.' || cfg === './' || cfg === '/') return 'attachments';
  cfg = cfg.replace(/^\.?\//, '').replace(/^\/+|\/+$/g, '');
  return cfg || 'attachments';
}

async function ensureVaultFolder(app, folder) {
  const path = normalizePath(folder);
  if (app.vault.getAbstractFileByPath(path)) return path;
  try {
    const exists = await app.vault.adapter.exists(path);
    if (!exists) await app.vault.createFolder(path);
  } catch (e) {
    const ok = app.vault.getAbstractFileByPath(path) || (await app.vault.adapter.exists(path).catch(() => false));
    if (!ok) throw e;
  }
  return path;
}

async function saveLocalFileToVault(app, file, folder) {
  const dir = await ensureVaultFolder(app, folder || getUploadFolder(app));
  const original = sanitizeFileName(file.name || 'file');
  const dot = original.lastIndexOf('.');
  const rawBase = (dot > 0 ? original.slice(0, dot) : original).slice(0, 80) || 'file';
  const ext = dot > 0 ? original.slice(dot).toLowerCase() : '';
  let path = normalizePath(`${dir}/${rawBase}${ext}`);
  let attempt = 0;
  while (app.vault.getAbstractFileByPath(path) || (await app.vault.adapter.exists(path).catch(() => false))) {
    const suffix = uid().slice(-5);
    path = normalizePath(`${dir}/${rawBase}-${suffix}${ext}`);
    if (++attempt > 20) throw new Error('无法生成唯一文件名');
  }
  const data = await file.arrayBuffer();
  await app.vault.createBinary(path, data);
  return path;
}

class MediaPickerModal extends FuzzySuggestModal {
  constructor(app, extensions, onPick) {
    super(app);
    this.extensions = extensions.map((e) => e.toLowerCase());
    this.onPick = onPick;
    this.setPlaceholder('选择当前仓库中的媒体文件…');
  }
  getItems() {
    return this.app.vault
      .getFiles()
      .filter((f) => this.extensions.includes(f.extension.toLowerCase()))
      .sort((a, b) => a.path.localeCompare(b.path));
  }
  getItemText(file) {
    return file.path;
  }
  onChooseItem(file) {
    this.onPick(file.path);
  }
}

class ProductDetailModal extends Modal {
  constructor(app, product, onEdit) {
    super(app);
    this.product = normalizeProduct(product);
    this.onEdit = onEdit;
  }

  onOpen() {
    const { contentEl } = this;
    const p = this.product;
    this.titleEl.setText(p.name || '未命名产品');
    contentEl.addClass('pl-detail');

    const top = contentEl.createEl('div', { cls: 'pl-detail-actions' });
    const editBtn = top.createEl('button', { cls: 'pl-btn pl-btn-primary', text: '✎ 编辑此产品' });
    editBtn.addEventListener('click', () => {
      this.close();
      if (this.onEdit) this.onEdit(p);
    });

    // 概览：产品属性芯片（不再展示标签）
    this.detailSection('概览', (body) => {
      const statuses = [];
      p.skus.forEach((s) => {
        if (s.status && !statuses.includes(s.status)) statuses.push(s.status);
      });
      const meta = body.createEl('div', { cls: 'pl-detail-meta' });
      statuses.concat([
        p.priority, p.category, p.brand, p.form, p.unit, p.audience, p.usage,
      ]).filter(Boolean).forEach((v) => {
        meta.createEl('span', {
          cls: 'pl-meta-chip' + (ENUMS.status.includes(v) ? ' is-status' : ''),
          text: v,
        });
      });
    });

    // 功效使用说明
    this.detailSection('功效使用说明', (body) => {
      const box = body.createEl('div', { cls: 'pl-detail-text' });
      box.setText(p.description || '（未填写）');
    });

    // 产品属性逐项
    this.detailSection('产品属性', (body) => {
      const rows = [
        ['优先级', p.priority], ['品类', p.category], ['品牌', p.brand],
        ['有效期(天)', p.shelfLife], ['剂型', p.form], ['计量单位', p.unit],
        ['人群', p.audience], ['服用方式', p.usage], ['适用症状', p.symptom],
        ['功效', p.effect], ['成分(中文)', p.ingredient], ['用法用量', p.dosage],
      ].filter((r) => r[1]);
      if (!rows.length) {
        body.createEl('div', { cls: 'pl-detail-label', text: '（未填写产品属性）' });
        return;
      }
      const table = body.createEl('table', { cls: 'pl-detail-table' });
      rows.forEach(([k, v]) => {
        const tr = table.createEl('tr');
        tr.createEl('td', { cls: 'pl-detail-key', text: k });
        tr.createEl('td', { cls: 'pl-detail-val', text: String(v) });
      });
    });

    // 图片与视频（每个面的所有图片逐一展示）
    this.detailSection('图片与视频', (body) => {
      const faceItems = [];
      FACES.forEach((f) => {
        (p.images[f.key] || []).forEach((src, i, arr) => {
          faceItems.push({ label: arr.length > 1 ? `${f.label} ${i + 1}/${arr.length}` : f.label, src });
        });
      });
      if (faceItems.length) {
        const grid = body.createEl('div', { cls: 'pl-face-grid' });
        faceItems.forEach((it) => {
          const cell = grid.createEl('div', { cls: 'pl-face-cell' });
          cell.createEl('div', { cls: 'pl-face-title', text: it.label });
          const preview = cell.createEl('div', { cls: 'pl-face-preview' });
          const img = preview.createEl('img');
          img.src = resolveSrc(this.app, it.src);
        });
      } else {
        body.createEl('span', { cls: 'pl-ph', text: '暂无图片' });
      }
      if (p.video) {
        const video = body.createEl('video', {
          cls: 'pl-detail-video',
          attr: { controls: 'controls', playsinline: 'playsinline' },
        });
        video.src = resolveSrc(this.app, p.video);
      }
    });

    // 价格汇总
    this.detailSection('价格汇总', (body) => {
      const prices = [];
      const profits = [];
      p.skus.forEach((s) => s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) prices.push(c.AD);
        profits.push(c.AF);
      }));
      const box = body.createEl('div', { cls: 'pl-price' });
      const main = box.createEl('div', { cls: 'pl-price-main' });
      if (prices.length) {
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        main.createEl('span', {
          cls: 'pl-price-value',
          text: prices.length > 1 ? '¥' + fmt(min) + ' 起' : '¥' + fmt(min),
        });
        if (max > min) main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + fmt(max) });
      } else {
        main.createEl('span', { cls: 'pl-price-empty', text: '暂无售价' });
      }
      const sub = box.createEl('div', { cls: 'pl-price-sub' });
      if (profits.length) {
        const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
        sub.createEl('span', {
          cls: 'pl-profit ' + (avg >= 0 ? 'pl-profit-pos' : 'pl-profit-neg'),
          text: '平均利润 ' + (avg >= 0 ? '+' : '') + fmt(avg),
        });
      }
      sub.createEl('span', { cls: 'pl-price-count', text: p.skus.length + ' SKU · ' + p.skus.reduce((n, s) => n + s.rows.length, 0) + ' 档' });
    });

    // 所有 SKU 及各自价格
    this.detailSection('SKU 明细（' + p.skus.length + '）', (body) => {
      if (!p.skus.length) {
        body.createEl('span', { cls: 'pl-ph', text: '暂无 SKU' });
        return;
      }
      p.skus.forEach((s, si) => {
        const sku = body.createEl('div', { cls: 'pl-detail-sku' });
        const head = sku.createEl('div', { cls: 'pl-sku-head' });
        head.createEl('span', {
          cls: 'pl-sku-title',
          text: `SKU ${si + 1}${s.status ? ' · ' + s.status : ''}${s.spec ? ' · ' + s.spec : ''}${s.code ? ' · ' + s.code : ''}`,
        });
        const info = sku.createEl('div', { cls: 'pl-detail-sku-info' });
        [
          ['规格', s.spec], ['编码', s.code], ['条形码', s.barcode],
          ['状态', s.status], ['供货价', s.supplyPrice != null ? fmt(s.supplyPrice) : ''],
        ].filter((r) => r[1]).forEach(([k, v]) => {
          info.createEl('span', { cls: 'pl-meta-chip', text: `${k}: ${v}` });
        });

        const table = sku.createEl('table', { cls: 'pl-detail-table pl-detail-price-table' });
        const thead = table.createEl('thead');
        const htr = thead.createEl('tr');
        ['件数', '红线价', '优惠券', '折扣', '天猫售价', '红线均价', '单品宝标价', '成本', '天猫均价', '利润', '利润含提成推广费', '推广成本', '折后价', '折让额', '最终差额']
          .forEach((h) => htr.createEl('th', { text: h }));
        const tbody = table.createEl('tbody');
        s.rows.forEach((r) => {
          const c = calcRow(r, s);
          const tr = tbody.createEl('tr');
          [
            c.Y, c.T, c.Z, c.AA, c.AD, fmt(c.U), fmt(c.AB), fmt(c.AC), fmt(c.AE),
            fmt(c.AF), fmt(c.AG), fmt(c.AH), c.AK, fmt(c.AL), fmt(c.AM),
          ].forEach((v) => tr.createEl('td', { text: String(v) }));
        });
      });
    });
  }

  detailSection(title, build) {
    const sec = this.contentEl.createEl('div', { cls: 'pl-section' });
    sec.createEl('div', { cls: 'pl-section-title', text: title });
    const body = sec.createEl('div', { cls: 'pl-section-body' });
    build(body);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class ProductEditorModal extends Modal {
  constructor(app, plugin, product, onSave) {
    super(app);
    this.plugin = plugin;
    this.isNew = !product;
    this.draft = product ? normalizeProduct(product) : emptyProduct();
    this.onSave = onSave;
    this.pendingUploads = [];
    this.committed = false;
  }

  async removeUploaded(path) {
    try {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file) await this.app.vault.delete(file);
      else if (await this.app.vault.adapter.exists(path)) await this.app.vault.adapter.remove(path);
    } catch (e) {
      /* 清理失败不影响主流程 */
    }
  }

  async discardPending() {
    const paths = this.pendingUploads.slice();
    this.pendingUploads = [];
    for (const path of paths) await this.removeUploaded(path);
  }

  collectMediaPaths() {
    const set = new Set();
    FACES.forEach((f) => {
      const arr = this.draft.images[f.key];
      (Array.isArray(arr) ? arr : arr ? [arr] : []).forEach((v) => {
        if (v) set.add(String(v).trim());
      });
    });
    if (this.draft.video) set.add(String(this.draft.video).trim());
    return set;
  }

  async cleanupPending() {
    if (!this.pendingUploads.length) return;
    const used = this.collectMediaPaths();
    const keep = [];
    for (const path of this.pendingUploads) {
      if (used.has(path)) {
        keep.push(path);
        continue;
      }
      await this.removeUploaded(path);
    }
    this.pendingUploads = keep;
  }

  async uploadLocal(file, btn, apply) {
    return this.uploadLocalFiles(file ? [file] : [], btn, apply);
  }

  async uploadLocalFiles(files, btn, applyOne) {
    const list = Array.from(files || []);
    if (!list.length) return;
    const oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '上传中…';
    let ok = 0;
    let lastPath = '';
    try {
      for (const file of list) {
        btn.textContent = list.length > 1 ? `上传中 ${ok + 1}/${list.length}…` : '上传中…';
        try {
          const path = await saveLocalFileToVault(this.app, file);
          this.pendingUploads.push(path);
          applyOne(path);
          ok++;
          lastPath = path;
        } catch (e) {
          new Notice(`上传失败（${file.name || '文件'}）：` + (e && e.message ? e.message : e));
        }
      }
      await this.cleanupPending();
      if (ok) new Notice(list.length > 1 ? `已上传 ${ok} 个文件` : '已上传：' + lastPath);
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  onOpen() {
    const { contentEl } = this;
    this.titleEl.setText(this.isNew ? '新增产品' : '编辑产品');
    contentEl.addClass('pl-editor');

    // ---- 基础信息 ----
    this.section('基础信息', (body) => {
      this.makeField(body, '产品名称', (f) => {
        const input = f.createEl('input', { type: 'text', attr: { placeholder: '例如：醉解清' } });
        input.value = this.draft.name;
        input.addEventListener('input', () => (this.draft.name = input.value));
        this.nameInput = input;
      });
      this.makeField(body, '功效使用说明', (f) => {
        const ta = f.createEl('textarea', {
          cls: 'pl-textarea',
          attr: { placeholder: '填写功效、成分、用法用量等使用说明…', rows: '3' },
        });
        ta.value = this.draft.description;
        ta.addEventListener('input', () => (this.draft.description = ta.value));
      });
    });

    // ---- 表格产品级字段 ----
    this.section('产品属性（表格字段）', (body) => {
      const grid = body.createEl('div', { cls: 'pl-form-grid' });
      PRODUCT_TEXT_FIELDS.forEach((meta) => {
        this.gridField(grid, meta, this.draft[meta.key], (v) => (this.draft[meta.key] = v));
      });
    });

    // ---- 媒体 ----
    this.section('图片与视频', (body) => {
      this.makeField(body, '六面图（每面可上传多张）', (f) => {
        const grid = f.createEl('div', { cls: 'pl-face-grid' });
        FACES.forEach((face) => {
          if (!Array.isArray(this.draft.images[face.key])) {
            this.draft.images[face.key] = normalizeFaceImages(this.draft.images[face.key]);
          }
          const cell = grid.createEl('div', { cls: 'pl-face-cell' });
          const title = cell.createEl('div', { cls: 'pl-face-title' });
          const thumbs = cell.createEl('div', { cls: 'pl-face-thumbs' });
          const renderList = () => {
            const arr = this.draft.images[face.key];
            title.setText(arr.length ? `${face.label}（${arr.length}）` : face.label);
            thumbs.empty();
            if (!arr.length) {
              thumbs.createEl('div', { cls: 'pl-face-empty', text: '无图片' });
              return;
            }
            arr.forEach((src, idx) => {
              const thumb = thumbs.createEl('div', { cls: 'pl-face-thumb' });
              const img = thumb.createEl('img', { attr: { alt: face.label } });
              img.src = resolveSrc(this.app, src);
              const rm = thumb.createEl('button', {
                cls: 'pl-thumb-del',
                text: '×',
                attr: { title: '移除这张图', 'aria-label': '移除这张图' },
              });
              rm.addEventListener('click', () => {
                this.draft.images[face.key].splice(idx, 1);
                renderList();
                this.cleanupPending();
              });
            });
          };

          const actions = cell.createEl('div', { cls: 'pl-face-actions' });
          const localBtn = actions.createEl('button', { cls: 'pl-face-pick', text: '本地上传多张' });
          const fileInput = actions.createEl('input', {
            type: 'file',
            cls: 'pl-file-input',
            attr: { accept: 'image/*', multiple: 'multiple' },
          });
          localBtn.addEventListener('click', () => fileInput.click());
          fileInput.addEventListener('change', () => {
            const files = Array.from(fileInput.files || []);
            fileInput.value = '';
            if (!files.length) return;
            const valid = files.filter((file) => {
              const ext = (file.name.split('.').pop() || '').toLowerCase();
              return IMAGE_EXT.includes(ext) || /^image\//i.test(file.type || '');
            });
            if (valid.length < files.length) {
              new Notice('已跳过非图片文件（支持 ' + IMAGE_EXT.join(' / ') + '）');
            }
            if (!valid.length) return;
            this.uploadLocalFiles(valid, localBtn, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
            });
          });
          const pick = actions.createEl('button', { cls: 'pl-face-pick', text: '选择仓库图片' });
          pick.addEventListener('click', () => {
            new MediaPickerModal(this.app, IMAGE_EXT, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
              this.cleanupPending();
            }).open();
          });

          const addRow = cell.createEl('div', { cls: 'pl-face-add-row' });
          const input = addRow.createEl('input', {
            type: 'text',
            attr: { placeholder: '粘贴图片路径 / 链接后添加' },
          });
          const addBtn = addRow.createEl('button', { cls: 'pl-face-pick', text: '添加' });
          const commitInput = () => {
            const val = input.value.trim();
            if (!val) return;
            if (!this.draft.images[face.key].includes(val)) this.draft.images[face.key].push(val);
            input.value = '';
            renderList();
          };
          addBtn.addEventListener('click', commitInput);
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitInput();
            }
          });
          renderList();
        });
      });
      this.makeField(body, '产品视频', (f) => {
        const wrap = f.createEl('div', { cls: 'pl-video-field' });
        const videoBox = wrap.createEl('div', { cls: 'pl-video-preview' });
        const video = videoBox.createEl('video', { attr: { controls: 'controls', playsinline: 'playsinline' } });
        const ph = videoBox.createEl('span', { cls: 'pl-ph', text: '无视频' });
        const update = () => {
          const src = resolveSrc(this.app, this.draft.video);
          if (src) { video.src = src; video.style.display = ''; ph.style.display = 'none'; }
          else { video.removeAttribute('src'); video.style.display = 'none'; ph.style.display = ''; }
        };
        const row = wrap.createEl('div', { cls: 'pl-media-input-row' });
        const input = row.createEl('input', { type: 'text', attr: { placeholder: '仓库路径或视频链接' } });
        input.value = this.draft.video;
        input.addEventListener('input', () => { this.draft.video = input.value; update(); this.cleanupPending(); });
        const pick = row.createEl('button', { cls: 'pl-face-pick', text: '选择视频' });
        pick.addEventListener('click', () => {
          new MediaPickerModal(this.app, VIDEO_EXT, (path) => {
            this.draft.video = path; input.value = path; update();
            this.cleanupPending();
          }).open();
        });
        const localBtn = row.createEl('button', { cls: 'pl-face-pick', text: '本地上传' });
        const fileInput = row.createEl('input', {
          type: 'file',
          cls: 'pl-file-input',
          attr: { accept: 'video/*' },
        });
        localBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => {
          const file = fileInput.files && fileInput.files[0];
          fileInput.value = '';
          if (!file) return;
          const ext = (file.name.split('.').pop() || '').toLowerCase();
          if (!VIDEO_EXT.includes(ext) && !/^video\//i.test(file.type || '')) {
            new Notice('请选择视频文件（' + VIDEO_EXT.join(' / ') + '）');
            return;
          }
          this.uploadLocal(file, localBtn, (path) => {
            this.draft.video = path; input.value = path; update();
          });
        });
        update();
      });
    });

    // ---- SKU 与件数档 ----
    this.section('SKU 与价格档（支持多规格 × 多件数）', (body) => {
      body.createEl('div', {
        cls: 'pl-hint',
        text: 'SKU 以「編碼」区分；每个 SKU 可添加多个件数档。价格列自动计算：红线均价＝红线价÷件数，单品宝标价＝(天猫售价＋优惠券)÷折扣，成本＝供货价×件数＋运税费＋天猫售价×平台扣点，天猫均价＝天猫售价÷件数，利润＝天猫售价−成本，利润含提成推广费＝天猫售价−成本−提成−推广费。',
      });
      this.skuWrap = body.createEl('div', { cls: 'pl-sku-list' });
      this.renderSkus();
      const addSku = body.createEl('button', { cls: 'pl-btn pl-add-sku', text: '+ 添加 SKU' });
      addSku.addEventListener('click', () => {
        this.draft.skus.push(emptySku());
        this.renderSkus();
      });
    });

    const actions = contentEl.createEl('div', { cls: 'pl-editor-actions' });
    const cancel = actions.createEl('button', { cls: 'pl-btn', text: '取消' });
    cancel.addEventListener('click', () => this.close());
    const save = actions.createEl('button', {
      cls: 'pl-btn pl-btn-primary',
      text: this.isNew ? '添加产品' : '保存修改',
    });
    save.addEventListener('click', () => {
      if (!this.draft.name.trim()) {
        new Notice('请填写产品名称');
        this.nameInput.focus();
        return;
      }
      this.draft.updatedAt = Date.now();
      this.committed = true;
      this.onSave(normalizeProduct(this.draft));
      this.close();
    });
  }

  section(title, build) {
    const sec = this.contentEl.createEl('div', { cls: 'pl-section' });
    sec.createEl('div', { cls: 'pl-section-title', text: title });
    const body = sec.createEl('div', { cls: 'pl-section-body' });
    build(body);
  }

  makeField(parent, label, build) {
    const field = parent.createEl('div', { cls: 'pl-field' });
    field.createEl('label', { cls: 'pl-field-label', text: label });
    const body = field.createEl('div', { cls: 'pl-field-body' });
    build(body);
  }

  gridField(grid, meta, value, onChange) {
    const cell = grid.createEl('div', { cls: 'pl-grid-field' + (meta.wide ? ' is-wide' : '') });
    cell.createEl('label', { cls: 'pl-field-label', text: meta.label });
    let input;
    if (meta.enum) {
      input = cell.createEl('select', { cls: 'pl-select' });
      input.createEl('option', { value: '', text: '—' });
      ENUMS[meta.enum].forEach((opt) => input.createEl('option', { value: opt, text: opt }));
      input.value = value || '';
      input.addEventListener('change', () => onChange(input.value));
    } else if (meta.wide) {
      input = cell.createEl('textarea', { cls: 'pl-textarea', attr: { rows: '2' } });
      input.value = value || '';
      input.addEventListener('input', () => onChange(input.value));
    } else {
      input = cell.createEl('input', { type: 'text' });
      input.value = value || '';
      input.addEventListener('input', () => onChange(input.value));
    }
  }

  renderSkus() {
    const wrap = this.skuWrap;
    wrap.empty();
    this.draft.skus.forEach((sku, si) => {
      const box = wrap.createEl('div', { cls: 'pl-sku' });
      const head = box.createEl('div', { cls: 'pl-sku-head' });
      const title = head.createEl('span', {
        cls: 'pl-sku-title',
        text: `SKU ${si + 1}${sku.code ? ' · ' + sku.code : ''}${sku.spec ? ' · ' + sku.spec : ''}`,
      });
      const delSku = head.createEl('button', { cls: 'pl-btn pl-btn-danger pl-sku-del', text: '删除 SKU' });
      delSku.addEventListener('click', () => {
        this.draft.skus.splice(si, 1);
        this.renderSkus();
      });

      const fields = box.createEl('div', { cls: 'pl-sku-fields' });
      const addText = (label, key, placeholder) => {
        const c = fields.createEl('div', { cls: 'pl-grid-field' });
        c.createEl('label', { cls: 'pl-field-label', text: label });
        const inp = c.createEl('input', { type: 'text', attr: { placeholder: placeholder || '' } });
        inp.value = sku[key] == null ? '' : String(sku[key]);
        inp.addEventListener('input', () => {
          sku[key] = inp.value;
          title.setText(
            `SKU ${si + 1}${sku.code ? ' · ' + sku.code : ''}${sku.spec ? ' · ' + sku.spec : ''}`
          );
        });
      };
      const addNum = (label, key) => {
        const c = fields.createEl('div', { cls: 'pl-grid-field' });
        c.createEl('label', { cls: 'pl-field-label', text: label });
        const inp = c.createEl('input', { type: 'number', attr: { step: 'any' } });
        inp.value = sku[key] == null ? '' : String(sku[key]);
        inp.addEventListener('input', () => { sku[key] = num(inp.value); this.refreshAllCalcs(box, sku); });
      };
      const st = fields.createEl('div', { cls: 'pl-grid-field' });
      st.createEl('label', { cls: 'pl-field-label', text: '状态' });
      const stSel = st.createEl('select', { cls: 'pl-select' });
      stSel.createEl('option', { value: '', text: '—' });
      ENUMS.status.forEach((o) => stSel.createEl('option', { value: o, text: o }));
      stSel.value = sku.status || '';
      stSel.addEventListener('change', () => (sku.status = stSel.value));
      addText('规格', 'spec', '如 16粒');
      addText('編碼', 'code', '如 858');
      addText('条形码', 'barcode', '13位条码');
      addNum('供货价', 'supplyPrice');

      const rowsWrap = box.createEl('div', { cls: 'pl-rows' });
      sku.rows.forEach((row, ri) => this.renderRow(rowsWrap, sku, row, ri));
      const addRow = box.createEl('button', { cls: 'pl-btn pl-add-row', text: '+ 添加件数档' });
      addRow.addEventListener('click', () => {
        sku.rows.push(emptyRow());
        this.renderSkus();
      });
    });
  }

  renderRow(parent, sku, row, ri) {
    const wrap = parent.createEl('div', { cls: 'pl-row' });
    const head = wrap.createEl('div', { cls: 'pl-row-head' });
    head.createEl('span', { cls: 'pl-row-title', text: `件数档 ${ri + 1}` });
    const del = head.createEl('button', { cls: 'pl-btn pl-btn-danger pl-row-del', text: '删除' });
    del.addEventListener('click', () => {
      if (sku.rows.length <= 1) {
        new Notice('每个 SKU 至少保留一个件数档');
        return;
      }
      sku.rows.splice(ri, 1);
      this.renderSkus();
    });

    const grid = wrap.createEl('div', { cls: 'pl-row-inputs' });
    const numField = (label, key, opts) => {
      const c = grid.createEl('div', { cls: 'pl-grid-field' });
      c.createEl('label', { cls: 'pl-field-label', text: label });
      const inp = c.createEl('input', {
        type: 'number',
        attr: Object.assign({ step: 'any' }, opts || {}),
      });
      inp.value = row[key] == null ? '' : String(row[key]);
      inp.addEventListener('input', () => {
        row[key] = num(inp.value);
        this.refreshRowCalc(wrap, sku, row);
      });
    };
    numField('件数', 'qty', { min: '1', step: '1' });
    numField('红线价', 'redLine');
    numField('优惠券', 'coupon');
    numField('折扣', 'discount', { step: '0.01' });
    numField('天猫售价', 'tmallPrice');
    numField('运税费', 'shipping');
    numField('平台扣点', 'commission', { step: '0.001' });

    this.refreshRowCalc(wrap, sku, row);
  }

  refreshRowCalc(wrap, sku, row) {
    let calc = wrap.querySelector('.pl-calc');
    if (!calc) calc = wrap.createEl('div', { cls: 'pl-calc' });
    calc.empty();
    const c = calcRow(row, sku);
    CALC_COLS.forEach((col) => {
      const cell = calc.createEl('div', { cls: 'pl-calc-cell', attr: { title: col.formula } });
      cell.createEl('span', { cls: 'pl-calc-key', text: col.label });
      cell.createEl('span', { cls: 'pl-calc-val', text: fmt(c[col.key]) });
    });
  }

  refreshAllCalcs(skuBox, sku) {
    skuBox.querySelectorAll('.pl-row').forEach((rowEl, i) => {
      if (sku.rows[i]) this.refreshRowCalc(rowEl, sku, sku.rows[i]);
    });
  }

  onClose() {
    if (!this.committed) this.discardPending();
    this.contentEl.empty();
  }
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function buildExportCsv(products) {
  const head = [
    '产品', '状态', '优先级', '品类', '品牌', '规格', '编码', '条形码',
    '有效期(天)', '剂型', '计量单位', '人群', '服用方式', '适用症状', '功效',
    '成分(中文)', '用法用量', '件数', '红线价', '红线均价', '供货价',
    '运税费', '平台扣点', '优惠券', '单品立减折扣', '单品宝标价',
    '成本', '天猫售价', '天猫均价', '利润', '利润含提成推广费',
    '推广成本', '折后价', '折让额', '最终差额', '描述', '六面图', '视频',
  ];
  const lines = [head.map(csvCell).join(',')];
  products.forEach((p) => {
    p.skus.forEach((sku) => {
      sku.rows.forEach((row) => {
        const c = calcRow(row, sku);
        const faces = FACES
          .map((f) => normalizeFaceImages(p.images[f.key]).join(' | '))
          .filter(Boolean)
          .join(' | ');
        const cells = [
          p.name, sku.status, p.priority, p.category, p.brand, sku.spec, sku.code, sku.barcode,
          p.shelfLife, p.form, p.unit, p.audience, p.usage, p.symptom, p.effect,
          p.ingredient, p.dosage, row.qty, c.T, fmt(c.U), c.V, c.W, c.X, c.Z, c.AA,
          fmt(c.AB), fmt(c.AC), c.AD, fmt(c.AE), fmt(c.AF), fmt(c.AG), fmt(c.AH),
          c.AK, fmt(c.AL), fmt(c.AM), p.description, faces, p.video,
        ];
        lines.push(cells.map(csvCell).join(','));
      });
    });
  });
  return '\uFEFF' + lines.join('\r\n');
}

class ProductLibraryView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.viewMode = this.plugin.data.viewMode || 'masonry';
    this.query = '';
    this.filter = { status: '', priority: '', category: '', brand: '', form: '', audience: '', skuQuery: '' };
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return '产品库'; }
  getIcon() { return 'library-big'; }

  async onOpen() {
    this.contentEl.addClass('pl-root');
    this.buildToolbar();
    this.grid = this.contentEl.createEl('div', { cls: 'pl-stage' });
    this.renderStage();
  }

  async onClose() {
    this.contentEl.empty();
  }

  buildToolbar() {
    const bar = this.contentEl.createEl('div', { cls: 'pl-toolbar' });
    const title = bar.createEl('div', { cls: 'pl-toolbar-title' });
    title.createEl('span', { cls: 'pl-toolbar-icon', text: '▦' });
    title.createEl('span', { text: '产品库' });
    this.countEl = title.createEl('span', { cls: 'pl-count' });

    const actions = bar.createEl('div', { cls: 'pl-toolbar-actions' });
    const search = actions.createEl('input', {
      type: 'text', cls: 'pl-search', attr: { placeholder: '搜索名称 / 描述 / 品牌 / 编码…' },
    });
    search.value = this.query;
    search.addEventListener('input', () => {
      this.query = search.value.trim().toLowerCase();
      this.renderStage();
    });

    const addBtn = actions.createEl('button', { cls: 'pl-btn pl-btn-primary', text: '+ 新增产品' });
    addBtn.addEventListener('click', () => this.openEditor(null));

    this.filterBtn = actions.createEl('button', { cls: 'pl-btn', text: '⚑ 筛选' });
    this.filterBtn.addEventListener('click', (e) => this.showFilterMenu(e));

    const modes = actions.createEl('div', { cls: 'pl-mode-group' });
    [
      { key: 'masonry', label: '卡片', icon: '▤' },
      { key: 'grid', label: '网格', icon: '▦' },
      { key: 'list', label: '列表', icon: '☰' },
    ].forEach((m) => {
      const b = modes.createEl('button', {
        cls: 'pl-mode-btn' + (this.viewMode === m.key ? ' is-active' : ''),
        attr: { title: m.label + '模式' },
      });
      b.createEl('span', { cls: 'pl-mode-icon', text: m.icon });
      b.createEl('span', { cls: 'pl-mode-label', text: m.label });
      b.addEventListener('click', () => {
        this.viewMode = m.key;
        this.plugin.data.viewMode = m.key;
        this.plugin.saveSettings();
        modes.querySelectorAll('.pl-mode-btn').forEach((el) => el.removeClass('is-active'));
        b.addClass('is-active');
        this.renderStage();
      });
    });

    const exportBtn = actions.createEl('button', { cls: 'pl-btn', text: '⇩ 导出表格' });
    exportBtn.addEventListener('click', (e) => this.showExportMenu(e));

    const more = actions.createEl('button', { cls: 'pl-btn', text: '⋮', attr: { title: '更多' } });
    more.addEventListener('click', (e) => this.showMoreMenu(e));
    this.updateFilterIndicator();
  }

  updateFilterIndicator() {
    const active = Object.keys(this.filter).some((k) => this.filter[k]);
    if (this.filterBtn) this.filterBtn.toggleClass('is-filtered', !!active);
  }

  // 点击筛选按钮直接弹出筛选菜单，选中即过滤产品（不是排序）
  showFilterMenu(evt) {
    const menu = new Menu();
    const groups = [
      { key: 'status', label: '状态', options: ENUMS.status },
      { key: 'priority', label: '优先级', options: ENUMS.priority },
      { key: 'category', label: '品类', options: ENUMS.category },
      { key: 'brand', label: '品牌', options: ENUMS.brand },
      { key: 'form', label: '剂型', options: ENUMS.form },
      { key: 'audience', label: '人群', options: ENUMS.audience },
    ];
    groups.forEach((g) => {
      menu.addItem((item) => item.setTitle(g.label).setDisabled(true));
      g.options.forEach((opt) => {
        const active = this.filter[g.key] === opt;
        menu.addItem((item) =>
          item
            .setTitle((active ? '✓ ' : '    ') + opt)
            .setChecked(active)
            .onClick(() => {
              this.filter[g.key] = active ? '' : opt;
              this.renderStage();
            })
        );
      });
      menu.addSeparator();
    });
    menu.addItem((item) =>
      item.setTitle('清除全部筛选').setIcon('x').onClick(() => {
        this.filter = { status: '', priority: '', category: '', brand: '', form: '', audience: '', skuQuery: '' };
        this.renderStage();
      })
    );
    menu.showAtMouseEvent(evt);
  }

  showExportMenu(evt) {
    const menu = new Menu();
    menu.addItem((item) =>
      item.setTitle('导出为表格 (CSV)').setIcon('table').onClick(() => this.exportCsv())
    );
    menu.addItem((item) =>
      item.setTitle('导出 JSON').setIcon('export').onClick(() => this.exportJson())
    );
    menu.showAtMouseEvent(evt);
  }

  showMoreMenu(evt) {
    const menu = new Menu();
    menu.addItem((item) =>
      item.setTitle('导入 JSON').setIcon('import').onClick(() => this.importData())
    );
    menu.addItem((item) =>
      item.setTitle('载入示例数据').setIcon('sparkles').onClick(() => {
        const samples = buildSampleProducts();
        this.plugin.data.products = samples.concat(
          this.plugin.data.products.filter((p) => !String(p.id).startsWith('sample-'))
        );
        this.plugin.saveSettings().then(() => this.renderStage());
        new Notice('已载入示例数据');
      })
    );
    menu.showAtMouseEvent(evt);
  }

  productMatches(p) {
    const f = this.filter;
    if (f.status && !p.skus.some((s) => s.status === f.status)) return false;
    if (f.priority && p.priority !== f.priority) return false;
    if (f.category && p.category !== f.category) return false;
    if (f.brand && p.brand !== f.brand) return false;
    if (f.form && p.form !== f.form) return false;
    if (f.audience && p.audience !== f.audience) return false;
    if (f.skuQuery) {
      const hay = p.skus.map((s) => [s.code, s.barcode, s.spec].join(' ')).join(' ').toLowerCase();
      if (!hay.includes(f.skuQuery)) return false;
    }
    return true;
  }

  getFiltered() {
    let list = this.plugin.data.products.slice();
    if (this.query) {
      list = list.filter((p) => {
        const skuText = p.skus.map((s) => [s.code, s.barcode, s.spec].join(' ')).join(' ');
        const hay = [p.name, p.description, p.brand, p.category, skuText].join(' ').toLowerCase();
        return hay.includes(this.query);
      });
    }
    return list.filter((p) => this.productMatches(p));
  }

  // 收集所有面的图片，供首页手动轮播查看（顺序：六面图 FACES 顺序，每面内按上传顺序）
  collectGallery(product) {
    const items = [];
    FACES.forEach((f) => {
      const arr = normalizeFaceImages(product.images[f.key]);
      arr.forEach((src, i) => {
        items.push({ src, faceKey: f.key, label: f.label, indexInFace: i, countInFace: arr.length });
      });
    });
    return items;
  }

  renderStage() {
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute('data-mode', this.viewMode);
    this.grid.empty();
    const products = this.getFiltered();
    this.countEl.setText(`${products.length} / ${this.plugin.data.products.length}`);
    if (products.length === 0) {
      const empty = this.grid.createEl('div', { cls: 'pl-empty' });
      empty.createEl('div', { cls: 'pl-empty-icon', text: '▧' });
      const hasFilter = this.query || Object.keys(this.filter).some((k) => this.filter[k]);
      empty.createEl('div', {
        cls: 'pl-empty-title',
        text: hasFilter ? '没有匹配的产品' : '还没有产品',
      });
      empty.createEl('div', {
        cls: 'pl-empty-desc',
        text: '点击「+ 新增产品」开始录入，或调整筛选条件。',
      });
      return;
    }
    products.forEach((p) => this.renderCard(p));
  }

  renderPrice(parent, product) {
    const skus = product.skus || [];
    if (!skus.length) return;
    const prices = [];
    const profits = [];
    skus.forEach((s) => {
      s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) prices.push(c.AD);
        profits.push(c.AF);
      });
    });

    const box = parent.createEl('div', { cls: 'pl-price pl-price-sku-list' });
    const head = box.createEl('div', { cls: 'pl-price-head' });
    const main = head.createEl('div', { cls: 'pl-price-main' });
    if (prices.length) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      main.createEl('span', {
        cls: 'pl-price-value',
        text: prices.length > 1 ? '¥' + fmt(min) + ' 起' : '¥' + fmt(min),
      });
      if (max > min) main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + fmt(max) });
    } else {
      main.createEl('span', { cls: 'pl-price-empty', text: '暂无售价' });
    }

    const sub = head.createEl('div', { cls: 'pl-price-sub' });
    if (profits.length) {
      const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
      sub.createEl('span', {
        cls: 'pl-profit ' + (avg >= 0 ? 'pl-profit-pos' : 'pl-profit-neg'),
        text: '利润 ' + (avg >= 0 ? '+' : '') + fmt(avg),
      });
    }
    sub.createEl('span', { cls: 'pl-price-count', text: skus.length + ' SKU' });

    // 逐个 SKU 列出价格：随 SKU 增删实时重建，新增的显示、删减的剔除
    const list = box.createEl('div', { cls: 'pl-sku-prices' });
    skus.forEach((s, si) => {
      const skuPrices = [];
      s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) skuPrices.push(c.AD);
      });
      const row = list.createEl('div', { cls: 'pl-sku-price-row' });
      const label = row.createEl('span', { cls: 'pl-sku-price-label' });
      const parts = [];
      if (s.spec) parts.push(s.spec);
      if (s.code) parts.push(s.code);
      label.createEl('span', { cls: 'pl-sku-price-name', text: parts.length ? parts.join(' · ') : 'SKU ' + (si + 1) });
      if (s.status) label.createEl('span', { cls: 'pl-sku-price-status', text: s.status });
      let priceText = '暂无售价';
      if (skuPrices.length) {
        const mn = Math.min(...skuPrices);
        const mx = Math.max(...skuPrices);
        priceText = mn === mx ? '¥' + fmt(mn) : '¥' + fmt(mn) + ' 起';
      }
      row.createEl('span', { cls: 'pl-sku-price-val', text: priceText });
    });
  }

  renderCard(product) {
    const card = this.grid.createEl('div', { cls: 'pl-card', attr: { 'data-id': product.id } });
    const media = card.createEl('div', { cls: 'pl-card-media' });
    const gallery = this.collectGallery(product);
    if (gallery.length) {
      const img = media.createEl('img', { attr: { loading: 'lazy', draggable: 'false' } });
      const total = gallery.length;
      let idx = 0;
      const info = media.createEl('span', { cls: 'pl-gallery-info' });
      const show = () => {
        const it = gallery[idx];
        img.src = resolveSrc(this.app, it.src);
        info.setText(`${it.label} ${idx + 1}/${total}`);
      };
      const prev = media.createEl('button', {
        cls: 'pl-media-nav pl-media-prev',
        text: '‹',
        attr: { title: '上一张（手动切换）', 'aria-label': '上一张' },
      });
      const next = media.createEl('button', {
        cls: 'pl-media-nav pl-media-next',
        text: '›',
        attr: { title: '下一张（手动切换）', 'aria-label': '下一张' },
      });
      prev.addEventListener('click', (e) => {
        e.stopPropagation();
        idx = (idx - 1 + total) % total;
        show();
      });
      next.addEventListener('click', (e) => {
        e.stopPropagation();
        idx = (idx + 1) % total;
        show();
      });
      if (total <= 1) {
        prev.style.display = 'none';
        next.style.display = 'none';
        info.style.display = 'none';
      }
      show();
    } else {
      media.createEl('div', { cls: 'pl-card-ph', text: '暂无图片' });
    }
    const skuCount = product.skus.length;
    const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
    if (skuCount) media.createEl('span', { cls: 'pl-badge', text: `${skuCount} SKU` });
    if (rowCount) media.createEl('span', { cls: 'pl-badge pl-badge-rows', text: `${rowCount} 档` });
    if (product.video) media.createEl('span', { cls: 'pl-badge pl-badge-video', text: '▶ 视频' });

    const overlay = media.createEl('div', { cls: 'pl-card-overlay' });
    const edit = overlay.createEl('button', { cls: 'pl-overlay-btn', text: '编辑' });
    edit.addEventListener('click', (e) => { e.stopPropagation(); this.openEditor(product); });
    const del = overlay.createEl('button', { cls: 'pl-overlay-btn pl-overlay-del', text: '删除' });
    del.addEventListener('click', (e) => { e.stopPropagation(); this.deleteProduct(product); });

    const body = card.createEl('div', { cls: 'pl-card-body' });
    body.createEl('div', { cls: 'pl-card-name', text: product.name || '未命名产品' });

    // 属性：在售状态（SKU 级）+ 产品级字段，全部作为属性标签显示
    const statuses = [];
    product.skus.forEach((s) => {
      if (s.status && !statuses.includes(s.status)) statuses.push(s.status);
    });
    const meta = body.createEl('div', { cls: 'pl-card-meta' });
    [
      statuses.length === 1 ? { label: '', value: statuses[0] } : null,
      statuses.length > 1 ? { label: '', value: statuses.join('/') } : null,
      product.priority && { label: '', value: product.priority },
      product.category && { label: '', value: product.category },
      product.brand && { label: '', value: product.brand },
      product.form && { label: '', value: product.form },
      product.audience && { label: '', value: product.audience },
    ].filter(Boolean).forEach((m) => {
      meta.createEl('span', {
        cls: 'pl-meta-chip' + (ENUMS.status.includes(m.value) ? ' is-status' : ''),
        text: m.value,
      });
    });

    // 价格：所有展示模式都显示（卡片 / 网格 / 列表），逐个 SKU 列出
    this.renderPrice(body, product);

    // 单击卡片打开明细弹窗（完整展示该产品所有数据）
    card.addEventListener('click', () => this.openDetail(product));
    card.addEventListener('contextmenu', (e) => {
      const menu = new Menu();
      menu.addItem((item) => item.setTitle('查看详情').setIcon('info').onClick(() => this.openDetail(product)));
      menu.addItem((item) => item.setTitle('编辑产品').setIcon('pencil').onClick(() => this.openEditor(product)));
      menu.addItem((item) => item.setTitle('删除产品').setIcon('trash').onClick(() => this.deleteProduct(product)));
      menu.showAtMouseEvent(e);
    });
  }

  openDetail(product) {
    new ProductDetailModal(this.app, product, (p) => this.openEditor(p)).open();
  }

  openEditor(product) {
    new ProductEditorModal(this.app, this.plugin, product, (saved) => {
      const list = this.plugin.data.products;
      const idx = list.findIndex((p) => p.id === saved.id);
      if (idx >= 0) list[idx] = saved;
      else list.unshift(saved);
      this.plugin.saveSettings().then(() => this.renderStage());
      new Notice(product ? '产品已更新' : '产品已添加');
    }).open();
  }

  deleteProduct(product) {
    if (!window.confirm(`确定删除「${product.name || '未命名产品'}」吗？`)) return;
    this.plugin.data.products = this.plugin.data.products.filter((p) => p.id !== product.id);
    this.plugin.saveSettings().then(() => this.renderStage());
    new Notice('产品已删除');
  }

  download(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }

  exportCsv() {
    const csv = buildExportCsv(this.getFiltered());
    this.download(csv, `产品库-${this.stamp()}.csv`, 'text/csv;charset=utf-8');
    new Notice('已导出为表格 (CSV)');
  }

  exportJson() {
    const json = JSON.stringify({ products: this.plugin.data.products }, null, 2);
    this.download(json, 'product-library.json', 'application/json');
    new Notice('已导出 JSON');
  }

  importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const incoming = Array.isArray(parsed) ? parsed : Array.isArray(parsed.products) ? parsed.products : [];
          const map = new Map(this.plugin.data.products.map((p) => [p.id, p]));
          incoming.forEach((raw) => {
            const p = normalizeProduct(raw);
            if (!p.id || String(p.id).startsWith('sample-')) p.id = uid();
            map.set(p.id, p);
          });
          this.plugin.data.products = Array.from(map.values());
          this.plugin.saveSettings().then(() => this.renderStage());
          new Notice(`已导入 ${incoming.length} 件产品`);
        } catch (err) {
          new Notice('导入失败：JSON 格式不正确');
        }
      };
      reader.readAsText(file);
    });
    input.click();
  }
}

function buildSampleProducts() {
  const mk = (id, name, description, code, spec, tmallPrice, supplyPrice) => {
    const p = emptyProduct();
    p.id = 'sample-' + id;
    p.name = name;
    p.description = description;
    const s = emptySku();
    s.code = code; s.spec = spec; s.status = '在售'; s.supplyPrice = supplyPrice;
    s.rows = [1, 2, 3].map((q) => {
      const r = emptyRow();
      r.qty = q;
      r.redLine = tmallPrice * 1.2 * q;
      r.tmallPrice = tmallPrice * q;
      r.coupon = 9;
      r.discount = 0.8;
      return r;
    });
    p.skus = [s];
    return p;
  };
  return [
    mk('1', '便携咖啡机 Pro', '一键萃取，随行随饮。', 'CF001', '标准装', 138, 99),
    mk('2', '降噪蓝牙耳机 X2', '主动降噪 42dB，续航 36 小时。', 'EA002', '基础版', 268, 180),
  ];
}

class ProductLibraryPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.registerView(VIEW_TYPE, (leaf) => new ProductLibraryView(leaf, this));
    this.addRibbonIcon('library-big', '打开产品库', () => this.activateView());
    this.addCommand({ id: 'open-product-library', name: '打开产品库', callback: () => this.activateView() });
    this.addCommand({
      id: 'add-product', name: '新增产品',
      callback: () => {
        this.activateView().then(() => {
          const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
          if (leaves.length && leaves[0].view && leaves[0].view.openEditor) leaves[0].view.openEditor(null);
        });
      },
    });
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (!(file instanceof TFile)) return;
        const ext = file.extension.toLowerCase();
        if (!IMAGE_EXT.includes(ext) && !VIDEO_EXT.includes(ext)) return;
        menu.addItem((item) =>
          item.setTitle('添加到产品库').setIcon('library-big').onClick(() => {
            const product = emptyProduct();
            if (IMAGE_EXT.includes(ext)) product.images.front.push(file.path);
            else product.video = file.path;
            const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
            const open = (v) => v && v.openEditor && v.openEditor(product);
            if (leaves.length) open(leaves[0].view);
            else this.activateView().then(() => {
              const ls = this.app.workspace.getLeavesOfType(VIEW_TYPE);
              if (ls.length) open(ls[0].view);
            });
          })
        );
      })
    );
  }

  async loadSettings() {
    const loaded = await this.loadData();
    this.data = Object.assign({}, DEFAULT_DATA, loaded || {});
    if (!Array.isArray(this.data.products)) this.data.products = [];
    this.data.products = this.data.products.map(normalizeProduct);
  }

  async saveSettings() {
    await this.saveData(this.data);
  }

  async activateView() {
    const workspace = this.app.workspace;
    let leaf = null;
    workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => { if (!leaf) leaf = l; });
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) || workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
    return leaf;
  }

  onunload() {}
}

module.exports = ProductLibraryPlugin;
