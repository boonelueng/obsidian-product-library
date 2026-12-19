"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => ProductLibraryPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian5 = require("obsidian");

// src/types.ts
var VIEW_TYPE = "product-library-view";
var IMAGE_EXT = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"];
var VIDEO_EXT = ["mp4", "webm", "mov", "m4v", "ogv"];
var FACES = [
  { key: "front", label: "\u6B63\u9762" },
  { key: "back", label: "\u80CC\u9762" },
  { key: "left", label: "\u5DE6\u4FA7" },
  { key: "right", label: "\u53F3\u4FA7" },
  { key: "top", label: "\u9876\u90E8" },
  { key: "bottom", label: "\u5E95\u90E8" }
];
var FACE_KEYS = FACES.map((f) => f.key);
var ENUMS = {
  status: ["\u5728\u552E", "\u4E0B\u67B6"],
  priority: ["A", "B", "C"],
  category: ["OTC", "\u4FDD\u5065\u54C1", "\u4E2D\u6210\u836F", "\u7EF4\u751F\u7D20"],
  brand: ["\u559C\u86D9", "\u7687\u6F22\u5802", "\u7687\u6C49\u5802", "\u4E1C\u5149", "\u836F\u4ED9"],
  form: ["\u4E38\u5242", "\u8F6F\u818F", "\u6813\u5242", "\u9897\u7C92"],
  unit: ["\u76D2", "\u74F6", "\u652F"],
  audience: ["\u6210\u4EBA", "15\u5C81\u53CA\u4EE5\u4E0A", "12\u5C81\u53CA\u4EE5\u4E0A", "11\u5C81\u53CA\u4EE5\u4E0A", "3\u5C81\u53CA\u4EE5\u4E0A"],
  usage: ["\u5185\u670D", "\u5916\u7528"]
};
var PRODUCT_TEXT_FIELDS = [
  { key: "status", label: "\u72B6\u6001" },
  { key: "priority", label: "\u4F18\u5148\u7EA7" },
  { key: "category", label: "\u54C1\u7C7B" },
  { key: "brand", label: "\u54C1\u724C" },
  { key: "shelfLife", label: "\u6709\u6548\u671F(\u5929)" },
  { key: "form", label: "\u5242\u578B" },
  { key: "unit", label: "\u8BA1\u91CF\u5355\u4F4D" },
  { key: "audience", label: "\u4EBA\u7FA4" },
  { key: "usage", label: "\u670D\u7528\u65B9\u5F0F" },
  { key: "symptom", label: "\u9002\u7528\u75C7\u72B6", wide: true },
  { key: "effect", label: "\u529F\u6548", wide: true },
  { key: "ingredient", label: "\u6210\u5206(\u4E2D\u6587)", wide: true },
  { key: "dosage", label: "\u7528\u6CD5\u7528\u91CF", wide: true }
];
var CALC_COLS = [
  { key: "U", label: "\u7EA2\u7EBF\u5747\u4EF7", formula: "\u7EA2\u7EBF\u4EF7 \xF7 \u4EF6\u6570" },
  { key: "AB", label: "\u5355\u54C1\u5B9D\u6807\u4EF7", formula: "(\u5929\u732B\u552E\u4EF7 + \u4F18\u60E0\u5238) \xF7 \u6298\u6263" },
  { key: "AC", label: "\u6210\u672C", formula: "\u4F9B\u8D27\u4EF7\xD7\u4EF6\u6570 + \u8FD0\u7A0E\u8D39 + \u5929\u732B\u552E\u4EF7\xD7\u5E73\u53F0\u6263\u70B9" },
  { key: "AE", label: "\u5929\u732B\u5747\u4EF7", formula: "\u5929\u732B\u552E\u4EF7 \xF7 \u4EF6\u6570" },
  { key: "AF", label: "\u5229\u6DA6", formula: "\u5929\u732B\u552E\u4EF7 \u2212 \u6210\u672C" },
  { key: "AG", label: "\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39", formula: "\u5929\u732B\u552E\u4EF7 \u2212 \u6210\u672C \u2212 \u63D0\u6210 \u2212 \u63A8\u5E7F\u8D39" },
  { key: "AH", label: "\u63A8\u5E7F\u6210\u672C", formula: "\u5929\u732B\u552E\u4EF7 \xD7 25%" },
  { key: "AK", label: "\u6298\u540E\u4EF7", formula: "\u5355\u54C1\u5B9D\u6807\u4EF7 \xD7 0.88 \u5411\u4E0B\u53D6\u6574" },
  { key: "AL", label: "\u6298\u8BA9\u989D", formula: "\u5355\u54C1\u5B9D\u6807\u4EF7 \u2212 \u6298\u540E\u4EF7" },
  { key: "AM", label: "\u6700\u7EC8\u5DEE\u989D", formula: "\u6298\u8BA9\u989D \u2212 \u5929\u732B\u552E\u4EF7" }
];
var VIEW_MODES = ["masonry", "grid", "list"];
var SCHEMA_VERSION = 1;

// src/domain/product.ts
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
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
    overrides: {}
  };
}
function emptySku() {
  return {
    id: uid(),
    spec: "",
    code: "",
    barcode: "",
    supplyPrice: 0,
    rows: [emptyRow()]
  };
}
function emptyProduct() {
  return {
    id: uid(),
    name: "",
    description: "",
    status: "\u5728\u552E",
    images: emptyImages(),
    video: "",
    priority: "",
    category: "",
    brand: "",
    shelfLife: "",
    form: "",
    unit: "",
    audience: "",
    usage: "",
    symptom: "",
    effect: "",
    ingredient: "",
    dosage: "",
    skus: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}
function emptyImages() {
  const images = {};
  FACES.forEach((f) => {
    images[f.key] = [];
  });
  return images;
}
function normalizeFaceImages(val) {
  if (Array.isArray(val)) {
    const out = [];
    val.forEach((v) => {
      if (typeof v === "string") {
        const s = v.trim();
        if (s && !out.includes(s)) out.push(s);
      }
    });
    return out;
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (s) return [s];
  }
  return [];
}
function normalizeImages(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  FACES.forEach((f) => {
    out[f.key] = normalizeFaceImages(src[f.key]);
  });
  return out;
}
function collectProductMediaPaths(p) {
  const out = [];
  FACES.forEach((f) => {
    (p.images[f.key] || []).forEach((v) => {
      if (v && !out.includes(v)) out.push(v);
    });
  });
  if (p.video) out.push(p.video);
  return out;
}
function readLegacyTags(raw) {
  if (!Array.isArray(raw.tags)) return [];
  return raw.tags.filter((t) => typeof t === "string");
}
function pickTag(tags, candidates) {
  for (const c of candidates) {
    if (tags.includes(c)) return c;
  }
  return "";
}
function pickSpecs(tags) {
  return tags.filter((t) => /\d+\s*(粒|片|包|克|g|ml|条|袋|支|盒|锭)/i.test(t));
}
function deriveStatusFromSkus(rawSkus) {
  if (!Array.isArray(rawSkus)) return "";
  const valid = [];
  rawSkus.forEach((s) => {
    if (s && typeof s === "object") {
      const st = s.status;
      if (typeof st === "string" && ["\u5728\u552E", "\u4E0B\u67B6"].includes(st.trim())) valid.push(st.trim());
    }
  });
  if (valid.includes("\u5728\u552E")) return "\u5728\u552E";
  return valid[0] || "";
}
function isObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function cloneOverrides(raw) {
  if (!isObject(raw)) return {};
  try {
    return JSON.parse(JSON.stringify(raw));
  } catch (e) {
    return {};
  }
}
function normalizeRow(raw) {
  const base = emptyRow();
  const src = isObject(raw) ? raw : {};
  const numOr = (v, fallback) => {
    if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number.parseFloat(v.replace(/,/g, ""));
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  };
  const row = {
    qty: numOr(src.qty, base.qty),
    redLine: numOr(src.redLine, base.redLine),
    coupon: numOr(src.coupon, base.coupon),
    discount: numOr(src.discount, base.discount),
    tmallPrice: numOr(src.tmallPrice, base.tmallPrice),
    shipping: numOr(src.shipping, base.shipping),
    commission: numOr(src.commission, base.commission),
    overrides: cloneOverrides(src.overrides)
  };
  if (row.qty <= 0) row.qty = 1;
  return row;
}
function normalizeSku(raw) {
  const src = isObject(raw) ? raw : {};
  const id = typeof src.id === "string" && src.id ? src.id : uid();
  const rows = Array.isArray(src.rows) && src.rows.length ? src.rows.map(normalizeRow) : [emptyRow()];
  return {
    id,
    spec: typeof src.spec === "string" ? src.spec : "",
    code: typeof src.code === "string" ? src.code : "",
    barcode: typeof src.barcode === "string" ? src.barcode : "",
    supplyPrice: (() => {
      const v = src.supplyPrice;
      if (typeof v === "number") return Number.isFinite(v) ? v : 0;
      if (typeof v === "string" && v.trim() !== "") {
        const n = Number.parseFloat(v.replace(/,/g, ""));
        return Number.isFinite(n) ? n : 0;
      }
      return 0;
    })(),
    rows
  };
}
function validateRawProductShape(raw, opts) {
  if (!isObject(raw)) return `${opts.labelPrefix || "\u4EA7\u54C1"}\u8BB0\u5F55\u4E0D\u662F\u5BF9\u8C61`;
  const label = typeof raw.id === "string" && raw.id || typeof raw.name === "string" && raw.name || "\u672A\u77E5\u4EA7\u54C1";
  const prefix = `${opts.labelPrefix || "\u4EA7\u54C1"} ${label}`;
  if (!("skus" in raw)) {
    if (opts.requireSkus) return `${prefix} \u7F3A\u5C11 SKU \u5217\u8868\uFF08\u6570\u636E\u635F\u574F\uFF1B\u5408\u6CD5\u96F6 SKU \u5E94\u4E3A\u7A7A\u6570\u7EC4\uFF09`;
    return null;
  }
  if (!Array.isArray(raw.skus)) {
    return `${prefix} \u7684 SKU \u5217\u8868\u4E0D\u662F\u6570\u7EC4\uFF08\u6570\u636E\u635F\u574F\uFF09`;
  }
  for (let i = 0; i < raw.skus.length; i++) {
    const sku = raw.skus[i];
    if (!isObject(sku)) return `${prefix} \u7684\u7B2C ${i + 1} \u4E2A SKU \u4E0D\u662F\u5BF9\u8C61\uFF08\u6570\u636E\u635F\u574F\uFF09`;
    if ("rows" in sku) {
      if (!Array.isArray(sku.rows)) {
        return `${prefix} \u7684\u7B2C ${i + 1} \u4E2A SKU \u4EF6\u6570\u6863\u4E0D\u662F\u6570\u7EC4\uFF08\u6570\u636E\u635F\u574F\uFF09`;
      }
      for (let j = 0; j < sku.rows.length; j++) {
        if (!isObject(sku.rows[j])) {
          return `${prefix} \u7684\u7B2C ${i + 1} \u4E2A SKU \u7B2C ${j + 1} \u4E2A\u4EF6\u6570\u6863\u4E0D\u662F\u5BF9\u8C61\uFF08\u6570\u636E\u635F\u574F\uFF09`;
        }
      }
    } else if (opts.requireRows) {
      return `${prefix} \u7684\u7B2C ${i + 1} \u4E2A SKU \u7F3A\u5C11\u4EF6\u6570\u6863\u6570\u7EC4\uFF08\u6570\u636E\u635F\u574F\uFF09`;
    }
  }
  return null;
}
function validateRawProducts(products, opts) {
  for (const raw of products) {
    const err = validateRawProductShape(raw, opts);
    if (err) return err;
  }
  return null;
}
function normalizeCurrentProduct(raw) {
  const src = isObject(raw) ? raw : {};
  const shapeError = validateRawProductShape(src, { requireSkus: false, requireRows: true });
  if (shapeError) throw new Error(shapeError);
  const base = emptyProduct();
  const str = (k) => typeof src[k] === "string" ? src[k] : "";
  let skus;
  if (Array.isArray(src.skus)) {
    skus = src.skus.map(normalizeSku);
  } else {
    skus = [];
  }
  let status = typeof src.status === "string" ? src.status.trim() : "";
  if (!status) status = deriveStatusFromSkus(src.skus) || "\u5728\u552E";
  return {
    id: typeof src.id === "string" && src.id ? src.id : base.id,
    name: str("name"),
    description: str("description"),
    status,
    images: normalizeImages(src.images),
    video: str("video"),
    priority: str("priority"),
    category: str("category"),
    brand: str("brand"),
    shelfLife: str("shelfLife"),
    form: str("form"),
    unit: str("unit"),
    audience: str("audience"),
    usage: str("usage"),
    symptom: str("symptom"),
    effect: str("effect"),
    ingredient: str("ingredient"),
    dosage: str("dosage"),
    skus,
    createdAt: typeof src.createdAt === "number" && Number.isFinite(src.createdAt) ? src.createdAt : base.createdAt,
    updatedAt: typeof src.updatedAt === "number" && Number.isFinite(src.updatedAt) ? src.updatedAt : base.updatedAt
  };
}
function normalizeLegacyProduct(raw) {
  const src = isObject(raw) ? raw : {};
  const shapeError = validateRawProductShape(src, {
    requireSkus: false,
    requireRows: false,
    labelPrefix: "\u65E7\u6570\u636E\u4EA7\u54C1"
  });
  if (shapeError) throw new Error(shapeError);
  const tags = readLegacyTags(src);
  const explicit = (k) => typeof src[k] === "string" ? src[k].trim() : "";
  const p = normalizeCurrentProduct({ ...src, status: "", skus: [] });
  const attrKeys = ["priority", "category", "brand", "form", "unit", "audience", "usage"];
  attrKeys.forEach((key) => {
    const explicitVal = explicit(key);
    p[key] = explicitVal || pickTag(tags, ENUMS[key] || []);
  });
  ["shelfLife", "symptom", "effect", "ingredient", "dosage"].forEach((k) => {
    p[k] = explicit(k);
  });
  const explicitStatus = explicit("status");
  p.status = explicitStatus || deriveStatusFromSkus(src.skus) || pickTag(tags, ENUMS.status || []) || "\u5728\u552E";
  if (Array.isArray(src.skus)) {
    p.skus = src.skus.map(normalizeSku);
  } else {
    const specs = pickSpecs(tags);
    if (specs.length) {
      p.skus = specs.map((spec) => ({ ...emptySku(), spec }));
    } else {
      const oldSpec = explicit("spec");
      const oldCode = explicit("code");
      const oldBarcode = explicit("barcode");
      if (oldSpec || oldCode || oldBarcode) {
        const s = emptySku();
        s.spec = oldSpec;
        s.code = oldCode;
        s.barcode = oldBarcode;
        p.skus = [s];
      } else {
        p.skus = [];
      }
    }
  }
  return normalizeCurrentProduct(p);
}

// src/storage/repository.ts
function cloneData(data) {
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (e) {
    return { schemaVersion: data.schemaVersion, products: [...data.products], viewMode: data.viewMode };
  }
}
var Repository = class {
  constructor(initial, writer) {
    this.writer = writer;
    this.queue = Promise.resolve();
    this._lastError = null;
    this.snapshot = cloneData(initial);
  }
  get data() {
    return this.snapshot;
  }
  get lastError() {
    return this._lastError;
  }
  /** 串行执行一次修改；返回 true 表示写盘成功并已更新快照。失败不会抛出。 */
  mutate(mutator) {
    const task = async () => {
      const draft = cloneData(this.snapshot);
      try {
        const result = mutator(draft) || draft;
        const next = normalizeCandidate(result);
        await this.writer(next);
        this.snapshot = next;
        this._lastError = null;
        return true;
      } catch (e) {
        this._lastError = e;
        return false;
      }
    };
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  // ---- 常用操作（均串行、幂等）----
  updateProduct(product) {
    return this.mutate((draft) => {
      const idx = draft.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) draft.products[idx] = product;
      else draft.products.unshift(product);
    });
  }
  deleteProduct(id) {
    return this.mutate((draft) => {
      draft.products = draft.products.filter((p) => p.id !== id);
    });
  }
  setViewMode(viewMode) {
    return this.mutate((draft) => {
      draft.viewMode = viewMode;
    });
  }
  replaceProducts(products) {
    return this.mutate((draft) => {
      draft.products = products;
    });
  }
  importProducts(incoming) {
    return this.mutate((draft) => {
      const map = new Map(draft.products.map((p) => [p.id, p]));
      incoming.forEach((p) => map.set(p.id, p));
      draft.products = Array.from(map.values());
    });
  }
};
function normalizeCandidate(result) {
  const schemaVersion = typeof result.schemaVersion === "number" ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || "masonry"
  };
}

// src/storage/migration.ts
var MAX_BACKUPS = 5;
var BACKUP_NAME_RE = /^data-v(\d+)-to-v(\d+)-(\d+)(?:-(\d+))?\.json$/;
function createDefaultData() {
  return { schemaVersion: SCHEMA_VERSION, products: [], viewMode: "masonry" };
}
function normalizeViewMode(v) {
  return typeof v === "string" && VIEW_MODES.includes(v) ? v : "masonry";
}
function isRecord(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function validateProducts(products) {
  for (const p of products) {
    if (!isRecord(p)) return "\u4EA7\u54C1\u6570\u636E\u4E0D\u662F\u5BF9\u8C61";
    if (typeof p.id !== "string" || !p.id) return "\u4EA7\u54C1\u7F3A\u5C11 id";
    if (typeof p.name !== "string") return "\u4EA7\u54C1\u540D\u79F0\u683C\u5F0F\u9519\u8BEF";
    if (typeof p.status !== "string") return "\u4EA7\u54C1\u72B6\u6001\u683C\u5F0F\u9519\u8BEF";
    if (!Array.isArray(p.skus)) return `\u4EA7\u54C1 ${p.name || p.id} \u7684 SKU \u5217\u8868\u683C\u5F0F\u9519\u8BEF`;
    for (const s of p.skus) {
      if (!isRecord(s)) return `\u4EA7\u54C1 ${p.name || p.id} \u7684 SKU \u683C\u5F0F\u9519\u8BEF`;
      if (!Array.isArray(s.rows)) return `\u4EA7\u54C1 ${p.name || p.id} \u7684\u4EF6\u6570\u6863\u683C\u5F0F\u9519\u8BEF`;
    }
  }
  return null;
}
function backupTime(name) {
  const m = BACKUP_NAME_RE.exec(name);
  if (!m) return { ts: -1, seq: 0 };
  return { ts: Number(m[3]), seq: Number(m[4] || 0) };
}
async function loadAndMigrate(io, dataPath, backupsDir, options = {}) {
  const now = options.now || (() => Date.now());
  let raw;
  try {
    if (!await io.exists(dataPath)) {
      return { status: "fresh", data: createDefaultData() };
    }
    raw = await io.read(dataPath);
  } catch (e) {
    return {
      status: "error",
      error: `\u8BFB\u53D6\u6570\u636E\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage(e)}`
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return {
      status: "error",
      error: `\u6570\u636E\u6587\u4EF6\u635F\u574F\uFF08JSON \u65E0\u6CD5\u89E3\u6790\uFF09\uFF1A${errorMessage(e)}`
    };
  }
  const checked = checkProductData(parsed);
  if (checked.status === "error") return checked;
  const { version, products: rawProducts, viewMode } = checked;
  if (version === SCHEMA_VERSION) {
    let products;
    try {
      products = rawProducts.map(normalizeCurrentProduct);
    } catch (e) {
      return { status: "error", error: `\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A${errorMessage(e)}` };
    }
    const invalid2 = validateProducts(products);
    if (invalid2) return { status: "error", error: `\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A${invalid2}` };
    return {
      status: "ok",
      data: { schemaVersion: SCHEMA_VERSION, products, viewMode }
    };
  }
  let candidateProducts;
  try {
    candidateProducts = rawProducts.map(
      (rawP) => version === 0 ? normalizeLegacyProduct(rawP) : normalizeCurrentProduct(rawP)
    );
  } catch (e) {
    return { status: "error", error: `\u8FC1\u79FB\u8F6C\u6362\u5931\u8D25\uFF1A${errorMessage(e)}` };
  }
  const candidate = {
    schemaVersion: SCHEMA_VERSION,
    products: candidateProducts,
    viewMode
  };
  const invalid = validateProducts(candidate.products);
  if (invalid) return { status: "error", error: `\u8FC1\u79FB\u7ED3\u679C\u6821\u9A8C\u5931\u8D25\uFF1A${invalid}` };
  let backupPath = "";
  try {
    if (!await io.exists(backupsDir)) await io.mkdir(backupsDir);
    const stamp = now();
    let seq = 0;
    let name = "";
    do {
      name = `data-v${version}-to-v${SCHEMA_VERSION}-${stamp}${seq ? "-" + seq : ""}.json`;
      seq++;
      backupPath = joinPath(backupsDir, name);
    } while (await io.exists(backupPath));
    await io.write(backupPath, raw);
    const back = await io.read(backupPath);
    if (back !== raw) throw new Error("\u5907\u4EFD\u56DE\u8BFB\u5185\u5BB9\u4E0E\u539F\u6587\u4EF6\u4E0D\u4E00\u81F4");
  } catch (e) {
    if (backupPath) {
      try {
        await io.remove(backupPath);
      } catch (e2) {
      }
    }
    return {
      status: "error",
      error: `\u5907\u4EFD\u5931\u8D25\uFF0C\u5DF2\u505C\u6B62\u8FC1\u79FB\u4E14\u672A\u4FEE\u6539\u539F\u6570\u636E\uFF1A${errorMessage(e)}`
    };
  }
  const nextText = JSON.stringify(candidate, null, 2);
  try {
    await io.write(dataPath, nextText);
    const writtenText = await io.read(dataPath);
    if (writtenText !== nextText) throw new Error("\u5199\u5165\u540E\u56DE\u8BFB\u5185\u5BB9\u4E0D\u4E00\u81F4");
    const verified = JSON.parse(writtenText);
    if (!isRecord(verified) || verified.schemaVersion !== SCHEMA_VERSION) {
      throw new Error("\u5199\u5165\u540E\u7248\u672C\u53F7\u6821\u9A8C\u5931\u8D25");
    }
  } catch (e) {
    let rollbackMsg = "";
    try {
      await io.write(dataPath, raw);
      const restored = await io.read(dataPath);
      if (restored !== raw) rollbackMsg = "\uFF08\u56DE\u6EDA\u540E\u5185\u5BB9\u6821\u9A8C\u4E0D\u4E00\u81F4\uFF09";
    } catch (re) {
      rollbackMsg = `\uFF08\u56DE\u6EDA\u5931\u8D25\uFF1A${errorMessage(re)}\uFF09`;
    }
    return {
      status: "error",
      error: `\u5199\u5165\u65B0\u7248\u672C\u5931\u8D25\uFF0C\u5DF2\u5C1D\u8BD5\u6062\u590D\u539F\u6570\u636E${rollbackMsg}\uFF1A${errorMessage(e)}`,
      backupPath
    };
  }
  let removedBackups = [];
  try {
    const names = (await io.listFiles(backupsDir)).filter((n) => BACKUP_NAME_RE.test(n));
    names.sort((a, b) => {
      const ta = backupTime(a);
      const tb = backupTime(b);
      return ta.ts - tb.ts || ta.seq - tb.seq || a.localeCompare(b);
    });
    const keep = new Set(names.slice(-MAX_BACKUPS));
    const toRemove = names.filter((n) => !keep.has(n));
    removedBackups = [];
    for (const n of toRemove) {
      try {
        await io.remove(joinPath(backupsDir, n));
        removedBackups.push(n);
      } catch (e) {
      }
    }
  } catch (e) {
  }
  return { status: "migrated", data: candidate, backupPath, removedBackups };
}
function joinPath(dir, name) {
  return dir.replace(/\/+$/, "") + "/" + name.replace(/^\/+/, "");
}
function errorMessage(e) {
  return e instanceof Error ? e.message : String(e);
}
function checkProductData(parsed) {
  if (!isRecord(parsed) || !Array.isArray(parsed.products)) {
    return { status: "error", error: "\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A\u7F3A\u5C11 products \u6570\u7EC4" };
  }
  let version;
  if (parsed.schemaVersion === void 0) {
    version = 0;
  } else if (typeof parsed.schemaVersion === "number" && Number.isInteger(parsed.schemaVersion) && parsed.schemaVersion >= 0) {
    version = parsed.schemaVersion;
  } else {
    return { status: "error", error: "\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1AschemaVersion \u975E\u6CD5" };
  }
  if (version > SCHEMA_VERSION) {
    return {
      status: "error",
      error: `\u6570\u636E\u7248\u672C ${version} \u9AD8\u4E8E\u5F53\u524D\u63D2\u4EF6\u652F\u6301\u7684\u7248\u672C ${SCHEMA_VERSION}\uFF0C\u5DF2\u505C\u6B62\u52A0\u8F7D\u5E76\u62D2\u7EDD\u8986\u76D6`
    };
  }
  const rawProducts = parsed.products;
  const rawShapeError = validateRawProducts(rawProducts, {
    requireSkus: version === SCHEMA_VERSION,
    requireRows: version === SCHEMA_VERSION
  });
  if (rawShapeError) {
    return { status: "error", error: `\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A${rawShapeError}` };
  }
  return { status: "valid", version, products: rawProducts, viewMode: normalizeViewMode(parsed.viewMode) };
}

// src/ui/library.ts
var import_obsidian4 = require("obsidian");

// src/domain/filter.ts
var ATTRIBUTE_FILTER_KEYS = ["status", "priority", "category", "brand", "form", "audience"];
function emptyFilter() {
  return { status: "", priority: "", category: "", brand: "", form: "", audience: "", skuQuery: "" };
}
function compareKey(v) {
  if (typeof v !== "string") return "";
  return v.trim().toLowerCase();
}
function isFilterActive(f) {
  return ATTRIBUTE_FILTER_KEYS.some((k) => compareKey(f[k]) !== "") || compareKey(f.skuQuery) !== "";
}
function collectFilterOptions(products, key, fallback = []) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  const add = (raw) => {
    if (typeof raw !== "string") return;
    const display = raw.trim();
    if (!display) return;
    const k = compareKey(display);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(display);
  };
  products.forEach((p) => add(p[key]));
  fallback.forEach((v) => add(v));
  return out;
}
function productMatchesAttributes(product, filter) {
  for (const key of ATTRIBUTE_FILTER_KEYS) {
    const wanted = compareKey(filter[key]);
    if (!wanted) continue;
    const actual = compareKey(product[key]);
    if (actual !== wanted) return false;
  }
  if (filter.skuQuery) {
    const q = compareKey(filter.skuQuery);
    if (!q) return true;
    const hay = product.skus.map((s) => [s.code, s.barcode, s.spec].join(" ")).join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}
function productMatchesText(product, query) {
  const q = compareKey(query);
  if (!q) return true;
  const skuText = product.skus.map((s) => [s.code, s.barcode, s.spec].join(" ")).join(" ");
  const hay = [product.name, product.description, product.brand, product.category, skuText].join(" ").toLowerCase();
  return hay.includes(q);
}
function filterProducts(products, filter, query = "") {
  return products.filter((p) => productMatchesText(p, query) && productMatchesAttributes(p, filter));
}

// src/domain/pricing.ts
function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (v == null || v === "") return 0;
  const n = Number.parseFloat(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}
function roundDown0(x) {
  return x >= 0 ? Math.floor(x) : Math.ceil(x);
}
function fmt(v, digits) {
  if (v == null || typeof v === "number" && !Number.isFinite(v)) return "";
  if (typeof v !== "number") return String(v);
  const d = typeof digits === "number" ? digits : 2;
  return Number(v.toFixed(d)).toString();
}
function overrideObj(v) {
  return v && typeof v === "object" ? v : {};
}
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
  const ov = overrideObj(row.overrides);
  const ovAF = overrideObj(ov.AF);
  const ovAG = overrideObj(ov.AG);
  const ovAL = overrideObj(ov.AL);
  const AF = ovAF.mode === "div" ? AD / (num(ovAF.divisor) || 0.8) : AD - AC;
  const AH = AD * 0.25;
  const promoBase = typeof ovAG.promoRefValue === "number" ? ovAG.promoRefValue : AD;
  const promoRate = typeof ovAG.promoRate === "number" ? ovAG.promoRate : 0.25;
  const AG = AD - AC - AD * 0.1 - promoBase * promoRate;
  const AK = roundDown0(AB * 0.88);
  const AL = ovAL.mode === "akMinusAd" ? AK - AD : AB - AK;
  const AM = AL - AD;
  return { T, U, V, W, X, Y, Z, AA, AB, AC, AD, AE, AF, AG, AH, AK, AL, AM };
}

// src/export/csv.ts
var CSV_HEADERS = [
  "\u4EA7\u54C1",
  "\u72B6\u6001",
  "\u4F18\u5148\u7EA7",
  "\u54C1\u7C7B",
  "\u54C1\u724C",
  "\u89C4\u683C",
  "\u7F16\u7801",
  "\u6761\u5F62\u7801",
  "\u6709\u6548\u671F(\u5929)",
  "\u5242\u578B",
  "\u8BA1\u91CF\u5355\u4F4D",
  "\u4EBA\u7FA4",
  "\u670D\u7528\u65B9\u5F0F",
  "\u9002\u7528\u75C7\u72B6",
  "\u529F\u6548",
  "\u6210\u5206(\u4E2D\u6587)",
  "\u7528\u6CD5\u7528\u91CF",
  "\u4EF6\u6570",
  "\u7EA2\u7EBF\u4EF7",
  "\u7EA2\u7EBF\u5747\u4EF7",
  "\u4F9B\u8D27\u4EF7",
  "\u8FD0\u7A0E\u8D39",
  "\u5E73\u53F0\u6263\u70B9",
  "\u4F18\u60E0\u5238",
  "\u5355\u54C1\u7ACB\u51CF\u6298\u6263",
  "\u5355\u54C1\u5B9D\u6807\u4EF7",
  "\u6210\u672C",
  "\u5929\u732B\u552E\u4EF7",
  "\u5929\u732B\u5747\u4EF7",
  "\u5229\u6DA6",
  "\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39",
  "\u63A8\u5E7F\u6210\u672C",
  "\u6298\u540E\u4EF7",
  "\u6298\u8BA9\u989D",
  "\u6700\u7EC8\u5DEE\u989D",
  "\u63CF\u8FF0",
  "\u516D\u9762\u56FE",
  "\u89C6\u9891"
];
function csvCell(v) {
  const s = v == null ? "" : String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}
function facesText(p) {
  return FACES.map((f) => (p.images[f.key] || []).join(" | ")).filter(Boolean).join(" | ");
}
function buildExportCsv(products) {
  const lines = [CSV_HEADERS.map(csvCell).join(",")];
  products.forEach((p) => {
    const productHead = [
      p.name,
      p.status,
      p.priority,
      p.category,
      p.brand
    ];
    const productTail = [
      p.shelfLife,
      p.form,
      p.unit,
      p.audience,
      p.usage,
      p.symptom,
      p.effect,
      p.ingredient,
      p.dosage
    ];
    const docCols = [p.description, facesText(p), p.video];
    if (!p.skus.length) {
      const cells = [
        ...productHead,
        "",
        "",
        "",
        ...productTail,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        ...docCols
      ];
      lines.push(cells.map(csvCell).join(","));
      return;
    }
    p.skus.forEach((sku) => {
      const rows = sku.rows.length ? sku.rows : [null];
      rows.forEach((row) => {
        if (!row) {
          const cells2 = [
            ...productHead,
            sku.spec,
            sku.code,
            sku.barcode,
            ...productTail,
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            ...docCols
          ];
          lines.push(cells2.map(csvCell).join(","));
          return;
        }
        const c = calcRow(row, sku);
        const cells = [
          ...productHead,
          sku.spec,
          sku.code,
          sku.barcode,
          ...productTail,
          row.qty,
          c.T,
          fmt(c.U),
          c.V,
          c.W,
          c.X,
          c.Z,
          c.AA,
          fmt(c.AB),
          fmt(c.AC),
          c.AD,
          fmt(c.AE),
          fmt(c.AF),
          fmt(c.AG),
          fmt(c.AH),
          c.AK,
          fmt(c.AL),
          fmt(c.AM),
          ...docCols
        ];
        lines.push(cells.map(csvCell).join(","));
      });
    });
  });
  return "\uFEFF" + lines.join("\r\n");
}

// src/ui/detail.ts
var import_obsidian2 = require("obsidian");

// src/ui/media.ts
var import_obsidian = require("obsidian");
function resolveSrc(app, src) {
  if (!src || typeof src !== "string") return "";
  const s = src.trim();
  if (!s) return "";
  if (/^(https?:\/\/|data:|blob:|file:\/\/|app:\/\/)/i.test(s)) return s;
  try {
    const file = app.vault.getAbstractFileByPath((0, import_obsidian.normalizePath)(s));
    if (file instanceof import_obsidian.TFile) return app.vault.adapter.getResourcePath(file.path);
  } catch (e) {
  }
  return s;
}
function sanitizeFileName(name) {
  const base = String(name || "file").replace(/[\\/:*?"<>|#^\[\]]/g, "_").replace(/\s+/g, " ").trim();
  return base || "file";
}
function getUploadFolder(app) {
  let cfg = "";
  try {
    const vault = app.vault;
    cfg = vault.getConfig ? String(vault.getConfig("attachmentFolderPath") || "") : "";
  } catch (e) {
  }
  cfg = cfg.trim();
  if (!cfg || cfg === "." || cfg === "./" || cfg === "/") return "attachments";
  cfg = cfg.replace(/^\.?\//, "").replace(/^\/+|\/+$/g, "");
  return cfg || "attachments";
}
async function ensureVaultFolder(app, folder) {
  const path = (0, import_obsidian.normalizePath)(folder);
  if (app.vault.getAbstractFileByPath(path)) return path;
  try {
    const exists = await app.vault.adapter.exists(path);
    if (!exists) await app.vault.createFolder(path);
  } catch (e) {
    const ok = app.vault.getAbstractFileByPath(path) || await app.vault.adapter.exists(path).catch(() => false);
    if (!ok) throw e;
  }
  return path;
}
async function saveLocalFileToVault(app, file, folder) {
  const dir = await ensureVaultFolder(app, folder || getUploadFolder(app));
  const original = sanitizeFileName(file.name || "file");
  const dot = original.lastIndexOf(".");
  const rawBase = (dot > 0 ? original.slice(0, dot) : original).slice(0, 80) || "file";
  const ext = dot > 0 ? original.slice(dot).toLowerCase() : "";
  let path = (0, import_obsidian.normalizePath)(`${dir}/${rawBase}${ext}`);
  let attempt = 0;
  while (app.vault.getAbstractFileByPath(path) || await app.vault.adapter.exists(path).catch(() => false)) {
    const suffix = uid().slice(-5);
    path = (0, import_obsidian.normalizePath)(`${dir}/${rawBase}-${suffix}${ext}`);
    if (++attempt > 20) throw new Error("\u65E0\u6CD5\u751F\u6210\u552F\u4E00\u6587\u4EF6\u540D");
  }
  const data = await file.arrayBuffer();
  await app.vault.createBinary(path, data);
  return path;
}
function createVaultAttachmentFs(app) {
  return {
    saveFile: async (file, folder) => saveLocalFileToVault(app, file, folder),
    removeFile: async (path) => {
      const normalized = (0, import_obsidian.normalizePath)(path);
      const file = app.vault.getAbstractFileByPath(normalized);
      if (file) {
        await app.vault.delete(file);
      } else if (await app.vault.adapter.exists(normalized)) {
        await app.vault.adapter.remove(normalized);
      } else {
        throw new Error("\u9644\u4EF6\u4E0D\u5B58\u5728\uFF1A" + normalized);
      }
    }
  };
}
function isSupportedImageFile(file) {
  var _a;
  const ext = ((_a = (file.name || "").split(".").pop()) == null ? void 0 : _a.toLowerCase()) || "";
  return IMAGE_EXT.includes(ext) || /^image\//i.test(file.type || "");
}
function isSupportedVideoFile(file) {
  var _a;
  const ext = ((_a = (file.name || "").split(".").pop()) == null ? void 0 : _a.toLowerCase()) || "";
  return VIDEO_EXT.includes(ext) || /^video\//i.test(file.type || "");
}
var MediaPickerModal = class extends import_obsidian.FuzzySuggestModal {
  constructor(app, extensions, onPick) {
    super(app);
    this.extensions = extensions.map((e) => e.toLowerCase());
    this.onPick = onPick;
    this.setPlaceholder("\u9009\u62E9\u5F53\u524D\u4ED3\u5E93\u4E2D\u7684\u5A92\u4F53\u6587\u4EF6\u2026");
  }
  getItems() {
    return this.app.vault.getFiles().filter((f) => this.extensions.includes(f.extension.toLowerCase())).sort((a, b) => a.path.localeCompare(b.path));
  }
  getItemText(file) {
    return file.path;
  }
  onChooseItem(file) {
    this.onPick(file.path);
  }
};

// src/ui/detail.ts
var ProductDetailModal = class extends import_obsidian2.Modal {
  constructor(app, product, onEdit) {
    super(app);
    this.product = normalizeCurrentProduct(product);
    this.onEdit = onEdit;
  }
  onOpen() {
    const { contentEl } = this;
    const p = this.product;
    this.titleEl.setText(p.name || "\u672A\u547D\u540D\u4EA7\u54C1");
    contentEl.addClass("pl-detail");
    const top = contentEl.createEl("div", { cls: "pl-detail-actions" });
    const editBtn = top.createEl("button", { cls: "pl-btn pl-btn-primary", text: "\u270E \u7F16\u8F91\u6B64\u4EA7\u54C1" });
    editBtn.addEventListener("click", () => {
      this.close();
      if (this.onEdit) this.onEdit(normalizeCurrentProduct(p));
    });
    this.section("\u6982\u89C8", (body) => {
      const meta = body.createEl("div", { cls: "pl-detail-meta" });
      [p.status].concat([p.priority, p.category, p.brand, p.form, p.unit, p.audience, p.usage]).filter(Boolean).forEach((v, i) => {
        meta.createEl("span", {
          cls: "pl-meta-chip" + (i === 0 ? " is-status" : ""),
          text: v
        });
      });
    });
    this.section("\u529F\u6548\u4F7F\u7528\u8BF4\u660E", (body) => {
      const box = body.createEl("div", { cls: "pl-detail-text" });
      box.setText(p.description || "\uFF08\u672A\u586B\u5199\uFF09");
    });
    this.section("\u4EA7\u54C1\u5C5E\u6027", (body) => {
      const rows = [
        ["\u72B6\u6001", p.status],
        ["\u4F18\u5148\u7EA7", p.priority],
        ["\u54C1\u7C7B", p.category],
        ["\u54C1\u724C", p.brand],
        ["\u6709\u6548\u671F(\u5929)", p.shelfLife],
        ["\u5242\u578B", p.form],
        ["\u8BA1\u91CF\u5355\u4F4D", p.unit],
        ["\u4EBA\u7FA4", p.audience],
        ["\u670D\u7528\u65B9\u5F0F", p.usage],
        ["\u9002\u7528\u75C7\u72B6", p.symptom],
        ["\u529F\u6548", p.effect],
        ["\u6210\u5206(\u4E2D\u6587)", p.ingredient],
        ["\u7528\u6CD5\u7528\u91CF", p.dosage]
      ].filter((r) => r[1]);
      if (!rows.length) {
        body.createEl("div", { cls: "pl-detail-label", text: "\uFF08\u672A\u586B\u5199\u4EA7\u54C1\u5C5E\u6027\uFF09" });
        return;
      }
      const table = body.createEl("table", { cls: "pl-detail-table" });
      rows.forEach(([k, v]) => {
        const tr = table.createEl("tr");
        tr.createEl("td", { cls: "pl-detail-key", text: k });
        tr.createEl("td", { cls: "pl-detail-val", text: String(v) });
      });
    });
    this.section("\u56FE\u7247\u4E0E\u89C6\u9891", (body) => {
      const faceItems = [];
      FACES.forEach((f) => {
        const arr = p.images[f.key] || [];
        arr.forEach((src, i) => {
          faceItems.push({
            label: arr.length > 1 ? `${f.label} ${i + 1}/${arr.length}` : f.label,
            src
          });
        });
      });
      if (faceItems.length) {
        const grid = body.createEl("div", { cls: "pl-face-grid" });
        faceItems.forEach((it) => {
          const cell = grid.createEl("div", { cls: "pl-face-cell" });
          cell.createEl("div", { cls: "pl-face-title", text: it.label });
          const preview = cell.createEl("div", { cls: "pl-face-preview" });
          const img = preview.createEl("img");
          img.src = resolveSrc(this.app, it.src);
        });
      } else {
        body.createEl("span", { cls: "pl-ph", text: "\u6682\u65E0\u56FE\u7247" });
      }
      if (p.video) {
        const video = body.createEl("video", {
          cls: "pl-detail-video",
          attr: { controls: "controls", playsinline: "playsinline" }
        });
        video.src = resolveSrc(this.app, p.video);
      }
    });
    this.section("\u4EF7\u683C\u6C47\u603B", (body) => {
      const prices = [];
      const profits = [];
      p.skus.forEach(
        (s) => s.rows.forEach((r) => {
          const c = calcRow(r, s);
          if (c.AD > 0) prices.push(c.AD);
          profits.push(c.AF);
        })
      );
      const box = body.createEl("div", { cls: "pl-price" });
      const main = box.createEl("div", { cls: "pl-price-main" });
      if (prices.length) {
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        main.createEl("span", {
          cls: "pl-price-value",
          text: prices.length > 1 ? "\xA5" + fmt(min) + " \u8D77" : "\xA5" + fmt(min)
        });
        if (max > min) main.createEl("span", { cls: "pl-price-range", text: "\u2014 \xA5" + fmt(max) });
      } else {
        main.createEl("span", { cls: "pl-price-empty", text: "\u6682\u65E0\u552E\u4EF7" });
      }
      const sub = box.createEl("div", { cls: "pl-price-sub" });
      if (profits.length) {
        const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
        sub.createEl("span", {
          cls: "pl-profit " + (avg >= 0 ? "pl-profit-pos" : "pl-profit-neg"),
          text: "\u5E73\u5747\u5229\u6DA6 " + (avg >= 0 ? "+" : "") + fmt(avg)
        });
      }
      const rowCount = p.skus.reduce((n, s) => n + s.rows.length, 0);
      sub.createEl("span", { cls: "pl-price-count", text: p.skus.length + " SKU \xB7 " + rowCount + " \u6863" });
    });
    this.section("SKU \u660E\u7EC6\uFF08" + p.skus.length + "\uFF09", (body) => {
      if (!p.skus.length) {
        body.createEl("span", { cls: "pl-ph", text: "\u6682\u65E0 SKU" });
        return;
      }
      p.skus.forEach((s, si) => {
        const sku = body.createEl("div", { cls: "pl-detail-sku" });
        const head = sku.createEl("div", { cls: "pl-sku-head" });
        head.createEl("span", {
          cls: "pl-sku-title",
          text: `SKU ${si + 1}${s.spec ? " \xB7 " + s.spec : ""}${s.code ? " \xB7 " + s.code : ""}`
        });
        const info = sku.createEl("div", { cls: "pl-detail-sku-info" });
        [
          ["\u89C4\u683C", s.spec],
          ["\u7F16\u7801", s.code],
          ["\u6761\u5F62\u7801", s.barcode],
          ["\u4F9B\u8D27\u4EF7", s.supplyPrice != null ? fmt(s.supplyPrice) : ""]
        ].filter((r) => r[1]).forEach(([k, v]) => {
          info.createEl("span", { cls: "pl-meta-chip", text: `${k}: ${v}` });
        });
        const table = sku.createEl("table", { cls: "pl-detail-table pl-detail-price-table" });
        const thead = table.createEl("thead");
        const htr = thead.createEl("tr");
        [
          "\u4EF6\u6570",
          "\u7EA2\u7EBF\u4EF7",
          "\u4F18\u60E0\u5238",
          "\u6298\u6263",
          "\u5929\u732B\u552E\u4EF7",
          "\u7EA2\u7EBF\u5747\u4EF7",
          "\u5355\u54C1\u5B9D\u6807\u4EF7",
          "\u6210\u672C",
          "\u5929\u732B\u5747\u4EF7",
          "\u5229\u6DA6",
          "\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39",
          "\u63A8\u5E7F\u6210\u672C",
          "\u6298\u540E\u4EF7",
          "\u6298\u8BA9\u989D",
          "\u6700\u7EC8\u5DEE\u989D"
        ].forEach((h) => htr.createEl("th", { text: h }));
        const tbody = table.createEl("tbody");
        s.rows.forEach((r) => {
          const c = calcRow(r, s);
          const tr = tbody.createEl("tr");
          [
            c.Y,
            c.T,
            c.Z,
            c.AA,
            c.AD,
            fmt(c.U),
            fmt(c.AB),
            fmt(c.AC),
            fmt(c.AE),
            fmt(c.AF),
            fmt(c.AG),
            fmt(c.AH),
            c.AK,
            fmt(c.AL),
            fmt(c.AM)
          ].forEach((v) => tr.createEl("td", { text: String(v) }));
        });
      });
    });
  }
  section(title, build) {
    const sec = this.contentEl.createEl("div", { cls: "pl-section" });
    sec.createEl("div", { cls: "pl-section-title", text: title });
    const body = sec.createEl("div", { cls: "pl-section-body" });
    build(body);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/ui/editor.ts
var import_obsidian3 = require("obsidian");

// src/storage/attachments.ts
var AttachmentSession = class {
  constructor(fs, folder = "attachments") {
    this.fs = fs;
    this.folder = folder;
    this.created = /* @__PURE__ */ new Set();
    this.tasks = /* @__PURE__ */ new Set();
    this.closed = false;
    this.committed = false;
  }
  get isClosed() {
    return this.closed;
  }
  get isCommitted() {
    return this.committed;
  }
  /** 本次会话创建过的附件路径（副本） */
  get createdPaths() {
    return Array.from(this.created);
  }
  isOwned(path) {
    const folder = this.folder.replace(/\/+$/, "") + "/";
    return path.startsWith(folder);
  }
  /**
   * 上传一个文件。若会话已关闭或在上传期间被关闭，返回 null；
   * 文件若已写入，会被记录到 created 以便取消时清理。
   */
  upload(file) {
    if (this.closed) return Promise.resolve(null);
    const task = (async () => {
      const path = await this.fs.saveFile(file, this.folder);
      this.created.add(path);
      if (this.closed && !this.committed) return null;
      return path;
    })();
    this.tasks.add(task);
    const clear = () => {
      this.tasks.delete(task);
    };
    task.then(clear, clear);
    return task;
  }
  /** 等待所有在途上传结束（成功或失败） */
  async idle() {
    while (this.tasks.size) {
      await Promise.allSettled(Array.from(this.tasks));
    }
  }
  /** 保存成功：保留所有已上传文件并关闭会话 */
  commit() {
    this.committed = true;
    this.closed = true;
  }
  /**
   * 取消编辑：停止接收新任务 -> 等待在途上传 -> 清理本次创建且未被采用的文件。
   * @param externalRefs 外部仍引用的路径（例如已保存产品使用的附件），这些文件不会被删除
   */
  async cancel(externalRefs = []) {
    this.closed = true;
    if (this.committed) {
      return { removed: [], kept: Array.from(this.created), ambiguous: [], failed: [] };
    }
    await this.idle();
    const external = new Set(externalRefs);
    const report = { removed: [], kept: [], ambiguous: [], failed: [] };
    for (const path of this.created) {
      if (external.has(path)) {
        report.kept.push(path);
        continue;
      }
      if (!this.isOwned(path)) {
        report.kept.push(path);
        report.ambiguous.push(path);
        continue;
      }
      try {
        await this.fs.removeFile(path);
        report.removed.push(path);
      } catch (e) {
        report.failed.push({ path, error: e instanceof Error ? e.message : String(e) });
        report.kept.push(path);
      }
    }
    this.created.clear();
    return report;
  }
};

// src/ui/editor.ts
function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}
var ProductEditorModal = class extends import_obsidian3.Modal {
  constructor(app, product, options) {
    super(app);
    this.uploadErrors = [];
    this.saving = false;
    this.saved = false;
    this.cancelling = false;
    /** 用户已通过取消按钮 / Esc / 关闭按钮关闭窗口 */
    this.closedByUser = false;
    this.cancelBtn = null;
    this.nameInput = null;
    this.skuWrap = null;
    this.isNew = !product;
    this.draft = product ? deepClone(normalizeCurrentProduct(product)) : emptyProduct();
    FACES.forEach((f) => {
      this.draft.images[f.key] = normalizeFaceImages(this.draft.images[f.key]);
    });
    this.onSave = options.onSave;
    this.getExternalRefs = options.getExternalRefs || (() => []);
    this.session = new AttachmentSession(createVaultAttachmentFs(app), getUploadFolder(app));
  }
  onOpen() {
    const { contentEl } = this;
    this.titleEl.setText(this.isNew ? "\u65B0\u589E\u4EA7\u54C1" : "\u7F16\u8F91\u4EA7\u54C1");
    contentEl.addClass("pl-editor");
    this.section("\u57FA\u7840\u4FE1\u606F", (body) => {
      this.makeField(body, "\u4EA7\u54C1\u540D\u79F0", (f) => {
        const input = f.createEl("input", { type: "text", attr: { placeholder: "\u4F8B\u5982\uFF1A\u9189\u89E3\u6E05" } });
        input.value = this.draft.name;
        input.addEventListener("input", () => this.draft.name = input.value);
        this.nameInput = input;
      });
      this.makeField(body, "\u529F\u6548\u4F7F\u7528\u8BF4\u660E", (f) => {
        const ta = f.createEl("textarea", {
          cls: "pl-textarea",
          attr: { placeholder: "\u586B\u5199\u529F\u6548\u3001\u6210\u5206\u3001\u7528\u6CD5\u7528\u91CF\u7B49\u4F7F\u7528\u8BF4\u660E\u2026", rows: "3" }
        });
        ta.value = this.draft.description;
        ta.addEventListener("input", () => this.draft.description = ta.value);
      });
    });
    this.section("\u4EA7\u54C1\u5C5E\u6027\uFF08\u8868\u683C\u5B57\u6BB5\uFF09", (body) => {
      const grid = body.createEl("div", { cls: "pl-form-grid" });
      PRODUCT_TEXT_FIELDS.forEach((meta) => {
        this.gridField(grid, meta, this.draft[meta.key], (v) => {
          this.draft[meta.key] = v;
        });
      });
    });
    this.section("\u56FE\u7247\u4E0E\u89C6\u9891", (body) => {
      this.makeField(body, "\u516D\u9762\u56FE\uFF08\u6BCF\u9762\u53EF\u4E0A\u4F20\u591A\u5F20\uFF09", (f) => {
        const grid = f.createEl("div", { cls: "pl-face-grid" });
        FACES.forEach((face) => {
          if (!Array.isArray(this.draft.images[face.key])) {
            this.draft.images[face.key] = normalizeFaceImages(this.draft.images[face.key]);
          }
          const cell = grid.createEl("div", { cls: "pl-face-cell" });
          const title = cell.createEl("div", { cls: "pl-face-title" });
          const thumbs = cell.createEl("div", { cls: "pl-face-thumbs" });
          const renderList = () => {
            const arr = this.draft.images[face.key];
            title.setText(arr.length ? `${face.label}\uFF08${arr.length}\uFF09` : face.label);
            thumbs.empty();
            if (!arr.length) {
              thumbs.createEl("div", { cls: "pl-face-empty", text: "\u65E0\u56FE\u7247" });
              return;
            }
            arr.forEach((src, idx) => {
              const thumb = thumbs.createEl("div", { cls: "pl-face-thumb" });
              const img = thumb.createEl("img", { attr: { alt: face.label } });
              img.src = resolveSrc(this.app, src);
              const rm = thumb.createEl("button", {
                cls: "pl-thumb-del",
                text: "\xD7",
                attr: { title: "\u79FB\u9664\u8FD9\u5F20\u56FE", "aria-label": "\u79FB\u9664\u8FD9\u5F20\u56FE" }
              });
              rm.addEventListener("click", () => {
                this.draft.images[face.key].splice(idx, 1);
                renderList();
              });
            });
          };
          const actions2 = cell.createEl("div", { cls: "pl-face-actions" });
          const localBtn = actions2.createEl("button", { cls: "pl-face-pick", text: "\u672C\u5730\u4E0A\u4F20\u591A\u5F20" });
          const fileInput = actions2.createEl("input", {
            type: "file",
            cls: "pl-file-input",
            attr: { accept: "image/*", multiple: "multiple" }
          });
          localBtn.addEventListener("click", () => fileInput.click());
          fileInput.addEventListener("change", () => {
            const files = Array.from(fileInput.files || []);
            fileInput.value = "";
            if (!files.length) return;
            const valid = files.filter((file) => isSupportedImageFile(file));
            if (valid.length < files.length) {
              new import_obsidian3.Notice("\u5DF2\u8DF3\u8FC7\u975E\u56FE\u7247\u6587\u4EF6\uFF08\u652F\u6301 " + IMAGE_EXT.join(" / ") + "\uFF09");
            }
            if (!valid.length) return;
            void this.uploadLocalFiles(valid, localBtn, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
            });
          });
          const pick = actions2.createEl("button", { cls: "pl-face-pick", text: "\u9009\u62E9\u4ED3\u5E93\u56FE\u7247" });
          pick.addEventListener("click", () => {
            new MediaPickerModal(this.app, IMAGE_EXT, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
            }).open();
          });
          const addRow = cell.createEl("div", { cls: "pl-face-add-row" });
          const input = addRow.createEl("input", {
            type: "text",
            attr: { placeholder: "\u7C98\u8D34\u56FE\u7247\u8DEF\u5F84 / \u94FE\u63A5\u540E\u6DFB\u52A0" }
          });
          const addBtn = addRow.createEl("button", { cls: "pl-face-pick", text: "\u6DFB\u52A0" });
          const commitInput = () => {
            const val = input.value.trim();
            if (!val) return;
            if (!this.draft.images[face.key].includes(val)) this.draft.images[face.key].push(val);
            input.value = "";
            renderList();
          };
          addBtn.addEventListener("click", commitInput);
          input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitInput();
            }
          });
          renderList();
        });
      });
      this.makeField(body, "\u4EA7\u54C1\u89C6\u9891", (f) => {
        const wrap = f.createEl("div", { cls: "pl-video-field" });
        const videoBox = wrap.createEl("div", { cls: "pl-video-preview" });
        const video = videoBox.createEl("video", {
          attr: { controls: "controls", playsinline: "playsinline" }
        });
        const ph = videoBox.createEl("span", { cls: "pl-ph", text: "\u65E0\u89C6\u9891" });
        const update = () => {
          const src = resolveSrc(this.app, this.draft.video);
          if (src) {
            video.src = src;
            video.style.display = "";
            ph.style.display = "none";
          } else {
            video.removeAttribute("src");
            video.style.display = "none";
            ph.style.display = "";
          }
        };
        const row = wrap.createEl("div", { cls: "pl-media-input-row" });
        const input = row.createEl("input", {
          type: "text",
          attr: { placeholder: "\u4ED3\u5E93\u8DEF\u5F84\u6216\u89C6\u9891\u94FE\u63A5" }
        });
        input.value = this.draft.video;
        input.addEventListener("input", () => {
          this.draft.video = input.value;
          update();
        });
        const pick = row.createEl("button", { cls: "pl-face-pick", text: "\u9009\u62E9\u89C6\u9891" });
        pick.addEventListener("click", () => {
          new MediaPickerModal(this.app, VIDEO_EXT, (path) => {
            this.draft.video = path;
            input.value = path;
            update();
          }).open();
        });
        const localBtn = row.createEl("button", { cls: "pl-face-pick", text: "\u672C\u5730\u4E0A\u4F20" });
        const fileInput = row.createEl("input", {
          type: "file",
          cls: "pl-file-input",
          attr: { accept: "video/*" }
        });
        localBtn.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", () => {
          const file = fileInput.files && fileInput.files[0];
          fileInput.value = "";
          if (!file) return;
          if (!isSupportedVideoFile(file)) {
            new import_obsidian3.Notice("\u8BF7\u9009\u62E9\u89C6\u9891\u6587\u4EF6\uFF08" + VIDEO_EXT.join(" / ") + "\uFF09");
            return;
          }
          void this.uploadLocalFiles([file], localBtn, (path) => {
            this.draft.video = path;
            input.value = path;
            update();
          });
        });
        update();
      });
    });
    this.section("SKU \u4E0E\u4EF7\u683C\u6863\uFF08\u652F\u6301\u96F6 SKU\u3001\u591A\u89C4\u683C \xD7 \u591A\u4EF6\u6570\uFF09", (body) => {
      body.createEl("div", {
        cls: "pl-hint",
        text: "SKU \u4EE5\u300C\u7DE8\u78BC\u300D\u533A\u5206\uFF1B\u6BCF\u4E2A SKU \u53EF\u6DFB\u52A0\u591A\u4E2A\u4EF6\u6570\u6863\uFF0C\u4EA7\u54C1\u5141\u8BB8\u6CA1\u6709 SKU\u3002\u4EF7\u683C\u5217\u81EA\u52A8\u8BA1\u7B97\uFF1A\u7EA2\u7EBF\u5747\u4EF7\uFF1D\u7EA2\u7EBF\u4EF7\xF7\u4EF6\u6570\uFF0C\u5355\u54C1\u5B9D\u6807\u4EF7\uFF1D(\u5929\u732B\u552E\u4EF7\uFF0B\u4F18\u60E0\u5238)\xF7\u6298\u6263\uFF0C\u6210\u672C\uFF1D\u4F9B\u8D27\u4EF7\xD7\u4EF6\u6570\uFF0B\u8FD0\u7A0E\u8D39\uFF0B\u5929\u732B\u552E\u4EF7\xD7\u5E73\u53F0\u6263\u70B9\uFF0C\u5929\u732B\u5747\u4EF7\uFF1D\u5929\u732B\u552E\u4EF7\xF7\u4EF6\u6570\uFF0C\u5229\u6DA6\uFF1D\u5929\u732B\u552E\u4EF7\u2212\u6210\u672C\uFF0C\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39\uFF1D\u5929\u732B\u552E\u4EF7\u2212\u6210\u672C\u2212\u63D0\u6210\u2212\u63A8\u5E7F\u8D39\u3002"
      });
      this.skuWrap = body.createEl("div", { cls: "pl-sku-list" });
      this.renderSkus();
      const addSku = body.createEl("button", { cls: "pl-btn pl-add-sku", text: "+ \u6DFB\u52A0 SKU" });
      addSku.addEventListener("click", () => {
        this.draft.skus.push(emptySku());
        this.renderSkus();
      });
    });
    const actions = contentEl.createEl("div", { cls: "pl-editor-actions" });
    const cancel = actions.createEl("button", { cls: "pl-btn", text: "\u53D6\u6D88" });
    this.cancelBtn = cancel;
    cancel.addEventListener("click", () => {
      if (this.saving) {
        new import_obsidian3.Notice("\u6B63\u5728\u4FDD\u5B58\uFF0C\u8BF7\u7B49\u5F85\u4FDD\u5B58\u7ED3\u679C");
        return;
      }
      this.close();
    });
    const save = actions.createEl("button", {
      cls: "pl-btn pl-btn-primary",
      text: this.isNew ? "\u6DFB\u52A0\u4EA7\u54C1" : "\u4FDD\u5B58\u4FEE\u6539"
    });
    save.title = "Ctrl / \u2318 + Enter";
    this.scope.register(["Mod"], "Enter", (evt) => {
      if (evt.isComposing) return;
      save.click();
      return false;
    });
    save.addEventListener("click", () => {
      void this.handleSave(save);
    });
  }
  // ---------- 保存 / 取消生命周期 ----------
  async handleSave(saveBtn) {
    if (this.saving || this.closedByUser) return;
    if (!this.draft.name.trim()) {
      new import_obsidian3.Notice("\u8BF7\u586B\u5199\u4EA7\u54C1\u540D\u79F0");
      if (this.nameInput) this.nameInput.focus();
      return;
    }
    this.saving = true;
    const oldText = saveBtn.textContent || "";
    saveBtn.disabled = true;
    saveBtn.textContent = "\u4FDD\u5B58\u4E2D\u2026";
    if (this.cancelBtn) this.cancelBtn.disabled = true;
    try {
      await this.session.idle();
      if (this.uploadErrors.length) {
        const list = this.uploadErrors.map((e) => `${e.name}\uFF08${e.message}\uFF09`).join("\u3001");
        this.uploadErrors = [];
        new import_obsidian3.Notice("\u4EE5\u4E0B\u6587\u4EF6\u4E0A\u4F20\u5931\u8D25\uFF0C\u8349\u7A3F\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u5904\u7406\u540E\u91CD\u8BD5\uFF1A" + list);
        return;
      }
      const candidate = normalizeCurrentProduct({
        ...deepClone(this.draft),
        updatedAt: Date.now()
      });
      const ok = await this.onSave(candidate);
      if (!ok) {
        new import_obsidian3.Notice("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8349\u7A3F\u4E0E\u9644\u4EF6\u5DF2\u4FDD\u7559\uFF0C\u53EF\u91CD\u8BD5");
        return;
      }
      this.session.commit();
      this.saved = true;
      this.draft = deepClone(candidate);
      new import_obsidian3.Notice(this.isNew ? "\u4EA7\u54C1\u5DF2\u6DFB\u52A0" : "\u4EA7\u54C1\u5DF2\u66F4\u65B0");
      if (!this.closedByUser) this.close();
    } catch (e) {
      new import_obsidian3.Notice("\u4FDD\u5B58\u5931\u8D25\uFF1A" + (e instanceof Error ? e.message : String(e)));
    } finally {
      this.saving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = oldText;
      if (this.cancelBtn) this.cancelBtn.disabled = false;
      if (this.closedByUser && !this.saved) {
        void this.cancelSession();
      }
    }
  }
  async cancelSession() {
    if (this.cancelling) return;
    this.cancelling = true;
    try {
      const report = await this.session.cancel(this.getExternalRefs());
      if (report.failed.length) {
        new import_obsidian3.Notice("\u6E05\u7406\u9644\u4EF6\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.failed.map((f) => f.path).join("\u3001"));
      }
      if (report.ambiguous.length) {
        new import_obsidian3.Notice("\u4EE5\u4E0B\u9644\u4EF6\u5F52\u5C5E\u4E0D\u660E\u786E\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.ambiguous.join("\u3001"));
      }
    } catch (e) {
      new import_obsidian3.Notice("\u6E05\u7406\u9644\u4EF6\u5F02\u5E38\uFF0C\u5DF2\u4FDD\u7559\u6587\u4EF6\uFF1A" + (e instanceof Error ? e.message : String(e)));
    }
  }
  onClose() {
    this.closedByUser = true;
    this.contentEl.empty();
    if (this.saved) return;
    if (this.saving) return;
    void this.cancelSession();
  }
  // ---------- 上传 ----------
  async uploadLocalFiles(files, btn, applyOne) {
    if (!files.length) return;
    if (this.session.isClosed) {
      new import_obsidian3.Notice("\u7F16\u8F91\u5668\u5DF2\u5173\u95ED\uFF0C\u65E0\u6CD5\u7EE7\u7EED\u4E0A\u4F20");
      return;
    }
    const oldText = btn.textContent || "";
    btn.disabled = true;
    btn.textContent = "\u4E0A\u4F20\u4E2D\u2026";
    let ok = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        btn.textContent = files.length > 1 ? `\u4E0A\u4F20\u4E2D ${i + 1}/${files.length}\u2026` : "\u4E0A\u4F20\u4E2D\u2026";
        try {
          const path = await this.session.upload(file);
          if (path) {
            applyOne(path);
            ok++;
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          const name = file.name || "\u6587\u4EF6";
          this.uploadErrors.push({ name, message: msg });
          new import_obsidian3.Notice(`\u4E0A\u4F20\u5931\u8D25\uFF08${name}\uFF09\uFF1A${msg}`);
        }
      }
      if (ok) new import_obsidian3.Notice(files.length > 1 ? `\u5DF2\u4E0A\u4F20 ${ok} \u4E2A\u6587\u4EF6` : "\u5DF2\u4E0A\u4F20");
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }
  // ---------- 表单构建 ----------
  section(title, build) {
    const sec = this.contentEl.createEl("div", { cls: "pl-section" });
    sec.createEl("div", { cls: "pl-section-title", text: title });
    const body = sec.createEl("div", { cls: "pl-section-body" });
    build(body);
  }
  makeField(parent, label, build) {
    const field = parent.createEl("div", { cls: "pl-field" });
    field.createEl("label", { cls: "pl-field-label", text: label });
    const body = field.createEl("div", { cls: "pl-field-body" });
    build(body);
  }
  gridField(grid, meta, value, onChange) {
    const cell = grid.createEl("div", { cls: "pl-grid-field" + (meta.wide ? " is-wide" : "") });
    cell.createEl("label", { cls: "pl-field-label", text: meta.label });
    let input;
    if (meta.wide) {
      input = cell.createEl("textarea", {
        cls: "pl-textarea",
        attr: { rows: "2", placeholder: "\u624B\u52A8\u586B\u5199" }
      });
      input.value = typeof value === "string" ? value : "";
      input.addEventListener("input", () => onChange(input.value));
    } else {
      input = cell.createEl("input", { type: "text", attr: { placeholder: "\u624B\u52A8\u586B\u5199" } });
      input.value = typeof value === "string" ? value : "";
      input.addEventListener("input", () => onChange(input.value));
    }
  }
  // ---------- SKU / 件数档 ----------
  renderSkus() {
    const wrap = this.skuWrap;
    if (!wrap) return;
    wrap.empty();
    if (!this.draft.skus.length) {
      wrap.createEl("div", { cls: "pl-hint", text: "\u5F53\u524D\u4EA7\u54C1\u6CA1\u6709 SKU\uFF08\u96F6 SKU \u4EA7\u54C1\u4ECD\u53EF\u4FDD\u5B58\u4E0E\u5BFC\u51FA\uFF09\u3002\u70B9\u51FB\u4E0B\u65B9\u300C+ \u6DFB\u52A0 SKU\u300D\u624B\u52A8\u6DFB\u52A0\u3002" });
      return;
    }
    this.draft.skus.forEach((sku, si) => {
      const box = wrap.createEl("div", { cls: "pl-sku" });
      const head = box.createEl("div", { cls: "pl-sku-head" });
      const title = head.createEl("span", {
        cls: "pl-sku-title",
        text: `SKU ${si + 1}${sku.code ? " \xB7 " + sku.code : ""}${sku.spec ? " \xB7 " + sku.spec : ""}`
      });
      const delSku = head.createEl("button", { cls: "pl-btn pl-btn-danger pl-sku-del", text: "\u5220\u9664 SKU" });
      delSku.addEventListener("click", () => {
        this.draft.skus.splice(si, 1);
        this.renderSkus();
      });
      const fields = box.createEl("div", { cls: "pl-sku-fields" });
      const refreshTitle = () => {
        title.setText(
          `SKU ${si + 1}${sku.code ? " \xB7 " + sku.code : ""}${sku.spec ? " \xB7 " + sku.spec : ""}`
        );
      };
      const addText = (label, key, placeholder) => {
        const c = fields.createEl("div", { cls: "pl-grid-field" });
        c.createEl("label", { cls: "pl-field-label", text: label });
        const inp = c.createEl("input", { type: "text", attr: { placeholder } });
        inp.value = sku[key];
        inp.addEventListener("input", () => {
          sku[key] = inp.value;
          refreshTitle();
        });
      };
      const addNum = (label, key) => {
        var _a;
        const c = fields.createEl("div", { cls: "pl-grid-field" });
        c.createEl("label", { cls: "pl-field-label", text: label });
        const inp = c.createEl("input", { type: "number", attr: { step: "any" } });
        inp.value = String((_a = sku[key]) != null ? _a : "");
        inp.addEventListener("input", () => {
          sku[key] = num(inp.value);
          this.refreshAllCalcs(box, sku);
        });
      };
      addText("\u89C4\u683C", "spec", "\u5982 16\u7C92");
      addText("\u7DE8\u78BC", "code", "\u5982 858");
      addText("\u6761\u5F62\u7801", "barcode", "13\u4F4D\u6761\u7801");
      addNum("\u4F9B\u8D27\u4EF7", "supplyPrice");
      const rowsWrap = box.createEl("div", { cls: "pl-rows" });
      sku.rows.forEach((row, ri) => this.renderRow(rowsWrap, sku, row, ri));
      const addRow = box.createEl("button", { cls: "pl-btn pl-add-row", text: "+ \u6DFB\u52A0\u4EF6\u6570\u6863" });
      addRow.addEventListener("click", () => {
        sku.rows.push(emptyRow());
        this.renderSkus();
      });
    });
  }
  renderRow(parent, sku, row, ri) {
    const wrap = parent.createEl("div", { cls: "pl-row" });
    const head = wrap.createEl("div", { cls: "pl-row-head" });
    head.createEl("span", { cls: "pl-row-title", text: `\u4EF6\u6570\u6863 ${ri + 1}` });
    const del = head.createEl("button", { cls: "pl-btn pl-btn-danger pl-row-del", text: "\u5220\u9664" });
    del.addEventListener("click", () => {
      if (sku.rows.length <= 1) {
        new import_obsidian3.Notice("\u6BCF\u4E2A SKU \u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A\u4EF6\u6570\u6863");
        return;
      }
      sku.rows.splice(ri, 1);
      this.renderSkus();
    });
    const grid = wrap.createEl("div", { cls: "pl-row-inputs" });
    const numField = (label, key, opts) => {
      const c = grid.createEl("div", { cls: "pl-grid-field" });
      c.createEl("label", { cls: "pl-field-label", text: label });
      const inp = c.createEl("input", {
        type: "number",
        attr: Object.assign({ step: "any" }, opts || {})
      });
      inp.value = row[key] == null ? "" : String(row[key]);
      inp.addEventListener("input", () => {
        row[key] = num(inp.value);
        this.refreshRowCalc(wrap, sku, row);
      });
    };
    numField("\u4EF6\u6570", "qty", { min: "1", step: "1" });
    numField("\u7EA2\u7EBF\u4EF7", "redLine");
    numField("\u4F18\u60E0\u5238", "coupon");
    numField("\u6298\u6263", "discount", { step: "0.01" });
    numField("\u5929\u732B\u552E\u4EF7", "tmallPrice");
    numField("\u8FD0\u7A0E\u8D39", "shipping");
    numField("\u5E73\u53F0\u6263\u70B9", "commission", { step: "0.001" });
    this.refreshRowCalc(wrap, sku, row);
  }
  refreshRowCalc(wrap, sku, row) {
    let calc = wrap.querySelector(".pl-calc");
    if (!calc) calc = wrap.createEl("div", { cls: "pl-calc" });
    calc.empty();
    const c = calcRow(row, sku);
    CALC_COLS.forEach((col) => {
      const cell = calc.createEl("div", { cls: "pl-calc-cell", attr: { title: col.formula } });
      cell.createEl("span", { cls: "pl-calc-key", text: col.label });
      cell.createEl("span", { cls: "pl-calc-val", text: fmt(c[col.key]) });
    });
  }
  refreshAllCalcs(skuBox, sku) {
    skuBox.querySelectorAll(".pl-row").forEach((rowEl, i) => {
      const row = sku.rows[i];
      if (row) this.refreshRowCalc(rowEl, sku, row);
    });
  }
};

// src/ui/library.ts
var ProductLibraryView = class extends import_obsidian4.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.groups = [
      { key: "status", label: "\u72B6\u6001" },
      { key: "priority", label: "\u4F18\u5148\u7EA7" },
      { key: "category", label: "\u54C1\u7C7B" },
      { key: "brand", label: "\u54C1\u724C" },
      { key: "form", label: "\u5242\u578B" },
      { key: "audience", label: "\u4EBA\u7FA4" }
    ];
    this.query = "";
    this.filter = emptyFilter();
    this.grid = null;
    this.countEl = null;
    this.filterBtn = null;
    this.plugin = plugin;
    const vm = plugin.repository.data.viewMode;
    this.viewMode = VIEW_MODES.includes(vm) ? vm : "masonry";
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "\u4EA7\u54C1\u5E93";
  }
  getIcon() {
    return "library-big";
  }
  async onOpen() {
    this.contentEl.addClass("pl-root");
    this.buildToolbar();
    this.grid = this.contentEl.createEl("div", { cls: "pl-stage" });
    this.renderStage();
  }
  async onClose() {
    this.contentEl.empty();
  }
  buildToolbar() {
    const bar = this.contentEl.createEl("div", { cls: "pl-toolbar" });
    const title = bar.createEl("div", { cls: "pl-toolbar-title" });
    (0, import_obsidian4.setIcon)(title.createEl("span", { cls: "pl-toolbar-icon" }), "library-big");
    title.createEl("span", { text: "\u4EA7\u54C1\u5E93" });
    this.countEl = title.createEl("span", { cls: "pl-count", attr: { "aria-live": "polite" } });
    const actions = bar.createEl("div", { cls: "pl-toolbar-actions" });
    const search = actions.createEl("input", {
      type: "search",
      cls: "pl-search",
      attr: { "aria-label": "\u641C\u7D22\u4EA7\u54C1", placeholder: "\u641C\u7D22\u4EA7\u54C1\u3001\u54C1\u724C\u6216\u7F16\u7801\u2026" }
    });
    this.search = search;
    search.value = this.query;
    search.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.isComposing || !search.value) return;
      event.preventDefault();
      event.stopPropagation();
      search.value = "";
      this.query = "";
      this.renderStage();
    });
    search.addEventListener("input", () => {
      this.query = search.value.trim();
      this.renderStage();
    });
    const addBtn = title.createEl("button", { cls: "pl-btn pl-btn-primary", text: "+ \u65B0\u589E\u4EA7\u54C1" });
    addBtn.addEventListener("click", () => this.openEditor(null));
    this.filterBtn = actions.createEl("button", { cls: "pl-btn", text: "\u7B5B\u9009" });
    this.filterBtn.addEventListener("click", (e) => this.showFilterMenu(e));
    const modes = actions.createEl("div", { cls: "pl-mode-group" });
    const modeDefs = [
      { key: "masonry", label: "\u5361\u7247", icon: "\u25A4" },
      { key: "grid", label: "\u7F51\u683C", icon: "\u25A6" },
      { key: "list", label: "\u5217\u8868", icon: "\u2630" }
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl("button", {
        cls: "pl-mode-btn" + (this.viewMode === m.key ? " is-active" : ""),
        attr: { title: m.label + "\u6A21\u5F0F", "aria-label": m.label + "\u6A21\u5F0F", "aria-pressed": String(this.viewMode === m.key) }
      });
      b.createEl("span", { cls: "pl-mode-icon", text: m.icon });
      b.createEl("span", { cls: "pl-mode-label", text: m.label });
      b.addEventListener("click", () => {
        if (this.viewMode === m.key) return;
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll(".pl-mode-btn").forEach((el) => {
          el.removeClass("is-active");
          el.setAttribute("aria-pressed", "false");
        });
        b.addClass("is-active");
        b.setAttribute("aria-pressed", "true");
        this.renderStage();
      });
    });
    const exportBtn = actions.createEl("button", { cls: "pl-btn", text: "\u21E9 \u5BFC\u51FA\u8868\u683C" });
    exportBtn.addEventListener("click", (e) => this.showExportMenu(e));
    const more = actions.createEl("button", { cls: "pl-btn", text: "\u22EE", attr: { title: "\u66F4\u591A" } });
    more.addEventListener("click", (e) => this.showMoreMenu(e));
    this.chips = bar.createEl("div", { cls: "pl-filters" });
  }
  updateFilterIndicator() {
    this.chips.empty();
    for (const { key, label } of this.groups) {
      const value = this.filter[key];
      if (!value) continue;
      const chip = this.chips.createEl("button", {
        cls: "pl-filter-chip",
        text: label + " \xB7 " + value + " \xD7",
        attr: { "aria-label": "\u79FB\u9664" + label + "\u7B5B\u9009 " + value }
      });
      chip.addEventListener("click", () => {
        var _a;
        this.filter[key] = "";
        this.renderStage();
        (_a = this.filterBtn) == null ? void 0 : _a.focus();
      });
    }
    if (isFilterActive(this.filter)) {
      this.chips.createEl("button", { cls: "pl-clear", text: "\u6E05\u9664\u7B5B\u9009" }).onclick = () => {
        var _a;
        this.filter = emptyFilter();
        this.renderStage();
        (_a = this.filterBtn) == null ? void 0 : _a.focus();
      };
    }
    if (this.filterBtn) this.filterBtn.toggleClass("is-filtered", isFilterActive(this.filter));
  }
  showFilterMenu(evt) {
    const menu = new import_obsidian4.Menu();
    const products = this.plugin.repository.data.products;
    this.groups.forEach((g) => {
      const options = collectFilterOptions(products, g.key, ENUMS[g.key] || []);
      const activeKey = compareKey(this.filter[g.key]);
      menu.addItem((item) => item.setTitle(g.label).setDisabled(true));
      if (!options.length) {
        menu.addItem((item) => item.setTitle("\uFF08\u6682\u65E0\u53EF\u9009\u503C\uFF09").setDisabled(true));
      }
      options.forEach((opt) => {
        const active = !!activeKey && compareKey(opt) === activeKey;
        menu.addItem(
          (item) => item.setTitle((active ? "\u2713 " : "    ") + opt).setChecked(active).onClick(() => {
            this.filter[g.key] = active ? "" : opt;
            this.renderStage();
          })
        );
      });
      menu.addSeparator();
    });
    menu.addItem(
      (item) => item.setTitle("\u6E05\u9664\u5168\u90E8\u7B5B\u9009").setIcon("x").onClick(() => {
        this.filter = emptyFilter();
        this.renderStage();
      })
    );
    menu.showAtMouseEvent(evt);
  }
  showExportMenu(evt) {
    const menu = new import_obsidian4.Menu();
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u51FA\u4E3A\u8868\u683C (CSV)").setIcon("table").onClick(() => this.exportCsv())
    );
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u51FA JSON").setIcon("export").onClick(() => this.exportJson())
    );
    menu.showAtMouseEvent(evt);
  }
  showMoreMenu(evt) {
    const menu = new import_obsidian4.Menu();
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u5165 JSON").setIcon("import").onClick(() => this.importData())
    );
    menu.addItem(
      (item) => item.setTitle("\u8F7D\u5165\u793A\u4F8B\u6570\u636E").setIcon("sparkles").onClick(() => {
        void this.loadSamples();
      })
    );
    menu.showAtMouseEvent(evt);
  }
  async loadSamples() {
    const samples = buildSampleProducts();
    const ok = await this.plugin.repository.mutate((draft) => {
      draft.products = samples.concat(draft.products.filter((p) => !String(p.id).startsWith("sample-")));
    });
    if (ok) {
      this.renderStage();
      new import_obsidian4.Notice("\u5DF2\u8F7D\u5165\u793A\u4F8B\u6570\u636E");
    } else {
      new import_obsidian4.Notice("\u8F7D\u5165\u793A\u4F8B\u6570\u636E\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
    }
  }
  getFiltered() {
    return filterProducts(this.plugin.repository.data.products, this.filter, this.query);
  }
  collectGallery(product) {
    const items = [];
    FACES.forEach((f) => {
      const arr = normalizeFaceImages(product.images[f.key]);
      arr.forEach((src) => {
        items.push({ src, faceKey: f.key, label: f.label });
      });
    });
    return items;
  }
  renderStage() {
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute("data-mode", this.viewMode);
    this.grid.empty();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (products.length === 0) {
      const empty = this.grid.createEl("div", { cls: "pl-empty" });
      empty.createEl("div", { cls: "pl-empty-icon", text: "\u25A7" });
      const hasFilter = !!this.query || isFilterActive(this.filter);
      empty.createEl("div", {
        cls: "pl-empty-title",
        text: hasFilter ? "\u6CA1\u6709\u5339\u914D\u7684\u4EA7\u54C1" : "\u8FD8\u6CA1\u6709\u4EA7\u54C1"
      });
      empty.createEl("div", {
        cls: "pl-empty-desc",
        text: hasFilter ? "\u8BD5\u8BD5\u5176\u4ED6\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u7A7A\u6761\u4EF6\u67E5\u770B\u5168\u90E8\u4EA7\u54C1\u3002" : "\u5148\u6DFB\u52A0\u4EA7\u54C1\u540D\u79F0\uFF0C\u7A0D\u540E\u518D\u8865\u5145\u56FE\u7247\u548C\u4EF7\u683C\u3002"
      });
      empty.createEl("button", { cls: "pl-btn pl-btn-primary", text: hasFilter ? "\u67E5\u770B\u5168\u90E8\u4EA7\u54C1" : "\u65B0\u589E\u4EA7\u54C1" }).onclick = () => {
        if (!hasFilter) return this.openEditor(null);
        this.query = this.search.value = "";
        this.filter = emptyFilter();
        this.renderStage();
        this.search.focus();
      };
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
    const box = parent.createEl("div", { cls: "pl-price pl-price-sku-list" });
    const head = box.createEl("div", { cls: "pl-price-head" });
    const main = head.createEl("div", { cls: "pl-price-main" });
    if (prices.length) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      main.createEl("span", {
        cls: "pl-price-value",
        text: prices.length > 1 ? "\xA5" + fmt(min) + " \u8D77" : "\xA5" + fmt(min)
      });
      if (max > min) main.createEl("span", { cls: "pl-price-range", text: "\u2014 \xA5" + fmt(max) });
    } else {
      main.createEl("span", { cls: "pl-price-empty", text: "\u6682\u65E0\u552E\u4EF7" });
    }
    const sub = head.createEl("div", { cls: "pl-price-sub" });
    if (profits.length) {
      const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
      sub.createEl("span", {
        cls: "pl-profit " + (avg >= 0 ? "pl-profit-pos" : "pl-profit-neg"),
        text: "\u5229\u6DA6 " + (avg >= 0 ? "+" : "") + fmt(avg)
      });
    }
    sub.createEl("span", { cls: "pl-price-count", text: skus.length + " SKU" });
    const list = box.createEl("div", { cls: "pl-sku-prices" });
    skus.forEach((s, si) => {
      const skuPrices = [];
      s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) skuPrices.push(c.AD);
      });
      const row = list.createEl("div", { cls: "pl-sku-price-row" });
      const label = row.createEl("span", { cls: "pl-sku-price-label" });
      const parts = [];
      if (s.spec) parts.push(s.spec);
      if (s.code) parts.push(s.code);
      label.createEl("span", {
        cls: "pl-sku-price-name",
        text: parts.length ? parts.join(" \xB7 ") : "SKU " + (si + 1)
      });
      let priceText = "\u6682\u65E0\u552E\u4EF7";
      if (skuPrices.length) {
        const mn = Math.min(...skuPrices);
        const mx = Math.max(...skuPrices);
        priceText = mn === mx ? "\xA5" + fmt(mn) : "\xA5" + fmt(mn) + " \u8D77";
      }
      row.createEl("span", { cls: "pl-sku-price-val", text: priceText });
    });
  }
  renderCard(product) {
    if (!this.grid) return;
    const card = this.grid.createEl("div", { cls: "pl-card", attr: { "data-id": product.id } });
    const media = card.createEl("div", { cls: "pl-card-media" });
    const gallery = this.collectGallery(product);
    if (gallery.length) {
      const img = media.createEl("img", { attr: { loading: "lazy", draggable: "false" } });
      const total = gallery.length;
      let idx = 0;
      const info = media.createEl("span", { cls: "pl-gallery-info" });
      const show = () => {
        const it = gallery[idx];
        img.alt = product.name + " \xB7 " + it.label;
        img.src = resolveSrc(this.app, it.src);
        info.setText(`${it.label} ${idx + 1}/${total}`);
      };
      const prev = media.createEl("button", {
        cls: "pl-media-nav pl-media-prev",
        text: "\u2039",
        attr: { title: "\u4E0A\u4E00\u5F20\uFF08\u624B\u52A8\u5207\u6362\uFF09", "aria-label": "\u4E0A\u4E00\u5F20" }
      });
      const next = media.createEl("button", {
        cls: "pl-media-nav pl-media-next",
        text: "\u203A",
        attr: { title: "\u4E0B\u4E00\u5F20\uFF08\u624B\u52A8\u5207\u6362\uFF09", "aria-label": "\u4E0B\u4E00\u5F20" }
      });
      prev.addEventListener("click", (e) => {
        e.stopPropagation();
        idx = (idx - 1 + total) % total;
        show();
      });
      next.addEventListener("click", (e) => {
        e.stopPropagation();
        idx = (idx + 1) % total;
        show();
      });
      if (total <= 1) {
        prev.style.display = "none";
        next.style.display = "none";
        info.style.display = "none";
      }
      show();
    } else {
      media.createEl("div", { cls: "pl-card-ph", text: "\u6682\u65E0\u56FE\u7247" });
    }
    const skuCount = product.skus.length;
    const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
    if (skuCount) media.createEl("span", { cls: "pl-badge", text: `${skuCount} SKU` });
    if (rowCount) media.createEl("span", { cls: "pl-badge pl-badge-rows", text: `${rowCount} \u6863` });
    if (product.video) media.createEl("span", { cls: "pl-badge pl-badge-video", text: "\u25B6 \u89C6\u9891" });
    const body = card.createEl("div", { cls: "pl-card-body" });
    body.createEl("button", { cls: "pl-card-name", text: product.name || "\u672A\u547D\u540D\u4EA7\u54C1" });
    const meta = body.createEl("div", { cls: "pl-card-meta" });
    [product.status, product.priority, product.category, product.brand, product.form, product.audience].filter(Boolean).forEach((v, i) => {
      meta.createEl("span", {
        cls: "pl-meta-chip" + (i === 0 ? " is-status" : ""),
        text: v
      });
    });
    this.renderPrice(body, product);
    const tools = body.createEl("div", { cls: "pl-card-tools" });
    const edit = tools.createEl("button", { cls: "pl-tools-btn", text: "\u7F16\u8F91" });
    edit.addEventListener("click", (e) => {
      e.stopPropagation();
      this.openEditor(product);
    });
    const del = tools.createEl("button", { cls: "pl-tools-btn pl-tools-del", text: "\u5220\u9664" });
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      void this.deleteProduct(product);
    });
    card.addEventListener("click", () => this.openDetail(product));
    card.addEventListener("contextmenu", (e) => {
      const menu = new import_obsidian4.Menu();
      menu.addItem(
        (item) => item.setTitle("\u67E5\u770B\u8BE6\u60C5").setIcon("info").onClick(() => this.openDetail(product))
      );
      menu.addItem(
        (item) => item.setTitle("\u7F16\u8F91\u4EA7\u54C1").setIcon("pencil").onClick(() => this.openEditor(product))
      );
      menu.addItem(
        (item) => item.setTitle("\u5220\u9664\u4EA7\u54C1").setIcon("trash").onClick(() => void this.deleteProduct(product))
      );
      menu.showAtMouseEvent(e);
    });
  }
  openDetail(product) {
    new ProductDetailModal(this.app, product, (p) => this.openEditor(p)).open();
  }
  openEditor(product) {
    const modal = new ProductEditorModal(this.app, product, {
      onSave: async (saved) => {
        const ok = await this.plugin.repository.updateProduct(saved);
        if (ok) this.renderStage();
        return ok;
      },
      getExternalRefs: () => {
        const refs = [];
        this.plugin.repository.data.products.forEach((p) => {
          collectProductMediaPaths(p).forEach((x) => refs.push(x));
        });
        return refs;
      }
    });
    modal.open();
  }
  async deleteProduct(product) {
    if (!window.confirm(`\u786E\u5B9A\u5220\u9664\u300C${product.name || "\u672A\u547D\u540D\u4EA7\u54C1"}\u300D\u5417\uFF1F`)) return;
    const ok = await this.plugin.repository.deleteProduct(product.id);
    if (ok) {
      this.renderStage();
      new import_obsidian4.Notice("\u4EA7\u54C1\u5DF2\u5220\u9664");
    } else {
      new import_obsidian4.Notice("\u5220\u9664\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
    }
  }
  download(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  stamp() {
    const d = /* @__PURE__ */ new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }
  exportCsv() {
    const csv = buildExportCsv(this.getFiltered());
    this.download(csv, `\u4EA7\u54C1\u5E93-${this.stamp()}.csv`, "text/csv;charset=utf-8");
    new import_obsidian4.Notice("\u5DF2\u5BFC\u51FA\u4E3A\u8868\u683C (CSV)");
  }
  exportJson() {
    const json = JSON.stringify({ products: this.plugin.repository.data.products }, null, 2);
    this.download(json, "product-library.json", "application/json");
    new import_obsidian4.Notice("\u5DF2\u5BFC\u51FA JSON");
  }
  importData() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        void (async () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            const checked = checkProductData(Array.isArray(parsed) ? { products: parsed } : parsed);
            if (checked.status === "error") {
              new import_obsidian4.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A" + checked.error);
              return;
            }
            const normalize = checked.version === 0 ? normalizeLegacyProduct : normalizeCurrentProduct;
            const incoming = checked.products.map((raw) => {
              const p = normalize(raw);
              if (!p.id || String(p.id).startsWith("sample-")) p.id = uid();
              return p;
            });
            const ok = await this.plugin.repository.importProducts(incoming);
            if (!ok) {
              new import_obsidian4.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A\u6570\u636E\u6587\u4EF6\u5199\u5165\u5931\u8D25");
              return;
            }
            this.renderStage();
            new import_obsidian4.Notice(`\u5DF2\u5BFC\u5165 ${incoming.length} \u4EF6\u4EA7\u54C1`);
          } catch (e) {
            new import_obsidian4.Notice("\u5BFC\u5165\u5931\u8D25\uFF1AJSON \u683C\u5F0F\u4E0D\u6B63\u786E");
          }
        })();
      };
      reader.readAsText(file);
    });
    input.click();
  }
};
function buildSampleProducts() {
  const mk = (id, name, description, code, spec, tmallPrice, supplyPrice) => {
    const p = emptyProduct();
    p.id = "sample-" + id;
    p.name = name;
    p.description = description;
    p.status = "\u5728\u552E";
    const s = emptySku();
    s.code = code;
    s.spec = spec;
    s.supplyPrice = supplyPrice;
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
    mk("1", "\u4FBF\u643A\u5496\u5561\u673A Pro", "\u4E00\u952E\u8403\u53D6\uFF0C\u968F\u884C\u968F\u996E\u3002", "CF001", "\u6807\u51C6\u88C5", 138, 99),
    mk("2", "\u964D\u566A\u84DD\u7259\u8033\u673A X2", "\u4E3B\u52A8\u964D\u566A 42dB\uFF0C\u7EED\u822A 36 \u5C0F\u65F6\u3002", "EA002", "\u57FA\u7840\u7248", 268, 180)
  ];
}

// src/main.ts
function createAdapterIO(adapter) {
  return {
    exists: (path) => adapter.exists(path),
    read: (path) => adapter.read(path),
    write: (path, data) => adapter.write(path, data),
    remove: (path) => adapter.remove(path),
    mkdir: async (path) => {
      await adapter.mkdir(path);
    },
    listFiles: async (dir) => {
      if (!await adapter.exists(dir)) return [];
      const listed = await adapter.list(dir);
      return listed.files.map((f) => f.split("/").pop() || f);
    }
  };
}
var ProductLibraryPlugin = class extends import_obsidian5.Plugin {
  constructor() {
    super(...arguments);
    this.loadError = "";
  }
  async onload() {
    const adapter = this.app.vault.adapter;
    const manifestDir = this.manifest.dir;
    const pluginDir = manifestDir || `${this.app.vault.configDir}/plugins/${this.manifest.id}`;
    const dataPath = `${pluginDir}/data.json`;
    const backupsDir = `${pluginDir}/backups`;
    let result;
    try {
      result = await loadAndMigrate(createAdapterIO(adapter), dataPath, backupsDir);
    } catch (e) {
      result = {
        status: "error",
        error: e instanceof Error ? e.message : String(e)
      };
    }
    if (result.status === "error" || !result.data) {
      this.loadError = result.error || "\u672A\u77E5\u9519\u8BEF";
      this.repository = new Repository(createDefaultData(), async () => {
        throw new Error(this.loadError);
      });
      new import_obsidian5.Notice("\u4EA7\u54C1\u5E93\u52A0\u8F7D\u5931\u8D25\uFF1A" + this.loadError, 0);
    } else {
      this.repository = new Repository(result.data, async (data) => {
        await this.saveData(data);
      });
      if (result.status === "migrated") {
        new import_obsidian5.Notice(
          "\u4EA7\u54C1\u5E93\u6570\u636E\u5DF2\u5347\u7EA7\u5230\u65B0\u7248\u672C" + (result.backupPath ? "\uFF0C\u539F\u6570\u636E\u5DF2\u5907\u4EFD" : "")
        );
      }
    }
    this.registerView(VIEW_TYPE, (leaf) => new ProductLibraryView(leaf, this));
    this.addRibbonIcon("library-big", "\u6253\u5F00\u4EA7\u54C1\u5E93", () => void this.activateView());
    this.addCommand({
      id: "open-product-library",
      name: "\u6253\u5F00\u4EA7\u54C1\u5E93",
      callback: () => void this.activateView()
    });
    this.addCommand({
      id: "add-product",
      name: "\u65B0\u589E\u4EA7\u54C1",
      callback: () => {
        void this.activateView().then(() => {
          var _a;
          const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
          const view = (_a = leaves[0]) == null ? void 0 : _a.view;
          if (view && view.openEditor) view.openEditor(null);
        });
      }
    });
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof import_obsidian5.TFile)) return;
        const ext = file.extension.toLowerCase();
        if (!IMAGE_EXT.includes(ext) && !VIDEO_EXT.includes(ext)) return;
        menu.addItem(
          (item) => item.setTitle("\u6DFB\u52A0\u5230\u4EA7\u54C1\u5E93").setIcon("library-big").onClick(() => {
            var _a;
            const product = emptyProduct();
            if (IMAGE_EXT.includes(ext)) product.images.front.push(file.path);
            else product.video = file.path;
            const open = (view) => {
              if (view && view.openEditor) view.openEditor(product);
            };
            const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
            if (leaves.length) {
              open((_a = leaves[0]) == null ? void 0 : _a.view);
            } else {
              void this.activateView().then(() => {
                var _a2;
                const ls = this.app.workspace.getLeavesOfType(VIEW_TYPE);
                open((_a2 = ls[0]) == null ? void 0 : _a2.view);
              });
            }
          })
        );
      })
    );
  }
  async activateView() {
    const workspace = this.app.workspace;
    let leaf = null;
    workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => {
      if (!leaf) leaf = l;
    });
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) || workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await workspace.revealLeaf(leaf);
    return leaf;
  }
  onunload() {
  }
};
module.exports = module.exports.default;
