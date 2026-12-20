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

// src/domain/sku.ts
var SKU_FIELDS = [
  { scope: "sku", key: "spec", label: "\u89C4\u683C", kind: "text" },
  { scope: "sku", key: "code", label: "\u7F16\u7801", kind: "text" },
  { scope: "sku", key: "barcode", label: "\u6761\u5F62\u7801", kind: "text" },
  { scope: "sku", key: "supplyPrice", label: "\u4F9B\u8D27\u4EF7", kind: "number" },
  { scope: "row", key: "qty", label: "\u4EF6\u6570", kind: "count" },
  { scope: "row", key: "tmallPrice", label: "\u5929\u732B\u552E\u4EF7", kind: "number" },
  { scope: "row", key: "redLine", label: "\u7EA2\u7EBF\u4EF7", kind: "number" },
  { scope: "row", key: "coupon", label: "\u4F18\u60E0\u5238", kind: "number" },
  { scope: "row", key: "discount", label: "\u5355\u54C1\u7ACB\u51CF\u6298\u6263", kind: "discount" },
  { scope: "row", key: "shipping", label: "\u8FD0\u7A0E\u8D39", kind: "number" },
  { scope: "row", key: "commission", label: "\u5E73\u53F0\u6263\u70B9", kind: "percent" },
  { scope: "row", key: "AC", label: "\u6210\u672C", kind: "number" },
  { scope: "row", key: "AF", label: "\u5229\u6DA6", kind: "number" },
  { scope: "row", key: "profitRate", label: "\u5229\u6DA6\u7387", kind: "rate" },
  { scope: "row", key: "AG", label: "\u6263\u8D39\u540E\u5229\u6DA6", kind: "number" },
  { scope: "row", key: "afterRate", label: "\u6263\u8D39\u540E\u5229\u6DA6\u7387", kind: "rate" },
  { scope: "row", key: "U", label: "\u7EA2\u7EBF\u5747\u4EF7", kind: "number" },
  { scope: "row", key: "AB", label: "\u5355\u54C1\u5B9D\u6807\u4EF7", kind: "number" },
  { scope: "row", key: "AE", label: "\u5929\u732B\u5747\u4EF7", kind: "number" },
  { scope: "row", key: "AH", label: "\u63A8\u5E7F\u6210\u672C", kind: "number" },
  { scope: "row", key: "AK", label: "\u6298\u540E\u4EF7", kind: "number" },
  { scope: "row", key: "AL", label: "\u6298\u8BA9\u989D", kind: "number" },
  { scope: "row", key: "AM", label: "\u6700\u7EC8\u5DEE\u989D", kind: "number" }
];
function structural(key) {
  return key === "spec" || key === "qty";
}
function readSkuFields(raw, attrs) {
  if (raw === void 0) raw = SKU_FIELDS;
  if (!Array.isArray(raw)) throw new Error("SKU \u5B57\u6BB5\u914D\u7F6E\u5FC5\u987B\u662F\u6570\u7EC4");
  const keys = /* @__PURE__ */ new Set();
  const names = /* @__PURE__ */ new Set([
    "\u4EA7\u54C1\u540D\u79F0",
    "\u529F\u6548\u4F7F\u7528\u8BF4\u660E",
    "\u4EA7\u54C1",
    "\u63CF\u8FF0",
    "\u89C6\u9891",
    "\u516D\u9762\u56FE",
    "\u9884\u8B66",
    "\u8D44\u6599\u5F85\u6838\u5BF9",
    ...attrs.map((f) => f.label.toLowerCase())
  ]);
  const result = raw.map((f) => {
    const base = SKU_FIELDS.find((b) => b.key === (f == null ? void 0 : f.key));
    if (!f || typeof f.key !== "string" || keys.has(f.key) || (base ? f.kind !== base.kind || f.scope !== base.scope : !/^extra_[\w-]+$/.test(f.key) || !["sku", "row"].includes(f.scope) || !["number", "text"].includes(f.kind)) || f.removed !== void 0 && typeof f.removed !== "boolean" || structural(f.key) && f.removed) {
      throw new Error("SKU \u5B57\u6BB5\u6807\u8BC6\u6216\u7C7B\u578B\u6709\u8BEF\uFF0C\u89C4\u683C\u548C\u4EF6\u6570\u5FC5\u987B\u4FDD\u7559");
    }
    const label = typeof f.label === "string" ? f.label.trim() : "";
    if (!label || /[\r\n\t]|^[=+@-]/.test(label)) throw new Error("\u8BF7\u586B\u5199\u6709\u6548\u7684\u5355\u884C\u540D\u79F0\uFF0C\u4E0D\u80FD\u4EE5 =\u3001+\u3001- \u6216 @ \u5F00\u5934");
    if (names.has(label.toLowerCase())) throw new Error("\u540D\u79F0\u5DF2\u5B58\u5728\uFF0C\u8BF7\u66F4\u540D\u6216\u91CD\u65B0\u542F\u7528\u540C\u540D\u5B57\u6BB5");
    names.add(label.toLowerCase());
    keys.add(f.key);
    return { scope: f.scope, key: f.key, label, kind: f.kind, ...f.removed && { removed: true } };
  });
  if (SKU_FIELDS.some((f) => !keys.has(f.key))) throw new Error("SKU \u5185\u7F6E\u5B57\u6BB5\u914D\u7F6E\u4E0D\u5B8C\u6574");
  return result;
}
function visibleFields(scope, fields = SKU_FIELDS) {
  return fields.filter((f) => !f.removed && f.scope === scope).sort((a, b) => Number(structural(b.key)) - Number(structural(a.key)));
}
function enabled(key, fields = SKU_FIELDS) {
  return !fields.some((f) => f.key === key && f.removed);
}
function fieldValue(record, field) {
  var _a;
  return (_a = Reflect.get(record, field.key)) != null ? _a : null;
}
function unit({ kind }) {
  return kind === "discount" ? "\u6298" : kind === "percent" || kind === "rate" ? "%" : "";
}
function entryValue(record, field) {
  const v = fieldValue(record, field);
  if (typeof v !== "number") return v;
  const scale = field.kind === "discount" ? 10 : field.kind === "percent" ? 100 : 1;
  return scale === 1 ? v : Number((v * scale).toPrecision(15));
}
function displayValue(record, field) {
  const value = entryValue(record, field);
  return value === null ? "" : value + unit(field);
}
function parseValue(input, field) {
  if (field.kind === "text") return input;
  let s = input.trim().replace("\uFF05", "%");
  if (!s && field.kind !== "count") return null;
  if (unit(field) && s.endsWith(unit(field))) s = s.slice(0, -1).trim();
  const n = Number(s);
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) || !Number.isFinite(n)) throw new Error("\u8BF7\u8F93\u5165\u6709\u6548\u6570\u5B57");
  if (field.kind === "count" && (!Number.isSafeInteger(n) || n < 1)) throw new Error("\u4EF6\u6570\u5E94\u4E3A\u6B63\u6574\u6570");
  if (field.kind === "discount" || field.kind === "percent") {
    const scale = field.kind === "discount" ? 10 : 100;
    if (n < 0 || n > scale) throw new Error("\u8BF7\u8F93\u5165 0 \u5230 " + scale + unit(field));
    return n / scale;
  }
  return n;
}
function priceWarning(row, fields = SKU_FIELDS) {
  var _a, _b, _c, _d;
  const issues = [];
  if (enabled("AF", fields) && ((_a = row.AF) != null ? _a : 0) < 0) issues.push("\u4E8F\u635F");
  if (enabled("tmallPrice", fields)) {
    if (((_b = row.tmallPrice) != null ? _b : 0) <= 0) issues.push("\u5F85\u5B9A\u4EF7");
    else if (enabled("redLine", fields) && ((_c = row.tmallPrice) != null ? _c : 0) < ((_d = row.redLine) != null ? _d : 0)) issues.push("\u4F4E\u4E8E\u7EA2\u7EBF\u4EF7");
  }
  return issues.join(" \xB7 ");
}

// src/ui/settings.ts
var import_obsidian2 = require("obsidian");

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
var PRODUCT_ATTR_KEYS = [
  "status",
  "priority",
  "category",
  "brand",
  "shelfLife",
  "form",
  "unit",
  "audience",
  "usage",
  "symptom",
  "effect",
  "ingredient",
  "dosage"
];
var VIEW_MODES = ["masonry", "grid", "list", "table"];
var SCHEMA_VERSION = 3;

// src/domain/fields.ts
function isCustom(key) {
  return /^custom_[A-Za-z0-9_-]+$/.test(key);
}
function activeFields(fields = PRODUCT_TEXT_FIELDS) {
  return fields.filter((f) => !f.removed);
}
function readFields(raw) {
  if (raw === void 0) return PRODUCT_TEXT_FIELDS.map((f) => ({ ...f }));
  if (!Array.isArray(raw)) throw new Error("\u4EA7\u54C1\u5C5E\u6027\u914D\u7F6E\u5FC5\u987B\u662F\u6570\u7EC4");
  const keys = /* @__PURE__ */ new Set();
  const names = /* @__PURE__ */ new Set([
    "\u4EA7\u54C1\u540D\u79F0",
    "\u529F\u6548\u4F7F\u7528\u8BF4\u660E",
    "\u4EA7\u54C1",
    "\u63CF\u8FF0",
    "\u89C6\u9891",
    "\u516D\u9762\u56FE",
    "\u89C4\u683C",
    "\u7F16\u7801",
    "\u6761\u5F62\u7801",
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
    "\u552E\u4EF7",
    "\u5929\u732B\u552E\u4EF7",
    "\u5929\u732B\u5747\u4EF7",
    "\u5229\u6DA6",
    "\u5229\u6DA6\u7387",
    "\u6263\u8D39\u540E\u5229\u6DA6",
    "\u6263\u8D39\u540E\u5229\u6DA6\u7387",
    "\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39",
    "\u63A8\u5E7F\u6210\u672C",
    "\u6298\u540E\u4EF7",
    "\u6298\u8BA9\u989D",
    "\u6700\u7EC8\u5DEE\u989D",
    "\u9884\u8B66",
    "\u8D44\u6599\u5F85\u6838\u5BF9"
  ]);
  const result = [];
  for (const f of raw) {
    if (!f || typeof f.key !== "string" || !PRODUCT_ATTR_KEYS.includes(f.key) && !isCustom(f.key) || keys.has(f.key) || f.wide !== void 0 && typeof f.wide !== "boolean" || f.removed !== void 0 && typeof f.removed !== "boolean") {
      throw new Error("\u5C5E\u6027\u6807\u8BC6\u91CD\u590D\u6216\u914D\u7F6E\u65E0\u6548");
    }
    const label = typeof f.label === "string" ? f.label.trim() : "";
    if (!label || /[\r\n\t]/.test(label)) throw new Error("\u8BF7\u586B\u5199\u5355\u884C\u5C5E\u6027\u540D\u79F0");
    if (/^[=+@-]/.test(label)) throw new Error("\u540D\u79F0\u4E0D\u80FD\u4EE5 =\u3001+\u3001- \u6216 @ \u5F00\u5934");
    if (names.has(label.toLowerCase())) throw new Error("\u540D\u79F0\u5DF2\u5B58\u5728\uFF0C\u8BF7\u6362\u4E2A\u540D\u79F0\u6216\u91CD\u65B0\u542F\u7528\u540C\u540D\u5C5E\u6027");
    names.add(label.toLowerCase());
    keys.add(f.key);
    result.push({ key: f.key, label, ...f.wide && { wide: true }, ...f.removed && { removed: true } });
  }
  if (PRODUCT_ATTR_KEYS.some((key) => !keys.has(key))) throw new Error("\u5185\u7F6E\u5C5E\u6027\u914D\u7F6E\u4E0D\u5B8C\u6574");
  return result;
}
function customValues(raw) {
  const values = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith("custom_")) continue;
    if (!isCustom(key) || typeof value !== "string") throw new Error("\u81EA\u5B9A\u4E49\u5C5E\u6027\u6570\u636E\u65E0\u6548");
    values[key] = value;
  }
  return values;
}

// src/domain/product.ts
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function emptyRow() {
  return {
    qty: 1,
    redLine: null,
    coupon: null,
    discount: null,
    tmallPrice: null,
    shipping: null,
    commission: null,
    overrides: {}
  };
}
function emptySku() {
  return {
    id: uid(),
    spec: "",
    code: "",
    barcode: "",
    supplyPrice: null,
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
function storedNumber(v) {
  if (typeof v === "string" && v.trim()) v = Number(v.replace(/,/g, ""));
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
function extras(src) {
  return Object.fromEntries(Object.entries(src).filter(([key]) => /^extra_[\w-]+$/.test(key)));
}
function normalizeRow(raw) {
  const src = isObject(raw) ? raw : {};
  const row = emptyRow();
  const qty = storedNumber(src.qty);
  if (qty && qty > 0) row.qty = qty;
  for (const f of SKU_FIELDS) {
    if (f.scope === "row" && f.key !== "qty" && f.key in src) Reflect.set(row, f.key, storedNumber(src[f.key]));
  }
  row.overrides = cloneOverrides(src.overrides);
  return Object.assign(row, extras(src));
}
function normalizeSku(raw) {
  const src = isObject(raw) ? raw : {};
  return {
    ...extras(src),
    id: typeof src.id === "string" && src.id ? src.id : uid(),
    spec: typeof src.spec === "string" ? src.spec : "",
    code: typeof src.code === "string" ? src.code : "",
    barcode: typeof src.barcode === "string" ? src.barcode : "",
    supplyPrice: storedNumber(src.supplyPrice),
    rows: Array.isArray(src.rows) && src.rows.length ? src.rows.map(normalizeRow) : [emptyRow()]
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
    ...customValues(src),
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
function copySku(sku) {
  return { ...sku, id: uid(), rows: sku.rows.map(copyRow) };
}
function copyRow(row) {
  return { ...row, overrides: cloneOverrides(row.overrides) };
}
function copyProduct(product) {
  const now = Date.now();
  return {
    ...product,
    id: uid(),
    name: product.name + "\uFF08\u526F\u672C\uFF09",
    createdAt: now,
    updatedAt: now,
    images: normalizeImages(product.images),
    skus: product.skus.map(copySku)
  };
}
function missingFields(p, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  const missing = [];
  if (!p.name.trim()) missing.push("\u540D\u79F0");
  for (const field of fields) {
    if ((field.key === "brand" || field.key === "category") && !field.removed && !p[field.key].trim()) {
      missing.push(field.label);
    }
  }
  if (!FACES.some((f) => p.images[f.key].length)) missing.push("\u56FE\u7247");
  if (!p.skus.length) missing.push("SKU");
  const label = (key, original) => {
    var _a;
    const f = skuFields.find((f2) => f2.key === key);
    return f && f.label !== ((_a = SKU_FIELDS.find((d) => d.key === key)) == null ? void 0 : _a.label) ? f.label : original;
  };
  if (enabled("code", skuFields) && p.skus.some((s) => !s.code.trim())) missing.push(label("code", "SKU \u7F16\u7801"));
  if (enabled("supplyPrice", skuFields) && p.skus.some((s) => {
    var _a;
    return ((_a = s.supplyPrice) != null ? _a : 0) <= 0;
  })) missing.push(label("supplyPrice", "\u4F9B\u8D27\u4EF7"));
  if (enabled("tmallPrice", skuFields) && p.skus.some((s) => !s.rows.length || s.rows.some((r) => {
    var _a;
    return ((_a = r.tmallPrice) != null ? _a : 0) <= 0;
  }))) missing.push(label("tmallPrice", "\u552E\u4EF7"));
  return missing;
}

// src/ui/draft.ts
var import_obsidian = require("obsidian");
var DraftModal = class extends import_obsidian.Modal {
  constructor(app, repository) {
    super(app);
    this.repository = repository;
  }
  onOpen() {
    var _a;
    this.release = (_a = this.repository) == null ? void 0 : _a.beginEdit();
  }
  onClose() {
    var _a;
    (_a = this.release) == null ? void 0 : _a.call(this);
    this.release = void 0;
  }
};

// src/ui/settings.ts
var kindNames = { text: "\u6587\u672C", number: "\u6570\u5B57", count: "\u6B63\u6574\u6570", discount: "\u6298", percent: "\u767E\u5206\u6BD4", rate: "\u767E\u5206\u6BD4" };
var ProductSettings = class extends import_obsidian2.PluginSettingTab {
  constructor(library) {
    super(library.app, library);
    this.library = library;
    this.tab = "product";
  }
  display() {
    const root = this.containerEl;
    root.empty();
    root.addClass("pl-settings");
    const { data } = this.library.repository;
    const fields = readFields(data.fields);
    const tabs = root.createEl("div", { cls: "pl-settings-tabs pl-segments", attr: { role: "tablist", "aria-label": "\u4EA7\u54C1\u5E93\u8BBE\u7F6E" } });
    const panel = root.createEl("div", { attr: { role: "tabpanel", id: "pl-field-panel" } });
    const render = () => {
      panel.empty();
      if (this.tab === "product") {
        this.group(panel, "\u4EA7\u54C1\u5C5E\u6027", fields);
      } else {
        const skuFields = readSkuFields(data.skuFields, fields);
        panel.createEl("p", { cls: "pl-hint", text: "\u6BCF\u4E2A SKU \u72EC\u7ACB\u586B\u5199\u89C4\u683C\u8D44\u6599\uFF0C\u6BCF\u6863\u5355\u72EC\u586B\u5199\u4EF7\u683C\u548C\u5229\u6DA6\u3002\u89C4\u683C\u548C\u4EF6\u6570\u53EF\u6539\u540D\uFF0C\u5176\u4ED6\u5B57\u6BB5\u53EF\u79FB\u9664\u3002" });
        this.group(panel, "\u89C4\u683C\u8D44\u6599", skuFields.filter((f) => f.scope === "sku"), "sku");
        this.group(panel, "\u4EF7\u683C\u6863", skuFields.filter((f) => f.scope === "row"), "row");
      }
    };
    for (const tab of ["product", "sku"]) {
      const selected = this.tab === tab;
      const button = tabs.createEl("button", {
        text: tab === "sku" ? "SKU" : "\u4EA7\u54C1\u5C5E\u6027",
        attr: { role: "tab", "aria-selected": String(selected), "aria-controls": panel.id, id: "pl-tab-" + tab }
      });
      button.tabIndex = selected ? 0 : -1;
      if (selected) panel.setAttribute("aria-labelledby", button.id);
      button.onclick = () => {
        if (tab === this.tab) return;
        this.tab = tab;
        for (const el of tabs.querySelectorAll("button")) {
          el.tabIndex = el === button ? 0 : -1;
          el.setAttribute("aria-selected", String(el === button));
        }
        panel.setAttribute("aria-labelledby", button.id);
        render();
        button.focus();
      };
      button.onkeydown = (e) => {
        var _a;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          (_a = tabs.querySelector("[aria-selected=false]")) == null ? void 0 : _a.click();
        }
      };
    }
    render();
  }
  group(parent, title, fields, scope) {
    const root = parent.createEl("section", { cls: "pl-settings-group" });
    const { products } = this.library.repository.data;
    new import_obsidian2.Setting(root).setName(title).setDesc("\u6539\u540D\u4FDD\u7559\u539F\u503C\uFF0C\u79FB\u9664\u540E\u53EF\u91CD\u65B0\u542F\u7528\u3002").addButton((b) => b.setButtonText(scope ? "\u65B0\u589E" + title + "\u5B57\u6BB5" : "\u65B0\u589E\u5C5E\u6027").setCta().onClick(() => this.edit(void 0, scope)));
    for (const field of fields.filter((f) => !f.removed)) {
      const count = products.filter((p) => {
        var _a;
        return "scope" in field ? p.skus.some((s) => (field.scope === "sku" ? [s] : s.rows).some((r) => {
          var _a2;
          return String((_a2 = fieldValue(r, field)) != null ? _a2 : "").trim();
        })) : (_a = p[field.key]) == null ? void 0 : _a.trim();
      }).length;
      const custom = isCustom(field.key) || field.key.startsWith("extra_");
      const kind = "scope" in field ? kindNames[field.kind] : field.wide ? "\u591A\u884C\u6587\u672C" : "\u5355\u884C\u6587\u672C";
      const item = new import_obsidian2.Setting(root).setName(field.label).setDesc([custom ? "\u81EA\u5B9A\u4E49" : "\u5185\u7F6E", kind, count + " \u4EF6\u4EA7\u54C1\u5DF2\u586B\u5199"].join(" \xB7 ")).addButton((b) => b.setButtonText("\u7F16\u8F91").onClick(() => this.edit(field, scope)));
      if (!structural(field.key)) item.addButton((b) => b.setButtonText("\u79FB\u9664").onClick(() => this.remove(field, count)));
    }
    const removed = fields.filter((f) => f.removed);
    if (removed.length) root.createEl("h3", { text: "\u5DF2\u79FB\u9664\u7684" + title });
    for (const field of removed) {
      new import_obsidian2.Setting(root).setName(field.label).addButton((b) => b.setButtonText("\u91CD\u65B0\u542F\u7528").onClick(async () => {
        b.setDisabled(true);
        if (!await this.save({ ...field, removed: false })) b.setDisabled(false);
      }));
    }
  }
  edit(field, scope) {
    const modal = new DraftModal(this.app, this.library.repository);
    const title = scope === "row" ? "\u4EF7\u683C\u6863\u5B57\u6BB5" : scope ? "\u89C4\u683C\u8D44\u6599\u5B57\u6BB5" : "\u4EA7\u54C1\u5C5E\u6027";
    modal.titleEl.setText((field ? "\u7F16\u8F91" : "\u65B0\u589E") + title);
    const form = modal.contentEl.createEl("form", { cls: "pl-field-form" });
    const name = form.createEl("label", { text: scope ? "\u5B57\u6BB5\u540D\u79F0" : "\u5C5E\u6027\u540D\u79F0" }).createEl("input", {
      type: "text",
      attr: { placeholder: scope ? "\u586B\u5199\u5B57\u6BB5\u540D\u79F0" : "\u4F8B\u5982\u751F\u4EA7\u5382\u5BB6\u3001\u4EA7\u5730" }
    });
    name.value = (field == null ? void 0 : field.label) || "";
    const kind = form.createEl("label", { text: "\u586B\u5199\u65B9\u5F0F" }).createEl("select");
    if (field && "scope" in field) {
      kind.createEl("option", { text: kindNames[field.kind], value: field.kind });
      kind.disabled = true;
    } else if (scope) {
      kind.createEl("option", { text: "\u6587\u672C", value: "text" });
      kind.createEl("option", { text: "\u6570\u5B57", value: "number" });
      kind.value = scope === "sku" ? "text" : "number";
    } else {
      kind.createEl("option", { text: "\u5355\u884C\u6587\u672C", value: "short" });
      kind.createEl("option", { text: "\u591A\u884C\u6587\u672C", value: "long" });
      kind.value = (field == null ? void 0 : field.wide) ? "long" : "short";
    }
    const buttons = form.createEl("div", { cls: "pl-editor-actions" });
    const cancel = buttons.createEl("button", { text: "\u53D6\u6D88" });
    cancel.type = "button";
    cancel.onclick = () => modal.close();
    const submit = buttons.createEl("button", { cls: "mod-cta", text: "\u4FDD\u5B58" });
    submit.type = "submit";
    form.onsubmit = async (e) => {
      var _a;
      e.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      const label = name.value;
      const updated = field && "scope" in field ? { ...field, label } : scope ? { scope, key: "extra_" + uid(), label, kind: kind.value === "text" ? "text" : "number" } : { key: (_a = field == null ? void 0 : field.key) != null ? _a : `custom_${uid()}`, label, wide: kind.value === "long" };
      if (await this.save(updated)) {
        modal.close();
      } else {
        submit.disabled = false;
        name.focus();
      }
    };
    modal.open();
    name.focus();
  }
  remove(field, count) {
    const modal = new import_obsidian2.Modal(this.app);
    modal.titleEl.setText("\u79FB\u9664\u300C" + field.label + "\u300D\uFF1F");
    modal.contentEl.createEl("p", { text: count + " \u4EF6\u4EA7\u54C1\u5DF2\u586B\u5199\u8BE5\u5B57\u6BB5\u3002\u5DF2\u6709\u503C\u4F1A\u4FDD\u7559\u5728\u4EA7\u54C1\u5E93\u548C\u5B8C\u6574 JSON \u5907\u4EFD\u4E2D\uFF0C\u91CD\u65B0\u542F\u7528\u540E\u6062\u590D\u663E\u793A\u3002" });
    new import_obsidian2.Setting(modal.contentEl).addButton((b) => b.setButtonText("\u53D6\u6D88").onClick(() => modal.close())).addButton((b) => b.setButtonText("\u786E\u8BA4\u79FB\u9664").setWarning().onClick(async () => {
      b.setDisabled(true);
      if (await this.save({ ...field, removed: true })) modal.close();
      else b.setDisabled(false);
    }));
    modal.open();
  }
  async save(field) {
    const repo = this.library.repository;
    const ok = await repo.saveField(field);
    if (!ok) {
      new import_obsidian2.Notice("\u5B57\u6BB5\u672A\u4FDD\u5B58\uFF1A" + (repo.lastError instanceof Error ? repo.lastError.message : "\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650"));
      return false;
    }
    const top = this.containerEl.scrollTop;
    this.display();
    this.containerEl.scrollTop = top;
    return true;
  }
};

// src/main.ts
var import_obsidian10 = require("obsidian");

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
function normalizeStoredProduct(raw, version) {
  const product = version === 0 ? normalizeLegacyProduct(raw) : normalizeCurrentProduct(raw);
  if (version < 3) {
    for (const sku of product.skus) for (const row of sku.rows) {
      for (const key of ["U", "AB", "AC", "AE", "AF", "AG", "AH", "AK", "AL", "AM", "profitRate", "afterRate"]) {
        delete row[key];
      }
    }
  }
  return product;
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
function normalizeData(checked) {
  const { version, products: rawProducts, fields, skuFields, viewMode } = checked;
  const products = rawProducts.map((p) => normalizeStoredProduct(p, version));
  const invalid = validateProducts(products);
  if (invalid) throw new Error(invalid);
  return { schemaVersion: SCHEMA_VERSION, products, viewMode, fields, skuFields };
}
function readCurrentData(raw) {
  if (raw == null) throw new Error("\u672A\u627E\u5230\u4EA7\u54C1\u5E93\u6570\u636E\u6587\u4EF6");
  const checked = checkProductData(raw);
  if (checked.status === "error") throw new Error(checked.error);
  if (checked.version !== SCHEMA_VERSION) throw new Error("\u53D1\u73B0\u65E7\u7248\u6570\u636E\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\u63D2\u4EF6\u4EE5\u5907\u4EFD\u5E76\u5347\u7EA7");
  const invalid = validateProducts(checked.products);
  if (invalid) throw new Error("\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A" + invalid);
  return normalizeData(checked);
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
  const { version } = checked;
  let candidate;
  try {
    candidate = normalizeData(checked);
  } catch (e) {
    return { status: "error", error: "\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A" + errorMessage(e) };
  }
  if (version === SCHEMA_VERSION) return { status: "ok", data: candidate };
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
  var _a, _b;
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
    requireSkus: version > 0,
    requireRows: version > 0
  });
  if (rawShapeError) {
    return { status: "error", error: `\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u635F\u574F\uFF1A${rawShapeError}` };
  }
  try {
    let checkValues2 = function(record, scope) {
      for (const [key, v] of Object.entries(record)) {
        const f = definitions.get(key);
        if (version < 3 && key === "qty" && v != null && v !== "") {
          const qty = typeof v === "string" ? Number(v.replace(/,/g, "")) : v;
          if (!Number.isSafeInteger(qty)) throw new Error("\u65E7\u5E93\u5B58\u5728\u65E0\u6548\u4EF6\u6570\uFF0C\u5DF2\u505C\u6B62\u5347\u7EA7\uFF0C\u8BF7\u6838\u5BF9\u539F\u6570\u636E");
        }
        if (!key.startsWith("extra_") && (!f || version < 3)) continue;
        if (!f || f.scope !== scope) throw new Error("SKU \u5B57\u6BB5\u7F3A\u5C11\u5B9A\u4E49\u6216\u5C42\u7EA7\u4E0D\u7B26");
        if (f.kind === "count" ? !Number.isSafeInteger(v) || Number(v) < 1 : v !== null && (f.kind === "text" ? typeof v !== "string" : !Number.isFinite(v))) {
          throw new Error("SKU \u5B57\u6BB5\u300C" + f.label + "\u300D\u7684\u503C\u65E0\u6548");
        }
      }
    };
    var checkValues = checkValues2;
    const fields = readFields(parsed.fields);
    const skuFields = readSkuFields(parsed.skuFields, fields);
    const definitions = new Map(skuFields.map((f) => [f.key, f]));
    const keys = new Set(fields.map((f) => f.key));
    for (const p of rawProducts) {
      for (const sku of (_a = p.skus) != null ? _a : []) {
        checkValues2(sku, "sku");
        for (const row of (_b = sku.rows) != null ? _b : []) checkValues2(row, "row");
      }
      if (Object.keys(customValues(p)).some((k) => !keys.has(k))) throw new Error("\u81EA\u5B9A\u4E49\u5C5E\u6027\u7F3A\u5C11\u5B57\u6BB5\u5B9A\u4E49");
    }
    return { status: "valid", version, products: rawProducts, fields, skuFields, viewMode: normalizeViewMode(parsed.viewMode) };
  } catch (e) {
    return { status: "error", error: errorMessage(e) };
  }
}

// src/storage/repository.ts
function cloneData(data) {
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (e) {
    return { ...data, products: [...data.products] };
  }
}
var Repository = class {
  constructor(initial, writer, backup) {
    this.writer = writer;
    this.backup = backup;
    this.listeners = /* @__PURE__ */ new Set();
    this.drafts = /* @__PURE__ */ new Set();
    this.invalidFile = false;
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
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  beginEdit() {
    const key = Symbol();
    this.drafts.add(key);
    return () => this.drafts.delete(key);
  }
  enqueue(operation, notify = true) {
    const task = async () => {
      try {
        this.snapshot = await operation();
        this._lastError = null;
      } catch (e) {
        this._lastError = e;
        return false;
      }
      if (notify) for (const listener of this.listeners) {
        try {
          listener();
        } catch (e) {
          console.error("\u4EA7\u54C1\u5E93\u89C6\u56FE\u66F4\u65B0\u5931\u8D25", e);
        }
      }
      return true;
    };
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  refresh(read) {
    const checkDrafts = () => {
      if (this.drafts.size) throw new Error("\u6709\u7F16\u8F91\u7A97\u53E3\u5C1A\u672A\u5173\u95ED\uFF0C\u8BF7\u5148\u4FDD\u5B58\u6216\u53D6\u6D88\u7F16\u8F91");
    };
    return this.enqueue(async () => {
      checkDrafts();
      let next;
      try {
        const raw = await read();
        const empty = !this.snapshot.products.length && !this.snapshot.fields && !this.snapshot.skuFields;
        next = raw == null && empty ? this.snapshot : readCurrentData(raw);
      } catch (e) {
        this.invalidFile = true;
        const reason = e instanceof Error ? e.message : "\u8BFB\u53D6\u5931\u8D25";
        throw new Error(reason + "\u3002\u5DF2\u6682\u505C\u5199\u5165\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u540E\u518D\u6B21\u5237\u65B0");
      }
      checkDrafts();
      this.invalidFile = false;
      return next;
    });
  }
  async save(next, beforeWrite) {
    if (this.invalidFile) throw new Error("\u4E0A\u6B21\u5237\u65B0\u672A\u6210\u529F\uFF0C\u8BF7\u4FEE\u590D\u6570\u636E\u6587\u4EF6\u5E76\u518D\u6B21\u5237\u65B0\u540E\u4FDD\u5B58");
    if (beforeWrite) await beforeWrite(this.snapshot);
    await this.writer(next);
    return next;
  }
  mutate(mutator, beforeWrite) {
    return this.enqueue(async () => {
      const draft = cloneData(this.snapshot);
      return this.save(normalizeCandidate(mutator(draft) || draft), beforeWrite);
    });
  }
  updateProduct(product, expected) {
    return this.mutate((draft) => {
      const idx = draft.products.findIndex((p) => p.id === product.id);
      if (expected && JSON.stringify(draft.products[idx]) !== JSON.stringify(expected)) {
        throw new Error("\u6B64\u4EA7\u54C1\u5DF2\u53D8\u66F4\u6216\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u6838\u5BF9\u540E\u4FDD\u5B58");
      }
      if (idx >= 0) draft.products[idx] = product;
      else draft.products.unshift(product);
    });
  }
  updateSelected(products, field, value) {
    const expected = new Map(products.map((p) => [p.id, p[field]]));
    if (!this.backup || !value.trim() || !expected.size || expected.size !== products.length) {
      return Promise.resolve(false);
    }
    return this.mutate((draft) => {
      const matched = draft.products.filter((p) => expected.has(p.id));
      if (matched.length !== expected.size || new Set(matched.map((p) => p.id)).size !== expected.size) {
        throw new Error("\u5F85\u4FEE\u6539\u4EA7\u54C1\u7F3A\u5931\u6216 ID \u91CD\u590D");
      }
      const now = Date.now();
      for (const p of matched) {
        if (expected.get(p.id) !== p[field]) throw new Error("\u5F85\u4FEE\u6539\u7684\u5B57\u6BB5\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
        p[field] = value.trim();
        p.updatedAt = now;
      }
    }, this.backup);
  }
  deleteProduct(id) {
    return this.mutate((draft) => {
      draft.products = draft.products.filter((p) => p.id !== id);
    });
  }
  setViewMode(viewMode) {
    return this.enqueue(() => this.save({ ...this.snapshot, viewMode }), false);
  }
  replaceProducts(products) {
    return this.mutate((draft) => {
      draft.products = products;
    });
  }
  saveField(field) {
    return this.mutate((draft) => {
      const fields = readFields(draft.fields);
      if ("scope" in field) {
        const list = readSkuFields(draft.skuFields, fields);
        const prev = list.find((f) => f.key === field.key);
        if (prev && (prev.scope !== field.scope || prev.kind !== field.kind)) throw new Error("\u5DF2\u4FDD\u5B58\u5B57\u6BB5\u4E0D\u80FD\u53D8\u66F4\u7C7B\u578B\u6216\u5C42\u7EA7");
        if (prev) Object.assign(prev, field, { removed: !!field.removed });
        else list.push(field);
        draft.skuFields = readSkuFields(list, fields);
        return;
      }
      const index = fields.findIndex((f) => f.key === field.key);
      if (index < 0) fields.push(field);
      else fields[index] = field;
      draft.fields = readFields(fields);
      readSkuFields(draft.skuFields, draft.fields);
    });
  }
  importProducts(incoming, fields, skuFields) {
    return this.mutate((draft) => {
      const local = readFields(draft.fields);
      if (fields) {
        const additions = fields.filter((f) => isCustom(f.key) && !local.some((l) => l.key === f.key));
        draft.fields = readFields(!draft.products.length && JSON.stringify(local) === JSON.stringify(PRODUCT_TEXT_FIELDS) ? fields : local.concat(additions));
      }
      const attrs = readFields(draft.fields);
      const merged = readSkuFields(draft.skuFields, attrs);
      const defaults = !draft.products.length && JSON.stringify(merged) === JSON.stringify(SKU_FIELDS);
      for (const field of skuFields != null ? skuFields : []) {
        const prev = merged.find((f) => f.key === field.key);
        if (!prev) merged.push(field);
        else if (prev.kind !== field.kind || prev.scope !== field.scope) throw new Error("SKU \u5B57\u6BB5\u7C7B\u578B\u51B2\u7A81");
      }
      draft.skuFields = readSkuFields(defaults && skuFields ? skuFields : merged, attrs);
      const map = new Map(draft.products.map((p) => [p.id, p]));
      for (const p of incoming) {
        const old = map.get(p.id);
        map.set(p.id, old ? { ...customValues(old), ...p } : p);
      }
      draft.products = Array.from(map.values());
    });
  }
};
function normalizeCandidate(result) {
  const schemaVersion = typeof result.schemaVersion === "number" ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    fields: result.fields,
    skuFields: result.skuFields,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || "masonry"
  };
}

// src/ui/library.ts
var import_obsidian9 = require("obsidian");

// src/domain/filter.ts
var ATTRIBUTE_FILTER_KEYS = ["status", "priority", "category", "brand", "form", "audience"];
function filterFields(fields) {
  return fields.filter((f) => !f.removed && (isCustom(f.key) ? !f.wide : ATTRIBUTE_FILTER_KEYS.some((k) => k === f.key)));
}
function emptyFilter() {
  return { status: "", priority: "", category: "", brand: "", form: "", audience: "", skuQuery: "" };
}
function compareKey(v) {
  if (typeof v !== "string") return "";
  return v.trim().toLowerCase();
}
function isFilterActive(f) {
  return !!f.incomplete || Object.values(f).some((v) => compareKey(v) !== "");
}
function collectFilterOptions(products, key) {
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
  return out;
}
function currentFilters(products, fields, previous) {
  const filter = emptyFilter();
  filter.skuQuery = previous.skuQuery;
  if (previous.incomplete) filter.incomplete = true;
  const groups = filterFields(fields).map((field) => {
    var _a;
    const options = collectFilterOptions(products, field.key);
    const active = compareKey(previous[field.key]);
    if (active) filter[field.key] = (_a = options.find((v) => compareKey(v) === active)) != null ? _a : "";
    return { ...field, options };
  });
  return { filter, groups };
}
function productMatchesAttributes(product, filter, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  for (const { key, removed } of fields) {
    if (removed || !(key in filter)) continue;
    const wanted = compareKey(filter[key]);
    if (!wanted) continue;
    const actual = compareKey(product[key]);
    if (actual !== wanted) return false;
  }
  if (filter.incomplete && !missingFields(product, fields, skuFields).length) return false;
  if (filter.skuQuery) {
    const q = compareKey(filter.skuQuery);
    if (!q) return true;
    if (!skuSearch(product, skuFields).includes(q)) return false;
  }
  return true;
}
function skuSearch(product, fields) {
  const searchable = fields.filter((f) => !f.removed && (f.kind === "text" || f.key.startsWith("extra_")));
  return product.skus.flatMap((s) => searchable.flatMap((f) => f.scope === "sku" ? [fieldValue(s, f)] : s.rows.map((r) => fieldValue(r, f)))).join(" ").toLowerCase();
}
function productMatchesText(product, query, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  const q = compareKey(query);
  if (!q) return true;
  const skuText = skuSearch(product, skuFields);
  const attrs = fields.filter((f) => !f.removed && (f.key === "brand" || f.key === "category" || isCustom(f.key)));
  const hay = [product.name, product.description, ...attrs.map((f) => product[f.key]), skuText].join(" ").toLowerCase();
  return hay.includes(q);
}
function filterProducts(products, filter, query = "", fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  return products.filter((p) => productMatchesText(p, query, fields, skuFields) && productMatchesAttributes(p, filter, fields, skuFields));
}

// src/ui/filter-panel.ts
var import_obsidian3 = require("obsidian");
var FilterPanel = class extends import_obsidian3.Modal {
  constructor(app, groups, filter, matched, apply, dismissed) {
    super(app);
    this.groups = groups;
    this.filter = filter;
    this.matched = matched;
    this.apply = apply;
    this.dismissed = dismissed;
    this.options = [];
  }
  onOpen() {
    this.titleEl.setText("\u7B5B\u9009\u4EA7\u54C1");
    this.modalEl.addClass("pl-filter-modal");
    const root = this.contentEl;
    root.addClass("pl-panel");
    this.search = root.createEl("input", {
      type: "search",
      attr: { placeholder: "\u641C\u7D22\u54C1\u724C\u3001\u54C1\u7C7B\u7B49\u9009\u9879", "aria-label": "\u641C\u7D22\u7B5B\u9009\u9009\u9879" }
    });
    this.search.oninput = () => this.renderGroups();
    this.incomplete = root.createEl("button", { text: "\u4EC5\u770B\u8D44\u6599\u5F85\u6838\u5BF9", cls: "pl-option" });
    this.incomplete.onclick = () => {
      this.filter.incomplete = !this.filter.incomplete;
      this.sync(true);
    };
    this.list = root.createEl("div", { cls: "pl-option-list" });
    const footer = root.createEl("div", { cls: "pl-panel-footer" });
    this.clear = footer.createEl("button", { text: "\u6E05\u9664\u7B5B\u9009", cls: "pl-clear" });
    this.clear.onclick = () => {
      this.filter = emptyFilter();
      this.search.value = "";
      this.renderGroups(true);
      this.search.focus();
    };
    this.count = footer.createEl("span", { attr: { "aria-live": "polite" } });
    footer.createEl("button", { text: "\u5B8C\u6210", cls: "mod-cta" }).onclick = () => this.close();
    this.renderGroups();
    this.search.focus();
  }
  refresh(groups, filter, matched) {
    this.matched = matched;
    this.groups = groups;
    this.filter = filter;
    this.renderGroups();
  }
  renderGroups(changed = false) {
    this.list.empty();
    this.options = [];
    const query = compareKey(this.search.value);
    for (const group of this.groups) {
      const values = group.options.filter((v) => compareKey(v).includes(query) || compareKey(group.label).includes(query));
      if (!values.length) continue;
      const section = this.list.createEl("section", { attr: { "aria-label": group.label } });
      section.createEl("h4", { text: group.label });
      for (const value of values) {
        const button = section.createEl("button", { cls: "pl-option", text: value });
        button.onclick = () => {
          this.filter[group.key] = this.filter[group.key] === value ? "" : value;
          this.sync(true);
        };
        this.options.push({ group, value, button });
      }
    }
    if (!this.options.length) this.list.createEl("p", { text: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9009\u9879" : "\u6682\u65E0\u53EF\u7B5B\u9009\u7684\u5C5E\u6027\u503C" });
    this.sync(changed);
  }
  sync(changed) {
    this.incomplete.setAttribute("aria-pressed", String(!!this.filter.incomplete));
    for (const { group, value, button } of this.options) {
      button.setAttribute("aria-pressed", String(this.filter[group.key] === value));
    }
    this.clear.disabled = !isFilterActive(this.filter);
    if (changed) this.matched = this.apply(this.filter);
    this.count.setText("\u5339\u914D " + this.matched + " \u4EF6");
  }
  onClose() {
    this.dismissed();
    this.contentEl.empty();
  }
};

// src/ui/table.ts
var import_obsidian4 = require("obsidian");
function sheetLayout(fields, skuFields = SKU_FIELDS) {
  const status = fields.filter((f) => f.key === "status");
  const tail = [
    ...fields.filter((f) => f.key === "brand"),
    ...fields.filter((f) => f.key === "category"),
    ...fields.filter((f) => isCustom(f.key))
  ];
  const priority = ["spec", "code", "qty", "supplyPrice", "tmallPrice", "AC", "AF", "profitRate", "AG", "afterRate"];
  const active = skuFields.filter((f) => !f.removed);
  const details = [
    ...priority.flatMap((key) => active.filter((f) => f.key === key)),
    ...active.filter((f) => !priority.includes(f.key))
  ];
  const columns = [
    "\u4EA7\u54C1",
    ...status.map((f) => f.label),
    ...details.map((f) => f.label + (unit(f) ? " (" + unit(f) + ")" : "")),
    "\u9884\u8B66",
    ...tail.map((f) => f.label),
    "\u8D44\u6599\u5F85\u6838\u5BF9"
  ];
  return { status, tail, columns, details };
}
function tableLines(products, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  const layout = sheetLayout(fields, skuFields);
  const lines = [];
  for (const p of products) {
    const head = [p.name, ...layout.status.map((f) => {
      var _a;
      return (_a = p[f.key]) != null ? _a : "";
    })];
    const tail = [...layout.tail.map((f) => {
      var _a;
      return (_a = p[f.key]) != null ? _a : "";
    }), missingFields(p, fields, skuFields).join("\u3001")];
    if (!p.skus.length) {
      lines.push({ product: p, cells: [...head, ...Array(layout.details.length).fill(null), "", ...tail] });
    }
    for (const sku of p.skus) {
      for (const row of sku.rows) {
        const values = layout.details.map((f) => entryValue(f.scope === "sku" ? sku : row, f));
        lines.push({ product: p, cells: [...head, ...values, priceWarning(row, skuFields), ...tail] });
      }
    }
  }
  return lines;
}
function copyText(lines, columns = sheetLayout(PRODUCT_TEXT_FIELDS).columns) {
  const values = lines.map((line) => line.cells.map((v) => {
    const text = String(v != null ? v : "").replace(/[\r\n\t]+/g, " ");
    return typeof v === "string" && /^\s*[=+@-]/.test(text) ? "'" + text : text;
  }));
  return [columns, ...values].map((row) => row.join("	")).join("\r\n");
}
function renderTable(root, products, app, repo, actions) {
  const fields = activeFields(repo.data.fields);
  const { columns } = sheetLayout(fields, repo.data.skuFields);
  const lines = tableLines(products, fields, repo.data.skuFields);
  const editable = fields.filter((f) => ["status", "brand", "category"].includes(f.key) || isCustom(f.key) && !f.wide);
  const selected = /* @__PURE__ */ new Set();
  let visible = new Set(products);
  let countRows = lines.length;
  const bar = root.createEl("div", { cls: "pl-sheet-tools" });
  bar.createEl("span", { text: "\u6309\u4EA7\u54C1\u52FE\u9009 \xB7 \u70B9\u51FB\u5217\u540D\u6392\u5E8F" });
  const count = bar.createEl("span", { attr: { "aria-live": "polite" } });
  const copy = bar.createEl("button", { cls: "pl-btn" });
  const batch = bar.createEl("button", { cls: "pl-btn", text: "\u6279\u91CF\u4FEE\u6539" });
  const wrap = root.createEl("div", { cls: "pl-sheet-scroll", attr: { tabindex: "0", "aria-label": "\u4EA7\u54C1\u4E0E\u4EF7\u683C\u6863" } });
  const table = wrap.createEl("table", { cls: "pl-sheet" });
  const header = table.createEl("thead").createEl("tr");
  const master = header.createEl("th").createEl("input", { type: "checkbox", attr: { "aria-label": "\u5168\u9009\u5F53\u524D\u7ED3\u679C\u4E2D\u7684\u4EA7\u54C1" } });
  const body = table.createEl("tbody");
  const checks = /* @__PURE__ */ new Map();
  const sync = () => {
    master.checked = selected.size === visible.size;
    master.indeterminate = !!selected.size && !master.checked;
    batch.disabled = !selected.size || !editable.length;
    count.setText(countRows + " \u884C \xB7 \u5DF2\u9009 " + selected.size + " \u4EF6\u4EA7\u54C1");
    copy.setText(selected.size ? "\u590D\u5236\u6240\u9009" : "\u590D\u5236\u8868\u683C");
  };
  const select = (p, checked) => {
    if (checked) selected.add(p);
    else selected.delete(p);
    for (const box of checks.get(p) || []) box.checked = checked;
  };
  master.onchange = () => {
    visible.forEach((p) => select(p, master.checked));
    sync();
  };
  copy.onclick = async () => {
    const include = selected.size ? selected : visible;
    const rows = lines.filter((line) => include.has(line.product));
    try {
      await navigator.clipboard.writeText(copyText(rows, columns));
      new import_obsidian4.Notice("\u5DF2\u590D\u5236 " + rows.length + " \u884C\uFF0C\u53EF\u7C98\u8D34\u5230 Excel");
    } catch (e) {
      new import_obsidian4.Notice("\u526A\u8D34\u677F\u4E0D\u53EF\u7528\uFF0C\u8BF7\u6539\u7528\u5BFC\u51FA\u8868\u683C");
    }
  };
  batch.onclick = () => editSelected(app, repo, [...selected], editable);
  const trs = /* @__PURE__ */ new Map();
  for (const line of lines) {
    const p = line.product;
    const tr = body.createEl("tr");
    trs.set(line, tr);
    const check = tr.createEl("td").createEl("input", { type: "checkbox", attr: { "aria-label": "\u9009\u62E9\u4EA7\u54C1 " + p.name } });
    if (!checks.has(p)) checks.set(p, []);
    checks.get(p).push(check);
    check.onchange = () => {
      select(p, check.checked);
      sync();
    };
    line.cells.forEach((value, i) => {
      const cell = tr.createEl("td");
      if (i === 0) {
        cell.createEl("button", { text: p.name || "\u672A\u547D\u540D\u4EA7\u54C1", attr: { title: p.name } }).onclick = () => actions.detail(p);
        cell.createEl("button", { text: "\u7F16\u8F91", attr: { "aria-label": "\u7F16\u8F91 " + p.name } }).onclick = () => actions.edit(p);
      } else {
        cell.setText(String(value != null ? value : "") || "\u2014");
        if (typeof value === "number") cell.addClass("pl-number");
        if (columns[i] === "\u9884\u8B66" && value) cell.addClass("pl-alert");
      }
    });
  }
  let sorted = -1, direction = 1;
  const collator = new Intl.Collator("zh-CN", { numeric: true });
  columns.forEach((label, i) => {
    const th = header.createEl("th");
    th.createEl("button", { text: label }).onclick = () => {
      var _a;
      direction = sorted === i ? -direction : 1;
      sorted = i;
      (_a = header.querySelector("[aria-sort]")) == null ? void 0 : _a.removeAttribute("aria-sort");
      th.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
      lines.sort((a, b) => {
        const x = a.cells[i], y = b.cells[i];
        if (x === null || y === null) return Number(x === null) - Number(y === null);
        return direction * (typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y)));
      });
      for (const line of lines) body.appendChild(trs.get(line));
      wrap.scrollTop = 0;
    };
  });
  return (matches) => {
    for (const product of selected) select(product, false);
    visible = new Set(matches);
    bar.hidden = wrap.hidden = !matches.length;
    countRows = 0;
    for (const [line, tr] of trs) {
      const hidden = !visible.has(line.product);
      if (tr.hidden !== hidden) tr.hidden = hidden;
      if (!hidden) countRows++;
    }
    sync();
  };
}
function editSelected(app, repo, products, fields) {
  const modal = new DraftModal(app, repo);
  modal.contentEl.addClass("pl-batch");
  modal.titleEl.setText("\u6279\u91CF\u4FEE\u6539 \xB7 " + products.length + " \u4EF6\u4EA7\u54C1");
  const box = modal.contentEl;
  const field = box.createEl("select", { attr: { "aria-label": "\u8981\u4FEE\u6539\u7684\u5B57\u6BB5" } });
  for (const { key, label } of fields) {
    field.createEl("option", { text: label, value: key });
  }
  const input = box.createEl("input", { type: "text", attr: { placeholder: "\u8F93\u5165\u65B0\u503C", "aria-label": "\u65B0\u503C" } });
  const preview = box.createEl("div", { cls: "pl-batch-preview" });
  box.createEl("p", { cls: "pl-hint", text: "\u53EA\u66F4\u65B0\u9884\u89C8\u4E2D\u7684\u4EA7\u54C1\u3002\u5199\u5165\u524D\u4F1A\u8986\u76D6\u63D2\u4EF6\u76EE\u5F55\u4E2D\u7684 before-batch.json \u5907\u4EFD\u3002" });
  const save = box.createEl("button", { cls: "pl-btn pl-btn-primary" });
  const changes = () => products.filter((p) => p[field.value] !== input.value.trim());
  const update = () => {
    preview.empty();
    const changed = changes();
    for (const p of changed) {
      preview.createEl("div", { text: p.name + " \xB7 " + (p[field.value] || "\u672A\u586B") + " \u2192 " + (input.value.trim() || "\u2026") });
    }
    save.disabled = !input.value.trim() || !changed.length;
    save.setText("\u786E\u8BA4\u4FEE\u6539 " + changed.length + " \u4EF6\u4EA7\u54C1");
  };
  input.oninput = field.onchange = update;
  update();
  save.onclick = async () => {
    if (box.inert) return;
    box.inert = true;
    const ok = await repo.updateSelected(changes(), field.value, input.value);
    box.inert = false;
    if (ok) {
      modal.close();
      new import_obsidian4.Notice("\u6279\u91CF\u4FEE\u6539\u5DF2\u4FDD\u5B58");
    } else new import_obsidian4.Notice("\u6279\u91CF\u4FEE\u6539\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5907\u4EFD\u6743\u9650\u53CA\u6570\u636E\u662F\u5426\u5DF2\u53D8\u66F4");
  };
  modal.open();
}

// src/ui/price.ts
function renderPriceSummary(head, skus, layout, fields = SKU_FIELDS) {
  const rows = skus.flatMap((sku) => sku.rows);
  if (enabled("tmallPrice", fields)) {
    const prices = rows.map((r) => r.tmallPrice).filter((p) => p != null && p > 0);
    const main = head.createEl("div", { cls: "pl-price-main" });
    if (prices.length) {
      const min = Math.min(...prices), max = Math.max(...prices);
      main.createEl("span", { cls: "pl-price-value", text: "\xA5" + min });
      if (max > min) main.createEl("span", { cls: "pl-price-range", text: "\u2014 \xA5" + max });
    } else {
      main.createEl("span", { cls: "pl-price-empty", text: "\u6682\u65E0\u552E\u4EF7" });
    }
  }
  if (layout === "card") return;
  const sub = head.createEl("div", { cls: "pl-price-sub" });
  sub.createEl("span", { cls: "pl-price-count", text: skus.length + " SKU \xB7 " + rows.length + " \u6863" });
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
function buildExportCsv(products, fields = PRODUCT_TEXT_FIELDS, skuFields) {
  var _a;
  const fixed = /* @__PURE__ */ new Map([
    ["\u4EA7\u54C1", (p) => p.name],
    ["\u63CF\u8FF0", (p) => p.description],
    ["\u516D\u9762\u56FE", facesText],
    ["\u89C6\u9891", (p) => p.video]
  ]);
  const active = (skuFields != null ? skuFields : SKU_FIELDS).filter((f) => !f.removed);
  const columns = [];
  function addSku(f, label = f.label) {
    columns.push({ label, get: (_, sku, row) => {
      const record = f.scope === "sku" ? sku : row;
      return record ? fieldValue(record, f) : null;
    } });
  }
  for (const header of CSV_HEADERS) {
    const get = fixed.get(header);
    if (get) {
      columns.push({ label: header, get });
      continue;
    }
    const attr = PRODUCT_TEXT_FIELDS.find((f) => f.label === header);
    if (attr) {
      const field2 = fields.find((f) => f.key === attr.key && !f.removed);
      if (field2) columns.push({ label: field2.label, get: (p) => p[field2.key] });
      continue;
    }
    const key = header === "\u5229\u6DA6\u542B\u63D0\u6210\u63A8\u5E7F\u8D39" ? "AG" : (_a = SKU_FIELDS.find((f) => f.label === header)) == null ? void 0 : _a.key;
    const field = active.find((f) => f.key === key);
    if (field) addSku(field, skuFields ? field.label : header);
  }
  for (const f of fields) {
    if (!f.removed && isCustom(f.key)) columns.push({ label: f.label, get: (p) => p[f.key] });
  }
  if (skuFields) for (const f of active) {
    if (f.kind === "rate" || f.key.startsWith("extra_")) addSku(f);
  }
  const lines = [columns.map((c) => csvCell(c.label)).join(",")];
  for (const p of products) {
    const append = (sku, row) => {
      const values = columns.map((c) => c.get(p, sku, row));
      lines.push(values.map((v) => csvCell(typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" + v : v)).join(","));
    };
    if (!p.skus.length) append();
    for (const sku of p.skus) {
      if (!sku.rows.length) append(sku);
      for (const row of sku.rows) append(sku, row);
    }
  }
  return "\uFEFF" + lines.join("\r\n");
}

// src/ui/detail.ts
var import_obsidian6 = require("obsidian");

// src/ui/media.ts
var import_obsidian5 = require("obsidian");
function resolveSrc(app, src) {
  if (!src || typeof src !== "string") return "";
  const s = src.trim();
  if (!s) return "";
  if (/^(https?:\/\/|data:|blob:|file:\/\/|app:\/\/)/i.test(s)) return s;
  try {
    const file = app.vault.getAbstractFileByPath((0, import_obsidian5.normalizePath)(s));
    if (file instanceof import_obsidian5.TFile) return app.vault.adapter.getResourcePath(file.path);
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
  const path = (0, import_obsidian5.normalizePath)(folder);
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
  let path = (0, import_obsidian5.normalizePath)(`${dir}/${rawBase}${ext}`);
  let attempt = 0;
  while (app.vault.getAbstractFileByPath(path) || await app.vault.adapter.exists(path).catch(() => false)) {
    const suffix = uid().slice(-5);
    path = (0, import_obsidian5.normalizePath)(`${dir}/${rawBase}-${suffix}${ext}`);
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
      const normalized = (0, import_obsidian5.normalizePath)(path);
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
var MediaPickerModal = class extends import_obsidian5.FuzzySuggestModal {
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
var ProductDetailModal = class extends import_obsidian6.Modal {
  constructor(app, product, onEdit, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
    super(app);
    this.fields = fields;
    this.skuFields = skuFields;
    this.product = normalizeCurrentProduct(product);
    this.onEdit = onEdit;
  }
  onOpen() {
    const { contentEl } = this;
    const p = this.product;
    this.titleEl.setText(p.name || "\u672A\u547D\u540D\u4EA7\u54C1");
    contentEl.addClass("pl-detail");
    const top = contentEl.createEl("div", { cls: "pl-detail-actions" });
    top.createEl("span", { text: p.skus.length + " SKU \xB7 " + p.skus.reduce((n, sku) => n + sku.rows.length, 0) + " \u4E2A\u4EF7\u683C\u6863" });
    const editBtn = top.createEl("button", { cls: "pl-btn pl-btn-primary" });
    (0, import_obsidian6.setIcon)(editBtn.createEl("span"), "pencil");
    editBtn.createEl("span", { text: "\u7F16\u8F91\u4EA7\u54C1" });
    editBtn.addEventListener("click", () => {
      var _a;
      this.close();
      (_a = this.onEdit) == null ? void 0 : _a.call(this);
    });
    this.section("\u6982\u89C8", (body) => {
      const missing = missingFields(p, this.fields, this.skuFields);
      if (missing.length) body.createEl("div", { cls: "pl-hint", text: "\u5EFA\u8BAE\u8865\u5145\u6216\u6838\u5BF9\uFF1A" + missing.join("\u3001") });
      const meta = body.createEl("div", { cls: "pl-detail-meta" });
      for (const { key } of this.fields) {
        if (["status", "priority", "category", "brand", "form", "unit", "audience", "usage"].includes(key) && p[key]) {
          meta.createEl("span", { cls: "pl-meta-chip" + (key === "status" ? " is-status" : ""), text: p[key] });
        }
      }
    });
    this.section("\u529F\u6548\u4F7F\u7528\u8BF4\u660E", (body) => {
      const box = body.createEl("div", { cls: "pl-detail-text" });
      box.setText(p.description || "\uFF08\u672A\u586B\u5199\uFF09");
    });
    if (this.fields.length) this.section("\u4EA7\u54C1\u5C5E\u6027", (body) => {
      const rows = this.fields.filter((f) => p[f.key]);
      if (!rows.length) {
        body.createEl("div", { cls: "pl-detail-label", text: "\uFF08\u672A\u586B\u5199\u4EA7\u54C1\u5C5E\u6027\uFF09" });
        return;
      }
      const table = body.createEl("table", { cls: "pl-detail-table" });
      rows.forEach(({ key, label }) => {
        const tr = table.createEl("tr");
        tr.createEl("td", { cls: "pl-detail-key", text: label });
        tr.createEl("td", { cls: "pl-detail-val", text: p[key] });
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
          const preview = cell.createEl("button", {
            cls: "pl-face-preview",
            attr: { "aria-label": "\u653E\u5927" + it.label }
          });
          preview.onclick = () => {
            const viewer = new import_obsidian6.Modal(this.app);
            viewer.titleEl.setText(p.name + " \xB7 " + it.label);
            viewer.modalEl.addClass("pl-image-viewer");
            viewer.contentEl.createEl("img", { attr: { src: img.src, alt: it.label } });
            viewer.open();
          };
          const img = preview.createEl("img", { attr: { alt: it.label, loading: "lazy" } });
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
    this.section(
      "\u4EF7\u683C\u6C47\u603B",
      (body) => renderPriceSummary(body.createEl("div", { cls: "pl-price" }), p.skus, "detail", this.skuFields)
    );
    this.section("SKU \u660E\u7EC6\uFF08" + p.skus.length + "\uFF09", (body) => {
      if (!p.skus.length) {
        body.createEl("span", { cls: "pl-ph", text: "\u6682\u65E0 SKU" });
        return;
      }
      p.skus.forEach((s, si) => {
        const sku = body.createEl("div", { cls: "pl-detail-sku" });
        const head = sku.createEl("div", { cls: "pl-sku-head" });
        head.createEl("span", { cls: "pl-sku-title", text: "SKU " + (si + 1) + (s.spec ? " \xB7 " + s.spec : "") });
        const info = sku.createEl("div", { cls: "pl-detail-sku-info" });
        for (const field of visibleFields("sku", this.skuFields)) {
          const value = displayValue(s, field);
          if (value) info.createEl("span", { cls: "pl-meta-chip", text: field.label + " " + value });
        }
        const columns = visibleFields("row", this.skuFields);
        const wrap = sku.createEl("div", { cls: "pl-tier-scroll", attr: { tabindex: "0" } });
        const table = wrap.createEl("table", { cls: "pl-detail-table pl-detail-price-table" });
        const header = table.createEl("thead").createEl("tr");
        for (const f of columns) header.createEl("th", { text: f.label });
        header.createEl("th", { text: "\u9884\u8B66" });
        const tbody = table.createEl("tbody");
        for (const row of s.rows) {
          const tr = tbody.createEl("tr");
          for (const f of columns) tr.createEl("td", { text: displayValue(row, f) || "\u2014" });
          tr.createEl("td", { text: priceWarning(row, this.skuFields) });
        }
      });
    });
  }
  section(title, build) {
    const sec = this.contentEl.createEl("div", { cls: "pl-section" });
    sec.createEl("div", { cls: "pl-section-title", text: title });
    const body = sec.createEl("div", { cls: "pl-section-body" });
    return build(body);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/ui/editor.ts
var import_obsidian8 = require("obsidian");

// src/ui/sku-editor.ts
var import_obsidian7 = require("obsidian");
var SkuEditor = class {
  constructor(app, root, skus, fields = SKU_FIELDS) {
    this.app = app;
    this.skus = skus;
    this.fields = fields;
    this.panels = /* @__PURE__ */ new Map();
    this.links = /* @__PURE__ */ new Map();
    root.addClass("pl-sku-editor");
    const bar = root.createEl("div", { cls: "pl-sku-bar" });
    bar.createEl("span", { cls: "pl-hint", text: "\u5404\u6863\u72EC\u7ACB\u624B\u586B\uFF0C\u7559\u7A7A\u8868\u793A\u672A\u586B\u5199\u3002\u53EF\u5728\u8BBE\u7F6E\u7684 SKU \u6807\u7B7E\u7BA1\u7406\u5B57\u6BB5\u3002" });
    bar.createEl("button", { cls: "pl-btn mod-cta", text: "+ \u6DFB\u52A0 SKU" }).onclick = () => this.insert(emptySku(), skus.length);
    this.blank = root.createEl("div", { cls: "pl-sku-blank", text: "\u6682\u65E0 SKU\uFF0C\u53EF\u4EE5\u76F4\u63A5\u4FDD\u5B58\u4EA7\u54C1\u3002" });
    const layout = root.createEl("div", { cls: "pl-sku-layout" });
    this.nav = layout.createEl("nav", { cls: "pl-sku-nav", attr: { "aria-label": "\u9009\u62E9 SKU" } });
    this.main = layout.createEl("div", { cls: "pl-sku-main" });
    this.refresh(skus[0]);
  }
  validate() {
    for (const [sku, panel] of this.panels) {
      if (panel.querySelector("input:invalid")) {
        this.select(sku);
        return this.check(panel);
      }
    }
    return true;
  }
  check(parent) {
    const invalid = parent.querySelector("input:invalid");
    if (!invalid) return true;
    invalid.focus();
    invalid.reportValidity();
    return false;
  }
  insert(sku, index) {
    var _a, _b;
    this.skus.splice(index, 0, sku);
    this.refresh(sku);
    (_b = (_a = this.panels.get(sku)) == null ? void 0 : _a.querySelector("input")) == null ? void 0 : _b.select();
  }
  refresh(selected) {
    this.nav.empty();
    this.links.clear();
    this.blank.hidden = !!selected;
    this.nav.parentElement.hidden = !selected;
    for (const sku of this.skus) {
      const button = this.nav.createEl("button");
      button.onclick = () => this.select(sku);
      button.onkeydown = (event) => {
        var _a;
        const offset = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
        if (!offset) return;
        event.preventDefault();
        const next = this.skus[this.skus.indexOf(sku) + offset];
        if (!next) return;
        this.select(next);
        (_a = this.links.get(next)) == null ? void 0 : _a.focus();
      };
      this.links.set(sku, button);
      this.label(sku);
    }
    this.select(selected);
  }
  label(sku) {
    const button = this.links.get(sku);
    const code = enabled("code", this.fields) ? sku.code.trim() : "";
    const index = this.skus.indexOf(sku) + 1;
    button.empty();
    button.createEl("strong", { text: index + " \xB7 " + (sku.spec.trim() || "\u672A\u586B\u89C4\u683C") });
    button.createEl("small", { text: (code ? code + " \xB7 " : "") + sku.rows.length + " \u6863" });
    button.title = [sku.spec, code].filter(Boolean).join(" \xB7 ");
  }
  select(sku) {
    var _a;
    if (this.active) {
      (_a = this.links.get(this.active)) == null ? void 0 : _a.removeAttribute("aria-current");
      const prev = this.panels.get(this.active);
      if (prev) prev.hidden = true;
    }
    this.active = sku;
    if (!sku) return;
    const button = this.links.get(sku);
    button.setAttribute("aria-current", "true");
    if (this.panels.size && (this.nav.scrollWidth > this.nav.clientWidth || this.nav.scrollHeight > this.nav.clientHeight)) {
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    if (!this.panels.has(sku)) this.render(sku);
    this.panels.get(sku).hidden = false;
  }
  render(sku) {
    const panel = this.main.createEl("div");
    this.panels.set(sku, panel);
    const bar = panel.createEl("div", { cls: "pl-sku-bar" });
    bar.createEl("strong", { text: "\u89C4\u683C\u8D44\u6599" });
    bar.createEl("button", { text: "\u590D\u5236 SKU", attr: { title: "\u8FDE\u540C\u7F16\u7801\u3001\u6761\u5F62\u7801\u548C\u6240\u6709\u4EF7\u683C\u6863\u590D\u5236" } }).onclick = () => {
      if (this.check(panel)) this.insert(copySku(sku), this.skus.indexOf(sku) + 1);
    };
    bar.createEl("button", { cls: "pl-btn-danger", text: "\u5220\u9664 SKU" }).onclick = () => {
      const modal = new import_obsidian7.Modal(this.app);
      modal.titleEl.setText("\u5220\u9664 SKU \u548C\u5168\u90E8\u4EF7\u683C\u6863\uFF1F");
      modal.contentEl.createEl("p", { text: "\u5C06\u79FB\u9664\u300C" + (sku.spec || "SKU " + (this.skus.indexOf(sku) + 1)) + "\u300D\u53CA\u5176 " + sku.rows.length + " \u4E2A\u4EF7\u683C\u6863\u3002\u4FDD\u5B58\u4EA7\u54C1\u540E\u751F\u6548\u3002" });
      const actions = modal.contentEl.createEl("div", { cls: "pl-editor-actions" });
      actions.createEl("button", { text: "\u53D6\u6D88" }).onclick = () => modal.close();
      actions.createEl("button", { cls: "mod-warning", text: "\u786E\u8BA4\u5220\u9664" }).onclick = () => {
        var _a, _b, _c, _d;
        modal.close();
        const index = this.skus.indexOf(sku);
        this.skus.splice(index, 1);
        panel.remove();
        this.panels.delete(sku);
        this.refresh((_a = this.skus[index]) != null ? _a : this.skus[index - 1]);
        if (this.active) (_b = this.links.get(this.active)) == null ? void 0 : _b.focus();
        else (_d = (_c = this.blank.parentElement) == null ? void 0 : _c.querySelector(".pl-sku-bar button")) == null ? void 0 : _d.focus();
      };
      modal.open();
    };
    const info = panel.createEl("div", { cls: "pl-spec-grid" });
    for (const f of visibleFields("sku", this.fields)) {
      this.input(info, sku, f, () => this.label(sku));
    }
    const tools = panel.createEl("div", { cls: "pl-sku-bar" });
    tools.createEl("strong", { text: "\u4EF7\u683C\u6863" });
    const add = tools.createEl("button", { text: "+ \u65B0\u589E\u6863\u4F4D" });
    const tips = panel.createEl("div", { cls: "pl-tier-tips", attr: { "aria-live": "polite" } });
    const scroll = panel.createEl("div", { cls: "pl-tier-scroll", attr: { tabindex: "0", "aria-label": "\u624B\u586B\u4EF7\u683C\u6863" } });
    const table = scroll.createEl("table", { cls: "pl-tiers" });
    const header = table.createEl("thead").createEl("tr");
    const columns = visibleFields("row", this.fields);
    for (const f of columns) {
      header.createEl("th", { text: f.label + (unit(f) ? " (" + unit(f) + ")" : ""), attr: { scope: "col" } });
    }
    header.createEl("th", { text: "\u64CD\u4F5C", attr: { scope: "col" } });
    const body = table.createEl("tbody");
    const update = () => {
      var _a;
      const counts = /* @__PURE__ */ new Map();
      for (const row of sku.rows) counts.set(row.qty, ((_a = counts.get(row.qty)) != null ? _a : 0) + 1);
      const repeated = [...counts].filter(([, count]) => count > 1).map(([qty]) => qty + " \u4EF6");
      tips.setText(repeated.length ? repeated.join("\u3001") + " \u6709\u91CD\u590D\u6863\u4F4D\uFF0C\u4ECD\u53EF\u4FDD\u5B58\u3002" : "");
      sku.rows.forEach((row, i) => {
        const tr = body.rows[i];
        tr.classList.toggle("is-repeat", counts.get(row.qty) > 1);
        const remove = tr.querySelector(".pl-btn-danger");
        remove.disabled = sku.rows.length === 1;
        remove.title = remove.disabled ? "\u6BCF\u4E2A SKU \u81F3\u5C11\u4FDD\u7559\u4E00\u6863" : "\u5220\u9664\u6B64\u4EF7\u683C\u6863";
        tr.querySelector(".pl-alert").setText(priceWarning(row, this.fields));
      });
      this.label(sku);
    };
    const addLine = (row, index) => {
      const tr = body.insertRow(index);
      for (const f of columns) {
        this.input(tr.createEl("td"), row, f, () => {
          if (f.key === "qty") update();
          else tr.querySelector(".pl-alert").setText(priceWarning(row, this.fields));
        });
      }
      const actions = tr.createEl("td", { cls: "pl-tier-actions" });
      actions.createEl("span", { cls: "pl-alert" });
      actions.createEl("button", { text: "\u590D\u5236", attr: { "aria-label": "\u590D\u5236\u6B64\u4EF7\u683C\u6863" } }).onclick = () => {
        if (this.check(tr)) insertRow(copyRow(row), sku.rows.indexOf(row) + 1);
      };
      actions.createEl("button", { text: "\u5220\u9664", cls: "pl-btn-danger", attr: { "aria-label": "\u5220\u9664\u6B64\u4EF7\u683C\u6863" } }).onclick = () => {
        var _a;
        if (sku.rows.length < 2) return;
        const index2 = sku.rows.indexOf(row);
        sku.rows.splice(index2, 1);
        tr.remove();
        update();
        (_a = body.rows[Math.min(index2, sku.rows.length - 1)].querySelector("input")) == null ? void 0 : _a.focus();
      };
      return tr;
    };
    const insertRow = (row, index) => {
      var _a;
      sku.rows.splice(index, 0, row);
      const tr = addLine(row, index);
      update();
      scroll.scrollLeft = 0;
      (_a = tr.querySelector("input")) == null ? void 0 : _a.select();
    };
    sku.rows.forEach(addLine);
    add.onclick = () => insertRow(emptyRow(), sku.rows.length);
    update();
  }
  input(parent, record, f, change) {
    const label = parent.createEl("label");
    label.createEl("span", { text: f.label });
    const input = label.createEl("input", { type: "text", attr: { "aria-label": f.label, "data-field": f.key } });
    input.value = displayValue(record, f);
    input.placeholder = f.kind === "discount" ? "\u5982 8\u6298" : f.kind === "percent" ? "\u5982 5%" : unit(f) || "\u2014";
    if (f.kind !== "text") input.inputMode = f.kind === "count" ? "numeric" : "decimal";
    input.oninput = () => {
      try {
        Reflect.set(record, f.key, parseValue(input.value, f));
        input.setCustomValidity("");
        input.removeAttribute("aria-invalid");
      } catch (error) {
        input.setCustomValidity(error instanceof Error ? error.message : "\u683C\u5F0F\u6709\u8BEF");
        input.setAttribute("aria-invalid", "true");
        return;
      }
      change();
    };
    input.onblur = () => {
      if (input.validity.valid) input.value = displayValue(record, f);
      else new import_obsidian7.Notice(f.label + " \xB7 " + input.validationMessage);
    };
    input.onkeydown = (e) => {
      var _a;
      if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.isComposing) return;
      const tr = input.closest("tr");
      const target = e.shiftKey ? tr == null ? void 0 : tr.previousElementSibling : tr == null ? void 0 : tr.nextElementSibling;
      (_a = target == null ? void 0 : target.querySelector('[data-field="' + f.key + '"]')) == null ? void 0 : _a.select();
    };
  }
};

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
var ProductEditorModal = class extends DraftModal {
  constructor(app, product, options) {
    var _a, _b;
    super(app, options.repository);
    this.uploadErrors = [];
    this.saving = false;
    this.saved = false;
    this.cancelling = false;
    /** 用户已通过取消按钮 / Esc / 关闭按钮关闭窗口 */
    this.closedByUser = false;
    this.cancelBtn = null;
    this.nameInput = null;
    this.skuFields = options.skuFields;
    this.fields = (_a = options.fields) != null ? _a : PRODUCT_TEXT_FIELDS;
    this.isNew = (_b = options.isNew) != null ? _b : !product;
    this.draft = product ? deepClone(normalizeCurrentProduct(product)) : emptyProduct();
    FACES.forEach((f) => {
      this.draft.images[f.key] = normalizeFaceImages(this.draft.images[f.key]);
    });
    this.onSave = options.onSave;
    this.getExternalRefs = options.getExternalRefs || (() => []);
    this.session = new AttachmentSession(createVaultAttachmentFs(app), getUploadFolder(app));
  }
  onOpen() {
    super.onOpen();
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
    if (this.fields.length) this.section("\u4EA7\u54C1\u5C5E\u6027", (body) => {
      const grid = body.createEl("div", { cls: "pl-form-grid" });
      this.fields.forEach((meta) => this.gridField(grid, meta));
    });
    this.section("\u56FE\u7247\u4E0E\u89C6\u9891", (body) => {
      this.makeField(body, "\u516D\u9762\u56FE\uFF08\u53EF\u62D6\u5165\u56FE\u7247\uFF0C\u6216\u9009\u4E2D\u5BF9\u5E94\u533A\u57DF\u540E\u7C98\u8D34\uFF09", (f) => {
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
              if (idx > 0) {
                const first = thumb.createEl("button", { cls: "pl-first", text: "\u7F6E\u9876", attr: { title: "\u8BBE\u4E3A\u8BE5\u9762\u7684\u7B2C\u4E00\u5F20\u56FE" } });
                first.onclick = () => {
                  arr.splice(idx, 1);
                  arr.unshift(src);
                  renderList();
                };
              }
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
          const addImage = (path) => {
            const images = this.draft.images[face.key];
            if (!images.includes(path)) images.push(path);
            renderList();
          };
          const upload = (files) => {
            if (this.saving || localBtn.disabled) {
              new import_obsidian8.Notice("\u8BF7\u7B49\u672C\u6B21\u4E0A\u4F20\u6216\u4FDD\u5B58\u5B8C\u6210\u540E\u91CD\u8BD5");
              return;
            }
            const valid = files.filter(isSupportedImageFile);
            if (valid.length < files.length) new import_obsidian8.Notice("\u5DF2\u8DF3\u8FC7\u975E\u56FE\u7247\u6587\u4EF6");
            if (valid.length) void this.uploadLocalFiles(valid, localBtn, addImage);
          };
          fileInput.addEventListener("change", () => {
            upload(Array.from(fileInput.files || []));
            fileInput.value = "";
          });
          cell.tabIndex = 0;
          cell.setAttribute("aria-label", face.label + "\u56FE\u7247\uFF0C\u53EF\u62D6\u5165\u6216\u7C98\u8D34");
          cell.addEventListener("dragover", (e) => {
            var _a;
            if ((_a = e.dataTransfer) == null ? void 0 : _a.types.includes("Files")) e.preventDefault();
          });
          cell.addEventListener("drop", (e) => {
            var _a;
            if (!((_a = e.dataTransfer) == null ? void 0 : _a.files.length)) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.dataTransfer.files));
          });
          cell.addEventListener("paste", (e) => {
            var _a;
            if (!((_a = e.clipboardData) == null ? void 0 : _a.files.length)) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.clipboardData.files));
          });
          const pick = actions2.createEl("button", { cls: "pl-face-pick", text: "\u9009\u62E9\u4ED3\u5E93\u56FE\u7247" });
          pick.addEventListener("click", () => {
            new MediaPickerModal(this.app, IMAGE_EXT, addImage).open();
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
            addImage(val);
            input.value = "";
          };
          addBtn.addEventListener("click", commitInput);
          input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.isComposing && !e.ctrlKey && !e.metaKey) {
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
        const update = () => {
          const src = resolveSrc(this.app, this.draft.video);
          videoBox.hidden = !src;
          if (src) video.src = src;
          else video.removeAttribute("src");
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
            new import_obsidian8.Notice("\u8BF7\u9009\u62E9\u89C6\u9891\u6587\u4EF6\uFF08" + VIDEO_EXT.join(" / ") + "\uFF09");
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
    this.section("SKU \u4E0E\u4EF7\u683C\u6863", (body) => {
      this.skuEditor = new SkuEditor(this.app, body, this.draft.skus, this.skuFields);
    });
    const actions = contentEl.createEl("div", { cls: "pl-editor-actions" });
    const cancel = actions.createEl("button", { cls: "pl-btn", text: "\u53D6\u6D88" });
    this.cancelBtn = cancel;
    cancel.addEventListener("click", () => {
      if (this.saving) {
        new import_obsidian8.Notice("\u6B63\u5728\u4FDD\u5B58\uFF0C\u8BF7\u7B49\u5F85\u4FDD\u5B58\u7ED3\u679C");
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
      new import_obsidian8.Notice("\u8BF7\u586B\u5199\u4EA7\u54C1\u540D\u79F0");
      if (this.nameInput) this.nameInput.focus();
      return;
    }
    if (this.skuEditor && !this.skuEditor.validate()) return;
    this.saving = true;
    this.contentEl.inert = true;
    const oldText = saveBtn.textContent || "";
    saveBtn.disabled = true;
    saveBtn.textContent = "\u4FDD\u5B58\u4E2D\u2026";
    if (this.cancelBtn) this.cancelBtn.disabled = true;
    try {
      await this.session.idle();
      if (this.uploadErrors.length) {
        const list = this.uploadErrors.map((e) => `${e.name}\uFF08${e.message}\uFF09`).join("\u3001");
        this.uploadErrors = [];
        new import_obsidian8.Notice("\u4EE5\u4E0B\u6587\u4EF6\u4E0A\u4F20\u5931\u8D25\uFF0C\u8349\u7A3F\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u5904\u7406\u540E\u91CD\u8BD5\uFF1A" + list);
        return;
      }
      const candidate = normalizeCurrentProduct({
        ...deepClone(this.draft),
        updatedAt: Date.now()
      });
      const ok = await this.onSave(candidate);
      if (!ok) {
        new import_obsidian8.Notice("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8349\u7A3F\u4E0E\u9644\u4EF6\u5DF2\u4FDD\u7559\uFF0C\u53EF\u91CD\u8BD5");
        return;
      }
      this.session.commit();
      this.saved = true;
      this.draft = deepClone(candidate);
      new import_obsidian8.Notice(this.isNew ? "\u4EA7\u54C1\u5DF2\u6DFB\u52A0" : "\u4EA7\u54C1\u5DF2\u66F4\u65B0");
      if (!this.closedByUser) this.close();
    } catch (e) {
      new import_obsidian8.Notice("\u4FDD\u5B58\u5931\u8D25\uFF1A" + (e instanceof Error ? e.message : String(e)));
    } finally {
      this.saving = false;
      this.contentEl.inert = false;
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
        new import_obsidian8.Notice("\u6E05\u7406\u9644\u4EF6\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.failed.map((f) => f.path).join("\u3001"));
      }
      if (report.ambiguous.length) {
        new import_obsidian8.Notice("\u4EE5\u4E0B\u9644\u4EF6\u5F52\u5C5E\u4E0D\u660E\u786E\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.ambiguous.join("\u3001"));
      }
    } catch (e) {
      new import_obsidian8.Notice("\u6E05\u7406\u9644\u4EF6\u5F02\u5E38\uFF0C\u5DF2\u4FDD\u7559\u6587\u4EF6\uFF1A" + (e instanceof Error ? e.message : String(e)));
    }
  }
  onClose() {
    super.onClose();
    this.closedByUser = true;
    this.contentEl.empty();
    if (this.saved) return;
    if (this.saving) return;
    void this.cancelSession();
  }
  // ---------- 上传 ----------
  async uploadLocalFiles(files, btn, applyOne) {
    if (!files.length) return;
    if (this.saving) return;
    if (this.session.isClosed) {
      new import_obsidian8.Notice("\u7F16\u8F91\u5668\u5DF2\u5173\u95ED\uFF0C\u65E0\u6CD5\u7EE7\u7EED\u4E0A\u4F20");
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
          new import_obsidian8.Notice(`\u4E0A\u4F20\u5931\u8D25\uFF08${name}\uFF09\uFF1A${msg}`);
        }
      }
      if (ok) new import_obsidian8.Notice(files.length > 1 ? `\u5DF2\u4E0A\u4F20 ${ok} \u4E2A\u6587\u4EF6` : "\u5DF2\u4E0A\u4F20");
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
  gridField(grid, meta) {
    var _a;
    const cell = grid.createEl("label", { cls: "pl-grid-field" + (meta.wide ? " is-wide" : "") });
    cell.createEl("span", { cls: "pl-field-label", text: meta.label });
    const input = meta.wide ? cell.createEl("textarea", { cls: "pl-textarea", attr: { rows: "2" } }) : cell.createEl("input", { type: "text" });
    input.placeholder = "\u624B\u52A8\u586B\u5199";
    input.value = (_a = this.draft[meta.key]) != null ? _a : "";
    input.addEventListener("input", () => {
      this.draft[meta.key] = input.value;
    });
  }
};

// src/ui/library.ts
var ProductLibraryView = class extends import_obsidian9.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.fields = activeFields();
    this.groups = [];
    this.matched = 0;
    this.searchFrame = 0;
    this.cards = /* @__PURE__ */ new Map();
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
    this.refreshFromRepository();
    this.unsubscribe = this.plugin.repository.subscribe(() => this.refreshFromRepository());
    this.buildToolbar();
    this.grid = this.contentEl.createEl("div", { cls: "pl-stage" });
    this.renderStage();
  }
  async onClose() {
    var _a, _b;
    (_a = this.unsubscribe) == null ? void 0 : _a.call(this);
    (_b = this.panel) == null ? void 0 : _b.close();
    this.cards.clear();
    this.table = void 0;
    this.grid = null;
    if (this.searchFrame) cancelAnimationFrame(this.searchFrame);
    this.searchFrame = 0;
    this.contentEl.empty();
  }
  refreshFromRepository() {
    var _a;
    this.fields = activeFields(this.plugin.repository.data.fields);
    const state = currentFilters(this.plugin.repository.data.products, this.fields, this.filter);
    this.filter = state.filter;
    this.groups = state.groups;
    this.cards.clear();
    this.table = void 0;
    if (this.grid) {
      this.grid.empty();
      this.renderStage();
      (_a = this.panel) == null ? void 0 : _a.refresh(this.groups, this.filter, this.matched);
    }
  }
  buildToolbar() {
    const bar = this.contentEl.createEl("div", { cls: "pl-toolbar" });
    const title = bar.createEl("div", { cls: "pl-toolbar-title" });
    (0, import_obsidian9.setIcon)(title.createEl("span", { cls: "pl-toolbar-icon" }), "library-big");
    title.createEl("span", { text: "\u4EA7\u54C1\u5E93" });
    this.countEl = title.createEl("span", { cls: "pl-count", attr: { "aria-live": "polite" } });
    const actions = bar.createEl("div", { cls: "pl-toolbar-actions" });
    const box = actions.createEl("div", { cls: "pl-search-box" });
    (0, import_obsidian9.setIcon)(box.createEl("span"), "search");
    const search = box.createEl("input", {
      type: "search",
      cls: "pl-search",
      attr: { "aria-label": "\u641C\u7D22\u4EA7\u54C1", placeholder: "\u641C\u7D22\u4EA7\u54C1\u3001\u54C1\u724C\u6216\u7F16\u7801" }
    });
    this.search = search;
    search.value = this.query;
    const searchNow = () => {
      const query = search.value.trim();
      if (query === this.query) return;
      this.query = query;
      if (!this.searchFrame) this.searchFrame = requestAnimationFrame(() => {
        this.searchFrame = 0;
        this.renderStage();
      });
    };
    search.oninput = (e) => {
      if (!e.isComposing) searchNow();
    };
    search.addEventListener("compositionend", searchNow);
    search.onkeydown = (e) => {
      if (e.key !== "Escape" || e.isComposing || !search.value) return;
      e.preventDefault();
      e.stopPropagation();
      search.value = "";
      searchNow();
    };
    const reload = title.createEl("button", {
      cls: "pl-btn pl-refresh",
      attr: { title: "\u4ECE\u78C1\u76D8\u5237\u65B0\u4EA7\u54C1\u5E93", "aria-label": "\u5237\u65B0\u4EA7\u54C1\u5E93" }
    });
    (0, import_obsidian9.setIcon)(reload.createEl("span"), "refresh-cw");
    reload.createEl("span", { text: "\u5237\u65B0" });
    reload.onclick = async () => {
      if (reload.disabled) return;
      if (this.plugin.loadError) {
        new import_obsidian9.Notice("\u542F\u52A8\u65F6\u672A\u80FD\u52A0\u8F7D\u4EA7\u54C1\u5E93\uFF0C\u8BF7\u4FEE\u590D\u6570\u636E\u540E\u91CD\u65B0\u52A0\u8F7D\u63D2\u4EF6");
        return;
      }
      reload.disabled = true;
      reload.setAttribute("aria-busy", "true");
      const repo = this.plugin.repository;
      try {
        const ok = await repo.refresh(() => this.plugin.loadData());
        if (ok) new import_obsidian9.Notice("\u5DF2\u5237\u65B0 \xB7 " + repo.data.products.length + " \u4EF6\u4EA7\u54C1");
        else new import_obsidian9.Notice("\u672A\u5237\u65B0\uFF0C\u4FDD\u7559\u5F53\u524D\u6570\u636E\u3002" + (repo.lastError instanceof Error ? repo.lastError.message : "\u8BF7\u68C0\u67E5\u6587\u4EF6"));
      } finally {
        reload.disabled = false;
        reload.removeAttribute("aria-busy");
      }
    };
    const addBtn = title.createEl("button", { cls: "pl-btn pl-btn-primary" });
    (0, import_obsidian9.setIcon)(addBtn.createEl("span"), "plus");
    addBtn.createEl("span", { text: "\u65B0\u589E\u4EA7\u54C1" });
    addBtn.onclick = () => this.openEditor(null);
    this.filterBtn = actions.createEl("button", { cls: "pl-btn", attr: { "aria-haspopup": "dialog", "aria-label": "\u7B5B\u9009\u4EA7\u54C1" } });
    (0, import_obsidian9.setIcon)(this.filterBtn.createEl("span"), "sliders-horizontal");
    this.filterBtn.createEl("span", { text: "\u7B5B\u9009" });
    this.filterBtn.onclick = () => this.openFilters();
    const modes = actions.createEl("div", { cls: "pl-mode-group pl-segments", attr: { role: "group", "aria-label": "\u5C55\u793A\u65B9\u5F0F" } });
    const modeDefs = [
      { key: "masonry", label: "\u5361\u7247", icon: "panels-top-left" },
      { key: "grid", label: "\u7F51\u683C", icon: "layout-grid" },
      { key: "list", label: "\u5217\u8868", icon: "list" },
      { key: "table", label: "\u8868\u683C", icon: "table-2" }
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl("button", {
        cls: "pl-mode-btn" + (this.viewMode === m.key ? " is-active" : ""),
        attr: { title: m.label + "\u6A21\u5F0F", "aria-label": m.label + "\u6A21\u5F0F", "aria-pressed": String(this.viewMode === m.key) }
      });
      (0, import_obsidian9.setIcon)(b.createEl("span", { cls: "pl-mode-icon" }), m.icon);
      b.createEl("span", { cls: "pl-mode-label", text: m.label });
      b.addEventListener("click", () => {
        var _a, _b;
        if (this.viewMode === m.key) return;
        const rebuild = this.viewMode === "table" || m.key === "table";
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll(".pl-mode-btn").forEach((el) => {
          el.removeClass("is-active");
          el.setAttribute("aria-pressed", "false");
        });
        b.addClass("is-active");
        b.setAttribute("aria-pressed", "true");
        if (rebuild) {
          this.table = void 0;
          (_a = this.grid) == null ? void 0 : _a.empty();
          this.renderStage();
        } else (_b = this.grid) == null ? void 0 : _b.setAttribute("data-mode", m.key);
      });
    });
    const exportBtn = actions.createEl("button", { cls: "pl-btn pl-export", attr: { title: "\u5BFC\u51FA\u8868\u683C\u6216 JSON", "aria-label": "\u5BFC\u51FA\u8868\u683C\u6216 JSON" } });
    (0, import_obsidian9.setIcon)(exportBtn.createEl("span"), "download");
    exportBtn.createEl("span", { text: "\u5BFC\u51FA" });
    exportBtn.addEventListener("click", (e) => this.showExportMenu(e));
    const more = actions.createEl("button", { cls: "pl-btn pl-more", attr: { title: "\u66F4\u591A", "aria-label": "\u66F4\u591A" } });
    (0, import_obsidian9.setIcon)(more, "more-horizontal");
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
    if (this.filter.incomplete) {
      this.chips.createEl("button", { cls: "pl-filter-chip", text: "\u8D44\u6599\u5F85\u6838\u5BF9 \xD7" }).onclick = () => {
        var _a;
        this.filter.incomplete = false;
        this.renderStage();
        (_a = this.filterBtn) == null ? void 0 : _a.focus();
      };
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
  openFilters() {
    this.panel = new FilterPanel(this.app, this.groups, this.filter, this.matched, (filter) => {
      this.filter = filter;
      this.renderStage();
      return this.matched;
    }, () => {
      var _a;
      this.panel = void 0;
      (_a = this.filterBtn) == null ? void 0 : _a.focus();
    });
    this.panel.open();
  }
  showExportMenu(evt) {
    const menu = new import_obsidian9.Menu();
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u51FA\u5F53\u524D\u5B57\u6BB5 (CSV)").setIcon("table").onClick(() => this.exportCsv())
    );
    menu.addItem((item) => item.setTitle("\u5BFC\u51FA\u539F\u7248 38 \u5217\uFF08\u542B\u5DF2\u79FB\u9664\u5185\u7F6E\u503C\uFF09").setIcon("table").onClick(() => this.exportCsv(true)));
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u51FA\u5B8C\u6574 JSON").setIcon("export").onClick(() => this.exportJson())
    );
    menu.showAtMouseEvent(evt);
  }
  showMoreMenu(evt) {
    const menu = new import_obsidian9.Menu();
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
      new import_obsidian9.Notice("\u5DF2\u8F7D\u5165\u793A\u4F8B\u6570\u636E");
    } else {
      new import_obsidian9.Notice("\u8F7D\u5165\u793A\u4F8B\u6570\u636E\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
    }
  }
  getFiltered() {
    return filterProducts(this.plugin.repository.data.products, this.filter, this.query, this.fields, this.plugin.repository.data.skuFields);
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
    var _a, _b;
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute("data-mode", this.viewMode);
    this.grid.toggleClass("pl-checking", !!this.filter.incomplete);
    (_a = this.grid.querySelector(".pl-empty")) == null ? void 0 : _a.remove();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    this.matched = products.length;
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (this.viewMode === "table") {
      if (!this.table && products.length) {
        this.table = renderTable(this.grid, all, this.app, this.plugin.repository, {
          detail: (p) => this.openDetail(p),
          edit: (p) => this.openEditor(p)
        });
      }
      (_b = this.table) == null ? void 0 : _b.call(this, products);
    } else {
      const visible = new Set(products);
      for (const product of all) {
        let card = this.cards.get(product);
        if (!card) {
          card = this.renderCard(product);
          this.cards.set(product, card);
        } else if (!card.parentElement) this.grid.appendChild(card);
        const hidden = !visible.has(product);
        if (card.hidden !== hidden) card.hidden = hidden;
      }
    }
    if (products.length === 0) {
      const empty = this.grid.createEl("div", { cls: "pl-empty" });
      (0, import_obsidian9.setIcon)(empty.createEl("div", { cls: "pl-empty-icon" }), "package-open");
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
    }
  }
  renderPrice(parent, product) {
    const skus = product.skus || [];
    if (!skus.length) return;
    const box = parent.createEl("div", { cls: "pl-price pl-price-sku-list" });
    const head = box.createEl("div", { cls: "pl-price-head" });
    const fields = this.plugin.repository.data.skuFields;
    renderPriceSummary(head, skus, "card", fields);
    const list = box.createEl("div", { cls: "pl-sku-prices" });
    skus.forEach((s, si) => {
      const skuPrices = s.rows.map((r) => r.tmallPrice).filter((v) => v != null && v > 0);
      const row = list.createEl("div", { cls: "pl-sku-price-row" });
      const label = row.createEl("span", { cls: "pl-sku-price-label" });
      const parts = [];
      if (s.spec) parts.push(s.spec);
      if (enabled("code", fields) && s.code) parts.push(s.code);
      label.createEl("span", {
        cls: "pl-sku-price-name",
        text: parts.length ? parts.join(" \xB7 ") : "SKU " + (si + 1)
      });
      const alerts = [...new Set(s.rows.map((r) => priceWarning(r, fields)).filter(Boolean))];
      if (alerts.length) label.createEl("span", { cls: "pl-alert", text: alerts.join(" / ") });
      if (!enabled("tmallPrice", fields)) return;
      let priceText = "\u6682\u65E0\u552E\u4EF7";
      if (skuPrices.length) {
        const mn = Math.min(...skuPrices);
        const mx = Math.max(...skuPrices);
        priceText = mn === mx ? "\xA5" + mn : "\xA5" + mn + " \u8D77";
      }
      row.createEl("span", { cls: "pl-sku-price-val", text: priceText });
    });
  }
  renderCard(product) {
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
      const ph = media.createEl("div", { cls: "pl-card-ph", attr: { title: "\u6682\u65E0\u56FE\u7247" } });
      (0, import_obsidian9.setIcon)(ph.createEl("span"), "package");
    }
    const skuCount = product.skus.length;
    const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
    if (!skuCount && !gallery.length) media.createEl("span", { cls: "pl-badge", text: "\u6682\u65E0 SKU" });
    if (skuCount) media.createEl("span", { cls: "pl-badge", text: skuCount + " SKU \xB7 " + rowCount + " \u6863" });
    if (product.video) media.createEl("span", { cls: "pl-badge pl-badge-video", text: "\u25B6 \u89C6\u9891" });
    const body = card.createEl("div", { cls: "pl-card-body" });
    const heading = body.createEl("div", { cls: "pl-card-heading" });
    const name = product.name || "\u672A\u547D\u540D\u4EA7\u54C1";
    heading.createEl("button", { cls: "pl-card-name", text: name });
    const tools = heading.createEl("div", { cls: "pl-card-tools", attr: { role: "group", "aria-label": name + "\u7684\u64CD\u4F5C" } });
    const actions = [
      { label: "\u7F16\u8F91", icon: "pencil", run: () => this.openEditor(product) },
      { label: "\u590D\u5236", icon: "copy", title: "\u590D\u5236\u4EA7\u54C1\uFF0C\u4FDD\u7559 SKU \u7F16\u7801\u548C\u6761\u5F62\u7801", run: () => this.openEditor(copyProduct(product)) },
      { label: "\u5220\u9664", icon: "trash-2", run: () => void this.deleteProduct(product), danger: true }
    ];
    for (const { label, icon, title, run, danger } of actions) {
      const button = tools.createEl("button", {
        cls: danger ? "pl-tools-btn pl-tools-del" : "pl-tools-btn",
        attr: { title: title != null ? title : label + "\u4EA7\u54C1", "aria-label": label + "\u300C" + name + "\u300D" }
      });
      (0, import_obsidian9.setIcon)(button.createEl("span"), icon);
      button.onclick = (event) => {
        event.stopPropagation();
        run();
      };
    }
    const meta = body.createEl("div", { cls: "pl-card-meta" });
    for (const { key, label } of this.groups) {
      const value = product[key];
      if (value) meta.createEl("span", {
        cls: "pl-meta-chip" + (key === "status" ? " is-status" : ""),
        text: isCustom(key) ? label + " \xB7 " + value : value,
        attr: { title: label }
      });
    }
    const missing = missingFields(product, this.fields, this.plugin.repository.data.skuFields);
    if (missing.length) body.createEl("div", { cls: "pl-hint pl-missing", text: "\u8BF7\u6838\u5BF9\uFF1A" + missing.join("\u3001") });
    this.renderPrice(body, product);
    card.addEventListener("click", () => this.openDetail(product));
    card.addEventListener("contextmenu", (e) => {
      const menu = new import_obsidian9.Menu();
      menu.addItem((item) => item.setTitle("\u67E5\u770B\u8BE6\u60C5").setIcon("info").onClick(() => this.openDetail(product)));
      for (const { label, icon, run } of actions) {
        menu.addItem((item) => item.setTitle(label + "\u4EA7\u54C1").setIcon(icon).onClick(run));
      }
      menu.showAtMouseEvent(e);
    });
    return card;
  }
  openDetail(product) {
    new ProductDetailModal(this.app, product, () => {
      const latest = this.plugin.repository.data.products.find((p) => p.id === product.id);
      if (latest) this.openEditor(latest);
      else new import_obsidian9.Notice("\u6B64\u4EA7\u54C1\u5DF2\u5220\u9664");
    }, this.fields, this.plugin.repository.data.skuFields).open();
  }
  openEditor(product) {
    const repository = this.plugin.repository;
    const original = product ? repository.data.products.find((p) => p.id === product.id) : void 0;
    const modal = new ProductEditorModal(this.app, product, {
      repository,
      fields: this.fields,
      skuFields: this.plugin.repository.data.skuFields,
      isNew: !original,
      onSave: async (saved) => {
        const ok = await repository.updateProduct(saved, original);
        if (!ok && repository.lastError instanceof Error) throw repository.lastError;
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
      new import_obsidian9.Notice("\u4EA7\u54C1\u5DF2\u5220\u9664");
    } else {
      new import_obsidian9.Notice("\u5220\u9664\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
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
  exportCsv(original = false) {
    var _a;
    const csv = buildExportCsv(
      this.getFiltered(),
      original ? void 0 : this.fields,
      original ? void 0 : (_a = this.plugin.repository.data.skuFields) != null ? _a : SKU_FIELDS
    );
    this.download(csv, `\u4EA7\u54C1\u5E93-${this.stamp()}.csv`, "text/csv;charset=utf-8");
    new import_obsidian9.Notice("\u5DF2\u5BFC\u51FA\u4E3A\u8868\u683C (CSV)");
  }
  exportJson() {
    const json = JSON.stringify(this.plugin.repository.data, null, 2);
    this.download(json, "product-library.json", "application/json");
    new import_obsidian9.Notice("\u5DF2\u5BFC\u51FA JSON");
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
              new import_obsidian9.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A" + checked.error);
              return;
            }
            const incoming = checked.products.map((raw) => {
              const p = normalizeStoredProduct(raw, checked.version);
              if (!p.id || String(p.id).startsWith("sample-")) p.id = uid();
              return p;
            });
            const ok = await this.plugin.repository.importProducts(incoming, checked.fields, checked.skuFields);
            if (!ok) {
              const error = this.plugin.repository.lastError;
              new import_obsidian9.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A" + (error instanceof Error ? error.message : "\u6570\u636E\u6587\u4EF6\u5199\u5165\u5931\u8D25"));
              return;
            }
            new import_obsidian9.Notice(`\u5DF2\u5BFC\u5165 ${incoming.length} \u4EF6\u4EA7\u54C1`);
          } catch (e) {
            new import_obsidian9.Notice("\u5BFC\u5165\u5931\u8D25\uFF1AJSON \u683C\u5F0F\u4E0D\u6B63\u786E");
          }
        })();
      };
      reader.readAsText(file);
    });
    input.click();
  }
};
function buildSampleProducts() {
  const mk = (id, name, description, code, spec, prices, supplyPrice) => {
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
      r.tmallPrice = prices[q - 1];
      r.coupon = 9;
      r.discount = 0.8;
      return r;
    });
    p.skus = [s];
    return p;
  };
  return [
    mk("1", "\u4FBF\u643A\u5496\u5561\u673A Pro", "\u4E00\u952E\u8403\u53D6\uFF0C\u968F\u884C\u968F\u996E\u3002", "CF001", "\u6807\u51C6\u88C5", [138, 260, 380], 99),
    mk("2", "\u964D\u566A\u84DD\u7259\u8033\u673A X2", "\u4E3B\u52A8\u964D\u566A 42dB\uFF0C\u7EED\u822A 36 \u5C0F\u65F6\u3002", "EA002", "\u57FA\u7840\u7248", [268, 515, 754], 180)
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
var ProductLibraryPlugin = class extends import_obsidian10.Plugin {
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
      new import_obsidian10.Notice("\u4EA7\u54C1\u5E93\u52A0\u8F7D\u5931\u8D25\uFF1A" + this.loadError, 0);
    } else {
      this.repository = new Repository(result.data, (data) => this.saveData(data), async (previous) => {
        const path = pluginDir + "/before-batch.json";
        const raw = JSON.stringify(previous);
        await adapter.write(path, raw);
        if (await adapter.read(path) !== raw) throw new Error("\u6279\u91CF\u4FEE\u6539\u524D\u5907\u4EFD\u6821\u9A8C\u5931\u8D25");
      });
      this.addSettingTab(new ProductSettings(this));
      if (result.status === "migrated") {
        new import_obsidian10.Notice(
          "\u5DF2\u5347\u7EA7\u4EA7\u54C1\u5E93\u5E76\u5907\u4EFD\u539F\u6587\u4EF6\u3002\u539F\u8BA1\u7B97\u5217\u5DF2\u7559\u7A7A\uFF0C\u4EF7\u683C\u3001\u6210\u672C\u548C\u5229\u6DA6\u8BF7\u624B\u52A8\u586B\u5199\u3002"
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
        if (!(file instanceof import_obsidian10.TFile)) return;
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
