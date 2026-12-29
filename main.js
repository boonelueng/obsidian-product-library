"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target2, all) => {
  for (var name in all)
    __defProp(target2, name, { get: all[name], enumerable: true });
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

// src/ui/price-panel.ts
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
var productFormats = {
  number: "\u6570\u5B57",
  percent: "\u767E\u5206\u6BD4",
  date: "\u65E5\u671F",
  month: "\u5E74\u6708",
  datetime: "\u65E5\u671F\u65F6\u95F4",
  url: "\u7F51\u9875\u94FE\u63A5",
  single: "\u5355\u9009",
  multi: "\u591A\u9009",
  toggle: "\u662F / \u5426",
  color: "\u989C\u8272",
  image: "\u5355\u56FE\u7247",
  images: "\u591A\u56FE\u7247"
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
var SCHEMA_VERSION = 7;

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
  const names2 = /* @__PURE__ */ new Set(["\u4EA7\u54C1\u540D\u79F0", "\u529F\u6548\u4F7F\u7528\u8BF4\u660E", "\u4EA7\u54C1", "\u63CF\u8FF0", "\u89C6\u9891", "\u516D\u9762\u56FE", "\u9884\u8B66", "\u8D44\u6599\u5F85\u6838\u5BF9"]);
  const result = [];
  for (const f of raw) {
    if (!f || typeof f.key !== "string" || !PRODUCT_ATTR_KEYS.includes(f.key) && !isCustom(f.key) || keys.has(f.key) || f.wide !== void 0 && typeof f.wide !== "boolean" || f.removed !== void 0 && typeof f.removed !== "boolean") {
      throw new Error("\u5C5E\u6027\u6807\u8BC6\u91CD\u590D\u6216\u914D\u7F6E\u65E0\u6548");
    }
    const label = typeof f.label === "string" ? f.label.trim() : "";
    if (!label || /[\r\n\t]/.test(label)) throw new Error("\u8BF7\u586B\u5199\u5355\u884C\u5C5E\u6027\u540D\u79F0");
    if (/^[=+@-]/.test(label)) throw new Error("\u540D\u79F0\u4E0D\u80FD\u4EE5 =\u3001+\u3001- \u6216 @ \u5F00\u5934");
    if (names2.has(label.toLowerCase())) throw new Error("\u540D\u79F0\u5DF2\u5B58\u5728\uFF0C\u8BF7\u6362\u4E2A\u540D\u79F0\u6216\u91CD\u65B0\u542F\u7528\u540C\u540D\u5C5E\u6027");
    names2.add(label.toLowerCase());
    keys.add(f.key);
    result.push({ key: f.key, label, ...readExtras(f, isCustom(f.key)), ...f.removed && { removed: true } });
  }
  if (PRODUCT_ATTR_KEYS.some((key) => !keys.has(key))) throw new Error("\u5185\u7F6E\u5C5E\u6027\u914D\u7F6E\u4E0D\u5B8C\u6574");
  return result;
}
function customValues(raw) {
  const values = {};
  for (const [key, value2] of Object.entries(raw)) {
    if (!key.startsWith("custom_")) continue;
    if (!isCustom(key) || typeof value2 !== "string") throw new Error("\u81EA\u5B9A\u4E49\u5C5E\u6027\u6570\u636E\u65E0\u6548");
    values[key] = value2;
  }
  return values;
}
var color = (s) => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
function readExtras(f, custom) {
  const { format: format2, options: options2, inactive, optionColors, digits, dateStyle, conditions, thumbnail: thumbnail2, wide } = f;
  if (wide !== void 0 && typeof wide !== "boolean") throw Error("\u591A\u884C\u6807\u8BB0\u65E0\u6548");
  if (format2 !== void 0 && (!custom || wide || typeof format2 !== "string" || !Object.prototype.hasOwnProperty.call(productFormats, format2)))
    throw Error("\u5C5E\u6027\u586B\u5199\u65B9\u5F0F\u65E0\u6548");
  const result = {};
  if (wide) result.wide = true;
  if (format2) result.format = format2;
  if (format2 === "single" || format2 === "multi") {
    if (!Array.isArray(options2) || !options2.length || new Set(options2).size !== options2.length || options2.some((x) => typeof x !== "string" || !x.trim() || x.trim() !== x || /[、,，\r\n\t]/.test(x)))
      throw Error("\u8BF7\u586B\u5199\u4E0D\u91CD\u590D\u7684\u6709\u6548\u9009\u9879");
    result.options = [...options2];
    if (inactive !== void 0) {
      if (!Array.isArray(inactive) || new Set(inactive).size !== inactive.length || inactive.some((x) => !options2.includes(x)))
        throw Error("\u505C\u7528\u9009\u9879\u65E0\u6548");
      result.inactive = [...inactive];
    }
    if (optionColors !== void 0) {
      if (!optionColors || typeof optionColors !== "object" || Array.isArray(optionColors) || Object.entries(optionColors).some(([key, value2]) => !options2.includes(key) || !color(value2)))
        throw Error("\u9009\u9879\u989C\u8272\u65E0\u6548");
      result.optionColors = { ...optionColors };
    }
  } else if (options2 !== void 0 || inactive !== void 0 || optionColors !== void 0)
    throw Error("\u5F53\u524D\u586B\u5199\u65B9\u5F0F\u4E0D\u9700\u8981\u9009\u9879");
  for (const key of ["prefix", "suffix", "linkLabel"]) {
    const text = f[key];
    if (text !== void 0) {
      if (typeof text !== "string" || /[\r\n\t]/.test(text)) throw Error("\u663E\u793A\u6587\u5B57\u65E0\u6548");
      result[key] = text;
    }
  }
  if (digits !== void 0) {
    if (!Number.isInteger(digits) || digits < 0 || digits > 12) throw Error("\u5C0F\u6570\u4F4D\u5E94\u4E3A 0\uFF5E12 \u7684\u6574\u6570");
    result.digits = digits;
  }
  if (dateStyle !== void 0) {
    if (!["iso", "cn", "slash"].includes(dateStyle)) throw Error("\u65E5\u671F\u683C\u5F0F\u65E0\u6548");
    result.dateStyle = dateStyle;
  }
  if (conditions !== void 0) {
    if (!Array.isArray(conditions) || conditions.some(
      (c) => !c || !["lt", "eq", "gt"].includes(c.op) || !Number.isFinite(c.value) || !color(c.color)
    ))
      throw Error("\u989C\u8272\u89C4\u5219\u65E0\u6548");
    result.conditions = conditions.map(({ op, value: value2, color: color2 }) => ({ op, value: value2, color: color2 }));
  }
  if (thumbnail2 !== void 0) {
    if (typeof thumbnail2 !== "boolean") throw Error("\u56FE\u7247\u6807\u8BB0\u65E0\u6548");
    result.thumbnail = thumbnail2;
  }
  return result;
}
function normalizedInput(f, text) {
  if (f.format !== "percent") return text;
  const cleaned = text.trim().replace(/[%％]$/, "").trim();
  return cleaned && !/[%％]/.test(cleaned) ? cleaned : text;
}
function formatError(text, f) {
  var _a, _b;
  if (!text) return "";
  switch (f.format) {
    case "percent":
    case "number":
      text = normalizedInput(f, text);
      return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) && Number.isFinite(Number(text)) ? "" : "\u8BF7\u586B\u5199\u6570\u5B57";
    case "month":
      return /^\d{4}-(?:0[1-9]|1[0-2])$/.test(text) ? "" : "\u8BF7\u586B\u5199\u5E74\u6708 YYYY-MM";
    case "datetime":
      return /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(text) && !formatError(text.slice(0, 10), { format: "date" }) ? "" : "\u8BF7\u586B\u5199\u65E5\u671F\u65F6\u95F4 YYYY-MM-DDTHH:mm";
    case "date": {
      const d = /* @__PURE__ */ new Date(text + "T00:00:00Z");
      return /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(d.valueOf()) && d.toISOString().startsWith(text + "T") ? "" : "\u8BF7\u586B\u5199\u6709\u6548\u65E5\u671F YYYY-MM-DD";
    }
    case "url": {
      try {
        if (/^https?:\/\//i.test(text) && new URL(text).hostname) return "";
      } catch (e) {
      }
      return "\u8BF7\u586B\u5199 HTTP \u6216 HTTPS \u7F51\u9875\u5730\u5740";
    }
    case "images": {
      const items = text.split(/\r?\n/);
      return items.every((item) => item.trim() && !formatError(item, { format: "image" })) ? "" : "\u8BF7\u6BCF\u884C\u586B\u5199\u4E00\u6761\u4ED3\u5E93\u5185\u56FE\u7247\u8DEF\u5F84";
    }
    case "image":
      return !/[\r\n:\\?#]|^\/|(?:^|\/)\.\.?(?:\/|$)/.test(text) && text.includes(".") && IMAGE_EXT.includes(text.split(".").pop().toLowerCase()) ? "" : "\u8BF7\u586B\u5199\u4ED3\u5E93\u5185\u56FE\u7247\u7684\u76F8\u5BF9\u8DEF\u5F84";
    case "color":
      return /^#[0-9a-f]{6}$/i.test(text) ? "" : "\u8BF7\u586B\u5199 #RRGGBB \u989C\u8272\u503C";
    case "toggle":
      return ["\u662F", "\u5426"].includes(text) ? "" : "\u8BF7\u9009\u62E9\u662F\u6216\u5426";
    case "single":
      return ((_a = f.options) == null ? void 0 : _a.includes(text)) && !((_b = f.inactive) == null ? void 0 : _b.includes(text)) ? "" : "\u8BF7\u4ECE\u9009\u9879\u4E2D\u9009\u62E9";
    case "multi": {
      const items = text.split("\u3001");
      return new Set(items).size === items.length && items.every((x) => {
        var _a2, _b2;
        return ((_a2 = f.options) == null ? void 0 : _a2.includes(x)) && !((_b2 = f.inactive) == null ? void 0 : _b2.includes(x));
      }) ? "" : "\u8BF7\u7528\u987F\u53F7\u5206\u9694\u6709\u6548\u9009\u9879\uFF0C\u4E0D\u8981\u91CD\u590D";
    }
    default:
      return "";
  }
}
function fieldColor(f, value2) {
  var _a, _b;
  if (value2 == null || !String(value2).trim()) return;
  const text = String(value2);
  if (f.optionColors && Object.prototype.hasOwnProperty.call(f.optionColors, text)) return f.optionColors[text];
  if (f.format === "color" && color(text)) return text;
  if (!((_a = f.conditions) == null ? void 0 : _a.length)) return;
  const n = Number(normalizedInput(f, text));
  if (!Number.isFinite(n)) return;
  return (_b = f.conditions.find((c) => c.op === "lt" ? n < c.value : c.op === "gt" ? n > c.value : n === c.value)) == null ? void 0 : _b.color;
}
function formatted(f, value2) {
  var _a, _b;
  if (value2 == null || value2 === "") return "";
  const text = String(value2);
  if (f.format === "url" && !formatError(text, f)) return f.linkLabel || new URL(text).hostname;
  if (f.format === "date" || f.format === "month" || f.format === "datetime") {
    if (formatError(text, f)) return text;
    const [date, time] = text.split("T");
    const [year, month, day] = date.split("-");
    const label = f.dateStyle === "cn" ? year + "\u5E74" + month + "\u6708" + (day ? day + "\u65E5" : "") : f.dateStyle === "slash" ? date.replace(/-/g, "/") : date;
    return label + (time ? " " + time : "");
  }
  const kind = "kind" in f ? f.kind : void 0;
  if (f.format !== "percent" && f.format !== "number" && (!kind || kind === "text")) return text;
  const raw = normalizedInput(f, text);
  const n = Number(raw);
  if (!Number.isFinite(n)) return text;
  const suffix = kind === "discount" ? "\u6298" : f.format === "percent" || kind === "percent" || kind === "rate" ? "%" : "";
  return ((_a = f.prefix) != null ? _a : "") + (f.digits == null ? raw : n.toFixed(f.digits)) + suffix + ((_b = f.suffix) != null ? _b : "");
}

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
  const names2 = /* @__PURE__ */ new Set();
  const result = raw.map((f) => {
    const base = SKU_FIELDS.find((b) => b.key === (f == null ? void 0 : f.key));
    if (!f || typeof f.key !== "string" || keys.has(f.key) || (base ? f.kind !== base.kind || f.scope !== base.scope : !/^extra_[\w-]+$/.test(f.key) || !["sku", "row"].includes(f.scope) || !["number", "text"].includes(f.kind)) || f.removed !== void 0 && typeof f.removed !== "boolean" || structural(f.key) && f.removed) {
      throw new Error("SKU \u5B57\u6BB5\u6807\u8BC6\u6216\u7C7B\u578B\u6709\u8BEF\uFF0C\u89C4\u683C\u548C\u4EF6\u6570\u5FC5\u987B\u4FDD\u7559");
    }
    const label = typeof f.label === "string" ? f.label.trim() : "";
    if (!label || /[\r\n\t]|^[=+@-]/.test(label))
      throw new Error("\u8BF7\u586B\u5199\u6709\u6548\u7684\u5355\u884C\u540D\u79F0\uFF0C\u4E0D\u80FD\u4EE5 =\u3001+\u3001- \u6216 @ \u5F00\u5934");
    const name = f.scope + ":" + label.toLowerCase();
    if (["\u4EA7\u54C1", "\u63CF\u8FF0", "\u89C6\u9891", "\u516D\u9762\u56FE", "\u9884\u8B66", "\u8D44\u6599\u5F85\u6838\u5BF9"].includes(label) || names2.has(name))
      throw new Error("\u540D\u79F0\u5DF2\u5B58\u5728\uFF0C\u8BF7\u66F4\u540D\u6216\u91CD\u65B0\u542F\u7528\u540C\u540D\u5B57\u6BB5");
    names2.add(name);
    keys.add(f.key);
    const extras2 = readExtras(f, !base);
    if (f.wide && f.kind !== "text" || extras2.format === "toggle" || extras2.format && ["number", "percent"].includes(extras2.format) !== (f.kind === "number"))
      throw Error("SKU \u7C7B\u578B\u4E0E\u586B\u5199\u65B9\u5F0F\u4E0D\u5339\u914D");
    return { scope: f.scope, key: f.key, label, kind: f.kind, ...extras2, ...f.removed && { removed: true } };
  });
  if (SKU_FIELDS.some((f) => !keys.has(f.key))) throw new Error("SKU \u5185\u7F6E\u5B57\u6BB5\u914D\u7F6E\u4E0D\u5B8C\u6574");
  return result;
}
function visibleFields(scope2, fields = SKU_FIELDS) {
  return fields.filter((f) => !f.removed && f.scope === scope2).sort((a, b) => Number(structural(b.key)) - Number(structural(a.key)));
}
function enabled(key, fields = SKU_FIELDS) {
  return fields.some((f) => f.key === key && !f.removed);
}
function fieldValue(record, field) {
  var _a;
  return (_a = Reflect.get(record, field.key)) != null ? _a : null;
}
function unit({ kind, format: format2 }) {
  return kind === "discount" ? "\u6298" : kind === "percent" || kind === "rate" || format2 === "percent" ? "%" : "";
}
function entryValue(record, field) {
  const v = fieldValue(record, field);
  if (typeof v !== "number") return v;
  const scale = field.kind === "discount" ? 10 : field.kind === "percent" ? 100 : 1;
  return scale === 1 ? v : Number((v * scale).toPrecision(15));
}
function displayValue(record, field) {
  const value2 = entryValue(record, field);
  return value2 === null ? "" : value2 + unit(field);
}
function parseValue(input2, field) {
  if (field.kind === "text") {
    const issue = formatError(input2, field);
    if (issue) throw Error(issue);
    return input2;
  }
  let s = input2.trim().replace("\uFF05", "%");
  if (!s && field.kind !== "count") return null;
  if (unit(field) && s.endsWith(unit(field))) s = s.slice(0, -1).trim();
  const n = Number(s);
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) || !Number.isFinite(n))
    throw new Error("\u8BF7\u8F93\u5165\u6709\u6548\u6570\u5B57");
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

// src/domain/card-prices.ts
var formats = {
  auto: "\u8DDF\u968F\u5B57\u6BB5",
  plain: "\u6570\u5B57",
  cny: "\u4EBA\u6C11\u5E01 \xA5",
  usd: "\u7F8E\u5143 $",
  jpy: "\u65E5\u5143 JP\xA5",
  percent: "\u767E\u5206\u6BD4",
  custom: "\u81EA\u5B9A\u4E49\u524D\u540E\u7F00"
};
var copyModes = {
  number: "\u4EC5\u6570\u5B57",
  money: "\u5E26\u5355\u4F4D",
  sku: "\u89C4\u683C\u4E0E\u4EF7\u683C",
  product: "\u4EA7\u54C1\u3001\u89C4\u683C\u4E0E\u4EF7\u683C",
  tiers: "\u672C\u89C4\u683C\u5168\u90E8\u552E\u4EF7",
  all: "\u5168\u90E8\u89C4\u683C\u552E\u4EF7"
};
var tones = {
  name: "\u4EA7\u54C1\u540D\u79F0",
  spec: "\u89C4\u683C\u540D\u79F0",
  code: "\u7F16\u7801",
  segment: "\u9009\u4E2D\u80CC\u666F",
  selected: "\u9009\u4E2D\u6587\u5B57",
  loss: "\u4E8F\u635F",
  low: "\u4F4E\u4E8E\u7EA2\u7EBF\u4EF7",
  missing: "\u5F85\u5B9A\u4EF7",
  positive: "\u6B63\u5229\u6DA6"
};
var sizes = {
  width: [230, 600, 300],
  radius: [0, 40, 18],
  gap: [4, 40, 16],
  titleSize: [12, 28, 16],
  skuSize: [11, 22, 14],
  priceSize: [12, 32, 18],
  subSize: [10, 20, 12]
};
var numeric = (f) => !f.removed && !["count", "text"].includes(f.kind);
var quantities = (skus) => [...new Set(skus.flatMap((s) => s.rows.map((r) => r.qty)))].sort((a, b) => a - b);
function selection(q, preferred, forced) {
  return forced != null ? forced : preferred && q.includes(preferred) ? preferred : q[0];
}
function indexed(s) {
  const groups = /* @__PURE__ */ new Map();
  s.rows.forEach((r, i) => {
    let group2 = groups.get(r.qty);
    if (!group2) groups.set(r.qty, group2 = []);
    group2.push(i);
  });
  return groups;
}
function mode(price) {
  return price === "all" ? "matrix" : !price || price === "both" || price === "spec" ? "segment" : price;
}
function migrateCards(c) {
  var _a;
  for (const key of ["masonry", "grid", "list"]) {
    const l = c.layouts[key];
    if (l) {
      l.price = mode(l.price);
      (_a = l.skuLimit) != null ? _a : l.skuLimit = 0;
    }
  }
  return c;
}
function validatePricing(c, fields) {
  var _a, _b, _c;
  const fail = () => {
    throw Error("\u4EF7\u683C\u663E\u793A\u914D\u7F6E\u65E0\u6548");
  };
  const obj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const keys = fields.map((f) => f.key);
  const field = (key) => keys.includes(key);
  const known = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
  const list = (v) => v === void 0 || Array.isArray(v) && v.every(field) && new Set(v).size === v.length;
  const p = c.pricing;
  if (p !== void 0) {
    if (!obj(p) || Object.keys(p).some((k) => !["styles", "quick", "details", "external", "copy", "dimension"].includes(k)) || !list(p.quick) || !list(p.details) || p.copy !== void 0 && !known(copyModes, p.copy) || p.external !== void 0 && !fields.some((f) => f.key === p.external && f.scope === "row" && f.kind === "number"))
      fail();
    if (p.dimension !== void 0 && !fields.some((f) => f.key === p.dimension && f.scope === "row" && f.kind === "text"))
      fail();
    if (p.styles !== void 0 && !obj(p.styles)) fail();
    for (const [key, l] of Object.entries((_a = p.styles) != null ? _a : {})) {
      if (!obj(l) || !field(key) && !known(tones, key)) fail();
      for (const [k, v] of Object.entries(l)) {
        if (typeof v !== "string" || !(["light", "dark"].includes(k) ? /^#[\da-f]{6}$/i.test(v) : k === "format" ? known(formats, v) : ["prefix", "suffix"].includes(k) && v.length <= 32))
          fail();
      }
    }
  }
  for (const l of Object.values(c.layouts)) {
    const a = l.appearance;
    if (a === void 0) continue;
    if (!obj(a) || !list(a.secondary) || ((_c = (_b = a.secondary) == null ? void 0 : _b.length) != null ? _c : 0) > 2) fail();
    for (const [key, val] of Object.entries(a)) {
      if (val === void 0 || key === "secondary") continue;
      if (key === "description") {
        if (!fields.some((f) => f.key === val && f.scope === "row" && f.kind === "text")) fail();
        continue;
      }
      if (known(sizes, key)) {
        const [min, max] = sizes[key];
        if (typeof val !== "number" || !Number.isFinite(val) || val < min || val > max) fail();
      } else if (["motion", "shadow", "bold", "hideEmpty", "summary"].includes(key)) {
        if (typeof val !== "boolean") fail();
      } else if (["preferred", "maxQty"].includes(key)) {
        if (typeof val !== "number" || !Number.isSafeInteger(val) || val < 0) fail();
      } else if (key === "ratio") {
        if (!["1/1", "4/3", "16/9", "auto"].includes(String(val))) fail();
      } else if (key === "fit") {
        if (!["cover", "contain"].includes(String(val))) fail();
      } else fail();
    }
  }
}
function numberText(n, digits) {
  if (digits != null) return n.toFixed(digits);
  if (Number.isInteger(n)) return String(n);
  const s = n.toFixed(2);
  return Number(s) === n ? s : String(n);
}
function format(n, f, t, p = {}, bare = false) {
  var _a, _b, _c, _d, _e;
  const look = (_a = p.styles) == null ? void 0 : _a[f.key], rule = t.rules[f.key], fmt = (_b = look == null ? void 0 : look.format) != null ? _b : "auto";
  const amount = numberText(Math.abs(n), rule == null ? void 0 : rule.digits), sign = n < 0 ? "-" : "";
  if (bare) return sign + amount;
  let prefix = "", suffix = "";
  if (fmt === "auto") {
    prefix = (_c = f.prefix) != null ? _c : "";
    suffix = f.suffix || (rule == null ? void 0 : rule.unit) || unit(f);
    if (!suffix && f.kind === "number" && !f.key.startsWith("extra_")) prefix = "\xA5";
  } else if (fmt === "custom") {
    prefix = (_d = look == null ? void 0 : look.prefix) != null ? _d : "";
    suffix = (_e = look == null ? void 0 : look.suffix) != null ? _e : "";
  } else if (fmt === "percent") suffix = "%";
  else prefix = { plain: "", cny: "\xA5", usd: "$", jpy: "JP\xA5" }[fmt];
  return sign + prefix + amount + suffix;
}
function value(s, i, f) {
  return entryValue(f.scope === "sku" ? s : s.rows[i], f);
}
function range(s, indices, f, t, p) {
  if (!indices.length) return "\u2014";
  const v = indices.map((i) => value(s, i, f)).filter((x) => typeof x === "number");
  if (!v.length) return "\u5F85\u586B\u5199";
  const a = Math.min(...v), b = Math.max(...v);
  return format(a, f, t, p) + (a === b ? "" : "\uFF5E" + format(b, f, t, p));
}
function quote(product, skus, field, t, p) {
  var _a;
  if (field.scope !== "row" || field.kind !== "number" || field.key !== ((_a = p.external) != null ? _a : "tmallPrice"))
    throw Error("\u8BF7\u5148\u786E\u8BA4\u5BF9\u5916\u552E\u4EF7\u5B57\u6BB5");
  return [
    product.name,
    field.label,
    ...skus.map((s) => [s.spec, ...s.rows.map((r, i) => r.qty + "\u4EF6 " + range(s, [i], field, t, p))].join("\n"))
  ].join("\n\n");
}
function tierAxis(skus, key, fixed = []) {
  const counts = new Map(fixed.map((q) => [q, /* @__PURE__ */ new Map()]));
  const indexes = /* @__PURE__ */ new Map();
  for (const sku of skus) {
    const groups = /* @__PURE__ */ new Map();
    indexes.set(sku, groups);
    sku.rows.forEach((row, i) => {
      var _a, _b;
      const q = row.qty;
      if (fixed.length && !counts.has(q)) return;
      const tag = key ? String((_a = Reflect.get(row, key)) != null ? _a : "").trim() : "";
      if (!groups.has(q)) groups.set(q, /* @__PURE__ */ new Map());
      const group2 = groups.get(q);
      if (!group2.has(tag)) group2.set(tag, []);
      const n = group2.get(tag).push(i);
      if (!counts.has(q)) counts.set(q, /* @__PURE__ */ new Map());
      const sizes2 = counts.get(q);
      sizes2.set(tag, Math.max(n, (_b = sizes2.get(tag)) != null ? _b : 0));
    });
  }
  return [...counts.keys()].sort((a, b) => a - b).flatMap((q) => {
    const sizes2 = counts.get(q);
    if (!sizes2.size) sizes2.set("", 1);
    let blank = "\u672A\u586B\u5199";
    while (sizes2.has(blank)) blank = "\uFF08" + blank + "\uFF09";
    return [...sizes2].map(([tag, count]) => ({
      q,
      count,
      suffix: key ? " \xB7 " + (tag || blank) : "",
      indices: (sku) => {
        var _a, _b, _c;
        return (_c = (_b = (_a = indexes.get(sku)) == null ? void 0 : _a.get(q)) == null ? void 0 : _b.get(tag)) != null ? _c : [];
      }
    }));
  });
}

// src/export/csv.ts
function defaults(s) {
  var _a, _b;
  const base = {
    id: "full",
    name: "\u5B8C\u6574\u4EA7\u54C1\u8D44\u6599",
    keys: catalog(s).map((f) => f.key),
    aliases: {},
    byQty: false,
    quantities: [],
    hideEmpty: false,
    pattern: "{\u4EF6\u6570}\u4EF6{\u5B57\u6BB5}",
    filename: "\u4EA7\u54C1\u5E93_{\u6A21\u677F}_{\u65E5\u671F}_{\u65F6\u95F4}"
  };
  return {
    templates: [
      base,
      {
        ...base,
        id: "quote",
        name: "\u5BF9\u5916\u62A5\u4EF7",
        keys: ["name", "spec", (_b = (_a = s.config.pricing) == null ? void 0 : _a.external) != null ? _b : "tmallPrice"],
        aliases: {},
        quantities: []
      }
    ],
    initial: "full",
    favorites: ["full", "quote"]
  };
}
function validateExports(c) {
  const check2 = (v) => {
    if (!v) throw Error("\u5BFC\u51FA\u6A21\u677F\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5\u540D\u79F0\u3001\u5B57\u6BB5\u3001\u4EF6\u6570\u548C\u547D\u540D\u89C4\u5219");
  };
  const text = (v) => typeof v === "string" && !!v.trim() && !/[\r\n\t]/.test(v);
  const unique = (a) => Array.isArray(a) && new Set(a).size === a.length;
  check2(c && Array.isArray(c.templates) && c.templates.length);
  const ids = c.templates.map((t) => t.id);
  check2(
    unique(ids) && ids.includes(c.initial) && unique(c.favorites) && c.favorites.length <= 3 && c.favorites.every((k) => ids.includes(k))
  );
  for (const t of c.templates) {
    check2(
      text(t.id) && text(t.name) && text(t.filename) && text(t.pattern) && unique(t.keys) && t.keys.length && t.keys.every(text)
    );
    check2(
      typeof t.hideEmpty === "boolean" && typeof t.byQty === "boolean" && unique(t.quantities) && t.quantities.every((n) => Number.isSafeInteger(n) && n > 0)
    );
    check2(
      t.aliases && typeof t.aliases === "object" && !Array.isArray(t.aliases) && Object.values(t.aliases).every(text)
    );
  }
  check2(unique(c.templates.map((t) => t.name.trim())));
}
function catalog(s) {
  return [
    { key: "name", label: "\u4EA7\u54C1\u540D\u79F0", scope: "product" },
    ...s.fields.filter((f) => !f.removed).map((f) => ({ key: f.key, label: f.label, scope: "product" })),
    { key: "description", label: "\u63CF\u8FF0", scope: "product" },
    ...s.skuFields.filter((f) => !f.removed && f.key !== "qty").map((def) => ({ key: def.key, label: def.label, scope: def.scope, def }))
  ];
}
var levels = { product: "\u4EA7\u54C1", sku: "SKU", row: "\u4EF7\u683C\u6863" };
function safe(v) {
  const raw = String(v != null ? v : "");
  return typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" + raw : raw;
}
function encode(text) {
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}
var line = (cells) => cells.map(encode).join(",");
function cell(e, c) {
  var _a;
  const f = c.field;
  if (!f.def) return Reflect.get(e.p, f.key);
  if (!e.s) return null;
  if (f.scope === "sku") return fieldValue(e.s, f.def);
  const i = (_a = c.band) == null ? void 0 : _a.indices(e.s)[c.slot];
  return i === void 0 ? null : fieldValue(e.s.rows[i], f.def);
}
function matrix(products, s, t) {
  var _a, _b;
  if (!products.length) throw Error("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u4EA7\u54C1");
  const fields = new Map(catalog(s).map((f) => [f.key, f]));
  const selected2 = t.keys.flatMap((k) => {
    var _a2;
    return (_a2 = fields.get(k)) != null ? _a2 : [];
  });
  const missing = t.keys.filter((k) => !fields.has(k));
  const prices = selected2.filter((f) => f.scope === "row");
  const split = selected2.some((f) => f.scope !== "product");
  const dimension = (_a = selected2.find((f) => {
    var _a2;
    return f.key === ((_a2 = s.config.pricing) == null ? void 0 : _a2.dimension);
  })) == null ? void 0 : _a.key;
  const bands = prices.length ? tierAxis(
    products.flatMap((p) => p.skus),
    dimension,
    t.quantities
  ) : [];
  const rows = [];
  let skus = 0;
  for (const p of products) {
    skus += p.skus.length;
    if (!split || !p.skus.length) {
      rows.push({ p });
      continue;
    }
    for (const sku of p.skus) rows.push({ p, s: sku });
  }
  const counts = /* @__PURE__ */ new Map();
  for (const f of selected2) counts.set(f.label, ((_b = counts.get(f.label)) != null ? _b : 0) + 1);
  const label = (f) => (Object.prototype.hasOwnProperty.call(t.aliases, f.key) ? t.aliases[f.key] : "") || (counts.get(f.label) > 1 ? levels[f.scope] + "\xB7" : "") + f.label;
  const cols = [];
  const expand = (field, band) => {
    const { q: qty, count: n } = band;
    for (let slot = 0; slot < n; slot++) {
      const name = t.pattern.replace(/\{(件数|字段)\}/g, (_, k) => k === "\u4EF6\u6570" ? String(qty) : label(field));
      cols.push({ field, band, slot, label: name + band.suffix + (n > 1 ? " #" + (slot + 1) : "") });
    }
  };
  for (const field of selected2) {
    if (field.scope !== "row") cols.push({ field, label: label(field) });
    else if (!t.byQty) for (const q of bands) expand(field, q);
    else if (field === prices[0]) for (const q of bands) for (const f of prices) expand(f, q);
  }
  const columns = t.hideEmpty ? cols.filter(
    (c) => rows.some((e) => {
      const v = cell(e, c);
      return v != null && v !== "";
    })
  ) : cols;
  if (!columns.length) throw Error("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u5217\uFF0C\u8BF7\u9009\u62E9\u6709\u6548\u5B57\u6BB5\u6216\u8C03\u6574\u4EF6\u6570");
  const headers = columns.map((c) => safe(c.label.trim()));
  const seen = /* @__PURE__ */ new Set();
  for (const h of headers) {
    if (!h || seen.has(h)) throw Error("\u5217\u540D\u4E3A\u7A7A\u6216\u91CD\u590D\uFF0C\u8BF7\u8C03\u6574\u522B\u540D\u6216\u547D\u540D\u89C4\u5219 " + h);
    seen.add(h);
  }
  return {
    headers,
    numbered: columns.some((c) => c.band && c.band.count > 1),
    noSku: products.filter((p) => !p.skus.length).length,
    missing,
    skus,
    rows: rows.length,
    identified: columns.some((c) => ["name", "code", "barcode", "spec"].includes(c.field.key)),
    row: (i) => columns.map((c) => safe(cell(rows[i], c))),
    numeric: columns.map((c) => !!c.field.def && c.field.def.kind !== "text")
  };
}
async function csvBlob(m, progress, cancelled) {
  const chunks = ["\uFEFF", line(m.headers)];
  const size = Math.max(1, Math.min(200, Math.floor(12e3 / m.headers.length)));
  for (let i = 0; i < m.rows; ) {
    if (cancelled()) return;
    const part = [];
    const end = Math.min(i + size, m.rows);
    while (i < end) part.push(line(m.row(i++)));
    chunks.push("\r\n" + part.join("\r\n"));
    if (i < m.rows) {
      progress(i);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  if (!cancelled()) return new Blob(chunks, { type: "text/csv;charset=utf-8" });
}
function filename(t, products, now = /* @__PURE__ */ new Date()) {
  const digits = (n) => String(n).padStart(2, "0");
  const one = (key, many) => {
    var _a;
    return t.keys.includes(key) && products.every((p) => {
      var _a2;
      return p[key] === ((_a2 = products[0]) == null ? void 0 : _a2[key]);
    }) ? ((_a = products[0]) == null ? void 0 : _a[key]) || many : many;
  };
  const vars = /* @__PURE__ */ new Map([
    ["\u6A21\u677F", t.name],
    ["\u65E5\u671F", now.getFullYear() + digits(now.getMonth() + 1) + digits(now.getDate())],
    ["\u65F6\u95F4", [now.getHours(), now.getMinutes(), now.getSeconds()].map(digits).join("")],
    ["\u6570\u91CF", String(products.length)],
    ["\u4EA7\u54C1\u540D\u79F0", one("name", "\u591A\u4EA7\u54C1")],
    ["\u54C1\u724C", one("brand", "\u591A\u54C1\u724C")],
    ["\u54C1\u7C7B", one("category", "\u591A\u54C1\u7C7B")]
  ]);
  return (t.filename.replace(/\{([^{}]+)\}/g, (all, k) => {
    var _a;
    return (_a = vars.get(k)) != null ? _a : all;
  }).replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").trim().replace(/\.csv$/i, "").slice(0, 160) || "\u4EA7\u54C1\u5E93") + ".csv";
}

// src/domain/product.ts
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function emptyRow() {
  return {
    id: uid(),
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
  if (typeof src.id === "string" && src.id.trim()) row.id = src.id;
  const qty = storedNumber(src.qty);
  if (qty && qty > 0) row.qty = qty;
  for (const f of SKU_FIELDS) {
    if (f.scope === "row" && f.key !== "qty" && f.key in src) Reflect.set(row, f.key, storedNumber(src[f.key]));
  }
  row.overrides = cloneOverrides(src.overrides);
  return Object.assign(row, extras(src));
}
function normalizeTiers(raw, skuId) {
  const rows = Array.isArray(raw) && raw.length ? raw.map(normalizeRow) : [emptyRow()];
  const seen = /* @__PURE__ */ new Set();
  rows.forEach((row, i) => {
    var _a;
    if (!Array.isArray(raw) || typeof ((_a = raw[i]) == null ? void 0 : _a.id) !== "string" || !raw[i].id.trim()) row.id = skuId + "-tier-" + i;
    while (!row.id || seen.has(row.id)) row.id = uid();
    seen.add(row.id);
  });
  return rows;
}
function normalizeSku(raw) {
  const src = isObject(raw) ? raw : {};
  const id = typeof src.id === "string" && src.id ? src.id : uid();
  return {
    ...extras(src),
    id,
    spec: typeof src.spec === "string" ? src.spec : "",
    code: typeof src.code === "string" ? src.code : "",
    barcode: typeof src.barcode === "string" ? src.barcode : "",
    supplyPrice: storedNumber(src.supplyPrice),
    rows: normalizeTiers(src.rows, id)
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
    ...typeof src.templateId === "string" ? { templateId: src.templateId } : {},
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
function copyQuantities(source) {
  return { ...emptySku(), rows: source.rows.map(({ qty }) => ({ ...emptyRow(), qty })) };
}
function missingQuantities(source, target2) {
  var _a, _b;
  const counts = /* @__PURE__ */ new Map();
  for (const { qty } of target2.rows) counts.set(qty, ((_a = counts.get(qty)) != null ? _a : 0) + 1);
  const missing = [];
  for (const { qty } of source.rows) {
    const remaining = (_b = counts.get(qty)) != null ? _b : 0;
    if (remaining) counts.set(qty, remaining - 1);
    else missing.push(qty);
  }
  return missing;
}
function copyRow(row) {
  return { ...row, id: uid(), overrides: cloneOverrides(row.overrides) };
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

// src/domain/config.ts
var scope = (f) => "scope" in f ? f.scope : "product";
var views = {
  masonry: "\u5361\u7247",
  grid: "\u7F51\u683C",
  list: "\u5217\u8868",
  table: "\u8868\u683C",
  detail: "\u8BE6\u60C5",
  filter: "\u7B5B\u9009",
  tier: "\u4EF7\u683C\u6863",
  simple: "\u5E38\u7528\u5217"
};
var fresh = () => ({
  templates: [{ id: "base", name: "\u901A\u7528\u6A21\u677F", categories: [], rules: {}, groups: [] }],
  fallback: "base",
  layouts: {},
  compact: false
});
var clone = (value2) => JSON.parse(JSON.stringify(value2));
function setup(data) {
  var _a;
  const fields = readFields(data.fields);
  return { fields, skuFields: readSkuFields(data.skuFields, fields), config: clone((_a = data.config) != null ? _a : fresh()) };
}
var allFields = (s) => [...s.fields, ...s.skuFields];
function templateFor(c, p, creating = false) {
  var _a, _b, _c;
  return (_c = (_b = (_a = c.templates.find((t) => t.id === p.templateId)) != null ? _a : !p.templateId ? c.templates.find((t) => t.categories.includes(p.category.trim())) : void 0) != null ? _b : creating ? c.templates.find((t) => t.id === c.fallback) : void 0) != null ? _c : c.templates[0];
}
function ordered(fields, layout, showHidden = false) {
  var _a;
  const rank = new Map((_a = layout == null ? void 0 : layout.order) == null ? void 0 : _a.map((key, i) => [key, i]));
  return fields.filter((f) => {
    var _a2;
    return !f.removed && (showHidden || structural(f.key) || !((_a2 = layout == null ? void 0 : layout.hidden) == null ? void 0 : _a2.includes(f.key)));
  }).sort((a, b) => {
    var _a2, _b;
    return ((_a2 = rank.get(a.key)) != null ? _a2 : Infinity) - ((_b = rank.get(b.key)) != null ? _b : Infinity);
  });
}
function grouped(fields, t) {
  return [...t.groups, ""].map((name) => ({ name, items: fields.filter((f) => {
    var _a;
    return (((_a = t.rules[f.key]) == null ? void 0 : _a.group) || "") === name;
  }) })).filter((g) => g.items.length);
}
function selected(fields, t, l) {
  return ordered(
    grouped(ordered(fields, t), t).flatMap((g) => g.items),
    l
  );
}
var common = ["qty", "tmallPrice", "AC", "AF", "profitRate"];
function simpleLayout(fields, c) {
  var _a;
  return (_a = c.layouts.simple) != null ? _a : {
    hidden: fields.filter((f) => f.scope === "row" && !common.includes(f.key)).map((f) => f.key)
  };
}
function applyDefaults(record, fields, t) {
  var _a;
  for (const f of ordered(fields, t)) {
    const value2 = (_a = t.rules[f.key]) == null ? void 0 : _a.initial;
    if (value2 && (Reflect.get(record, f.key) == null || Reflect.get(record, f.key) === "" || f.key === "status" || f.key === "qty"))
      Reflect.set(record, f.key, "scope" in f ? parseValue(value2, f) : normalizedInput(f, value2));
  }
}
function batchSkus(names2, counts, existing) {
  const specs = [
    ...new Set(
      names2.split(/[\n,，、]+/).map((x) => x.trim()).filter(Boolean)
    )
  ];
  const nums = [
    ...new Set(
      counts.trim().split(/[\s,，、]+/).map(Number)
    )
  ];
  if (!specs.length || nums.some((n) => !Number.isSafeInteger(n) || n < 1)) throw Error("\u8BF7\u586B\u5199\u89C4\u683C\u548C\u6B63\u6574\u6570\u4EF6\u6570");
  if (specs.length * nums.length > 2e3) throw Error("\u4E00\u6B21\u6700\u591A\u751F\u6210 2000 \u6863\uFF0C\u8BF7\u5206\u6279\u6DFB\u52A0");
  return specs.filter((spec) => !existing.some((s) => s.spec.trim() === spec)).map((spec) => ({
    ...emptySku(),
    spec,
    rows: nums.map((qty) => ({ ...emptyRow(), qty }))
  }));
}
function fieldUsage(products, field) {
  const used = (record) => {
    var _a;
    return String((_a = valueOf(record, field)) != null ? _a : "").trim() !== "";
  };
  const result = { products: 0, skus: 0, rows: 0 };
  for (const product of products) {
    if (!("scope" in field)) {
      if (used(product)) result.products++;
      continue;
    }
    const before = result.skus;
    for (const sku of product.skus) {
      if (field.scope === "sku") {
        if (used(sku)) result.skus++;
      } else {
        const previous = result.rows;
        for (const row of sku.rows) if (used(row)) result.rows++;
        if (result.rows > previous) result.skus++;
      }
    }
    if (result.skus > before) result.products++;
  }
  return result;
}
function valueOf(record, f) {
  return "scope" in f ? entryValue(record, f) : Reflect.get(record, f.key);
}
function ruleError(v, r, field) {
  if (v == null || String(v).trim() === "") return r.required ? "\u4E0D\u80FD\u4E3A\u7A7A" : "";
  if ((field == null ? void 0 : field.format) && !(typeof v === "number" && (field.format === "number" || field.format === "percent"))) {
    const error = formatError(String(v).trim(), field);
    if (error) return error;
    if (field.format === "number" || field.format === "percent") v = Number(normalizedInput(field, String(v)));
  }
  if (typeof v === "number") {
    if (r.min != null && v < r.min) return "\u6700\u5C0F\u503C\u4E3A " + r.min;
    if (r.max != null && v > r.max) return "\u6700\u5927\u503C\u4E3A " + r.max;
  }
  return "";
}
function validateSetup(s) {
  var _a, _b;
  const fields = readFields(s.fields), sku = readSkuFields(s.skuFields, fields);
  const defs = new Map([...fields, ...sku].map((f) => [f.key, f]));
  const c = s.config;
  function assert(ok, msg = "\u914D\u7F6E\u683C\u5F0F\u9519\u8BEF") {
    if (!ok) throw Error(msg);
  }
  const object = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  const strings = (a) => Array.isArray(a) && a.every((x) => typeof x === "string" && x.trim()) && new Set(a).size === a.length;
  assert(
    Object.keys(c).every(
      (k) => ["templates", "fallback", "layouts", "compact", "pricing", "exports", "savedViews"].includes(k)
    )
  );
  assert(
    Array.isArray(c.templates) && ((_a = c.templates[0]) == null ? void 0 : _a.id) === "base" && typeof c.compact === "boolean" && object(c.layouts)
  );
  assert(
    strings(c.templates.map((t) => t.id)) && strings(c.templates.map((t) => t.name.trim())) && c.templates.some((t) => t.id === c.fallback),
    "\u6A21\u677F\u540D\u79F0\u3001\u6807\u8BC6\u6216\u9ED8\u8BA4\u6A21\u677F\u65E0\u6548"
  );
  if (c.savedViews !== void 0) {
    const list = c.savedViews;
    assert(
      Array.isArray(list) && strings(list.map((x) => x.id)) && strings(list.map((x) => x.name.trim())),
      "\u89C6\u56FE\u540D\u79F0\u4E0D\u80FD\u91CD\u590D"
    );
    for (const x of list) {
      const a = x.prices;
      assert(x.density === void 0 || ["normal", "tight", "loose"].includes(x.density));
      assert(x.image === void 0 || typeof x.image === "boolean");
      assert(
        x.sort === void 0 || object(x.sort) && typeof x.sort.desc === "boolean" && (defs.has(x.sort.key) || ["name", "warning", "missing"].includes(x.sort.key))
      );
      assert(
        x.name.trim() !== "\u5168\u90E8\u4EA7\u54C1" && typeof x.query === "string" && VIEW_MODES.includes(x.mode) && object(x.filter) && object(a),
        "\u89C6\u56FE\u914D\u7F6E\u65E0\u6548"
      );
      assert(
        Object.entries(x.filter).every(
          ([key, v]) => key === "conditions" ? Array.isArray(v) && v.every(
            (t) => object(t) && defs.has(t.key) && ["\u5305\u542B", "\u4E0D\u5305\u542B", "\u7B49\u4E8E", "\u5927\u4E8E", "\u5C0F\u4E8E", "\u533A\u95F4", "\u5DF2\u586B\u5199", "\u672A\u586B\u5199"].includes(t.op) && [t.op, t.value, t.end].every((w) => typeof w === "string")
          ) : key === "incomplete" ? typeof v === "boolean" : (key === "skuQuery" || fields.some((f) => f.key === key)) && typeof v === "string"
        )
      );
      assert(
        ["status", "category", "brand", "form", "priority", "audience", "skuQuery"].every(
          (k) => typeof Reflect.get(x.filter, k) === "string"
        )
      );
      assert(a.price === void 0 || ["matrix", "segment", "range", "min", "none"].includes(a.price));
      assert(a.qty === void 0 || Number.isSafeInteger(a.qty) && a.qty > 0);
      assert(a.secondary === void 0 || strings(a.secondary) && a.secondary.length <= 2);
      for (const key of [a.source, ...(_b = a.secondary) != null ? _b : []])
        assert(key === void 0 || sku.some((f) => f.key === key && !["text", "count"].includes(f.kind)));
    }
  }
  assert(strings(c.templates.flatMap((t) => t.categories)), "\u4E00\u4E2A\u54C1\u7C7B\u53EA\u80FD\u5173\u8054\u4E00\u4E2A\u6A21\u677F");
  for (const t of c.templates) {
    assert(strings(t.categories) && strings(t.groups) && object(t.rules));
    for (const [key, r] of Object.entries(t.rules)) {
      const f = defs.get(key);
      if (!f || !object(r)) throw Error("\u89C4\u5219\u5F15\u7528\u672A\u77E5\u5B57\u6BB5");
      for (const [k, v] of Object.entries(r)) {
        assert(
          ["initial", "group", "hint", "help", "unit"].includes(k) ? typeof v === "string" : ["duplicate", "required"].includes(k) ? typeof v === "boolean" : ["min", "max", "digits"].includes(k) && Number.isFinite(v)
        );
      }
      assert(!r.group || t.groups.includes(r.group));
      assert(
        r.digits == null || Number.isInteger(r.digits) && r.digits >= 0 && r.digits <= 12,
        "\u5C0F\u6570\u4F4D\u5E94\u4E3A 0\uFF5E12"
      );
      assert(r.min == null || r.max == null || r.min <= r.max, "\u6700\u5C0F\u503C\u4E0D\u80FD\u8D85\u8FC7\u6700\u5927\u503C");
      if (r.initial && !("scope" in f)) assert(!ruleError(r.initial, r, f), f.label + "\u9ED8\u8BA4\u503C\u4E0D\u7B26\u5408\u586B\u5199\u89C4\u5219");
      if (r.initial && "scope" in f) {
        const record = { [key]: parseValue(r.initial, f) };
        assert(!ruleError(valueOf(record, f), r, f), f.label + "\u9ED8\u8BA4\u503C\u8D85\u51FA\u8303\u56F4");
      }
    }
  }
  for (const key of Object.keys(c.layouts)) assert(Object.hasOwnProperty.call(views, key));
  for (const l of [...c.templates, ...Object.values(c.layouts)]) {
    assert(object(l));
    const allowed = [
      "appearance",
      "order",
      "hidden",
      "widths",
      "freeze",
      "right",
      "image",
      "count",
      "tags",
      "warnings",
      "missing",
      "code",
      "barcode",
      "quantity",
      "limit",
      "skuLimit",
      "density",
      "price",
      "source"
    ];
    if (c.templates.includes(l)) allowed.push("id", "name", "categories", "rules", "groups");
    assert(
      Object.keys(l).every((k) => allowed.includes(k)),
      "\u8BBE\u7F6E\u4E2D\u5B58\u5728\u672A\u8BC6\u522B\u7684\u9879\u76EE"
    );
    for (const a of [l.order, l.hidden]) if (a !== void 0) assert(strings(a) && a.every((k) => defs.has(k)));
    if (l.widths !== void 0)
      assert(
        object(l.widths) && Object.entries(l.widths).every(
          ([k, v]) => (defs.has(k) || k === "name") && Number.isFinite(v) && v >= 60 && v <= 1200
        )
      );
    for (const v of [l.limit, l.skuLimit, l.freeze])
      assert(v === void 0 || Number.isSafeInteger(v) && v >= 0 && v <= 1e3, "\u663E\u793A\u6570\u91CF\u5E94\u4E3A 0\uFF5E1000 \u7684\u6574\u6570");
    for (const v of [l.right, l.image, l.count, l.tags, l.warnings, l.missing, l.code, l.barcode, l.quantity])
      assert(v === void 0 || typeof v === "boolean");
    assert(l.source === void 0 || sku.some((f) => !["count", "text"].includes(f.kind) && f.key === l.source));
    assert(
      l.price === void 0 || ["matrix", "segment", "both", "range", "min", "spec", "all", "none"].includes(l.price)
    );
    assert(l.density === void 0 || ["normal", "tight", "loose"].includes(l.density));
  }
  if (s.changes !== void 0) {
    assert(Array.isArray(s.changes));
    for (const change of s.changes) {
      assert(object(change) && defs.has(change.key), "\u5F85\u5E94\u7528\u7684\u64CD\u4F5C\u5F15\u7528\u4E86\u672A\u77E5\u5B57\u6BB5");
      if (change.copyFrom !== void 0)
        assert(
          defs.has(change.copyFrom) && scope(defs.get(change.key)) === scope(defs.get(change.copyFrom)),
          "\u53EA\u80FD\u5728\u540C\u4E00\u5C42\u7EA7\u590D\u5236\u5B57\u6BB5\u503C"
        );
      if (change.fill !== void 0) assert(typeof change.fill === "string", "\u586B\u5145\u503C\u65E0\u6548");
      if (change.rename !== void 0)
        assert(
          object(change.rename) && Object.values(change.rename).every((x) => typeof x === "string" && x.trim()),
          "\u9009\u9879\u66FF\u6362\u65E0\u6548"
        );
    }
  }
  validatePricing(c, sku);
  if (c.exports !== void 0) validateExports(c.exports);
  return { fields, skuFields: sku, config: c, ...s.changes && { changes: s.changes } };
}
function mergeSetup(local, raw) {
  if (!raw || typeof raw !== "object" || !("format" in raw) || raw.format !== "product-library-settings/1")
    throw Error("\u8BF7\u9009\u62E9\u4EA7\u54C1\u5E93\u8BBE\u7F6E JSON");
  const incoming = raw;
  if (!Array.isArray(incoming.fields) || !Array.isArray(incoming.skuFields)) throw Error("\u7F3A\u5C11\u5B57\u6BB5\u5B9A\u4E49");
  const next = validateSetup({ fields: incoming.fields, skuFields: incoming.skuFields, config: incoming.config });
  for (const f of allFields(local)) {
    const other = allFields(next).find((g) => g.key === f.key);
    if (!other) {
      if ("scope" in f) next.skuFields.push(clone(f));
      else next.fields.push(clone(f));
    } else if (scope(f) !== scope(other) || "kind" in f && "kind" in other && f.kind !== other.kind)
      throw Error(f.label + " \u7C7B\u578B\u6216\u5C42\u7EA7\u51B2\u7A81");
  }
  return validateSetup(next);
}
function convertValues(products, before, after, apply = false) {
  const conflicts = /* @__PURE__ */ new Set();
  let changed = 0;
  const fields = new Map(allFields(after).map((f) => [f.key, f]));
  for (const old of allFields(before)) {
    const f = fields.get(old.key);
    if (!f || scope(f) !== scope(old)) throw Error("\u4E0D\u80FD\u5220\u9664\u5B57\u6BB5\u5B9A\u4E49\u6216\u53D8\u66F4\u6240\u5C5E\u5C42\u7EA7");
    const changeKind = "kind" in old && "kind" in f && old.kind !== f.kind;
    if (!changeKind && f.format === old.format) continue;
    if (changeKind && !old.key.startsWith("extra_")) throw Error("\u4E0D\u80FD\u53D8\u66F4\u5185\u7F6E\u89C4\u683C\u5B57\u6BB5\u7C7B\u578B");
    for (const p of products) {
      const records = !("scope" in f) ? [p] : f.scope === "sku" ? p.skus : p.skus.flatMap((s) => s.rows);
      for (const obj of records) {
        const v = Reflect.get(obj, f.key);
        if (v == null) continue;
        if (v === "") {
          if (changeKind && "kind" in f && f.kind === "number") {
            changed++;
            if (apply) Reflect.set(obj, f.key, null);
          }
          continue;
        }
        const text = String(v);
        const next = changeKind ? "kind" in f && f.kind === "number" ? Number(v) : text : v;
        const numeric2 = f.format === "number" || f.format === "percent" || typeof next === "number";
        if (numeric2 && (!Number.isFinite(Number(v)) || String(Number(v)) !== text) || formatError(text, f)) {
          const sku = p.skus.find((s) => s === obj || s.rows.includes(obj));
          conflicts.add([p.name || p.id, (sku == null ? void 0 : sku.spec) || (sku == null ? void 0 : sku.id), f.label + "\uFF1A" + text].filter(Boolean).join(" / "));
          continue;
        }
        changed++;
        if (apply && next !== v) Reflect.set(obj, f.key, next);
      }
    }
  }
  if (conflicts.size) throw Error("\u65E0\u6CD5\u65E0\u635F\u8F6C\u6362\uFF0C\u8BF7\u5148\u6838\u5BF9\u4EE5\u4E0B\u4EA7\u54C1\uFF1A\n" + [...conflicts].join("\n"));
  return changed;
}
function dependencies(s, key) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  const c = s.config, p = c.pricing;
  const uses = (l) => {
    var _a2, _b2, _c2, _d2, _e2, _f2;
    return ((_a2 = l.order) == null ? void 0 : _a2.includes(key)) || ((_b2 = l.hidden) == null ? void 0 : _b2.includes(key)) || ((_d2 = (_c2 = l.appearance) == null ? void 0 : _c2.secondary) == null ? void 0 : _d2.includes(key)) || ((_e2 = l.appearance) == null ? void 0 : _e2.description) === key || l.source === key || ((_f2 = l.widths) == null ? void 0 : _f2[key]) != null;
  };
  const result = [];
  for (const t of c.templates) if (t.rules[key] || uses(t)) result.push("\u4EA7\u54C1\u6A21\u677F \xB7 " + t.name);
  for (const [v, l] of Object.entries(c.layouts)) if (uses(l)) result.push("\u663E\u793A\u8BBE\u7F6E \xB7 " + views[v]);
  if ((p == null ? void 0 : p.dimension) === key || (p == null ? void 0 : p.external) === key || ((_a = p == null ? void 0 : p.quick) == null ? void 0 : _a.includes(key)) || ((_b = p == null ? void 0 : p.details) == null ? void 0 : _b.includes(key)) || ((_c = p == null ? void 0 : p.styles) == null ? void 0 : _c[key]))
    result.push("\u4EF7\u683C\u663E\u793A");
  for (const t of (_e = (_d = c.exports) == null ? void 0 : _d.templates) != null ? _e : []) if (t.keys.includes(key)) result.push("\u5BFC\u51FA\u6A21\u677F \xB7 " + t.name);
  for (const v of (_f = c.savedViews) != null ? _f : [])
    if (((_g = v.sort) == null ? void 0 : _g.key) === key || Reflect.get(v.filter, key) || ((_h = v.filter.conditions) == null ? void 0 : _h.some((t) => t.key === key)) || v.prices.source === key || ((_i = v.prices.secondary) == null ? void 0 : _i.includes(key)))
      result.push("\u5DF2\u4FDD\u5B58\u89C6\u56FE \xB7 " + v.name);
  if (key === "tmallPrice" && (!(p == null ? void 0 : p.external) || ["masonry", "grid", "list"].some((v) => {
    var _a2;
    return !((_a2 = c.layouts[v]) == null ? void 0 : _a2.source);
  })))
    result.push("\u9ED8\u8BA4\u552E\u4EF7");
  return result;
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

// src/ui/price-panel.ts
function tint(el, p, key, base = "var(--text-normal)", property = "color") {
  var _a;
  const look = (_a = p.styles) == null ? void 0 : _a[key];
  if (!(look == null ? void 0 : look.light) && !(look == null ? void 0 : look.dark)) {
    el.style.setProperty(property, base);
    return;
  }
  el.style.setProperty("--tone-light", look.light || base);
  el.style.setProperty("--tone-dark", look.dark || base);
  el.classList.add("pl-tone");
  el.style.setProperty(property, "var(--tone)");
}
function action(el, text, run, cls = "") {
  const b = el.createEl("button", { text, cls });
  b.type = "button";
  b.onclick = (e) => {
    e.stopPropagation();
    run(b);
  };
  return b;
}
function pick(el, title, items, current, change) {
  const label = el.createEl("label", { cls: "pl-pair" });
  label.createEl("span", { text: title });
  const s = label.createEl("select", { attr: { "aria-label": title } });
  for (const [key, text] of Object.entries(items)) s.add(new Option(text, key));
  s.value = current;
  s.onchange = () => change(s.value);
  return s;
}
function chooser(app, fields, layout, base, quantities2, apply, local = false) {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  const m = new import_obsidian2.Modal(app);
  m.titleEl.setText(local ? "\u672C\u5361\u7247\u4EF7\u683C" : "\u5F53\u524D\u7A97\u53E3\u4EF7\u683C");
  const el = m.contentEl;
  el.addClass("pl-price-panel");
  const next = clone(base);
  const choices = Object.fromEntries(
    fields.filter(numeric).map((f) => [f.key, f.label + (f.scope === "sku" ? " \xB7 \u89C4\u683C" : "")])
  );
  if (!local)
    pick(
      el,
      "\u5E03\u5C40",
      { "": "\u8DDF\u968F\u8BBE\u7F6E", segment: "\u5206\u6BB5\u5207\u6362", matrix: "\u4EF7\u683C\u77E9\u9635", none: "\u9690\u85CF\u4EF7\u683C" },
      (_a = next.price) != null ? _a : "",
      (v) => {
        if (v) next.price = v;
        else delete next.price;
      }
    );
  pick(el, "\u4E3B\u5B57\u6BB5", choices, (_c = (_b = next.source) != null ? _b : layout.source) != null ? _c : "tmallPrice", (v) => next.source = v);
  const aux = [...(_f = (_e = next.secondary) != null ? _e : (_d = layout.appearance) == null ? void 0 : _d.secondary) != null ? _f : []];
  for (let i = 0; i < 2; i++)
    pick(el, "\u8F85\u52A9\u5B57\u6BB5 " + (i + 1), { "": "\u4E0D\u663E\u793A", ...choices }, (_g = aux[i]) != null ? _g : "", (v) => {
      aux[i] = v;
      next.secondary = aux.filter(Boolean);
    });
  if (!local)
    pick(
      el,
      "\u7EDF\u4E00\u4EF6\u6570",
      { "": "\u6309\u4EA7\u54C1\u9ED8\u8BA4", ...Object.fromEntries(quantities2.map((q) => [q, q + " \u4EF6"])) },
      String((_h = next.qty) != null ? _h : ""),
      (v) => {
        if (v) next.qty = Number(v);
        else delete next.qty;
      }
    );
  el.createEl("p", {
    cls: "pl-hint",
    text: local ? "\u4EC5\u5F71\u54CD\u8FD9\u5F20\u5361\u7247\u3002" : "\u7EDF\u4E00\u4EF6\u6570\u7528\u4E8E\u5206\u6BB5\u5207\u6362\u3002\u5E94\u7528\u540E\u91CD\u7F6E\u5355\u5361\u7247\u7684\u4E34\u65F6\u9009\u62E9\uFF0C\u4E0D\u4FEE\u6539\u4EA7\u54C1\u3002"
  });
  const bar = el.createEl("div", { cls: "pl-flex" });
  action(bar, "\u6062\u590D\u9ED8\u8BA4", () => {
    apply({});
    m.close();
  });
  action(
    bar,
    "\u5B8C\u6210",
    () => {
      apply(next);
      m.close();
    },
    "mod-cta"
  );
  m.open();
}
function near(m, anchor) {
  const rect = anchor == null ? void 0 : anchor.getBoundingClientRect();
  m.modalEl.addClass("pl-float");
  m.contentEl.addClass("pl-price-panel");
  m.open();
  if (!rect || innerWidth < 640) return;
  const el = m.modalEl, w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(
    12,
    Math.min(innerWidth - w - 12, rect.right + 10 + w < innerWidth ? rect.right + 10 : rect.left - w - 10)
  ) + "px";
  el.style.top = Math.max(12, Math.min(innerHeight - h - 12, rect.top - 30)) + "px";
}
var Quick = class extends DraftModal {
  constructor() {
    super(...arguments);
    this.dirty = false;
    this.busy = false;
  }
  close() {
    if (!this.busy && (!this.dirty || confirm("\u653E\u5F03\u5C1A\u672A\u4FDD\u5B58\u7684\u4EF7\u683C\u4FEE\u6539\uFF1F"))) super.close();
  }
};
function quick(c, s, i, source) {
  var _a, _b;
  const { app, p, t, fields, prefs, actions: a } = c;
  if (!a) return;
  const m = new Quick(app, a.repo), el = m.contentEl;
  m.titleEl.setText("\u5FEB\u901F\u7F16\u8F91 \xB7 " + (s.spec || "\u672A\u586B\u89C4\u683C") + " \xB7 " + s.rows[i].qty + "\u4EF6");
  el.addClass("pl-price-panel");
  el.createEl("strong", { text: p.name });
  const current = s.rows[i];
  const keys = (_a = prefs.quick) != null ? _a : ["tmallPrice", "AC", "AF"];
  const inputs = /* @__PURE__ */ new Map();
  for (const f of fields.filter(
    (f2) => f2.scope === "row" && numeric(f2) && (keys.includes(f2.key) || f2.key === source.key)
  )) {
    const label = el.createEl("label", { cls: "pl-pair", text: f.label });
    const input2 = label.createEl("input", { type: "text", attr: { "aria-label": f.label } });
    input2.inputMode = "decimal";
    input2.value = displayValue(current, f);
    input2.placeholder = ((_b = t.rules[f.key]) == null ? void 0 : _b.hint) || "\u7559\u7A7A\u8868\u793A\u672A\u586B\u5199";
    input2.oninput = () => m.dirty = true;
    inputs.set(f, input2);
  }
  const error = el.createEl("p", { cls: "pl-alert", attr: { role: "alert" } });
  const bar = el.createEl("div", { cls: "pl-flex" });
  action(bar, "\u53D6\u6D88", () => m.close());
  action(bar, "\u5B8C\u6574\u7F16\u8F91", () => {
    if (m.dirty && !confirm("\u653E\u5F03\u5FEB\u901F\u7F16\u8F91\u4E2D\u7684\u4FEE\u6539\u5E76\u6253\u5F00\u5B8C\u6574\u7F16\u8F91\uFF1F")) return;
    m.dirty = false;
    m.close();
    a.edit(p, s.id, i, source.key);
  });
  if (inputs.size)
    action(
      bar,
      "\u4FDD\u5B58\u4FEE\u6539",
      async (b) => {
        var _a2, _b2;
        if (m.busy) return;
        const draft = clone(p), tiers = (_a2 = draft.skus.find((x) => x.id === s.id)) == null ? void 0 : _a2.rows, row = current.id ? tiers == null ? void 0 : tiers.find((x) => x.id === current.id) : tiers == null ? void 0 : tiers[i];
        if (!row) {
          new import_obsidian2.Notice("\u539F\u4EF7\u683C\u6863\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
          return;
        }
        const warnings = [];
        for (const [f, input2] of inputs) {
          if (input2.value === displayValue(s.rows[i], f)) continue;
          try {
            const parsed = parseValue(input2.value, f);
            Reflect.set(row, f.key, parsed);
            const rule = (_b2 = t.rules[f.key]) != null ? _b2 : {}, err = ruleError(entryValue(row, f), rule);
            if (err) throw Error(err);
            if (rule.duplicate && parsed != null && a.repo.data.products.some(
              (product) => product.skus.some(
                (sku) => sku.rows.some((r) => r !== s.rows[i] && Reflect.get(r, f.key) === parsed)
              )
            ))
              warnings.push(f.label);
          } catch (e) {
            error.setText(f.label + " \xB7 " + String(e));
            input2.focus();
            return;
          }
        }
        if (warnings.length && !confirm(warnings.join("\u3001") + " \u5B58\u5728\u91CD\u590D\u503C\uFF0C\u7EE7\u7EED\u4FDD\u5B58\uFF1F")) return;
        draft.updatedAt = Date.now();
        m.busy = true;
        el.inert = true;
        const ok = await a.repo.updateProduct(draft, p);
        m.busy = false;
        el.inert = false;
        if (!ok) {
          error.setText("\u4FDD\u5B58\u5931\u8D25\uFF0C" + String(a.repo.lastError));
          return;
        }
        m.dirty = false;
        m.close();
        new import_obsidian2.Notice("\u4EF7\u683C\u6863\u5DF2\u4FDD\u5B58");
      },
      "mod-cta"
    );
  m.open();
}
function openTiers(c, source, items, anchor, title) {
  var _a;
  const { app, p, t, prefs, fields, actions: a } = c;
  if (!a) return;
  const m = new import_obsidian2.Modal(app), el = m.contentEl;
  m.titleEl.setText(title);
  el.createEl("div", { cls: "pl-caption", text: p.name + " \xB7 " + items.length + " \u6863" });
  const full = (s, i) => {
    const latest = a.repo.data.products.find((x) => x.id === p.id);
    if (JSON.stringify(latest) !== JSON.stringify(p)) {
      new import_obsidian2.Notice("\u4EA7\u54C1\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
      return;
    }
    m.close();
    a.edit(p, s.id, i, source.key);
  };
  const show = (s, i) => {
    var _a2, _b;
    const r = s.rows[i], section = el.createEl("section", { cls: "pl-tier-card" });
    section.createEl("strong", { text: (s.spec || "\u672A\u586B\u89C4\u683C") + " \xB7 " + r.qty + " \u4EF6 \xB7 \u7B2C " + (i + 1) + " \u6863" });
    const alert = priceWarning(r, fields);
    if (alert && c.l.warnings !== false) section.createEl("div", { cls: "pl-alert", text: alert });
    const common2 = (_a2 = prefs.details) != null ? _a2 : ["supplyPrice", "AC", "AF", "profitRate", "redLine"];
    const more = section.createEl("details");
    more.createEl("summary", { text: "\u67E5\u770B\u5176\u4ED6\u5B57\u6BB5" });
    for (const f of [source, ...fields.filter((f2) => f2 !== source && f2.key !== "qty" && f2.key !== "spec")]) {
      const v = value(s, i, f);
      const line3 = (common2.includes(f.key) || f === source ? section : more).createEl("div", { cls: "pl-pair" });
      line3.createEl("span", { text: f.label });
      const text = line3.createEl("strong", {
        text: typeof v === "number" ? format(v, f, t, prefs) : v || "\u5F85\u586B\u5199"
      });
      tint(text, prefs, f.key);
    }
    section.appendChild(more);
    const bar = section.createEl("div", { cls: "pl-flex" });
    const sel = bar.createEl("select", { attr: { "aria-label": "\u590D\u5236\u683C\u5F0F" } });
    for (const [k, label] of Object.entries(copyModes)) sel.add(new Option(label, k));
    sel.value = (_b = prefs.copy) != null ? _b : "number";
    action(bar, "\u590D\u5236\u4EF7\u683C", async (b) => {
      try {
        const k = sel.value;
        let text = "";
        if (k === "tiers" || k === "all") {
          const field = fields.find((f) => {
            var _a3;
            return f.key === ((_a3 = prefs.external) != null ? _a3 : "tmallPrice");
          });
          if (!field) throw Error("\u5BF9\u5916\u552E\u4EF7\u672A\u542F\u7528");
          text = quote(p, k === "all" ? p.skus : [s], field, t, prefs);
        } else {
          const v = value(s, i, source);
          if (typeof v !== "number") throw Error("\u672A\u586B\u5199\uFF0C\u65E0\u6CD5\u590D\u5236");
          text = format(v, source, t, prefs, k === "number");
          if (k === "sku" || k === "product")
            text = [k === "product" ? p.name : "", s.spec, r.qty + "\u4EF6", source.label, text].filter(Boolean).join(" ");
        }
        await navigator.clipboard.writeText(text);
        b.setText("\u2713 \u5DF2\u590D\u5236");
        setTimeout(() => b.setText("\u590D\u5236\u4EF7\u683C"), 900);
      } catch (e) {
        new import_obsidian2.Notice(String(e));
      }
    });
    action(bar, "\u5B8C\u6574\u7F16\u8F91", () => full(s, i));
    action(
      bar,
      "\u5FEB\u901F\u7F16\u8F91",
      () => {
        m.close();
        quick(c, s, i, source);
      },
      "mod-cta"
    );
  };
  if (items.length === 1) show(items[0].s, items[0].i);
  else
    for (const { s, i } of items) {
      const v = value(s, i, source);
      const note = fields.find(
        (f) => {
          var _a2;
          return f.key === ((_a2 = c.l.appearance) == null ? void 0 : _a2.description) && f.kind === "text" && f.scope === "row";
        }
      );
      const label = [
        s.spec || "\u672A\u586B\u89C4\u683C",
        s.rows[i].qty + "\u4EF6",
        "\u7B2C" + (i + 1) + "\u6863",
        note ? String((_a = value(s, i, note)) != null ? _a : "") : "",
        typeof v === "number" ? format(v, source, t, prefs) : "\u5F85\u586B\u5199",
        c.l.warnings === false ? "" : priceWarning(s.rows[i], fields)
      ].filter(Boolean);
      action(
        el,
        label.join(" \xB7 ") + " \u203A",
        (b) => {
          el.empty();
          show(s, i);
        },
        "pl-tier-link"
      );
    }
  near(m, anchor);
}

// src/ui/field-manager.ts
var import_obsidian3 = require("obsidian");

// src/domain/filter.ts
var ATTRIBUTE_FILTER_KEYS = ["status", "priority", "category", "brand", "form", "audience"];
function filterFields(fields) {
  return fields.filter(
    (f) => !f.removed && (isCustom(f.key) ? !f.wide : ATTRIBUTE_FILTER_KEYS.some((k) => k === f.key))
  );
}
function emptyFilter() {
  return { status: "", priority: "", category: "", brand: "", form: "", audience: "", skuQuery: "" };
}
function compareKey(v) {
  if (typeof v !== "string") return "";
  return v.trim().toLowerCase();
}
function isFilterActive(f) {
  var _a;
  return !!((_a = f.conditions) == null ? void 0 : _a.length) || !!f.incomplete || Object.values(f).some((v) => compareKey(v) !== "");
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
  if (previous.conditions) filter.conditions = previous.conditions;
  if (previous.incomplete) filter.incomplete = true;
  const groups = filterFields(fields).map((field) => {
    var _a;
    const options2 = collectFilterOptions(products, field.key);
    const active = compareKey(previous[field.key]);
    if (active) filter[field.key] = (_a = options2.find((v) => compareKey(v) === active)) != null ? _a : "";
    return { ...field, options: options2 };
  });
  return { filter, groups };
}
function productMatchesAttributes(product, filter, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS) {
  var _a;
  for (const { key, removed } of fields) {
    if (removed || !(key in filter)) continue;
    const wanted = compareKey(filter[key]);
    if (!wanted) continue;
    const actual = compareKey(product[key]);
    if (actual !== wanted) return false;
  }
  if (((_a = filter.conditions) == null ? void 0 : _a.length) && !matchesConditions(product, filter.conditions, skuFields)) return false;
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
  return product.skus.flatMap(
    (s) => searchable.flatMap((f) => f.scope === "sku" ? [fieldValue(s, f)] : s.rows.map((r) => fieldValue(r, f)))
  ).join(" ").toLowerCase();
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
  return products.filter(
    (p) => productMatchesText(p, query, fields, skuFields) && productMatchesAttributes(p, filter, fields, skuFields)
  );
}
function matchesConditions(p, conditions, fields = SKU_FIELDS) {
  const tests = conditions.map((c) => ({ c, f: fields.find((f) => f.key === c.key) }));
  const match = (v, c) => {
    const text = String(v != null ? v : "").trim().toLowerCase(), wanted = compareKey(c.value);
    if (c.op === "\u672A\u586B\u5199") return !text;
    if (c.op === "\u5DF2\u586B\u5199") return !!text;
    if (!wanted) return true;
    if (c.op === "\u5305\u542B") return text.includes(wanted);
    if (c.op === "\u4E0D\u5305\u542B") return !text.includes(wanted);
    if (typeof v !== "number") return text === wanted;
    return c.op === "\u5927\u4E8E" ? v > Number(wanted) : c.op === "\u5C0F\u4E8E" ? v < Number(wanted) : c.op === "\u533A\u95F4" ? v >= Number(wanted) && (!c.end || v <= Number(c.end)) : v === Number(wanted);
  };
  if (!tests.every(({ f, c }) => f || match(Reflect.get(p, c.key), c))) return false;
  const sku = tests.filter((t) => {
    var _a;
    return ((_a = t.f) == null ? void 0 : _a.scope) === "sku";
  }), row = tests.filter((t) => {
    var _a;
    return ((_a = t.f) == null ? void 0 : _a.scope) === "row";
  });
  if (!sku.length && !row.length) return true;
  return (p.skus.length ? p.skus : [void 0]).some(
    (s) => sku.every(({ f, c }) => match(s ? entryValue(s, f) : null, c)) && (!row.length || ((s == null ? void 0 : s.rows.length) ? s.rows : [void 0]).some(
      (r) => row.every(({ f, c }) => match(r ? entryValue(r, f) : null, c))
    ))
  );
}

// src/ui/controls.ts
var flex = (el) => el.createEl("div", { cls: "pl-flex" });
var group = (el, title) => {
  el.createEl("h4", { text: title });
  return el.createEl("section", { cls: "pl-settings-group" });
};
function button(el, text, fn, cls = "") {
  const b = el.createEl("button", { text, cls });
  b.type = "button";
  b.onclick = fn;
  return b;
}
function line2(el, text) {
  const l = el.createEl("label", { cls: "pl-setting-row" });
  l.createEl("span", { text });
  return l;
}
function input(el, title, value2, change, num = false) {
  const i = line2(el, title).createEl("input", { type: num ? "number" : "text" });
  i.value = String(value2 != null ? value2 : "");
  i.oninput = () => change(i.value);
  return i;
}
function check(el, title, on, fn) {
  const b = line2(el, title).createEl("input", { type: "checkbox" });
  b.checked = on;
  b.onchange = () => fn(b.checked);
  return b;
}
function select(el, title, items, current, fn) {
  const s = line2(el, title).createEl("select");
  for (const [v, label] of Object.entries(items)) s.add(new Option(label, v));
  s.value = current;
  s.onchange = () => fn(s.value);
  return s;
}
function reorder(el, items, key, apply) {
  const move = (from, to) => {
    const old = items.indexOf(from);
    if (old < 0 || old === to || to < 0 || to >= items.length) return;
    const next = items.slice();
    next.splice(old, 1);
    next.splice(to, 0, from);
    apply(next, from);
  };
  const pos = items.indexOf(key);
  el.draggable = true;
  if (el.classList.contains("pl-fm-row")) {
    el.dataset.orderKey = key;
    const grip = el.createEl("span", { cls: "pl-touch-sort", text: "\u2261", attr: { title: "\u62D6\u52A8\u6392\u5E8F" } });
    grip.onpointerdown = (e) => {
      if (e.pointerType === "mouse") return;
      grip.setPointerCapture(e.pointerId);
      let over = null;
      grip.onpointermove = (ev) => {
        var _a, _b;
        over == null ? void 0 : over.classList.remove("pl-drop");
        over = (_b = (_a = el.ownerDocument.elementFromPoint(ev.clientX, ev.clientY)) == null ? void 0 : _a.closest("[data-order-key]")) != null ? _b : null;
        over == null ? void 0 : over.classList.add("pl-drop");
      };
      grip.onlostpointercapture = () => {
        over == null ? void 0 : over.classList.remove("pl-drop");
        grip.onpointermove = null;
      };
      grip.onpointerup = () => {
        if (over) move(key, items.indexOf(over.dataset.orderKey));
      };
    };
  }
  el.ondragstart = (e) => {
    var _a;
    e.stopPropagation();
    (_a = e.dataTransfer) == null ? void 0 : _a.setData("text/plain", key);
  };
  el.ondragover = (e) => e.preventDefault();
  el.ondrop = (e) => {
    var _a, _b;
    e.preventDefault();
    e.stopPropagation();
    move((_b = (_a = e.dataTransfer) == null ? void 0 : _a.getData("text/plain")) != null ? _b : "", pos);
  };
  for (const [symbol, d] of [
    ["\u2191", -1],
    ["\u2193", 1]
  ]) {
    const b = button(el, symbol, () => move(key, pos + d));
    b.disabled = pos + d < 0 || pos + d >= items.length;
    b.title = d === 1 ? "\u4E0B\u79FB" : "\u4E0A\u79FB";
  }
}
function attributeInput(host, input2, f, grid = false, optionAdded) {
  var _a, _b, _c;
  if (!f.format || input2.tagName !== "INPUT") return;
  const el = input2;
  if (f.format === "number") el.inputMode = "decimal";
  if (f.format === "url") el.inputMode = "url";
  const choices = f.format === "toggle" ? ["\u662F", "\u5426"] : (_a = f.options) == null ? void 0 : _a.filter((v) => {
    var _a2;
    return !((_a2 = f.inactive) == null ? void 0 : _a2.includes(v));
  });
  if (choices && f.format !== "multi") {
    const list = host.createEl("datalist");
    list.id = "pl-" + crypto.randomUUID();
    for (const v of choices) list.createEl("option").value = v;
    el.setAttribute("list", list.id);
  }
  if (f.format === "multi") {
    const tags = host.createEl("span", { cls: "pl-choices" });
    if (grid) tags.onmousedown = (e) => e.preventDefault();
    const sync = () => {
      for (const b of tags.querySelectorAll("button:not(.mod-cta)"))
        b.setAttribute("aria-pressed", String(el.value.split("\u3001").includes(b.textContent)));
    };
    for (const v of choices != null ? choices : [])
      button(tags, v, () => {
        const set = new Set(el.value.split("\u3001").filter(Boolean));
        if (set.has(v)) set.delete(v);
        else set.add(v);
        el.value = [...set].join("\u3001");
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
    for (const b of tags.querySelectorAll("button")) b.style.color = (_c = (_b = f.optionColors) == null ? void 0 : _b[b.textContent]) != null ? _c : "";
    el.addEventListener("input", sync);
    sync();
  }
  if (!grid && ["color", "date", "month", "datetime"].includes(f.format)) {
    const picker = host.createEl("input", {
      type: f.format === "datetime" ? "datetime-local" : f.format,
      attr: { "aria-label": "\u9009\u62E9" + f.label }
    });
    const sync = () => {
      picker.value = el.value || (f.format === "color" ? "#000000" : "");
    };
    sync();
    el.addEventListener("input", sync);
    picker.onchange = () => {
      el.value = picker.value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
  }
  if (optionAdded && f.options && (f.format === "multi" || f.format === "single")) {
    const add = button(
      host,
      "\uFF0B \u65B0\u9009\u9879",
      () => {
        add.hidden = true;
        const box = host.createEl("div", { cls: "pl-choices" });
        const name = box.createEl("input", { type: "text", attr: { placeholder: "\u65B0\u9009\u9879\u540D\u79F0" } });
        const cancel = () => {
          box.remove();
          add.hidden = false;
        };
        const submit = () => {
          const value2 = name.value.trim();
          if (!value2 || /[,，、\r\n]/.test(value2) || f.options.includes(value2)) {
            name.setCustomValidity("\u8BF7\u8F93\u5165\u4E0D\u91CD\u590D\u7684\u6709\u6548\u9009\u9879");
            name.reportValidity();
            return;
          }
          f.options.push(value2);
          optionAdded();
          const current = f.format === "multi" ? el.value.split("\u3001").filter(Boolean) : [];
          el.value = [.../* @__PURE__ */ new Set([...current, value2])].join("\u3001");
          el.dispatchEvent(new Event("input", { bubbles: true }));
          cancel();
          el.focus();
        };
        name.oninput = () => name.setCustomValidity("");
        name.onkeydown = (e) => {
          if (!e.isComposing && ["Enter", "Escape"].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === "Enter") submit();
            else cancel();
          }
        };
        button(box, "\u521B\u5EFA\u5E76\u9009\u4E2D", submit);
        button(box, "\u53D6\u6D88", cancel);
        name.focus();
      },
      "pl-field-more"
    );
  }
  const hint = {
    image: "\u4ED3\u5E93\u5185\u56FE\u7247\u8DEF\u5F84",
    images: "\u6BCF\u884C\u4E00\u5F20\u4ED3\u5E93\u56FE\u7247",
    month: "YYYY-MM",
    datetime: "YYYY-MM-DDTHH:mm",
    percent: "\u8F93\u5165 15 \u6216 15%",
    multi: "\u7528\u987F\u53F7\u5206\u9694 \xB7 " + (choices == null ? void 0 : choices.join("\u3001")),
    date: "YYYY-MM-DD",
    color: "#RRGGBB",
    url: "https://",
    number: "\u8F93\u5165\u6570\u5B57",
    single: "\u8BF7\u9009\u62E9",
    toggle: "\u662F / \u5426"
  }[f.format];
  if (!el.placeholder || el.placeholder === "\u624B\u52A8\u586B\u5199") el.placeholder = hint;
  el.title = hint;
}

// src/ui/field-manager.ts
var levels2 = { product: "\u4EA7\u54C1\u5C5E\u6027", sku: "\u89C4\u683C\u8D44\u6599", row: "\u4EF7\u683C\u6863" };
var types = { short: "\u5355\u884C\u6587\u672C", long: "\u591A\u884C\u6587\u672C", ...productFormats };
delete types.toggle;
function kindOf(f) {
  var _a;
  return (_a = f.format) != null ? _a : f.wide ? "long" : "kind" in f && f.kind !== "text" ? f.kind === "rate" || f.kind === "percent" ? "percent" : "number" : "short";
}
function fieldKind(f) {
  var _a;
  if ("kind" in f && f.kind === "count") return "\u6B63\u6574\u6570";
  if ("kind" in f && f.kind === "discount") return "\u6298";
  return (_a = types[kindOf(f)]) != null ? _a : "\u662F / \u5426";
}
function visible(l, key, show) {
  var _a;
  l.hidden = ((_a = l.hidden) != null ? _a : []).filter((x) => x !== key);
  if (!show) l.hidden.push(key);
}
function makeField(level, label, kind) {
  const options2 = {
    label: label.trim(),
    wide: kind === "long",
    ...["short", "long"].includes(kind) ? {} : { format: kind }
  };
  return level === "product" ? { ...options2, key: "custom_" + uid() } : {
    ...options2,
    key: "extra_" + uid(),
    scope: level,
    kind: kind === "number" || kind === "percent" ? "number" : "text"
  };
}
function insert(s, id, field, rule, every, show) {
  var _a, _b;
  const { key } = field;
  const allowed = filterFields(s.fields).map((f) => String(f.key));
  for (const view of ["grid", "list", "masonry", "table", "detail", "filter"]) {
    if ("scope" in field && !["table", "detail"].includes(view)) continue;
    const layout = (_b = (_a = s.config.layouts)[view]) != null ? _b : _a[view] = {};
    if (!layout.hidden) {
      layout.hidden = s.fields.filter(
        (f) => ["grid", "list", "masonry"].includes(view) ? !allowed.includes(f.key) : view === "table" && !f.key.startsWith("custom_") && !["brand", "status", "category"].includes(f.key)
      ).map((f) => f.key);
    }
    visible(layout, key, show.has(view));
  }
  if ("scope" in field) s.skuFields.push(field);
  else s.fields.push(field);
  for (const t of s.config.templates) {
    if (!every && t.id !== id) {
      visible(t, key, false);
      continue;
    }
    const copy = clone(rule);
    if (copy.group && !t.groups.includes(copy.group)) t.groups.push(copy.group);
    t.rules[key] = copy;
  }
}
function retire(s, key, replacement) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  const c = s.config;
  const field = allFields(s).find((f) => f.key === key);
  if (structural(key)) throw Error("\u89C4\u683C\u548C\u4EF6\u6570\u5FC5\u987B\u4FDD\u7559");
  const p = (_a = c.pricing) != null ? _a : c.pricing = {};
  const need = () => {
    if (!replacement) throw Error("\u8BF7\u5148\u9009\u62E9\u66FF\u4EE3\u4EF7\u683C\u5B57\u6BB5");
    return replacement;
  };
  if (((_b = p.external) != null ? _b : "tmallPrice") === key) p.external = need();
  if (p.dimension === key) delete p.dimension;
  for (const view of ["grid", "list", "masonry"]) {
    if (((_d = (_c = c.layouts[view]) == null ? void 0 : _c.source) != null ? _d : "tmallPrice") === key) ((_f = (_e = c.layouts)[view]) != null ? _f : _e[view] = {}).source = need();
  }
  for (const l of Object.values(c.layouts)) {
    if (l.source === key) l.source = need();
    if (((_g = l.appearance) == null ? void 0 : _g.description) === key) delete l.appearance.description;
  }
  for (const v of (_h = c.savedViews) != null ? _h : []) {
    if (v.prices.source === key) v.prices.source = need();
    if (((_i = v.sort) == null ? void 0 : _i.key) === key) delete v.sort;
    if (v.filter.conditions) v.filter.conditions = v.filter.conditions.filter((x) => x.key !== key);
    if (Reflect.get(v.filter, key)) Reflect.set(v.filter, key, "");
  }
  field.removed = true;
}
function manageFields(app, setup2, templateId, level, products, apply, action2 = "manage", draftOnly = false) {
  const modal = new import_obsidian3.Modal(app);
  const root = modal.contentEl;
  let dirty = false;
  const close = modal.close.bind(modal);
  modal.close = () => {
    if (!busy && (!dirty || confirm("\u653E\u5F03\u672C\u6B21\u672A\u5B8C\u6210\u7684\u5B57\u6BB5\u4FEE\u6539\uFF1F"))) close();
  };
  root.addEventListener("input", (e) => {
    if (e.target.placeholder !== "\u540D\u79F0\u3001\u7C7B\u578B\u3001\u5206\u7EC4") dirty = true;
  });
  const grip = modal.titleEl;
  grip.onpointerdown = (e) => {
    if (e.pointerType !== "touch") return;
    const start = e.clientY;
    grip.setPointerCapture(e.pointerId);
    grip.onpointerup = (ev) => {
      if (ev.clientY > start + 80) modal.close();
    };
  };
  root.addClass("pl-field-form");
  root.addClass("pl-field-manager");
  let draft = clone(setup2);
  const template = () => {
    var _a;
    return (_a = draft.config.templates.find((t) => t.id === templateId)) != null ? _a : draft.config.templates[0];
  };
  const id = template().id;
  let listMode = action2 === "manage";
  const done = draftOnly ? "\u5E94\u7528\u5230\u8349\u7A3F" : "\u5B8C\u6210";
  const folded = /* @__PURE__ */ new Set();
  let filter = "", status = "active", busy = false;
  function page(title) {
    modal.titleEl.setText(title);
    root.empty();
    root.scrollTop = 0;
  }
  function error(e) {
    var _a;
    const msg = (_a = root.querySelector("pre")) != null ? _a : root.createEl("pre", { cls: "pl-alert", attr: { role: "alert" } });
    msg.setText(e instanceof Error ? e.message : String(e));
    msg.scrollIntoView({ block: "nearest" });
  }
  async function finish(next, stay = false) {
    if (busy) return;
    try {
      const valid = validateSetup(next);
      convertValues(products, setup2, valid);
      if (stay) {
        dirty = true;
        draft = valid;
        listMode = true;
        return true;
      }
      busy = true;
      root.inert = true;
      if (await apply(valid)) {
        close();
        return true;
      }
      throw Error("\u672A\u4FDD\u5B58\u3002\u5F53\u524D\u4FEE\u6539\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u6838\u5BF9\u540E\u91CD\u8BD5\u3002");
    } catch (e) {
      error(e);
      return false;
    } finally {
      busy = false;
      root.inert = false;
    }
  }
  function back() {
    if (listMode) list();
    else modal.close();
  }
  async function commit(next) {
    if (await finish(next, listMode) && listMode) list();
  }
  function lookup(key) {
    return allFields(draft).find((f) => f.key === key);
  }
  function usage(field) {
    const n = fieldUsage(products, field);
    return n.products + " \u4EF6\u4EA7\u54C1" + ("scope" in field ? " \xB7 " + n.skus + " \u4E2A SKU" + (field.scope === "row" ? " \xB7 " + n.rows + " \u4E2A\u4EF7\u683C\u6863" : "") : "");
  }
  function remove(f) {
    var _a, _b, _c, _d;
    page("\u79FB\u9664\u300C" + f.label + "\u300D");
    const refs = dependencies(draft, f.key);
    root.createEl("p", { text: "\u5DF2\u586B\u5199 \xB7 " + usage(f) + "\u3002\u79FB\u9664\u540E\u4FDD\u7559\u539F\u503C\u3002" });
    if (refs.length) root.createEl("p", { cls: "pl-hint", text: "\u6D89\u53CA " + refs.join("\u3001") });
    const key = f.key;
    const t = template();
    if (!((_a = t.hidden) == null ? void 0 : _a.includes(key)))
      button(root, "\u4ECE\u5F53\u524D\u6A21\u677F\u79FB\u9664", () => {
        const next = clone(draft);
        visible(next.config.templates.find((x) => x.id === id), key, false);
        void commit(next);
      });
    const c = draft.config;
    const needs = ((_c = (_b = c.pricing) == null ? void 0 : _b.external) != null ? _c : "tmallPrice") === key || ["grid", "masonry", "list"].some((v) => {
      var _a2, _b2;
      return ((_b2 = (_a2 = c.layouts[v]) == null ? void 0 : _a2.source) != null ? _b2 : "tmallPrice") === key;
    }) || ((_d = c.savedViews) == null ? void 0 : _d.some((v) => v.prices.source === key));
    let replacement = "";
    if (needs)
      select(
        root,
        "\u5168\u5E93\u505C\u7528\u65F6\u66FF\u4EE3\u4E3B\u4EF7\u683C",
        {
          "": "\u8BF7\u9009\u62E9",
          ...Object.fromEntries(
            draft.skuFields.filter((x) => !x.removed && x.scope === "row" && x.kind === "number" && x.key !== key).map((x) => [x.key, x.label])
          )
        },
        "",
        (v) => replacement = v
      );
    button(
      root,
      "\u5168\u5E93\u505C\u7528",
      () => {
        try {
          const next = clone(draft);
          retire(next, key, replacement);
          if (confirm("\u6240\u6709\u6A21\u677F\u5C06\u9690\u85CF\u300C" + f.label + "\u300D\uFF0C\u53D6\u6D88\u76F8\u5173\u7B5B\u9009\u4E0E\u6392\u5E8F\uFF0C\u4FDD\u7559\u6570\u636E\u3002\u7EE7\u7EED\uFF1F"))
            void commit(next);
        } catch (e) {
          error(e);
        }
      },
      "pl-btn-danger"
    );
    button(root, "\u53D6\u6D88", back);
  }
  function list() {
    listMode = true;
    page(levels2[level] + "\u7BA1\u7406");
    const tools = flex(root);
    button(tools, "\uFF0B \u6DFB\u52A0\u5B57\u6BB5", () => edit(), "mod-cta");
    button(tools, "\u6279\u91CF\u6DFB\u52A0", batch);
    const search = input(root, "\u641C\u7D22\u5B57\u6BB5", filter, (x) => {
      filter = x;
      draw();
    });
    search.placeholder = "\u540D\u79F0\u3001\u7C7B\u578B\u3001\u5206\u7EC4";
    select(root, "\u663E\u793A\u8303\u56F4", { active: "\u5DF2\u542F\u7528", off: "\u5DF2\u505C\u7528", all: "\u5168\u90E8" }, status, (x) => {
      status = x;
      draw();
    });
    const data = root.createEl("div");
    const foot = flex(root);
    foot.addClass("pl-fm-foot");
    button(foot, "\u53D6\u6D88", () => modal.close());
    button(foot, done, () => void finish(draft), "mod-cta");
    function draw() {
      var _a, _b;
      data.empty();
      const t = template();
      const fields = allFields(draft).filter((f) => scope(f) === level);
      const active = ordered(fields, t, true);
      for (const name of [...t.groups, "", null]) {
        const items = name === null ? fields.filter((f) => f.removed) : active.filter((f) => {
          var _a2, _b2;
          return ((_b2 = (_a2 = t.rules[f.key]) == null ? void 0 : _a2.group) != null ? _b2 : "") === name;
        });
        const label = name === null ? "\u5DF2\u505C\u7528\u5B57\u6BB5" : name || "\u672A\u5206\u7EC4";
        const rows = items.filter(
          (f) => (status === "all" || status === "off" === !!f.removed) && (f.label + " " + fieldKind(f) + " " + label).toLowerCase().includes(filter.trim().toLowerCase())
        );
        if (!rows.length) continue;
        const box = data.createEl("details", { cls: "pl-settings-group" });
        box.open = !folded.has(label) || !!filter;
        box.ontoggle = () => {
          if (!filter) box.open ? folded.delete(label) : folded.add(label);
        };
        box.createEl("summary", { text: label + " \xB7 " + rows.length });
        for (const f of rows) {
          const row = flex(box);
          row.addEventListener("click", () => {
            dirty = true;
          });
          row.addClass("pl-fm-row");
          const key = f.key;
          if (!f.removed && !structural(key)) {
            const b = button(row, "\u2296", () => remove(f), "pl-btn-danger");
            b.setAttribute("aria-label", "\u79FB\u9664" + f.label);
          }
          const title = row.createEl("span", { text: f.label });
          title.createEl("small", { text: fieldKind(f) + (((_a = t.hidden) == null ? void 0 : _a.includes(key)) ? " \xB7 \u5F53\u524D\u6A21\u677F\u9690\u85CF" : "") });
          if (f.removed) {
            button(row, "\u6062\u590D", () => {
              delete f.removed;
              status = "active";
              draw();
            });
            continue;
          }
          if ((_b = t.hidden) == null ? void 0 : _b.includes(key))
            button(row, "\u663E\u793A", () => {
              visible(t, key, true);
              draw();
            });
          button(row, "\u7F16\u8F91", () => edit(f));
          button(row, "\u590D\u5236", () => edit(void 0, f));
          reorder(
            row,
            items.map((x) => x.key),
            key,
            (next) => {
              var _a2;
              t.order = [...next, ...((_a2 = t.order) != null ? _a2 : []).filter((k) => !next.includes(k))];
              draw();
            }
          );
        }
      }
      if (!data.childElementCount) data.createEl("p", { text: "\u6CA1\u6709\u5339\u914D\u7684\u5B57\u6BB5" });
    }
    draw();
  }
  function batch() {
    page("\u6279\u91CF\u6DFB\u52A0 \xB7 " + levels2[level]);
    const box = root.createEl("div");
    function add() {
      const r = box.createEl("div", { cls: "pl-fm-batch" });
      input(r, "\u5B57\u6BB5\u540D\u79F0", "", () => {
      });
      select(r, "\u7C7B\u578B", types, "short", (v) => {
        extra.placeholder = ["single", "multi"].includes(v) ? "\u9009\u9879\u7528\u9017\u53F7\u5206\u9694" : "\u5355\u4F4D\uFF08\u4EC5\u6570\u5B57\uFF09";
      });
      const extra = input(r, "\u9009\u9879 / \u5355\u4F4D", "", () => {
      });
      button(r, "\u79FB\u9664", () => r.remove());
    }
    add();
    add();
    button(root, "\uFF0B \u6DFB\u52A0\u4E00\u884C", add);
    const every = check(root, "\u5168\u90E8\u6A21\u677F\uFF08\u9ED8\u8BA4\u4EC5\u5F53\u524D\u6A21\u677F\uFF09", false, () => {
    });
    const foot = flex(root);
    button(foot, "\u53D6\u6D88", back);
    button(
      foot,
      "\u7EDF\u4E00\u521B\u5EFA",
      () => {
        const next = clone(draft);
        let count = 0;
        for (const row of box.children) {
          const [name, extra] = row.querySelectorAll("input");
          const kind = row.querySelector("select").value;
          if (!name.value.trim()) continue;
          const field = makeField(level, name.value, kind);
          if (kind === "single" || kind === "multi") field.options = parseOptions(extra.value);
          else if (kind === "number" && extra.value) field.suffix = extra.value;
          insert(next, id, field, {}, every.checked, /* @__PURE__ */ new Set(["table", "detail"]));
          count++;
        }
        if (!count) return error("\u8BF7\u81F3\u5C11\u586B\u5199\u4E00\u884C\u540D\u79F0");
        void commit(next);
      },
      "mod-cta"
    );
  }
  function parseOptions(text) {
    return text.split(/[,，、]/).map((x) => x.trim()).filter(Boolean);
  }
  let lastGroup = "", lastType = "short";
  function edit(original, source) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const f = original != null ? original : source;
    const t = template();
    const rule = f ? clone((_a = t.rules[f.key]) != null ? _a : {}) : { group: lastGroup };
    let dest = level;
    let kind = f ? kindOf(f) : lastType;
    if (kind === "toggle" && source) kind = "single";
    const custom = !original || /^(custom_|extra_)/.test(original.key);
    page((original ? "\u7F16\u8F91" : source ? "\u590D\u5236" : "\u6DFB\u52A0") + levels2[level]);
    if (f) root.createEl("small", { text: "\u5168\u5E93\u5DF2\u586B\u5199 \xB7 " + usage(f) });
    const name = input(root, "\u5168\u5E93\u5B57\u6BB5\u540D", f ? f.label + (source ? "\uFF08\u526F\u672C\uFF09" : "") : "", () => {
    });
    const kinds = custom ? types : "scope" in original || kind === "toggle" ? { [kind]: fieldKind(original) } : { short: "\u5355\u884C\u6587\u672C", long: "\u591A\u884C\u6587\u672C" };
    const type = select(root, "\u586B\u5199\u65B9\u5F0F", kinds, kind, (v) => {
      kind = v;
      refresh();
    });
    type.disabled = Object.keys(kinds).length === 1;
    const options2 = root.createEl("div");
    const opts = input(
      options2,
      "\u9009\u9879\uFF08\u9017\u53F7\u5206\u9694\uFF09",
      (_c = (_b = f == null ? void 0 : f.options) == null ? void 0 : _b.join("\uFF0C")) != null ? _c : (f == null ? void 0 : f.format) === "toggle" ? "\u662F\uFF0C\u5426" : "",
      () => drawOptions()
    );
    const more = root.createEl("details");
    more.open = !!original;
    more.createEl("summary", { text: "\u66F4\u591A\u8BBE\u7F6E" });
    const basic = more.createEl("div");
    const required = check(basic, "\u5FC5\u586B", !!rule.required, (v) => rule.required = v);
    required.disabled = !!original && structural(original.key);
    check(basic, "\u91CD\u590D\u503C\u63D0\u9192", !!rule.duplicate, (v) => rule.duplicate = v);
    select(
      basic,
      "\u5206\u7EC4",
      Object.fromEntries(["", ...t.groups].map((x) => [x, x || "\u672A\u5206\u7EC4"])),
      (_d = rule.group) != null ? _d : "",
      (v) => rule.group = v
    );
    input(basic, "\u8F93\u5165\u63D0\u793A", rule.hint, (v) => rule.hint = v);
    input(basic, "\u586B\u5199\u8BF4\u660E", rule.help, (v) => rule.help = v);
    const initial = input(basic, "\u9ED8\u8BA4\u503C", rule.initial, (v) => rule.initial = v);
    const fill = check(basic, "\u540C\u65F6\u586B\u5145\u5DF2\u6709\u8BB0\u5F55\u7684\u7A7A\u767D\u503C", false, () => {
    });
    if (original && structural(original.key)) fill.disabled = true;
    const copy = source ? check(basic, "\u540C\u65F6\u590D\u5236\u539F\u5B57\u6BB5\u5DF2\u6709\u6570\u636E", false, () => {
    }) : void 0;
    if (source)
      select(basic, "\u590D\u5236\u5230", levels2, level, (v) => {
        dest = v;
        copy.checked = false;
        copy.disabled = dest !== level;
        refresh();
      });
    const every = !original ? check(basic, "\u5168\u90E8\u6A21\u677F\uFF08\u9ED8\u8BA4\u4EC5\u5F53\u524D\u6A21\u677F\uFF09", false, () => {
    }) : void 0;
    const shown = /* @__PURE__ */ new Set(["detail", "table"]);
    const views2 = more.createEl("div");
    const groups = [
      ["\u4EA7\u54C1\u8BE6\u60C5", ["detail"]],
      ["\u8868\u683C\u89C6\u56FE", ["table"]],
      ["\u4EA7\u54C1\u5361\u7247", ["masonry", "grid", "list"]],
      ["\u7B5B\u9009\u9762\u677F", ["filter"]]
    ];
    function drawViews() {
      views2.empty();
      if (original) return;
      views2.createEl("h4", { text: "\u663E\u793A\u4F4D\u7F6E" });
      for (const [title, keys] of groups) {
        if (dest !== "product" && !["detail", "table"].includes(keys[0])) continue;
        if (kind === "long" && keys[0] === "filter") continue;
        check(
          views2,
          title,
          shown.has(keys[0]),
          (on) => keys.forEach((k) => on ? shown.add(k) : shown.delete(k))
        );
      }
    }
    const numeric2 = more.createEl("div");
    for (const key of ["min", "max", "digits"])
      input(
        numeric2,
        { min: "\u6700\u5C0F\u503C", max: "\u6700\u5927\u503C", digits: "\u5C0F\u6570\u4F4D\u6570" }[key],
        key === "digits" ? (_e = rule.digits) != null ? _e : f == null ? void 0 : f.digits : rule[key],
        (v) => rule[key] = v === "" ? void 0 : Number(v),
        true
      );
    const prefix = input(numeric2, "\u663E\u793A\u524D\u7F00", f == null ? void 0 : f.prefix, () => {
    });
    const suffix = input(numeric2, "\u663E\u793A\u540E\u7F00", f == null ? void 0 : f.suffix, () => {
    });
    if (f && "kind" in f) input(numeric2, "\u56FA\u5B9A\u663E\u793A\u5355\u4F4D", rule.unit, (v) => rule.unit = v);
    const conditions = clone((_f = f == null ? void 0 : f.conditions) != null ? _f : []);
    const colors = numeric2.createEl("div");
    function renderColors() {
      colors.empty();
      for (const c of conditions) {
        const row = flex(colors);
        select(row, "\u6761\u4EF6", { lt: "\u5C0F\u4E8E", eq: "\u7B49\u4E8E", gt: "\u5927\u4E8E" }, c.op, (v) => c.op = v);
        input(row, "\u503C", c.value, (v) => c.value = Number(v), true);
        const color2 = input(row, "\u989C\u8272", c.color, (v) => c.color = v);
        color2.type = "color";
        button(row, "\u79FB\u9664", () => {
          conditions.splice(conditions.indexOf(c), 1);
          renderColors();
        });
      }
      button(colors, "\uFF0B \u6DFB\u52A0\u989C\u8272\u6761\u4EF6", () => {
        conditions.push({ op: "lt", value: 0, color: "#e5484d" });
        renderColors();
      });
    }
    renderColors();
    const date = select(
      more,
      "\u65E5\u671F\u683C\u5F0F",
      { iso: "2026-12-18", cn: "2026\u5E7412\u670818\u65E5", slash: "2026/12/18" },
      (_g = f == null ? void 0 : f.dateStyle) != null ? _g : "iso",
      () => {
      }
    );
    const link = input(more, "\u94FE\u63A5\u663E\u793A\u540D", f == null ? void 0 : f.linkLabel, () => {
    });
    const thumb = check(more, "\u7528\u4F5C\u89C4\u683C\u56FE\u7247", !!(f == null ? void 0 : f.thumbnail), () => {
    });
    const optSettings = more.createEl("details");
    optSettings.createEl("summary", { text: "\u9009\u9879\u7BA1\u7406" });
    const search = input(optSettings, "\u67E5\u627E\u9009\u9879", "", drawOptions);
    const rows = optSettings.createEl("div");
    const optionColors = Object.assign(/* @__PURE__ */ Object.create(null), (_h = f == null ? void 0 : f.optionColors) != null ? _h : {});
    const inactive = new Set((_i = f == null ? void 0 : f.inactive) != null ? _i : []);
    const rename = /* @__PURE__ */ new Map();
    const originalCount = () => f ? usage(f) : "\u65E0\u5DF2\u6709\u8BB0\u5F55";
    function drawOptions() {
      var _a2;
      rows.empty();
      const values = parseOptions(opts.value);
      for (const old of values) {
        if (!old.includes(search.value.trim())) continue;
        const row = flex(rows);
        row.addClass("pl-fm-row");
        const color2 = input(row, "\u989C\u8272", (_a2 = optionColors[old]) != null ? _a2 : "#007aff", (v) => optionColors[old] = v);
        color2.type = "color";
        const title = input(row, "\u540D\u79F0", old, () => {
        });
        title.onchange = () => {
          var _a3, _b2, _c2;
          const next = title.value.trim();
          if (!next || next === old || values.includes(next) || /[,，、]/.test(next)) {
            title.value = old;
            return;
          }
          if (((_a3 = f == null ? void 0 : f.options) == null ? void 0 : _a3.includes(old)) && !confirm("\u4FDD\u5B58\u540E\u540C\u6B65\u66F4\u65B0\u300C" + old + "\u300D\u7684\u5DF2\u6709\u8BB0\u5F55\uFF0C\u7EE7\u7EED\uFF1F")) {
            title.value = old;
            return;
          }
          for (const origin of (_b2 = f == null ? void 0 : f.options) != null ? _b2 : [])
            if (((_c2 = rename.get(origin)) != null ? _c2 : origin) === old) rename.set(origin, next);
          if (optionColors[old]) {
            optionColors[next] = optionColors[old];
            delete optionColors[old];
          }
          if (inactive.delete(old)) inactive.add(next);
          opts.value = values.map((v) => v === old ? next : v).join("\uFF0C");
          drawOptions();
        };
        const replacements = values.filter((x) => x !== old && !inactive.has(x));
        if (replacements.length) {
          const replace = select(
            row,
            "\u79FB\u9664\u5E76\u66FF\u6362",
            Object.fromEntries([["", "\u9009\u62E9\u66FF\u4EE3\u9879"], ...replacements.map((x) => [x, x])]),
            "",
            (target2) => {
              var _a3, _b2;
              if (!target2) return;
              if (!confirm(
                "\u5B57\u6BB5\u5DF2\u586B\u5199 \xB7 " + originalCount() + "\u3002\u5C06\u5DF2\u6709\u300C" + old + "\u300D\u66FF\u6362\u4E3A\u300C" + target2 + "\u300D\u5E76\u79FB\u9664\u539F\u9009\u9879\u3002\u786E\u8BA4\uFF1F"
              )) {
                replace.value = "";
                return;
              }
              for (const origin of (_a3 = f == null ? void 0 : f.options) != null ? _a3 : [])
                if (((_b2 = rename.get(origin)) != null ? _b2 : origin) === old) rename.set(origin, target2);
              inactive.delete(old);
              opts.value = values.filter((v) => v !== old).join("\uFF0C");
              drawOptions();
            }
          );
        }
        button(row, inactive.has(old) ? "\u6062\u590D" : "\u505C\u7528", () => {
          if (!inactive.delete(old)) inactive.add(old);
          drawOptions();
        });
        reorder(row, values, old, (next) => {
          opts.value = next.join("\uFF0C");
          drawOptions();
        });
      }
    }
    function refresh() {
      options2.hidden = optSettings.hidden = !["single", "multi"].includes(kind);
      numeric2.hidden = !["number", "percent"].includes(kind);
      link.parentElement.hidden = kind !== "url";
      date.parentElement.hidden = kind !== "date";
      thumb.parentElement.hidden = dest !== "sku" || !["image", "images"].includes(kind);
      drawViews();
      drawOptions();
    }
    refresh();
    const foot = flex(root);
    foot.addClass("pl-fm-foot");
    button(foot, "\u53D6\u6D88", back);
    if (original) {
      if (!structural(original.key)) button(foot, "\u79FB\u9664", () => remove(original), "pl-btn-danger");
      button(foot, "\u590D\u5236", () => edit(void 0, original));
    }
    const save = async (again = false) => {
      var _a2, _b2, _c2, _d2;
      try {
        const next = clone(draft);
        const base = makeField(dest, name.value, kind);
        const field = original ? allFields(next).find((x) => x.key === original.key) : base;
        field.label = name.value.trim();
        if (!field.label) throw Error("\u8BF7\u8F93\u5165\u5B57\u6BB5\u540D\u79F0");
        if (!original && allFields(next).some(
          (x) => scope(x) === dest && x.label.toLowerCase() === field.label.toLowerCase() && x.removed
        ))
          throw Error("\u540D\u79F0\u5DF2\u505C\u7528\uFF0C\u8BF7\u5728\u7BA1\u7406\u4E2D\u6062\u590D");
        if (original) {
          if (custom) {
            field.format = base.format;
            if ("kind" in field && "kind" in base) field.kind = base.kind;
          }
          if (custom || !("kind" in field)) field.wide = kind === "long";
        }
        const key = field.key;
        for (const k of [
          "options",
          "inactive",
          "optionColors",
          "conditions",
          "digits",
          "prefix",
          "suffix",
          "linkLabel",
          "dateStyle",
          "thumbnail"
        ])
          delete field[k];
        if (!options2.hidden) {
          const values = parseOptions(opts.value);
          field.options = values;
          field.inactive = values.filter((x) => inactive.has(x));
          field.optionColors = Object.fromEntries(
            values.filter((x) => Object.prototype.hasOwnProperty.call(optionColors, x)).map((x) => [x, optionColors[x]])
          );
          if (original == null ? void 0 : original.options) {
            const removed = original.options.filter((x) => {
              var _a3;
              return !values.includes((_a3 = rename.get(x)) != null ? _a3 : x);
            });
            if (removed.length && !confirm(
              "\u5B57\u6BB5\u5DF2\u586B\u5199 \xB7 " + originalCount() + "\u3002\u9009\u9879\u300C" + removed.join("\u3001") + "\u300D\u5DF2\u79FB\u9664\uFF0C\u4FDD\u7559\u5DF2\u6709\u503C\u5E76\u63D0\u793A\u6838\u5BF9\u3002\u7EE7\u7EED\uFF1F"
            ))
              return;
            if (rename.size) {
              if ([...rename.values()].some((v) => !values.includes(v))) throw Error("\u8BF7\u4FDD\u7559\u65B0\u9009\u9879\u540D\u79F0");
              ((_a2 = next.changes) != null ? _a2 : next.changes = []).push({ key, rename: Object.fromEntries(rename) });
              if (rule.initial)
                rule.initial = rule.initial.split("\u3001").map((x) => {
                  var _a3;
                  return (_a3 = rename.get(x)) != null ? _a3 : x;
                }).join("\u3001");
            }
          }
        }
        if (!numeric2.hidden) {
          if (rule.digits != null) field.digits = rule.digits;
          if (prefix.value) field.prefix = prefix.value;
          if (suffix.value) field.suffix = suffix.value;
          if (conditions.length) field.conditions = conditions;
        } else {
          delete rule.min;
          delete rule.max;
          delete rule.digits;
          delete rule.unit;
        }
        if (kind === "url" && link.value) field.linkLabel = link.value;
        if (kind === "date") field.dateStyle = date.value;
        if (!thumb.parentElement.hidden && thumb.checked) {
          for (const x of next.skuFields) delete x.thumbnail;
          field.thumbnail = true;
        }
        if ((copy == null ? void 0 : copy.checked) && source) ((_b2 = next.changes) != null ? _b2 : next.changes = []).push({ key, copyFrom: source.key });
        if (fill.checked) {
          if (!initial.value.trim()) throw Error("\u8BF7\u5148\u586B\u5199\u9ED8\u8BA4\u503C");
          if (!confirm("\u53EA\u586B\u5145\u7A7A\u767D\u9879\uFF0C\u4FDD\u7559\u5DF2\u6709\u5185\u5BB9\u3002\u7EE7\u7EED\uFF1F")) return;
          ((_c2 = next.changes) != null ? _c2 : next.changes = []).push({ key, fill: initial.value });
        }
        if (original) next.config.templates.find((x) => x.id === id).rules[key] = rule;
        else insert(next, id, field, rule, !!(every == null ? void 0 : every.checked), shown);
        if (again) {
          if (await finish(next, true)) {
            lastGroup = (_d2 = rule.group) != null ? _d2 : "";
            lastType = kind;
            edit();
          }
        } else await commit(next);
      } catch (e) {
        error(e);
      }
    };
    if (!original) button(foot, "\u6DFB\u52A0\u5E76\u7EE7\u7EED", () => void save(true));
    button(foot, listMode ? "\u5E94\u7528\u5230\u8349\u7A3F" : done, () => void save(), "mod-cta");
    name.focus();
  }
  modal.open();
  if (action2 === "manage") list();
  else if (action2 === "batch") batch();
  else if (action2 === "add") edit();
  else {
    const [mode2, target2] = action2.split(":");
    const f = lookup(target2 != null ? target2 : mode2);
    if (!f || scope(f) !== level) {
      modal.close();
      new import_obsidian3.Notice("\u5B57\u6BB5\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u5237\u65B0");
      return;
    }
    if (mode2 === "copy") edit(void 0, f);
    else if (mode2 === "remove") remove(f);
    else edit(f);
  }
}

// src/ui/export-settings.ts
var import_obsidian4 = require("obsidian");
function options(root, t, products, update, custom = false) {
  const bar = flex(root);
  for (const [name, flag] of [
    ["\u6309\u5B57\u6BB5\u5206\u7EC4", false],
    ["\u6309\u4EF6\u6570\u5206\u7EC4", true]
  ]) {
    const b = button(bar, name, () => {
      t.byQty = flag;
      for (const x of Array.from(bar.children)) x.setAttribute("aria-pressed", String(x === b));
      update();
    });
    b.setAttribute("aria-pressed", String(t.byQty === flag));
  }
  check(root, "\u9690\u85CF\u5168\u7A7A\u5217", t.hideEmpty, (v) => {
    t.hideEmpty = v;
    update();
  });
  const box = flex(root);
  const available = quantities(products.flatMap((p) => p.skus));
  let fixed;
  const draw = () => {
    const qs = [.../* @__PURE__ */ new Set([...available, ...t.quantities])].sort((a, b) => a - b);
    box.empty();
    box.createEl("strong", { text: "\u4EF6\u6570" });
    const choose = (n) => {
      t.quantities = n === void 0 ? [] : t.quantities.includes(n) ? t.quantities.filter((q) => q !== n) : [...t.quantities, n];
      if (fixed) {
        fixed.value = t.quantities.join(",");
        fixed.setCustomValidity("");
      }
      draw();
      update();
    };
    button(box, "\u5168\u90E8", () => choose()).setAttribute("aria-pressed", String(!t.quantities.length));
    for (const n of qs)
      button(box, n + "\u4EF6", () => choose(n)).setAttribute("aria-pressed", String(t.quantities.includes(n)));
  };
  if (custom) {
    fixed = input(root, "\u56FA\u5B9A\u4EF6\u6570\uFF08\u9017\u53F7\u5206\u9694\uFF09", t.quantities.join(","), (v) => {
      const ns = v.trim() ? v.trim().split(/[,，、\s]+/).map(Number) : [];
      const ok = ns.every((n) => Number.isSafeInteger(n) && n > 0);
      fixed.setCustomValidity(ok ? "" : "\u8BF7\u8F93\u5165\u6B63\u6574\u6570\u4EF6\u6570");
      if (ok) {
        t.quantities = [...new Set(ns)];
        draw();
        update();
      }
    });
    fixed.placeholder = "\u7559\u7A7A\u8DDF\u968F\u6570\u636E";
  }
  draw();
}
function fieldsEditor(root, s, t, update) {
  const all = catalog(s);
  const byKey = new Map(all.map((f) => [f.key, f]));
  const tabs = flex(root);
  tabs.addClass("pl-x-tabs");
  const panel = root.createEl("div", { cls: "pl-x-dual" });
  const left = panel.createEl("div"), right = panel.createEl("div");
  for (const [i, name] of ["\u53EF\u7528\u5B57\u6BB5", "\u5DF2\u9009\u5B57\u6BB5"].entries()) {
    const b = button(tabs, name, () => {
      panel.classList.toggle("pl-x-right", !!i);
      for (const x of Array.from(tabs.children)) x.setAttribute("aria-pressed", String(x === b));
    });
    b.setAttribute("aria-pressed", String(!i));
  }
  const search = input(left, "\u641C\u7D22\u5B57\u6BB5", "", () => draw());
  const actions = flex(left), list = left.createEl("div");
  const set = (keys) => {
    t.keys = keys;
    draw();
    update();
  };
  const filtered = () => all.filter((f) => f.label.toLowerCase().includes(search.value.trim().toLowerCase()));
  for (const op of ["\u5168\u9009", "\u53CD\u9009", "\u6E05\u7A7A"])
    button(actions, op, () => {
      if (op === "\u6E05\u7A7A" && !search.value.trim()) {
        set([]);
        return;
      }
      const keys = filtered().map((f) => f.key);
      const kept = t.keys.filter((k) => !keys.includes(k));
      set(
        op === "\u6E05\u7A7A" ? kept : op === "\u5168\u9009" ? [.../* @__PURE__ */ new Set([...t.keys, ...keys])] : [...kept, ...keys.filter((k) => !t.keys.includes(k))]
      );
    });
  function draw() {
    var _a, _b;
    list.empty();
    right.empty();
    right.createEl("strong", { text: "\u5DF2\u9009\u5B57\u6BB5 \xB7 " + t.keys.length });
    for (const [scope2, title] of Object.entries(levels)) {
      const group2 = filtered().filter((f) => f.scope === scope2);
      if (!group2.length) continue;
      list.createEl("h5", { text: title });
      for (const f of group2)
        check(
          list,
          f.label,
          t.keys.includes(f.key),
          (v) => set(v ? [...t.keys, f.key] : t.keys.filter((k) => k !== f.key))
        );
    }
    for (const key of t.keys) {
      const row = right.createEl("div", { cls: "pl-x-order" }), f = byKey.get(key);
      const alias = input(
        row,
        f ? levels[f.scope] + " \xB7 " + f.label : "\u5DF2\u505C\u7528\u6216\u5931\u6548 \xB7 " + key,
        (_a = t.aliases[key]) != null ? _a : "",
        (v) => {
          if (v.trim()) t.aliases[key] = v.trim();
          else delete t.aliases[key];
          update();
        }
      );
      alias.placeholder = "\u5BFC\u51FA\u522B\u540D";
      alias.disabled = !f;
      reorder(row, t.keys, key, set);
      button(row, "\xD7", () => set(t.keys.filter((k) => k !== key))).setAttribute(
        "aria-label",
        "\u79FB\u9664 " + ((_b = f == null ? void 0 : f.label) != null ? _b : key)
      );
    }
  }
  draw();
}
function names(root, t, update) {
  const example = root.createEl("small");
  function refresh() {
    example.setText("\u5217\u540D\u793A\u4F8B \xB7 " + t.pattern.split("{\u4EF6\u6570}").join("2").split("{\u5B57\u6BB5}").join("\u552E\u4EF7"));
    update();
  }
  input(root, "\u4EF7\u683C\u5217\u540D", t.pattern, (v) => {
    t.pattern = v;
    refresh();
  });
  input(root, "\u6587\u4EF6\u540D\u89C4\u5219", t.filename, (v) => {
    t.filename = v;
    update();
  });
  root.createEl("small", { text: "\u53EF\u7528\u53D8\u91CF  {\u6A21\u677F} {\u65E5\u671F} {\u65F6\u95F4} {\u6570\u91CF} {\u4EA7\u54C1\u540D\u79F0} {\u54C1\u724C} {\u54C1\u7C7B}" });
  refresh();
}
function exportSettings(root, s, products) {
  var _a;
  const cfg = (_a = s.config.exports) != null ? _a : defaults(s);
  const initial = JSON.stringify(cfg);
  const changed = () => {
    if (JSON.stringify(cfg) !== initial) s.config.exports = cfg;
  };
  let current = cfg.initial;
  root.addClass("pl-x");
  function draw() {
    root.empty();
    const t = cfg.templates.find((x) => x.id === current);
    changed();
    const choices = Object.fromEntries(cfg.templates.map((x) => [x.id, x.name]));
    select(root, "\u9ED8\u8BA4\u6A21\u677F", choices, cfg.initial, (id) => {
      cfg.initial = id;
      changed();
    });
    const edit = select(root, "\u7F16\u8F91\u6A21\u677F", choices, current, (id) => {
      current = id;
      draw();
    });
    const bar = flex(root);
    for (const copy of [false, true])
      button(bar, copy ? "\u590D\u5236\u6A21\u677F" : "\u65B0\u589E\u6A21\u677F", () => {
        const next = clone(copy ? t : defaults(s).templates[0]);
        next.name = (copy ? t.name + " \u526F\u672C" : "\u65B0\u6A21\u677F") + " " + (cfg.templates.length + 1);
        next.id = current = uid();
        cfg.templates.push(next);
        draw();
      });
    if (!["full", "quote"].includes(t.id))
      button(bar, "\u5220\u9664\u6A21\u677F", () => {
        if (!confirm("\u5220\u9664\u5BFC\u51FA\u6A21\u677F\u300C" + t.name + "\u300D\uFF1F")) return;
        cfg.templates = cfg.templates.filter((x) => x !== t);
        cfg.favorites = cfg.favorites.filter((id) => id !== current);
        if (cfg.initial === current) cfg.initial = cfg.templates[0].id;
        current = cfg.initial;
        draw();
      });
    const fav = cfg.favorites.includes(current);
    button(bar, fav ? "\u53D6\u6D88\u6536\u85CF" : "\u6536\u85CF\u6A21\u677F", () => {
      if (!fav && cfg.favorites.length >= 3) return void new import_obsidian4.Notice("\u6700\u591A\u6536\u85CF\u4E09\u4E2A\u6A21\u677F");
      cfg.favorites = fav ? cfg.favorites.filter((id) => id !== current) : [...cfg.favorites, current];
      draw();
    });
    for (const id of cfg.favorites) {
      const r = flex(root);
      r.createEl("span", { text: "\u2605 " + choices[id] });
      reorder(r, cfg.favorites, id, (keys) => {
        cfg.favorites = keys;
        draw();
      });
    }
    input(root, "\u6A21\u677F\u540D\u79F0", t.name, (v) => {
      t.name = v;
      changed();
      edit.selectedOptions[0].textContent = v;
      for (const item of Array.from(root.querySelectorAll("option")))
        if (item.value === t.id) item.textContent = v;
    });
    options(root, t, products, changed, true);
    names(root, t, changed);
    root.createEl("p", { text: "\u62D6\u52A8\u53F3\u4FA7\u5B57\u6BB5\u6216\u7528\u7BAD\u5934\u6392\u5E8F\u3002\u4EF6\u6570\u7531\u5217\u540D\u8868\u793A\u3002\u65B0\u589E\u5B57\u6BB5\u9700\u624B\u52A8\u52A0\u5165\u5DF2\u4FDD\u5B58\u7684\u6A21\u677F\u3002" });
    fieldsEditor(root, s, t, changed);
  }
  draw();
}

// src/ui/settings.ts
var import_obsidian9 = require("obsidian");

// src/ui/card.ts
var import_obsidian8 = require("obsidian");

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

// src/ui/card-price.ts
var import_obsidian6 = require("obsidian");
function pan(el) {
  let last = 0, start = 0, moved = false;
  el.onpointerdown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    last = start = e.clientX;
    moved = false;
    el.onpointermove = (ev) => {
      if (!ev.buttons) return;
      if (Math.abs(ev.clientX - start) > 6) {
        moved = true;
        el.setPointerCapture(ev.pointerId);
      }
      if (moved) el.scrollLeft += last - ev.clientX;
      last = ev.clientX;
    };
    el.onpointerup = () => {
      el.onpointermove = null;
      setTimeout(() => moved = false, 0);
    };
  };
  el.addEventListener(
    "click",
    (e) => {
      if (moved) e.stopImmediatePropagation();
    },
    true
  );
  el.onwheel = (e) => {
    if (e.deltaX || e.ctrlKey) return;
    const prev = el.scrollLeft;
    el.scrollLeft += e.deltaY;
    if (el.scrollLeft !== prev) e.preventDefault();
  };
}
function renderPrices(root, c) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
  const { app, p, t, prefs, l, fields, actions: a } = c;
  const look = (_a = l.appearance) != null ? _a : {}, local = (_b = a == null ? void 0 : a.local) != null ? _b : {}, global = (_c = a == null ? void 0 : a.overrides) != null ? _c : {};
  const display = mode((_d = global.price) != null ? _d : l.price);
  root.empty();
  root.hidden = !p.skus.length || display === "none";
  if (root.hidden) return;
  root.onclick = (e) => e.stopPropagation();
  const qs = quantities(p.skus);
  const numericFields = fields.filter(numeric);
  const key = (_g = (_f = (_e = local.source) != null ? _e : global.source) != null ? _f : l.source) != null ? _g : "tmallPrice";
  const main = numericFields.find((f) => f.key === key);
  const extra = [...new Set((_j = (_i = (_h = local.secondary) != null ? _h : global.secondary) != null ? _i : look.secondary) != null ? _j : [])].flatMap((k) => numericFields.filter((f) => f.key === k && k !== key)).slice(0, 2);
  const change = () => chooser(
    app,
    fields,
    { ...l, source: key, appearance: { ...look, secondary: extra.map((f) => f.key) } },
    local,
    qs,
    (next) => {
      delete local.source;
      delete local.secondary;
      Object.assign(local, next);
      renderPrices(root, c);
    },
    true
  );
  const head = root.createEl("div", { cls: "pl-price-heading" });
  action(head, ((_k = main == null ? void 0 : main.label) != null ? _k : "\u4EF7\u683C\u6765\u6E90\u4E0D\u53EF\u7528\uFF0C\u91CD\u65B0\u9009\u62E9") + " \u2304", change, "pl-source");
  if (!main) return;
  const groups = p.skus.map((s, n) => ({
    s,
    n,
    g: indexed(s),
    rows: s.rows.map((row, i) => ({ s, i, warning: l.warnings === false ? "" : priceWarning(row, fields) }))
  }));
  const issues = l.warnings === false ? [] : groups.flatMap(({ rows }) => rows.filter((r) => r.warning));
  if (issues.length) {
    const b = action(
      head,
      "\u26A0 " + issues.length + " \u6863\u5F02\u5E38",
      (b2) => openTiers(c, main, issues, b2, "\u5F02\u5E38\u6863\u4F4D"),
      "pl-risk"
    );
    tint(b, prefs, "low", "var(--text-warning)");
  }
  let q = selection(qs, look.preferred, (_l = local.qty) != null ? _l : global.qty);
  const matrix2 = display === "matrix", summaryOnly = display === "min" || display === "range";
  const shownFields = [main, ...extra];
  const footer = root.createEl("div", { cls: "pl-rate-body" });
  const strip = root.createEl("div", { cls: "pl-qty-strip" });
  root.insertBefore(strip, footer);
  const track = strip.createEl("div", { cls: "pl-qty-track" });
  const marker = track.createEl("span", { cls: "pl-qty-marker" });
  tint(marker, prefs, "segment", "var(--background-primary)", "background-color");
  const tabs = [];
  if (!matrix2 && !summaryOnly) {
    if (qs.length > 1 || !qs.includes(q)) {
      pan(strip);
      const qty = qs.includes(q) ? qs : [...qs, q].sort((a2, b) => a2 - b);
      qty.forEach((n, i) => {
        const b = action(track, n + " \u4EF6", (btn) => {
          q = local.qty = n;
          update();
          btn.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
        });
        b.dataset.qty = String(n);
        b.onkeydown = (e) => {
          if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          const next = tabs[i + (e.key === "ArrowLeft" ? -1 : 1)];
          next == null ? void 0 : next.focus();
          next == null ? void 0 : next.click();
        };
        tabs.push(b);
      });
      track.style.setProperty("--cols", String(qty.length));
    } else head.createEl("small", { text: q + " \u4EF6" });
  }
  strip.hidden = !tabs.length;
  function update() {
    var _a2, _b2;
    tabs.forEach((b, i) => {
      const on = Number(b.dataset.qty) === q;
      b.setAttribute("aria-pressed", String(on));
      if (on) {
        marker.style.transform = "translateX(" + 100 * i + "%)";
        tint(b, prefs, "selected");
      } else {
        b.classList.remove("pl-tone");
        b.style.color = "";
      }
    });
    footer.empty();
    const entries = matrix2 || !look.hideEmpty ? groups : groups.filter((x) => x.g.has(q));
    if (!entries.length && !summaryOnly && look.hideEmpty) footer.createEl("small", { text: q + " \u4EF6 \xB7 \u65E0\u6B64\u6863" });
    if (look.summary || summaryOnly) {
      const flat = groups.flatMap(
        ({ rows, g }) => {
          var _a3;
          return matrix2 || summaryOnly ? rows : ((_a3 = g.get(q)) != null ? _a3 : []).map((i) => rows[i]);
        }
      );
      const nums = flat.map(({ s, i }) => value(s, i, main)).filter((v) => typeof v === "number");
      const min = Math.min(...nums), max = Math.max(...nums);
      const text = nums.length ? format(min, main, t, prefs) + (min !== max && display !== "min" ? " \uFF5E " + format(max, main, t, prefs) : "") : "\u5F85\u586B\u5199";
      const b = action(
        footer,
        (matrix2 || summaryOnly ? "\u5168\u6863 \xB7 " : q + "\u4EF6 \xB7 ") + text,
        (b2) => {
          if (flat.length) openTiers(c, main, flat, b2, main.label);
        },
        "pl-summary-price"
      );
      tint(b, prefs, main.key);
      if (summaryOnly) return;
    }
    const count = (_a2 = l.skuLimit) != null ? _a2 : 3;
    const visible2 = count ? entries.slice(0, count) : entries;
    const box = footer.createEl("div", { cls: matrix2 ? "pl-matrix-wrap" : "pl-rate-list" });
    if (matrix2) pan(box);
    const dimension = (_b2 = fields.find((f) => !f.removed && f.key === prefs.dimension)) == null ? void 0 : _b2.key;
    const axis = matrix2 && dimension ? tierAxis(p.skus, dimension) : void 0;
    function draw(expanded = false) {
      var _a3, _b3, _c2, _d2, _e2, _f2, _g2, _h2;
      box.empty();
      const cols = matrix2 ? look.maxQty && !expanded ? qs.slice(0, look.maxQty) : qs : [q];
      const bands = (_a3 = axis == null ? void 0 : axis.filter((x) => cols.includes(x.q))) != null ? _a3 : cols.map((q2) => ({ q: q2, suffix: "", indices: void 0 }));
      const grid = box.createEl("div", { cls: matrix2 ? "pl-matrix" : "pl-segment-list" });
      if (matrix2) {
        grid.style.setProperty("--cols", String(bands.length));
        for (const label of ["\u89C4\u683C", ...bands.map((x) => x.q + " \u4EF6" + x.suffix)])
          grid.createEl("span", { cls: "pl-col-title", text: label });
      }
      for (const { s, n, g, rows } of visible2) {
        const line3 = matrix2 ? grid : grid.createEl("div", { cls: "pl-rate-line" });
        const name = s.spec || "SKU " + (n + 1);
        const spec = action(
          line3,
          "",
          (b) => openTiers(
            c,
            main,
            s.rows.map((_, i) => ({ s, i })),
            b,
            name
          ),
          "pl-spec-name"
        );
        const photo = fields.find((f) => f.scope === "sku" && f.thumbnail);
        if (photo) {
          const path = String((_b3 = Reflect.get(s, photo.key)) != null ? _b3 : "").split("\n")[0];
          const file = path && ((_d2 = (_c2 = app.vault).getAbstractFileByPath) == null ? void 0 : _d2.call(_c2, path));
          if (file instanceof import_obsidian6.TFile && IMAGE_EXT.includes(file.extension.toLowerCase()))
            spec.createEl("img", {
              cls: "pl-spec-photo",
              attr: { alt: name, src: app.vault.adapter.getResourcePath(file.path), loading: "lazy" }
            });
        }
        tint(spec.createEl("strong", { text: name }), prefs, "spec");
        const codes = [
          l.code !== false && fields.some((f) => f.key === "code") && s.code,
          l.barcode && fields.some((f) => f.key === "barcode") && s.barcode
        ].filter(Boolean);
        if (codes.length)
          tint(spec.createEl("small", { text: codes.join(" \xB7 ") }), prefs, "code", "var(--text-muted)");
        for (const band of bands) {
          const num = band.q;
          const indices = (_g2 = (_f2 = (_e2 = band.indices) == null ? void 0 : _e2.call(band, s)) != null ? _f2 : g.get(num)) != null ? _g2 : [];
          const cell2 = line3.createEl("div", { cls: "pl-rate-cell" });
          if (!indices.length) {
            cell2.createEl("span", { text: "\u2014", attr: { title: "\u65E0\u5BF9\u5E94\u6863\u4F4D" } });
            continue;
          }
          const items = indices.map((i) => rows[i]);
          const warnings = [...new Set(items.map((r) => r.warning).filter(Boolean))];
          for (const f of shownFields) {
            const text = range(s, indices, f, t, prefs);
            const b = action(
              cell2,
              (main === f ? "" : f.label + " ") + text,
              (b2) => openTiers(c, f, items, b2, name + " \xB7 " + num + "\u4EF6 \xB7 " + f.label),
              main === f ? "pl-rate-value" : "pl-rate-sub"
            );
            b.setAttribute("aria-label", [name, num + "\u4EF6", f.label, text].join(" "));
            const loss = f.key === "AF" && indices.some((i) => {
              var _a4;
              return ((_a4 = s.rows[i].AF) != null ? _a4 : 0) < 0;
            });
            const positive = f.key === "AF" && indices.every((i) => {
              var _a4;
              return ((_a4 = s.rows[i].AF) != null ? _a4 : 0) > 0;
            });
            const warning = f.key === "tmallPrice" ? warnings.join("") : "";
            const tone = loss ? "loss" : warning.includes("\u5F85\u5B9A\u4EF7") ? "missing" : warning.includes("\u4F4E\u4E8E") ? "low" : positive && ((_h2 = prefs.styles) == null ? void 0 : _h2.positive) ? "positive" : f.key;
            tint(
              b,
              prefs,
              tone,
              loss ? "var(--text-error)" : warning.includes("\u4F4E\u4E8E") || warning.includes("\u5F85\u5B9A\u4EF7") ? "var(--text-warning)" : main === f ? "var(--text-normal)" : "var(--text-muted)"
            );
          }
          if (indices.length > 1)
            action(
              cell2,
              indices.length + " \u4E2A\u6863\u4F4D \u203A",
              (b) => openTiers(c, main, items, b, name + " \xB7 " + num + "\u4EF6"),
              "pl-rate-count"
            );
          if (warnings.length) {
            const msg = warnings.join(" / ");
            const b = action(
              cell2,
              msg,
              (b2) => openTiers(
                c,
                main,
                items.filter((x) => x.warning),
                b2,
                name + " \xB7 " + num + "\u4EF6"
              ),
              "pl-rate-issue"
            );
            tint(
              b,
              prefs,
              msg.includes("\u4E8F\u635F") ? "loss" : msg.includes("\u4F4E\u4E8E") ? "low" : "missing",
              msg.includes("\u4E8F\u635F") ? "var(--text-error)" : "var(--text-warning)"
            );
          }
        }
      }
      if (cols.length < qs.length && matrix2) action(box, "\u5C55\u5F00\u5168\u90E8\u4EF6\u6570", () => draw(true), "pl-rate-count");
    }
    draw();
    if (visible2.length < entries.length)
      action(
        footer,
        "\u67E5\u770B\u5168\u90E8 " + entries.length + " \u4E2A SKU \u203A",
        (b) => {
          const list = entries.flatMap(({ rows }) => rows);
          openTiers(c, main, list, b, main.label + " \xB7 \u5168\u90E8\u4EF6\u6570");
        },
        "pl-show-skus"
      );
  }
  update();
  if (tabs.length && tabs[0].dataset.qty !== String(q))
    requestAnimationFrame(() => {
      const b = tabs.find((b2) => b2.dataset.qty === String(q));
      if (b) strip.scrollLeft = b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2;
    });
}

// src/ui/gallery.ts
var import_obsidian7 = require("obsidian");
function gestures(el, slide, move) {
  let x = 0, y = 0, start = 0, top = 0, drag = false;
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    start = x = e.clientX;
    top = y = e.clientY;
    drag = false;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (p) => {
      if (Math.hypot(p.clientX - start, p.clientY - top) > 6) drag = true;
      if (move == null ? void 0 : move(p.clientX - x, p.clientY - y)) start = p.clientX;
      x = p.clientX;
      y = p.clientY;
    };
  };
  el.onpointerup = (e) => {
    el.onpointermove = null;
    const dx = e.clientX - start;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(e.clientY - top)) slide(dx > 0 ? -1 : 1);
  };
  el.onpointercancel = () => {
    el.onpointermove = null;
  };
  el.addEventListener(
    "click",
    (e) => {
      if (drag && e.detail) {
        e.stopImmediatePropagation();
        drag = false;
      }
    },
    true
  );
}
function galleryModal(app, name, items, idx, change) {
  var _a;
  const m = new import_obsidian7.Modal(app);
  m.modalEl.addClass("pl-gallery-dialog");
  const el = m.contentEl;
  const frame = el.createEl("div", { cls: "pl-photo-frame" });
  const img = frame.createEl("img", { attr: { draggable: "false" } });
  const bar = el.createEl("div", { cls: "pl-photo-bar" });
  let zoom = 1, x = 0, y = 0;
  const pct = bar.createEl("span");
  const transform = () => {
    img.style.transform = "translate(" + x + "px," + y + "px) scale(" + zoom + ")";
    pct.setText(Math.round(zoom * 100) + "%");
  };
  const scale = (v) => {
    zoom = Math.min(6, Math.max(1, v));
    if (zoom === 1) x = y = 0;
    transform();
  };
  const thumbs = el.createEl("div", { cls: "pl-thumbs" });
  const show = (n) => {
    var _a2;
    idx = (n + items.length) % items.length;
    const it = items[idx];
    img.src = resolveSrc(app, it.src);
    img.alt = name + " \xB7 " + it.label;
    m.titleEl.setText(img.alt + "  " + (idx + 1) + " / " + items.length);
    scale(1);
    change(idx);
    Array.from(thumbs.children).forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    (_a2 = thumbs.children[idx]) == null ? void 0 : _a2.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const step = (dir) => show(idx + dir);
  action(bar, "\u4E0A\u4E00\u5F20", () => step(-1));
  action(bar, "\u2212", () => scale(zoom - 0.25));
  bar.appendChild(pct);
  action(bar, "\uFF0B", () => scale(zoom + 0.25));
  action(bar, "\u590D\u4F4D", () => scale(1));
  action(bar, "\u4E0B\u4E00\u5F20", () => step(1));
  items.forEach((it, i) => {
    const b = action(thumbs, it.label, () => show(i));
    b.createEl("img", { attr: { src: resolveSrc(app, it.src), alt: it.label, loading: "lazy" } });
  });
  frame.onwheel = (e) => {
    e.preventDefault();
    scale(zoom + (e.deltaY < 0 ? 0.25 : -0.25));
  };
  gestures(img, step, (dx, dy) => {
    if (zoom === 1) return false;
    x += dx;
    y += dy;
    transform();
    return true;
  });
  m.modalEl.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      step(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  m.open();
  show(idx);
  (_a = bar.querySelector("button")) == null ? void 0 : _a.focus();
}

// src/ui/card.ts
function limitItems(parent, items, max = 0) {
  if (!max || items.length <= max) return;
  const button2 = parent.createEl("button", { cls: "pl-more-items" });
  const toggle2 = (open) => {
    items.slice(max).forEach((e) => e.hidden = !open);
    button2.setText(open ? "\u6536\u8D77" : "+" + (items.length - max));
    button2.setAttribute("aria-expanded", String(open));
    button2.onclick = (e) => {
      e.stopPropagation();
      toggle2(!open);
    };
  };
  toggle2(false);
}
function renderCard(root, app, product, settings, mode2, handlers) {
  var _a, _b, _c, _d, _e, _f, _g;
  const t = templateFor(settings.config, product), base = (_a = settings.config.layouts[mode2]) != null ? _a : {}, active = handlers == null ? void 0 : handlers.active, l = active ? { ...base, density: (_b = active.density) != null ? _b : base.density, image: (_c = active.image) != null ? _c : base.image } : base;
  const fields = selected(settings.fields, t, l);
  const sku = selected(settings.skuFields, t);
  const card = root.createEl("div", { cls: "pl-card", attr: { "data-id": product.id } });
  const a = (_d = l.appearance) != null ? _d : {}, prefs = (_e = settings.config.pricing) != null ? _e : {};
  const size = (name2, n) => {
    if (n) card.style.setProperty("--pl-" + name2, n + "px");
  };
  size("title", a.titleSize);
  size("spec", a.skuSize);
  size("money", a.priceSize);
  size("aux", a.subSize);
  if (a.radius != null) card.style.borderRadius = a.radius + "px";
  if (a.shadow === false) card.classList.add("pl-flat");
  if (a.motion === false) card.classList.add("pl-static");
  if (a.bold === false) card.style.setProperty("--pl-weight", "400");
  const media = card.createEl("div", { cls: "pl-card-media" });
  const gallery = l.image === false ? [] : FACES.flatMap((f) => normalizeFaceImages(product.images[f.key]).map((src) => ({ src, label: f.label })));
  if (gallery.length) {
    const img = media.createEl("img", { attr: { loading: "lazy", draggable: "false" } });
    img.style.objectFit = a.fit === "cover" ? "cover" : "contain";
    if (a.ratio && mode2 !== "list") media.style.aspectRatio = a.ratio;
    if (a.ratio === "auto" && mode2 !== "list") img.style.height = "auto";
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    const total = gallery.length;
    let idx = 0;
    const info = media.createEl("span", { cls: "pl-gallery-info" });
    const show = () => {
      const it = gallery[idx];
      img.alt = product.name + " \xB7 " + it.label;
      img.src = resolveSrc(app, it.src);
      info.setText(
        total <= 6 ? gallery.map((_, i) => i === idx ? "\u25CF" : "\u25CB").join(" ") : idx + 1 + " / " + total
      );
      img.title = "\u653E\u5927\u67E5\u770B \xB7 " + it.label;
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
    gestures(img, (dir) => {
      idx = (idx + dir + total) % total;
      show();
    });
    img.onclick = (e) => {
      e.stopPropagation();
      galleryModal(app, product.name, gallery, idx, (i) => {
        idx = i;
        show();
      });
    };
    img.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        img.click();
      }
    };
    show();
  } else {
    const ph = media.createEl("div", { cls: "pl-card-ph", attr: { title: "\u6682\u65E0\u56FE\u7247" } });
    (0, import_obsidian8.setIcon)(ph.createEl("span"), "package");
  }
  const skuCount = product.skus.length;
  const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
  card.dataset.density = (_f = l.density) != null ? _f : "normal";
  if (l.count !== false && !skuCount) media.createEl("span", { cls: "pl-badge", text: "\u6682\u65E0 SKU" });
  if (l.count !== false && skuCount)
    media.createEl("span", { cls: "pl-badge", text: skuCount + " SKU \xB7 " + rowCount + " \u6863" });
  if (product.video) media.createEl("span", { cls: "pl-badge pl-badge-video", text: "\u25B6 \u89C6\u9891" });
  const body = card.createEl("div", { cls: "pl-card-body" });
  const heading = body.createEl("div", { cls: "pl-card-heading" });
  const name = product.name || "\u672A\u547D\u540D\u4EA7\u54C1";
  tint(heading.createEl("button", { cls: "pl-card-name", text: name }), prefs, "name");
  const tools = heading.createEl("div", {
    cls: "pl-card-tools",
    attr: { role: "group", "aria-label": name + "\u7684\u64CD\u4F5C" }
  });
  const actions = [
    { label: "\u7F16\u8F91", icon: "pencil", run: () => handlers == null ? void 0 : handlers.edit(product) },
    {
      label: "\u590D\u5236",
      icon: "copy",
      title: "\u590D\u5236\u4EA7\u54C1\uFF0C\u4FDD\u7559 SKU \u7F16\u7801\u548C\u6761\u5F62\u7801",
      run: () => handlers == null ? void 0 : handlers.edit(copyProduct(product))
    },
    { label: "\u5220\u9664", icon: "trash-2", run: () => void (handlers == null ? void 0 : handlers.remove(product)), danger: true }
  ];
  for (const { label, icon, title, run, danger } of actions) {
    const button2 = tools.createEl("button", {
      cls: danger ? "pl-tools-btn pl-tools-del" : "pl-tools-btn",
      attr: { title: title != null ? title : label + "\u4EA7\u54C1", "aria-label": label + "\u300C" + name + "\u300D" }
    });
    (0, import_obsidian8.setIcon)(button2.createEl("span"), icon);
    button2.onclick = (event) => {
      event.stopPropagation();
      run();
    };
  }
  const meta = body.createEl("div", { cls: "pl-card-meta" });
  for (const field of l.tags === false ? [] : l.hidden ? fields : filterFields(fields)) {
    const { key, label } = field;
    const value2 = product[key];
    if (value2) {
      const active2 = handlers == null ? void 0 : handlers.filterable.has(key);
      const chip = meta.createEl(active2 ? "button" : "span", {
        cls: "pl-meta-chip" + (key === "status" ? " is-status" : ""),
        text: isCustom(key) ? label + " \xB7 " + formatted(field, value2) : value2,
        attr: { title: active2 ? "\u7B5B\u9009 \xB7 " + label : label }
      });
      if (field.conditions || field.optionColors) chip.style.color = (_g = fieldColor(field, value2)) != null ? _g : "";
      if (active2)
        chip.onclick = (e) => {
          e.stopPropagation();
          handlers == null ? void 0 : handlers.filter(key, value2);
        };
    }
  }
  limitItems(meta, Array.from(meta.children), l.limit);
  const missing = missingFields(product, fields, sku);
  if (missing.length)
    body.createEl("div", {
      cls: "pl-hint pl-missing" + (l.missing ? " pl-always" : ""),
      text: "\u8BF7\u6838\u5BF9\uFF1A" + missing.join("\u3001")
    });
  const target2 = body.createEl("div", { cls: "pl-rates" });
  const paint = () => renderPrices(target2, { p: product, app, t, fields: sku, prefs, l, actions: handlers });
  if ((handlers == null ? void 0 : handlers.defer) && product.skus.length) handlers.defer(target2, paint);
  else paint();
  if (!handlers) {
    card.inert = true;
    return card;
  }
  card.addEventListener("click", () => handlers == null ? void 0 : handlers.detail(product));
  card.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const menu = new import_obsidian8.Menu();
    menu.addItem(
      (item) => item.setTitle("\u67E5\u770B\u8BE6\u60C5").setIcon("info").onClick(() => handlers == null ? void 0 : handlers.detail(product))
    );
    menu.addItem(
      (item) => item.setTitle("\u5BFC\u51FA CSV").setIcon("download").onClick(() => {
        var _a2;
        return (_a2 = handlers.exportCsv) == null ? void 0 : _a2.call(handlers, product);
      })
    );
    for (const { label, icon, run } of actions) {
      menu.addItem(
        (item) => item.setTitle(label + "\u4EA7\u54C1").setIcon(icon).onClick(run)
      );
    }
    menu.showAtMouseEvent(e);
  });
  return card;
}

// src/ui/settings.ts
var scopes = { product: "\u4EA7\u54C1\u5C5E\u6027", sku: "\u89C4\u683C\u8D44\u6599", row: "\u4EF7\u683C\u6863" };
function toggle(layout, key, show) {
  var _a;
  layout.hidden = ((_a = layout.hidden) != null ? _a : []).filter((k) => k !== key);
  if (!show) layout.hidden.push(key);
}
var ProductSettings = class extends import_obsidian9.PluginSettingTab {
  constructor(library) {
    super(library.app, library);
    this.library = library;
    this.tab = 0;
    this.sub = "sku";
    this.view = "grid";
    this.current = "base";
    this.original = "";
    this.sample = "";
    this.saving = false;
    this.expanded = false;
    this.priceTab = 0;
    this.styleField = "tmallPrice";
  }
  get repo() {
    return this.library.repository;
  }
  get c() {
    return this.draft.config;
  }
  get t() {
    var _a;
    return (_a = this.c.templates.find((t) => t.id === this.current)) != null ? _a : this.c.templates[0];
  }
  get fields() {
    return allFields(this.draft);
  }
  display() {
    if (!this.original) this.reset();
    this.draw();
  }
  reset() {
    this.draft = setup(this.repo.data);
    this.original = JSON.stringify(this.draft);
    this.current = this.t.id;
  }
  hide() {
    if (!this.original || this.saving) return;
    if (JSON.stringify(this.draft) !== this.original && !window.confirm("\u6709\u672A\u4FDD\u5B58\u8BBE\u7F6E\u3002\u653E\u5F03\u4FEE\u6539\uFF1F\u53D6\u6D88\u53EF\u5728\u4E0B\u6B21\u6253\u5F00\u65F6\u7EE7\u7EED\u7F16\u8F91\u3002"))
      return;
    this.original = "";
  }
  async save() {
    if (this.saving) return;
    const invalid = this.containerEl.querySelector("input:invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    try {
      const valid = validateSetup(this.draft);
      if (JSON.stringify(valid) === this.original) {
        new import_obsidian9.Notice("\u8BBE\u7F6E\u6CA1\u6709\u53D8\u5316");
        return;
      }
      const previous = setup(this.repo.data);
      for (const f of valid.fields) {
        if (!f.format || f.removed) continue;
        const old = previous.fields.find((x) => x.key === f.key);
        if ((old == null ? void 0 : old.format) === f.format && JSON.stringify(old.options) === JSON.stringify(f.options)) continue;
        const n = this.repo.data.products.filter((p) => {
          var _a;
          return formatError(((_a = p[f.key]) != null ? _a : "").trim(), f);
        }).length;
        if (n && !confirm(
          "\u300C" + f.label + "\u300D\u6709 " + n + " \u4EF6\u4EA7\u54C1\u7684\u539F\u503C\u4E0D\u7B26\u5408\u65B0\u683C\u5F0F\uFF0C\u5C06\u4FDD\u7559\u539F\u503C\u3002\u4FDD\u5B58\u540E\u53EF\u901A\u8FC7\u5168\u5E93\u89C4\u5219\u6838\u5BF9\u5B9A\u4F4D\u3002\u7EE7\u7EED\uFF1F"
        ))
          return;
      }
      const changes = convertValues(this.repo.data.products, previous, valid);
      if (changes && !confirm("\u5C06\u8F6C\u6362 " + changes + " \u4E2A\u5B57\u6BB5\u503C\uFF0C\u4FDD\u5B58\u524D\u4F1A\u81EA\u52A8\u5907\u4EFD\u3002\u7EE7\u7EED\uFF1F")) return;
      this.saving = true;
      this.containerEl.inert = true;
      if (!await this.repo.saveSetup(clone(valid), this.original)) throw this.repo.lastError;
      this.reset();
      this.draw();
      new import_obsidian9.Notice("\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\uFF0C\u5DF2\u540C\u6B65\u4EA7\u54C1\u5E93");
    } catch (e) {
      new import_obsidian9.Notice(String(e));
    } finally {
      this.saving = false;
      this.containerEl.inert = false;
    }
  }
  draw() {
    const root = this.containerEl;
    const top = root.scrollTop;
    root.empty();
    root.addClass("pl-settings");
    const tabs = root.createEl("div", { cls: "pl-settings-tabs pl-segments", attr: { role: "tablist" } });
    const labels = ["\u4EA7\u54C1\u5C5E\u6027", "SKU", "\u663E\u793A\u8BBE\u7F6E", "\u4EF7\u683C\u663E\u793A", "\u6A21\u677F\u7BA1\u7406", "\u5BFC\u51FA\u8BBE\u7F6E"];
    labels.forEach((label, i) => {
      const b = button(
        tabs,
        label,
        () => {
          var _a;
          this.tab = i;
          this.draw();
          (_a = this.containerEl.querySelector("[aria-selected=true]")) == null ? void 0 : _a.focus();
        },
        this.tab === i ? "is-active" : ""
      );
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === this.tab));
      b.tabIndex = i === this.tab ? 0 : -1;
      b.onkeydown = (e) => {
        if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          tabs.children[(i + (e.key === "ArrowLeft" ? labels.length - 1 : 1)) % labels.length].click();
        }
      };
    });
    const body = root.createEl("div", { cls: "pl-config-body", attr: { role: "tabpanel" } });
    const main = body.createEl("div", { cls: "pl-config-controls" });
    const foot = root.createEl("div", { cls: "pl-config-footer pl-flex" });
    const previewToggle = button(
      foot,
      this.expanded ? "\u8FD4\u56DE\u8BBE\u7F6E" : "\u9884\u89C8\u6548\u679C",
      () => {
        this.expanded = !this.expanded;
        body.classList.toggle("is-expanded", this.expanded);
        previewToggle.setText(this.expanded ? "\u8FD4\u56DE\u8BBE\u7F6E" : "\u9884\u89C8\u6548\u679C");
        this.containerEl.scrollTop = 0;
      },
      "pl-preview-toggle"
    );
    button(foot, "\u53D6\u6D88", () => {
      this.reset();
      this.draw();
    });
    button(foot, "\u4FDD\u5B58\u8BBE\u7F6E", () => void this.save(), "mod-cta");
    if (this.tab === 5) {
      previewToggle.remove();
      body.style.display = "block";
      exportSettings(main, this.draft, this.repo.data.products);
      root.scrollTop = top;
      return;
    }
    this.preview = body.createEl("div", { cls: "pl-config-preview" });
    body.classList.toggle("is-expanded", this.expanded);
    if (this.tab === 3) this.priceSettings(main);
    else if (this.tab === 2) this.layouts(main);
    else {
      select(
        main,
        "\u5F53\u524D\u6A21\u677F",
        Object.fromEntries(this.c.templates.map((t) => [t.id, t.name])),
        this.t.id,
        (id) => {
          this.current = id;
          this.draw();
        }
      );
      if (this.tab === 4) this.templates(main);
      else {
        if (this.tab === 1) {
          const switcher = flex(main);
          for (const k of ["sku", "row"])
            button(switcher, scopes[k], () => {
              this.sub = k;
              this.draw();
            }).setAttribute("aria-pressed", String(this.sub === k));
        }
        this.list(main, this.tab === 0 ? "product" : this.sub);
      }
    }
    this.showPreview();
    root.scrollTop = top;
  }
  showPreview() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const el = this.preview;
    el.empty();
    const products = this.repo.data.products;
    const p = (_b = (_a = products.find((p2) => p2.id === this.sample)) != null ? _a : products[0]) != null ? _b : {
      ...emptyProduct(),
      name: "\u793A\u4F8B\u4EA7\u54C1",
      brand: "\u793A\u4F8B\u54C1\u724C",
      skus: [{ ...emptySku(), spec: "\u6807\u51C6\u88C5" }]
    };
    this.sample = p.id;
    if (products.length)
      select(el, "\u53EA\u8BFB\u9884\u89C8", Object.fromEntries(products.map((p2) => [p2.id, p2.name])), p.id, (id) => {
        this.sample = id;
        this.showPreview();
      });
    const sample = { ...p, ...this.tab !== 2 && this.tab !== 3 ? { templateId: this.t.id } : {} };
    const v = this.tab === 2 || this.tab === 3 ? this.view : "grid";
    if (this.tab === 2 && ["table", "tier", "simple"].includes(v)) {
      const t = templateFor(this.c, p);
      const l = this.layout(v);
      const list = selected(this.viewFields(v), t, l);
      const wrap = el.createEl("div", { cls: "pl-sheet-scroll" });
      const table = wrap.createEl("table", { cls: "pl-sheet" });
      if (v === "table") table.dataset.density = (_c = l.density) != null ? _c : "normal";
      const head = table.createEl("thead").createEl("tr");
      for (const f of list) head.createEl("th", { text: f.label });
      const body = table.createEl("tbody");
      for (const sku of p.skus.length ? p.skus : [void 0])
        for (const row of (_d = sku == null ? void 0 : sku.rows) != null ? _d : [void 0]) {
          const tr = body.createEl("tr");
          for (const f of list) {
            const target2 = "scope" in f ? f.scope === "sku" ? sku : row : p;
            const value2 = target2 ? valueOf(target2, f) : null;
            const cell2 = tr.createEl("td", { text: String(value2 != null ? value2 : "\u2014") });
            if (typeof value2 === "number") cell2.addClass("pl-number");
            if (v === "table" && ((_f = (_e = this.c.pricing) == null ? void 0 : _e.styles) == null ? void 0 : _f[f.key])) tint(cell2, this.c.pricing, f.key);
          }
        }
      el.createEl("p", { cls: "pl-hint", text: "\u5DE6\u53F3\u6EDA\u52A8\u68C0\u67E5\u5217\u987A\u5E8F\u3002\u5B9E\u9645\u5217\u5BBD\u53EF\u5728\u8868\u5934\u62D6\u52A8\u8C03\u6574\u3002" });
      return;
    }
    const stage = el.createEl("div", {
      cls: "pl-stage pl-root",
      attr: { "data-mode": ["list", "masonry"].includes(v) ? v : "grid" }
    });
    const width = (_h = (_g = this.c.layouts[v]) == null ? void 0 : _g.appearance) == null ? void 0 : _h.width;
    if (width) stage.style.maxWidth = width + "px";
    if (this.tab !== 2 && this.tab !== 3 || ["grid", "masonry", "list"].includes(v))
      renderCard(stage, this.app, sample, this.draft, v);
    if (this.tab !== 2 && this.tab !== 3 || !["grid", "masonry", "list"].includes(v)) {
      const fields = this.tab === 2 ? this.viewFields(v) : this.fields.filter((f) => this.tab === 4 || scope(f) === (this.tab ? this.sub : "product"));
      const t = this.tab === 2 ? templateFor(this.c, p) : this.t;
      const l = this.tab === 2 ? this.layout(v) : t;
      const list = group(el, this.tab === 2 ? views[v] : t.name);
      for (const f of selected(fields, t, l)) {
        const obj = "scope" in f ? f.scope === "sku" ? p.skus[0] : (_i = p.skus[0]) == null ? void 0 : _i.rows[0] : p;
        const r = t.rules[f.key];
        const value2 = obj ? valueOf(obj, f) : null;
        line2(list, ((r == null ? void 0 : r.group) ? r.group + " \xB7 " : "") + f.label + ((r == null ? void 0 : r.required) ? " *" : "")).createEl("small", {
          text: String(value2 != null ? value2 : "\u2014")
        });
      }
    }
  }
  modal(title) {
    const m = new import_obsidian9.Modal(this.app);
    m.titleEl.setText(title);
    m.contentEl.addClass("pl-field-form");
    return m;
  }
  prompt(title, value2, fn) {
    const m = this.modal(title);
    let next = value2;
    const i = input(m.contentEl, "\u540D\u79F0", value2, (s) => next = s);
    const submit = () => {
      try {
        if (!next.trim()) throw Error("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A");
        fn(next.trim());
        m.close();
        this.draw();
      } catch (e) {
        new import_obsidian9.Notice(String(e));
      }
    };
    button(m.contentEl, "\u786E\u5B9A", submit, "mod-cta");
    i.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) submit();
    };
    m.open();
    i.select();
  }
  list(el, k) {
    var _a, _b;
    const t = this.t;
    const fields = this.fields.filter((f) => scope(f) === k);
    const tools = flex(el);
    button(tools, "\uFF0B \u6DFB\u52A0\u5B57\u6BB5", () => this.edit(k), "mod-cta");
    button(tools, "\u7BA1\u7406\u5B57\u6BB5", () => this.edit(k, "manage"));
    button(tools, "\u6279\u91CF\u6DFB\u52A0", () => this.edit(k, "batch"));
    button(
      tools,
      "\uFF0B \u6DFB\u52A0\u5206\u7EC4",
      () => this.prompt("\u6DFB\u52A0\u6A21\u677F\u5206\u7EC4", "", (name) => {
        if (t.groups.includes(name)) throw Error("\u5206\u7EC4\u91CD\u540D");
        t.groups.push(name);
      })
    );
    el.createEl("p", {
      cls: "pl-hint",
      text: "\u5B57\u6BB5\u5B9A\u4E49\u5168\u5E93\u5171\u7528\u3002\u52FE\u9009\u3001\u6392\u5E8F\u3001\u5206\u7EC4\u4E0E\u586B\u5199\u89C4\u5219\u4EC5\u7528\u4E8E\u5F53\u524D\u6A21\u677F\u3002\u62D6\u5230\u7EC4\u540D\u53EF\u79FB\u7EC4\uFF0C\u62D6\u52A8\u884C\u6216\u7528\u7BAD\u5934\u6392\u5E8F\u3002"
    });
    for (const name of [...t.groups, ""]) {
      const items = ordered(fields, t, true).filter((f) => {
        var _a2;
        return (((_a2 = t.rules[f.key]) == null ? void 0 : _a2.group) || "") === name;
      });
      const box = el.createEl("details", { cls: "pl-settings-group" });
      box.open = true;
      const title = box.createEl("summary", { text: (name || "\u672A\u5206\u7EC4") + " \xB7 " + items.length });
      title.ondragover = (e) => e.preventDefault();
      title.ondrop = (e) => {
        var _a2, _b2, _c;
        e.preventDefault();
        const key = (_a2 = e.dataTransfer) == null ? void 0 : _a2.getData("text/plain");
        if (!key || !fields.some((f) => f.key === key)) return;
        ((_c = (_b2 = t.rules)[key]) != null ? _c : _b2[key] = {}).group = name;
        this.draw();
      };
      if (name) {
        const bar = flex(box);
        reorder(bar, t.groups, name, (next) => {
          t.groups = next;
          this.draw();
        });
        button(
          bar,
          "\u6539\u540D",
          () => this.prompt("\u91CD\u547D\u540D\u5206\u7EC4", name, (v) => {
            if (t.groups.includes(v) && v !== name) throw Error("\u5206\u7EC4\u91CD\u540D");
            t.groups[t.groups.indexOf(name)] = v;
            for (const r of Object.values(t.rules)) if (r.group === name) r.group = v;
          })
        );
        button(bar, "\u89E3\u6563\u5206\u7EC4", () => {
          if (!confirm("\u672C\u6A21\u677F\u5404\u5C42\u7EA7\u7684\u7EC4\u5185\u5B57\u6BB5\u5C06\u79FB\u5230\u672A\u5206\u7EC4\uFF0C\u7EE7\u7EED\uFF1F")) return;
          t.groups = t.groups.filter((g) => g !== name);
          for (const r of Object.values(t.rules)) if (r.group === name) delete r.group;
          this.draw();
        });
      }
      for (const f of items) {
        const row = flex(box);
        const b = check(
          row,
          f.label + (((_a = t.rules[f.key]) == null ? void 0 : _a.required) ? " *" : ""),
          structural(f.key) || !((_b = t.hidden) == null ? void 0 : _b.includes(f.key)),
          (on) => {
            toggle(t, f.key, on);
            this.showPreview();
          }
        );
        b.disabled = structural(f.key);
        row.createEl("small", { text: fieldKind(f) });
        reorder(
          row,
          items.map((f2) => f2.key),
          f.key,
          (next) => {
            var _a2;
            t.order = [...next, ...((_a2 = t.order) != null ? _a2 : []).filter((k2) => !next.includes(k2))];
            this.draw();
          }
        );
        button(row, "\u7F16\u8F91", () => this.edit(k, f.key));
      }
    }
    const inactive = fields.filter((f) => f.removed);
    if (inactive.length) {
      const box = group(el, "\u5168\u5E93\u505C\u7528");
      for (const f of inactive)
        button(box, "\u91CD\u65B0\u542F\u7528 \xB7 " + f.label, () => {
          delete f.removed;
          this.draw();
        });
    }
  }
  edit(level, action2 = "add") {
    manageFields(
      this.app,
      this.draft,
      this.t.id,
      level,
      this.repo.data.products,
      async (next) => {
        this.draft = next;
        this.draw();
        return true;
      },
      action2,
      true
    );
  }
  templates(el) {
    const t = this.t, box = group(el, "\u6A21\u677F\u4E0E\u54C1\u7C7B");
    input(box, "\u6A21\u677F\u540D\u79F0", t.name, (v) => {
      t.name = v;
      this.showPreview();
    });
    input(
      box,
      "\u5173\u8054\u54C1\u7C7B\uFF08\u9017\u53F7\u5206\u9694\uFF09",
      t.categories.join("\uFF0C"),
      (v) => t.categories = v.split(/[,，、]/).map((x) => x.trim()).filter(Boolean)
    );
    check(box, "\u65B0\u4EA7\u54C1\u9ED8\u8BA4\u6A21\u677F", t.id === this.c.fallback, (on) => {
      this.c.fallback = on ? t.id : "base";
      this.draw();
    });
    const bar = flex(el);
    for (const copy of [false, true])
      button(
        bar,
        copy ? "\u590D\u5236\u6A21\u677F" : "\uFF0B \u65B0\u5EFA\u6A21\u677F",
        () => this.prompt(copy ? "\u590D\u5236\u6A21\u677F" : "\u65B0\u5EFA\u6A21\u677F", copy ? t.name + " \u526F\u672C" : "", (name) => {
          if (this.c.templates.some((t2) => t2.name === name)) throw Error("\u6A21\u677F\u540D\u91CD\u590D");
          this.current = uid();
          this.c.templates.push({
            ...copy ? clone(t) : { groups: [], rules: {} },
            name,
            id: this.current,
            categories: []
          });
        })
      );
    if (t.id !== "base")
      button(
        bar,
        "\u5220\u9664\u6A21\u677F",
        () => {
          const count = this.repo.data.products.filter((p) => templateFor(this.c, p).id === t.id).length;
          if (!confirm(count + " \u4EF6\u5173\u8054\u4EA7\u54C1\u5C06\u56DE\u5230\u901A\u7528\u6A21\u677F\uFF0C\u4FDD\u7559\u6570\u636E\u3002\u786E\u8BA4\u5220\u9664\uFF1F")) return;
          this.c.templates = this.c.templates.filter((x) => x !== t);
          if (this.c.fallback === t.id) this.c.fallback = "base";
          this.current = "base";
          this.draw();
        },
        "pl-btn-danger"
      );
    el.createEl("p", {
      cls: "pl-hint",
      text: "\u9009\u62E9\u6A21\u677F\u540E\u5230\u4EA7\u54C1\u5C5E\u6027\u548C SKU \u6807\u7B7E\u914D\u7F6E\u5B57\u6BB5\u3002\u624B\u52A8\u6307\u5B9A\u4F18\u5148\u4E8E\u54C1\u7C7B\u5173\u8054\u3002"
    });
    const files = group(el, "\u914D\u7F6E\u8FC1\u79FB");
    button(files, "\u5BFC\u51FA\u8BBE\u7F6E JSON", () => {
      try {
        const data = validateSetup(this.draft);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ format: "product-library-settings/1", ...data }, null, 2)], {
            type: "application/json"
          })
        );
        a.download = "product-library-settings.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
      } catch (e) {
        new import_obsidian9.Notice(String(e));
      }
    });
    button(files, "\u5BFC\u5165\u8BBE\u7F6E JSON", () => {
      const file = document.createElement("input");
      file.type = "file";
      file.accept = ".json";
      file.onchange = async () => {
        var _a;
        try {
          if (!((_a = file.files) == null ? void 0 : _a.length)) return;
          const next = mergeSetup(this.draft, JSON.parse(await file.files[0].text()));
          const old = this.fields;
          const changed = allFields(next).filter(
            (f) => JSON.stringify(old.find((o) => o.key === f.key)) !== JSON.stringify(f)
          );
          if (!confirm(
            "\u5C06\u66FF\u6362\u6A21\u677F\u548C\u663E\u793A\u5E03\u5C40\u3002\u6A21\u677F " + this.c.templates.length + " \u2192 " + next.config.templates.length + "\uFF0C\u65B0\u589E\u6216\u4FEE\u6539 " + changed.length + " \u4E2A\u5B57\u6BB5\uFF1A" + changed.map((f) => f.label).join("\u3001") + "\u3002\u4FDD\u7559\u672C\u5730\u72EC\u6709\u5B57\u6BB5\u548C\u4EA7\u54C1\u503C\u3002\u8F7D\u5165\u8349\u7A3F\uFF1F"
          ))
            return;
          this.draft = next;
          this.current = "base";
          this.draw();
        } catch (e) {
          new import_obsidian9.Notice(String(e));
        }
      };
      file.click();
    });
    button(files, "\u6062\u590D\u5168\u90E8\u89C6\u56FE\u5E03\u5C40", () => {
      this.c.layouts = {};
      this.c.compact = false;
      this.draw();
    });
  }
  viewFields(v) {
    return this.fields.filter(
      (f) => !f.removed && (["simple", "tier"].includes(v) ? scope(f) === "row" : ["grid", "list", "masonry"].includes(v) ? scope(f) === "product" : true)
    );
  }
  layout(v) {
    const l = this.c.layouts[v];
    if (v === "simple") return simpleLayout(this.draft.skuFields, this.c);
    if (l == null ? void 0 : l.hidden) return l;
    const allowed = filterFields(this.draft.fields).map((f) => String(f.key));
    const hidden = this.viewFields(v).filter((f) => {
      if ("scope" in f) return false;
      if (["grid", "masonry", "list"].includes(v)) return !allowed.includes(f.key);
      if (v === "table") return !isCustom(f.key) && !["brand", "status", "category"].includes(f.key);
      return false;
    }).map((f) => f.key);
    return { ...l, hidden };
  }
  priceSettings(el) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p;
    if (!["grid", "masonry", "list"].includes(this.view)) this.view = "grid";
    const v = this.view;
    select(el, "\u914D\u7F6E\u89C6\u56FE", { masonry: "\u5361\u7247", grid: "\u7F51\u683C", list: "\u5217\u8868" }, v, (x) => {
      this.view = x;
      this.draw();
    });
    const l = clone(this.layout(v));
    const a = (_a = l.appearance) != null ? _a : l.appearance = {};
    const p = clone((_b = this.c.pricing) != null ? _b : {});
    const update = () => {
      this.c.layouts[v] = l;
      this.c.pricing = p;
      this.showPreview();
    };
    const nav = flex(el);
    ["\u5C55\u793A\u65B9\u5F0F", "\u5B57\u6BB5\u989C\u8272", "\u660E\u7EC6\u4E0E\u64CD\u4F5C"].forEach(
      (name, i) => button(nav, name, () => {
        this.priceTab = i;
        this.draw();
      }).setAttribute("aria-pressed", String(this.priceTab === i))
    );
    const nums = this.draft.skuFields.filter(numeric);
    const entries = Object.fromEntries(nums.map((f) => [f.key, f.label + (f.scope === "sku" ? " \xB7 \u89C4\u683C" : "")]));
    if (this.priceTab === 0) {
      select(
        el,
        "\u77E9\u9635\u7B2C\u4E8C\u7EF4\u5EA6\uFF08\u5168\u5C40\uFF09",
        {
          "": "\u5173\u95ED",
          ...Object.fromEntries(
            this.draft.skuFields.filter((f) => !f.removed && f.scope === "row" && f.kind === "text").map((f) => [f.key, f.label])
          )
        },
        (_c = p.dimension) != null ? _c : "",
        (key) => {
          if (key) p.dimension = key;
          else delete p.dimension;
          update();
        }
      );
      el.createEl("small", { text: "A \u6A21\u5F0F\u6309\u6240\u9009\u6587\u672C\u5B57\u6BB5\u5206\u5217\u3002CSV \u4EC5\u5728\u6A21\u677F\u660E\u786E\u5305\u542B\u8BE5\u5B57\u6BB5\u65F6\u5C55\u5F00\u3002" });
      const box = group(el, "\u4EF7\u683C\u5E03\u5C40");
      select(
        box,
        "\u5C55\u793A\u65B9\u5F0F",
        {
          segment: "B \xB7 \u5206\u6BB5\u5207\u6362",
          matrix: "A \xB7 \u4EF7\u683C\u77E9\u9635",
          min: "\u5168\u6863\u6700\u4F4E\u4EF7",
          range: "\u5168\u6863\u533A\u95F4",
          none: "\u9690\u85CF\u4EF7\u683C"
        },
        mode(l.price),
        (x) => {
          l.price = x;
          update();
        }
      );
      select(box, "\u4E3B\u4EF7\u683C", entries, (_d = l.source) != null ? _d : "tmallPrice", (x) => {
        l.source = x;
        update();
      });
      select(
        box,
        "\u6863\u4F4D\u8BF4\u660E",
        {
          "": "\u6309\u5F55\u5165\u987A\u5E8F",
          ...Object.fromEntries(
            this.draft.skuFields.filter((f) => !f.removed && f.scope === "row" && f.kind === "text").map((f) => [f.key, f.label])
          )
        },
        (_e = a.description) != null ? _e : "",
        (v2) => {
          if (v2) a.description = v2;
          else delete a.description;
          update();
        }
      );
      const aux = [...(_f = a.secondary) != null ? _f : []];
      for (let i = 0; i < 2; i++)
        select(box, "\u8F85\u52A9\u5B57\u6BB5 " + (i + 1), { "": "\u4E0D\u663E\u793A", ...entries }, (_g = aux[i]) != null ? _g : "", (x) => {
          aux[i] = x;
          a.secondary = [...new Set(aux.filter(Boolean))];
          update();
        });
      input(
        box,
        "\u4F18\u5148\u4EF6\u6570 \xB7 0 \u9009\u6700\u5C0F",
        (_h = a.preferred) != null ? _h : 0,
        (x) => {
          a.preferred = Number(x);
          update();
        },
        true
      );
      input(
        box,
        "\u77E9\u9635\u4EF6\u6570\u5217\u4E0A\u9650 \xB7 0 \u4E0D\u9650",
        (_i = a.maxQty) != null ? _i : 0,
        (x) => {
          a.maxQty = Number(x);
          update();
        },
        true
      );
      check(box, "\u9690\u85CF\u7F3A\u6863\u89C4\u683C", !!a.hideEmpty, (on) => {
        a.hideEmpty = on;
        update();
      });
      check(box, "\u663E\u793A\u6C47\u603B\u4EF7\u683C", !!a.summary, (on) => {
        a.summary = on;
        update();
      });
      check(box, "\u663E\u793A\u5F02\u5E38\u63D0\u9192", l.warnings !== false, (on) => {
        l.warnings = on;
        update();
      });
      button(el, "\u91CD\u7F6E\u672C\u89C6\u56FE\u4EF7\u683C", () => {
        delete l.price;
        delete l.source;
        delete l.warnings;
        delete a.summary;
        delete a.preferred;
        delete a.hideEmpty;
        delete a.maxQty;
        delete a.description;
        delete a.secondary;
        update();
        this.draw();
      });
    } else if (this.priceTab === 1) {
      const names2 = { ...entries, ...tones };
      const key = this.styleField in names2 ? this.styleField : "name";
      const box = group(el, "\u5168\u5E93\u5B57\u6BB5\u53CA\u72B6\u6001\u989C\u8272");
      select(box, "\u8C03\u6574\u9879\u76EE", names2, key, (k) => {
        this.styleField = k;
        this.draw();
      });
      const styles = (_j = p.styles) != null ? _j : p.styles = {};
      const look = (_k = styles[key]) != null ? _k : styles[key] = {};
      for (const theme of ["light", "dark"]) {
        const row = flex(box);
        const hex = input(row, theme === "light" ? "\u6D45\u8272" : "\u6DF1\u8272", look[theme], (v2) => {
          if (!v2) {
            hex.setCustomValidity("");
            delete look[theme];
            update();
            return;
          }
          if (/^#[a-f0-9]{6}$/i.test(v2)) {
            picker.value = v2;
            set(v2);
          } else hex.setCustomValidity("\u8BF7\u8F93\u5165 # \u52A0\u516D\u4F4D\u8272\u503C");
        });
        hex.placeholder = "\u8DDF\u968F\u4E3B\u9898";
        hex.maxLength = 7;
        const picker = row.createEl("input", { type: "color", attr: { "aria-label": "\u81EA\u5B9A\u4E49\u989C\u8272" } });
        picker.value = (_l = look[theme]) != null ? _l : "#007aff";
        const warn = box.createEl("small");
        const set = (v2) => {
          hex.setCustomValidity("");
          hex.value = v2;
          picker.value = v2;
          look[theme] = v2;
          const rgb = [1, 3, 5].map((i) => parseInt(v2.slice(i, i + 2), 16) / 255).map((y) => y <= 0.04045 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4);
          const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          warn.setText((theme === "light" ? lum > 0.32 : lum < 0.17) ? "\u4E0E\u5E38\u7528\u80CC\u666F\u5BF9\u6BD4\u5EA6\u504F\u4F4E\uFF0C\u8BF7\u6838\u5BF9\u9884\u89C8" : "");
          update();
        };
        picker.oninput = () => set(picker.value);
        button(row, "\u9ED8\u8BA4", () => {
          delete look[theme];
          update();
          this.draw();
        });
        const swatches = flex(box);
        for (const color2 of [
          "#007aff",
          "#5856d6",
          "#af52de",
          "#ff375f",
          "#ff9500",
          "#34c759",
          "#8e8e93",
          "#202124",
          "#ffffff"
        ]) {
          const b = button(swatches, "", () => set(color2), "pl-swatch");
          b.style.background = color2;
          b.title = color2;
          b.setAttribute("aria-label", color2);
        }
      }
      if (entries[key]) {
        const formatsBox = group(el, "\u6570\u503C\u663E\u793A \xB7 \u539F\u503C\u4E0D\u53D8");
        select(formatsBox, "\u663E\u793A\u683C\u5F0F", formats, (_m = look.format) != null ? _m : "auto", (x) => {
          look.format = x;
          update();
          this.draw();
        });
        if (look.format === "custom")
          for (const k of ["prefix", "suffix"])
            input(formatsBox, k === "prefix" ? "\u524D\u7F00" : "\u540E\u7F00", look[k], (x) => {
              look[k] = x;
              update();
            }).maxLength = 32;
      }
      button(el, "\u91CD\u7F6E\u5168\u90E8\u989C\u8272", () => {
        for (const style of Object.values(styles)) {
          delete style.light;
          delete style.dark;
        }
        update();
        this.draw();
      });
    } else {
      const box = group(el, "\u4EF7\u683C\u590D\u5236");
      select(box, "\u9ED8\u8BA4\u683C\u5F0F", copyModes, (_n = p.copy) != null ? _n : "number", (x) => {
        p.copy = x;
        update();
      });
      const external = nums.filter((f) => f.scope === "row" && f.kind === "number");
      select(
        box,
        "\u5BF9\u5916\u552E\u4EF7\u5B57\u6BB5",
        Object.fromEntries(external.map((f) => [f.key, f.label])),
        (_o = p.external) != null ? _o : "tmallPrice",
        (x) => {
          if (x !== "tmallPrice" && !confirm("\u6279\u91CF\u590D\u5236\u4EC5\u4F7F\u7528\u6B64\u5B57\u6BB5\u3002\u786E\u5B9A\u5B83\u662F\u53EF\u5BF9\u5916\u63D0\u4F9B\u7684\u552E\u4EF7\uFF1F")) {
            this.draw();
            return;
          }
          p.external = x;
          update();
        }
      );
      for (const k of ["details", "quick"]) {
        const part = group(el, k === "details" ? "\u660E\u7EC6\u5E38\u7528\u5B57\u6BB5" : "\u5FEB\u901F\u7F16\u8F91 \xB7 \u5F53\u524D\u6863\u4F4D");
        for (const f of nums.filter((f2) => k === "details" || f2.scope === "row")) {
          const defaults2 = k === "details" ? ["supplyPrice", "AC", "AF", "profitRate", "redLine"] : ["tmallPrice", "AC", "AF"];
          check(part, f.label, ((_p = p[k]) != null ? _p : defaults2).includes(f.key), (on) => {
            var _a2;
            const keys = new Set((_a2 = p[k]) != null ? _a2 : defaults2);
            if (on) keys.add(f.key);
            else keys.delete(f.key);
            p[k] = [...keys];
            update();
          });
        }
      }
    }
  }
  appearance(el, l, update) {
    var _a, _b, _c, _d;
    const a = (_a = l.appearance) != null ? _a : l.appearance = {};
    const box = group(el, "\u5361\u7247\u5916\u89C2");
    const names2 = {
      width: "\u76EE\u6807\u5BBD\u5EA6",
      radius: "\u5706\u89D2",
      gap: "\u5361\u7247\u95F4\u8DDD",
      titleSize: "\u4EA7\u54C1\u540D\u5B57\u53F7",
      skuSize: "\u89C4\u683C\u5B57\u53F7",
      priceSize: "\u4E3B\u4EF7\u683C\u5B57\u53F7",
      subSize: "\u8F85\u52A9\u5B57\u53F7"
    };
    for (const k of Object.keys(sizes)) {
      const [min, max, def] = sizes[k];
      const label = line2(box, names2[k]);
      const i = label.createEl("input", { type: "range" });
      i.min = String(min);
      i.max = String(max);
      i.value = String((_b = a[k]) != null ? _b : def);
      const n = label.createEl("small", { text: i.value + "px" });
      i.oninput = () => {
        a[k] = Number(i.value);
        n.setText(i.value + "px");
        update();
      };
    }
    select(
      box,
      "\u56FE\u7247\u6BD4\u4F8B",
      { "4/3": "4:3", "1/1": "1:1", "16/9": "16:9", auto: "\u539F\u6BD4\u4F8B" },
      (_c = a.ratio) != null ? _c : "4/3",
      (x) => {
        a.ratio = x;
        update();
      }
    );
    select(box, "\u56FE\u7247\u5C55\u793A", { contain: "\u5B8C\u6574\u5C55\u793A", cover: "\u88C1\u526A\u586B\u5145" }, (_d = a.fit) != null ? _d : "contain", (x) => {
      a.fit = x;
      update();
    });
    for (const [k, name] of [
      ["shadow", "\u663E\u793A\u9634\u5F71"],
      ["bold", "\u4E3B\u4EF7\u683C\u52A0\u7C97"],
      ["motion", "\u542F\u7528\u52A8\u6548"]
    ])
      check(box, name, a[k] !== false, (on) => {
        a[k] = on;
        update();
      });
  }
  layouts(el) {
    var _a, _b, _c, _d;
    const v = this.view;
    select(el, "\u914D\u7F6E\u89C6\u56FE", views, v, (x) => {
      this.view = x;
      this.draw();
    });
    const l = clone(this.layout(v));
    const update = () => {
      this.c.layouts[v] = l;
      this.showPreview();
    };
    const bar = flex(el);
    const sources = Object.entries(views).filter(
      ([k]) => k !== v && (["grid", "masonry", "list"].includes(v) ? ["grid", "masonry", "list"].includes(k) : ["simple", "tier"].includes(v) ? ["simple", "tier"].includes(k) : ["table", "detail", "filter"].includes(k))
    );
    select(bar, "\u590D\u5236\u81EA", Object.fromEntries([["", "\u9009\u62E9\u89C6\u56FE"], ...sources]), "", (s) => {
      if (s) {
        this.c.layouts[v] = clone(this.layout(s));
        this.draw();
      }
    });
    button(bar, "\u6062\u590D\u9ED8\u8BA4", () => {
      delete this.c.layouts[v];
      this.draw();
    });
    if (["grid", "masonry", "list"].includes(v)) {
      const box = group(el, "\u5361\u7247\u5185\u5BB9");
      const labels = {
        image: "\u4EA7\u54C1\u56FE\u7247",
        count: "SKU \u6570\u91CF",
        tags: "\u5C5E\u6027\u6807\u7B7E",
        missing: "\u5E38\u663E\u8D44\u6599\u7F3A\u5931",
        code: "\u7F16\u7801",
        barcode: "\u6761\u5F62\u7801"
      };
      for (const key of Object.keys(labels))
        check(box, labels[key], (_a = l[key]) != null ? _a : !["barcode", "quantity", "missing"].includes(key), (on) => {
          l[key] = on;
          update();
        });
      density(box);
      this.appearance(el, l, update);
      for (const key of ["limit", "skuLimit"])
        input(
          box,
          (key === "limit" ? "\u5C5E\u6027" : "SKU") + " \u4E0A\u9650 \xB7 0 \u4E0D\u9650",
          (_b = l[key]) != null ? _b : key === "skuLimit" ? 3 : 0,
          (x) => {
            l[key] = Number(x);
            update();
          },
          true
        );
    }
    if (["tier", "table"].includes(v)) {
      input(
        el,
        "\u5DE6\u4FA7\u51BB\u7ED3\u5217\u6570",
        (_c = l.freeze) != null ? _c : 1,
        (x) => {
          l.freeze = Number(x);
          update();
        },
        true
      );
      if (v === "tier") {
        el.createEl("p", { cls: "pl-hint", text: "\u9009\u62E9\u300C\u5E38\u7528\u5217\u300D\u8C03\u6574\u7B80\u6D01\u6A21\u5F0F\u663E\u793A\u7684\u5B57\u6BB5\u3002" });
        check(el, "\u51BB\u7ED3\u53F3\u4FA7\u64CD\u4F5C", l.right !== false, (on) => {
          l.right = on;
          update();
        });
        check(el, "\u4F7F\u7528\u7B80\u6D01\u6A21\u5F0F", this.c.compact, (on) => this.c.compact = on);
      }
    }
    function density(parent) {
      var _a2;
      select(parent, "\u4FE1\u606F\u5BC6\u5EA6", { tight: "\u7D27\u51D1", normal: "\u6807\u51C6", loose: "\u5BBD\u677E" }, (_a2 = l.density) != null ? _a2 : "normal", (x) => {
        l.density = x;
        update();
      });
    }
    if (v === "table") density(el);
    const fields = ordered(this.viewFields(v), l, true);
    const list = group(el, "\u663E\u793A\u5B57\u6BB5 \xB7 \u62D6\u52A8\u6392\u5E8F");
    for (const f of fields) {
      const row = flex(list);
      check(
        row,
        ("scope" in f ? scopes[f.scope] + " \xB7 " : "") + f.label,
        structural(f.key) || !((_d = l.hidden) == null ? void 0 : _d.includes(f.key)),
        (on) => {
          toggle(l, f.key, on);
          update();
        }
      ).disabled = structural(f.key);
      reorder(
        row,
        fields.map((f2) => f2.key),
        f.key,
        (order) => {
          l.order = order;
          update();
          this.draw();
        }
      );
    }
  }
};

// src/main.ts
var import_obsidian18 = require("obsidian");

// src/domain/batch.ts
function batchFields(s) {
  return allFields(s).filter((f) => !f.removed && ("scope" in f ? !structural(f.key) : !f.wide));
}
function planBatch(s, products, edit, all) {
  var _a, _b;
  const { key, mode: mode2, qty } = edit;
  const field = batchFields(s).find((f) => f.key === key);
  if (!field) throw Error("\u5B57\u6BB5\u4E0D\u53EF\u6279\u91CF\u4FEE\u6539");
  if (!["replace", "fill", "clear"].includes(mode2)) throw Error("\u672A\u77E5\u6279\u91CF\u64CD\u4F5C");
  const level = scope(field);
  if (level === "row" && (!Number.isSafeInteger(qty) || !qty || qty < 1)) throw Error("\u8BF7\u9009\u62E9\u8981\u4FEE\u6539\u7684\u4EF6\u6570");
  const text = mode2 === "clear" ? "" : edit.value.trim();
  if (/[\r\n]/.test(text)) throw Error("\u8BF7\u8F93\u5165\u5355\u884C\u5185\u5BB9");
  if (mode2 !== "clear" && !text) throw Error("\u8BF7\u8F93\u5165\u65B0\u503C");
  if (key === "status" && !text) throw Error("\u72B6\u6001\u4E0D\u80FD\u4E3A\u7A7A");
  const value2 = "scope" in field ? parseValue(text, field) : normalizedInput(field, text);
  const after = valueOf({ [key]: value2 }, field);
  const changes = [];
  const affected = /* @__PURE__ */ new Set();
  let checkDuplicate = false;
  let rows = 0;
  let skipped = 0;
  for (const product of products) {
    const template = templateFor(s.config, product);
    if ((_a = template.hidden) == null ? void 0 : _a.includes(key)) {
      skipped++;
      continue;
    }
    const rule = (_b = template.rules[key]) != null ? _b : {};
    const add = (record, path, lines) => {
      const before = valueOf(record, field);
      const blank = before == null || String(before).trim() === "";
      if (mode2 === "fill" && !blank || mode2 === "clear" && blank || before === after) return;
      if (key === "category" && templateFor(s.config, { ...product, category: text }).id !== template.id)
        throw Error(path + " \u53D8\u66F4\u54C1\u7C7B\u4F1A\u5207\u6362\u6A21\u677F\uFF0C\u8BF7\u5355\u72EC\u7F16\u8F91");
      const issue = ruleError(after, rule, field);
      if (issue) throw Error(path + " \xB7 " + field.label + " " + issue);
      if (rule.duplicate && text) checkDuplicate = true;
      changes.push({ record, path, before });
      affected.add(product);
      rows += lines;
    };
    if (level === "product") {
      add(product, product.name, product.skus.reduce((n, x) => n + Math.max(1, x.rows.length), 0) || 1);
      continue;
    }
    product.skus.forEach((sku, i) => {
      const path = product.name + " \xB7 " + (sku.spec || "\u672A\u547D\u540D\u89C4\u683C") + " #" + (i + 1);
      if (level === "sku") add(sku, path, Math.max(1, sku.rows.length));
      else
        sku.rows.forEach((row, j) => {
          if (row.qty === qty) add(row, path + " \xB7 " + qty + "\u4EF6 \xB7 \u7B2C" + (j + 1) + "\u6863", 1);
        });
    });
  }
  const same = (record) => Reflect.get(record, key) === value2;
  const duplicate = checkDuplicate && (changes.length > 1 || all.some(
    (p) => level === "product" ? same(p) : p.skus.some((sku) => level === "sku" ? same(sku) : sku.rows.some(same))
  ));
  return { changes, affected, rows, skipped, value: value2, after, duplicate };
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
  const { version, config, products: rawProducts, fields, skuFields, viewMode } = checked;
  const products = rawProducts.map((p) => normalizeStoredProduct(p, version));
  const invalid = validateProducts(products);
  if (invalid) throw new Error(invalid);
  return { schemaVersion: SCHEMA_VERSION, products, viewMode, fields, skuFields, config };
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
async function loadAndMigrate(io, dataPath, backupsDir, options2 = {}) {
  const now = options2.now || (() => Date.now());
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
    const latest = joinPath(backupsDir, "before-upgrade.json");
    await io.write(latest, raw);
    if (await io.read(latest) !== raw) throw new Error("\u5347\u7EA7\u524D\u5907\u4EFD\u56DE\u8BFB\u6821\u9A8C\u5931\u8D25");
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
    const names2 = (await io.listFiles(backupsDir)).filter((n) => BACKUP_NAME_RE.test(n));
    names2.sort((a, b) => {
      const ta = backupTime(a);
      const tb = backupTime(b);
      return ta.ts - tb.ts || ta.seq - tb.seq || a.localeCompare(b);
    });
    const keep = new Set(names2.slice(-MAX_BACKUPS));
    const toRemove = names2.filter((n) => !keep.has(n));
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
    let checkValues2 = function(record, scope2) {
      for (const [key, v] of Object.entries(record)) {
        const f = definitions.get(key);
        if (version < 3 && key === "qty" && v != null && v !== "") {
          const qty = typeof v === "string" ? Number(v.replace(/,/g, "")) : v;
          if (!Number.isSafeInteger(qty)) throw new Error("\u65E7\u5E93\u5B58\u5728\u65E0\u6548\u4EF6\u6570\uFF0C\u5DF2\u505C\u6B62\u5347\u7EA7\uFF0C\u8BF7\u6838\u5BF9\u539F\u6570\u636E");
        }
        if (!key.startsWith("extra_") && (!f || version < 3)) continue;
        if (!f || f.scope !== scope2) throw new Error("SKU \u5B57\u6BB5\u7F3A\u5C11\u5B9A\u4E49\u6216\u5C42\u7EA7\u4E0D\u7B26");
        if (f.kind === "count" ? !Number.isSafeInteger(v) || Number(v) < 1 : v !== null && (f.kind === "text" ? typeof v !== "string" : !Number.isFinite(v))) {
          throw new Error("SKU \u5B57\u6BB5\u300C" + f.label + "\u300D\u7684\u503C\u65E0\u6548");
        }
      }
    };
    var checkValues = checkValues2;
    const fields = readFields(parsed.fields);
    const skuFields = readSkuFields(parsed.skuFields, fields);
    const config = parsed.config === void 0 ? void 0 : validateSetup({ fields, skuFields, config: parsed.config }).config;
    if (config && version < 5) migrateCards(config);
    const definitions = new Map(skuFields.map((f) => [f.key, f]));
    const keys = new Set(fields.map((f) => f.key));
    for (const p of rawProducts) {
      for (const sku of (_a = p.skus) != null ? _a : []) {
        checkValues2(sku, "sku");
        for (const row of (_b = sku.rows) != null ? _b : []) checkValues2(row, "row");
      }
      if (Object.keys(customValues(p)).some((k) => !keys.has(k))) throw new Error("\u81EA\u5B9A\u4E49\u5C5E\u6027\u7F3A\u5C11\u5B57\u6BB5\u5B9A\u4E49");
    }
    return { status: "valid", config, version, products: rawProducts, fields, skuFields, viewMode: normalizeViewMode(parsed.viewMode) };
  } catch (e) {
    return { status: "error", error: errorMessage(e) };
  }
}

// src/storage/repository.ts
function applySetupChanges(products, previous, next) {
  var _a, _b, _c;
  convertValues(products, previous, next, true);
  if (!((_a = next.changes) == null ? void 0 : _a.length)) return;
  const fields = new Map(allFields(next).map((f) => [f.key, f]));
  for (const { key, copyFrom, fill, rename } of next.changes) {
    const f = fields.get(key);
    if (!f) throw Error("\u64CD\u4F5C\u5F15\u7528\u672A\u77E5\u5B57\u6BB5");
    const source = copyFrom && fields.get(copyFrom);
    if (copyFrom && (!source || scope(source) !== scope(f))) throw Error("\u53EA\u80FD\u5728\u540C\u4E00\u5C42\u7EA7\u590D\u5236\u5B57\u6BB5\u503C");
    const level = scope(f);
    for (const p of products) {
      const template = templateFor(next.config, p);
      const visible2 = !f.removed && !((_b = template.hidden) == null ? void 0 : _b.includes(key));
      const records = level === "product" ? [p] : level === "sku" ? p.skus : p.skus.flatMap((s) => s.rows);
      for (const record of records) {
        const old = valueOf(record, f);
        let value2;
        if (old == null || !String(old).trim()) {
          if (!visible2) continue;
          if (source) value2 = valueOf(record, source);
          if (value2 == null || !String(value2).trim()) value2 = fill;
          if (value2 == null || !String(value2).trim()) continue;
        } else if (rename && typeof old === "string") {
          const replace = (s) => Object.prototype.hasOwnProperty.call(rename, s) ? rename[s] : s;
          value2 = f.format === "multi" ? [...new Set(old.split("\u3001").map(replace))].join("\u3001") : replace(old);
          if (value2 === old) continue;
        } else continue;
        const text = String(value2);
        const parsed = "scope" in f ? parseValue(text, f) : normalizedInput(f, text);
        const issue = rename ? "" : ruleError(valueOf({ [key]: parsed }, f), (_c = template.rules[key]) != null ? _c : {}, f);
        if (issue) throw Error([p.name, f.label, issue].join(" \xB7 "));
        Reflect.set(record, key, parsed);
      }
    }
  }
}
function cloneData(data) {
  return clone(data);
}
var Repository = class {
  constructor(initial, writer, backup2) {
    this.writer = writer;
    this.backup = backup2;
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
      if (notify)
        for (const listener of this.listeners) {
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
  updateProduct(product, expected, expectedSetup) {
    return this.enqueue(async () => {
      const current = this.snapshot;
      if (expectedSetup && JSON.stringify(setup(current)) !== JSON.stringify(expectedSetup))
        throw Error("\u5B57\u6BB5\u914D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u6838\u5BF9");
      const idx = current.products.findIndex((p) => p.id === product.id);
      if (expected && JSON.stringify(current.products[idx]) !== JSON.stringify(expected)) {
        throw new Error("\u6B64\u4EA7\u54C1\u5DF2\u53D8\u66F4\u6216\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u6838\u5BF9\u540E\u4FDD\u5B58");
      }
      const products = current.products.slice();
      const saved = clone(product);
      if (idx >= 0) products[idx] = saved;
      else products.unshift(saved);
      return this.save(normalizeCandidate({ ...current, products }));
    });
  }
  updateSelected(products, field, value2) {
    return this.applyBatch(products, { key: field, mode: "replace", value: value2 }, setup(this.snapshot));
  }
  applyBatch(products, request, config, allowDuplicate = false) {
    const expected = new Map(products.map((p) => [p.id, JSON.stringify(p)]));
    const settings = JSON.stringify(config);
    const edit = { ...request };
    return this.mutate((draft) => {
      if (!this.backup) throw Error("\u65E0\u6CD5\u5907\u4EFD\uFF0C\u5DF2\u505C\u6B62\u6279\u91CF\u4FEE\u6539");
      const current = setup(draft);
      if (JSON.stringify(current) !== settings) throw Error("\u5B57\u6BB5\u914D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u6838\u5BF9");
      const matched = draft.products.filter((p) => expected.has(p.id));
      if (!expected.size || expected.size !== products.length || matched.length !== expected.size || new Set(matched.map((p) => p.id)).size !== expected.size)
        throw Error("\u5F85\u4FEE\u6539\u4EA7\u54C1\u7F3A\u5931\u6216 ID \u91CD\u590D");
      if (matched.some((p) => expected.get(p.id) !== JSON.stringify(p)))
        throw Error("\u5F85\u4FEE\u6539\u4EA7\u54C1\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
      const plan = planBatch(current, matched, edit, draft.products);
      if (!plan.changes.length) throw Error("\u6CA1\u6709\u53EF\u4FEE\u6539\u7684\u5185\u5BB9");
      if (plan.duplicate && !allowDuplicate) throw Error("\u6709\u91CD\u590D\u503C\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
      const now = Date.now();
      for (const { record } of plan.changes) Reflect.set(record, edit.key, plan.value);
      for (const p of plan.affected) p.updatedAt = now;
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
        if (prev && (prev.scope !== field.scope || prev.kind !== field.kind))
          throw new Error("\u5DF2\u4FDD\u5B58\u5B57\u6BB5\u4E0D\u80FD\u53D8\u66F4\u7C7B\u578B\u6216\u5C42\u7EA7");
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
  saveSetup(next, expected) {
    return this.commitSetup(next, expected);
  }
  saveProductWithSetup(product, original, next, expected) {
    return this.commitSetup(next, JSON.stringify(expected), { product: clone(product), original });
  }
  commitSetup(next, expected, editing) {
    const incoming = clone(next);
    let optionsChanged = false;
    return this.mutate(
      (draft) => {
        var _a;
        const previous = setup(draft);
        if (JSON.stringify(previous) !== expected) {
          if (!editing) throw Error("\u8BBE\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u53D6\u6D88\u5E76\u91CD\u65B0\u6253\u5F00\u8BBE\u7F6E");
          const base = JSON.parse(expected);
          const layouts = previous.config.layouts;
          if (JSON.stringify({ ...previous, config: { ...previous.config, layouts: base.config.layouts } }) !== expected)
            throw Error("\u5B57\u6BB5\u914D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8349\u7A3F\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
          for (const key of Object.keys(layouts)) {
            const old = JSON.stringify(base.config.layouts[key]);
            if (old === JSON.stringify(layouts[key])) continue;
            if (old !== JSON.stringify(incoming.config.layouts[key])) throw Error("\u5217\u5E03\u5C40\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
            incoming.config.layouts[key] = layouts[key];
          }
        }
        if (!editing && this.drafts.size && incoming.config.compact !== previous.config.compact)
          throw Error("\u8BF7\u5148\u5173\u95ED\u4EA7\u54C1\u7F16\u8F91\u7A97\u53E3\u518D\u5207\u6362\u7D27\u51D1\u6A21\u5F0F");
        if (!this.backup) throw Error("\u65E0\u6CD5\u5907\u4EFD\uFF0C\u5DF2\u505C\u6B62\u4FEE\u6539\u5B57\u6BB5");
        const checked = validateSetup(incoming);
        const before = new Map(allFields(previous).map((f) => [f.key, f]));
        optionsChanged = !!((_a = checked.changes) == null ? void 0 : _a.some((x) => x.rename)) || allFields(checked).some((f) => {
          const old = before.get(f.key);
          return old && (JSON.stringify(f.options) !== JSON.stringify(old.options) || JSON.stringify(f.inactive) !== JSON.stringify(old.inactive));
        });
        if (editing) {
          const { product, original } = editing;
          const i = draft.products.findIndex((p) => p.id === product.id);
          if (JSON.stringify(draft.products[i]) !== JSON.stringify(original))
            throw Error("\u6B64\u4EA7\u54C1\u5DF2\u53D8\u66F4\u6216\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9");
          const verified = checkProductData({ ...draft, ...checked, products: [product] });
          if (verified.status === "error") throw Error(verified.error);
          applySetupChanges(
            draft.products.filter((p) => p.id !== product.id),
            previous,
            checked
          );
          if (i < 0) draft.products.unshift(product);
          else draft.products[i] = product;
        } else applySetupChanges(draft.products, previous, checked);
        for (const p of draft.products) {
          const prior = templateFor(previous.config, p);
          const id = p.templateId || prior.id;
          if (!checked.config.templates.some((t) => t.id === id)) p.templateId = "base";
        }
        draft.fields = checked.fields;
        draft.skuFields = checked.skuFields;
        draft.config = checked.config;
      },
      (data) => this.backup(data, optionsChanged ? "option" : "field")
    );
  }
  saveLayout(view, layout, compact, simple) {
    return this.enqueue(async () => {
      const next = setup(this.snapshot);
      next.config.layouts[view] = layout;
      if (simple) next.config.layouts.simple = simple;
      if (compact !== void 0) next.config.compact = compact;
      return this.save({ ...this.snapshot, config: validateSetup(next).config });
    }, view === "table");
  }
  importProducts(incoming, fields, skuFields, config) {
    return this.mutate((draft) => {
      if (!draft.products.length && !draft.config && config) draft.config = config;
      const local = readFields(draft.fields);
      if (fields) {
        const additions = fields.filter((f) => isCustom(f.key) && !local.some((l) => l.key === f.key));
        draft.fields = readFields(
          !draft.products.length && JSON.stringify(local) === JSON.stringify(PRODUCT_TEXT_FIELDS) ? fields : local.concat(additions)
        );
      }
      const attrs = readFields(draft.fields);
      const merged = readSkuFields(draft.skuFields, attrs);
      const defaults2 = !draft.products.length && JSON.stringify(merged) === JSON.stringify(SKU_FIELDS);
      for (const field of skuFields != null ? skuFields : []) {
        const prev = merged.find((f) => f.key === field.key);
        if (!prev) merged.push(field);
        else if (prev.kind !== field.kind || prev.scope !== field.scope) throw new Error("SKU \u5B57\u6BB5\u7C7B\u578B\u51B2\u7A81");
      }
      draft.skuFields = readSkuFields(defaults2 && skuFields ? skuFields : merged, attrs);
      const map = new Map(draft.products.map((p) => [p.id, p]));
      for (const p of incoming) {
        const old = map.get(p.id);
        map.set(p.id, old ? { ...customValues(old), ...p } : p);
      }
      draft.products = Array.from(map.values());
      if (draft.config) validateSetup(setup(draft));
    });
  }
};
function normalizeCandidate(result) {
  const schemaVersion = typeof result.schemaVersion === "number" ? result.schemaVersion : SCHEMA_VERSION;
  return {
    schemaVersion,
    config: result.config,
    fields: result.fields,
    skuFields: result.skuFields,
    products: Array.isArray(result.products) ? result.products : [],
    viewMode: result.viewMode || "masonry"
  };
}

// src/ui/library.ts
var import_obsidian17 = require("obsidian");

// src/ui/filter-panel.ts
var import_obsidian10 = require("obsidian");
var FilterPanel = class extends import_obsidian10.Modal {
  constructor(app, groups, filter, matched, apply, dismissed, available) {
    super(app);
    this.groups = groups;
    this.filter = filter;
    this.matched = matched;
    this.apply = apply;
    this.dismissed = dismissed;
    this.available = available;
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
    const advanced = root.createEl("details", { cls: "pl-advanced" });
    advanced.createEl("summary", { text: "\u9AD8\u7EA7\u7B5B\u9009 \xB7 \u540C\u4E00\u89C4\u683C\u548C\u6863\u4F4D" });
    this.rules = advanced.createEl("div");
    this.advanced();
    this.list = root.createEl("div", { cls: "pl-option-list" });
    const footer = root.createEl("div", { cls: "pl-panel-footer" });
    this.clear = footer.createEl("button", { text: "\u6E05\u9664\u7B5B\u9009", cls: "pl-clear" });
    this.clear.onclick = () => {
      this.filter = emptyFilter();
      this.advanced();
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
    this.advanced();
    this.renderGroups();
  }
  advanced() {
    var _a, _b;
    const root = this.rules;
    root.empty();
    const fields = this.available();
    const rows = (_b = (_a = this.filter).conditions) != null ? _b : _a.conditions = [];
    rows.forEach((c, i) => {
      const line3 = root.createEl("div", { cls: "pl-flex" });
      const field = line3.createEl("select", { attr: { "aria-label": "\u6761\u4EF6\u5B57\u6BB5" } });
      for (const f of fields)
        field.add(
          new Option(("scope" in f ? f.scope === "sku" ? "\u89C4\u683C \xB7 " : "\u4EF7\u683C\u6863 \xB7 " : "\u4EA7\u54C1 \xB7 ") + f.label, f.key)
        );
      field.value = c.key;
      const numeric2 = fields.some((f) => f.key === c.key && "kind" in f && f.kind !== "text");
      const op = line3.createEl("select", { attr: { "aria-label": "\u6BD4\u8F83\u65B9\u5F0F" } });
      for (const s of [
        ...numeric2 ? ["\u7B49\u4E8E", "\u5927\u4E8E", "\u5C0F\u4E8E", "\u533A\u95F4"] : ["\u5305\u542B", "\u4E0D\u5305\u542B", "\u7B49\u4E8E"],
        "\u5DF2\u586B\u5199",
        "\u672A\u586B\u5199"
      ])
        op.add(new Option(s, s));
      if (!c.op) c.op = op.value;
      op.value = c.op;
      const redraw = () => {
        this.advanced();
        this.sync(true);
      };
      field.onchange = () => {
        Object.assign(c, { key: field.value, value: "", end: "", op: "" });
        redraw();
      };
      op.onchange = () => {
        c.op = op.value;
        c.end = "";
        if (c.op.endsWith("\u586B\u5199")) c.value = "";
        redraw();
      };
      for (const k of ["value", "end"]) {
        if (c.op.endsWith("\u586B\u5199") || k === "end" && c.op !== "\u533A\u95F4") continue;
        const input2 = line3.createEl("input", {
          type: numeric2 ? "number" : "text",
          attr: { placeholder: k === "end" ? "\u4E0A\u9650" : "\u6761\u4EF6\u503C" }
        });
        input2.value = c[k];
        input2.oninput = () => {
          c[k] = input2.value;
          this.sync(true);
        };
      }
      line3.createEl("button", { text: "\xD7", attr: { "aria-label": "\u79FB\u9664\u6761\u4EF6" } }).onclick = () => {
        rows.splice(i, 1);
        redraw();
      };
    });
    if (fields.length)
      root.createEl("button", { text: "\uFF0B \u6DFB\u52A0\u6761\u4EF6" }).onclick = () => {
        rows.push({ key: fields[0].key, op: "", value: "", end: "" });
        this.advanced();
        this.sync(true);
      };
  }
  renderGroups(changed = false) {
    this.list.empty();
    this.options = [];
    const query = compareKey(this.search.value);
    for (const group2 of this.groups) {
      const values = group2.options.filter(
        (v) => compareKey(v).includes(query) || compareKey(group2.label).includes(query)
      );
      if (!values.length) continue;
      const section = this.list.createEl("section", { attr: { "aria-label": group2.label } });
      section.createEl("h4", { text: group2.label });
      for (const value2 of values) {
        const button2 = section.createEl("button", { cls: "pl-option", text: value2 });
        button2.onclick = () => {
          this.filter[group2.key] = this.filter[group2.key] === value2 ? "" : value2;
          this.sync(true);
        };
        this.options.push({ group: group2, value: value2, button: button2 });
      }
    }
    if (!this.options.length) this.list.createEl("p", { text: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9009\u9879" : "\u6682\u65E0\u53EF\u7B5B\u9009\u7684\u5C5E\u6027\u503C" });
    this.sync(changed);
  }
  sync(changed) {
    this.incomplete.setAttribute("aria-pressed", String(!!this.filter.incomplete));
    for (const { group: group2, value: value2, button: button2 } of this.options) {
      button2.setAttribute("aria-pressed", String(this.filter[group2.key] === value2));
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

// src/domain/review.ts
function review(products, setup2) {
  var _a, _b;
  const issues = [];
  const fields = allFields(setup2);
  const byTemplate = new Map(
    setup2.config.templates.map((t) => [
      t,
      selected(fields, t).filter((f) => t.rules[f.key] || "format" in f && f.format)
    ])
  );
  const duplicates = /* @__PURE__ */ new Map();
  for (const f of fields) {
    if (f.removed || !setup2.config.templates.some((t) => {
      var _a2;
      return (_a2 = t.rules[f.key]) == null ? void 0 : _a2.duplicate;
    })) continue;
    const counts = /* @__PURE__ */ new Map();
    for (const p of products) {
      const records = !("scope" in f) ? [p] : f.scope === "sku" ? p.skus : p.skus.flatMap((s) => s.rows);
      for (const record of records) {
        const v = valueOf(record, f);
        if (v != null && String(v).trim()) counts.set(v, ((_a = counts.get(v)) != null ? _a : 0) + 1);
      }
    }
    duplicates.set(f.key, counts);
  }
  for (const product of products) {
    const t = templateFor(setup2.config, product);
    for (const f of byTemplate.get(t)) {
      let check3 = function(record, prefix = "", skuId, index) {
        var _a2, _b2;
        const v = valueOf(record, f);
        const reason = ruleError(v, rule, f) || (rule.duplicate && ((_b2 = (_a2 = duplicates.get(f.key)) == null ? void 0 : _a2.get(v)) != null ? _b2 : 0) > 1 ? "\u503C\u91CD\u590D" : "");
        if (reason) issues.push({ product, skuId, index, key: f.key, label: prefix + f.label, reason });
      };
      var check2 = check3;
      const rule = (_b = t.rules[f.key]) != null ? _b : {};
      if (!("scope" in f)) check3(product);
      else
        product.skus.forEach((sku, i) => {
          const label = (sku.spec || "\u89C4\u683C " + (i + 1)) + " \xB7 ";
          if (f.scope === "sku") check3(sku, label, sku.id);
          else sku.rows.forEach((r, j) => check3(r, label + r.qty + " \u4EF6 \xB7 \u7B2C " + (j + 1) + " \u6863 \xB7 ", sku.id, j));
        });
    }
  }
  return issues;
}

// src/ui/grid-edit.ts
function target(line3, f) {
  return !f || !("scope" in f) ? line3.product : f.scope === "sku" ? line3.sku : line3.row;
}
function createGridEditor(table, repo, s, status, turnPage) {
  const doc = table.ownerDocument;
  const cells = /* @__PURE__ */ new WeakMap();
  let active;
  let edit;
  let disposed = false;
  let pending;
  let column;
  function report(message, state = "") {
    status.dataset.state = state;
    status.setText(message);
  }
  const visible2 = (el) => (el == null ? void 0 : el.isConnected) && !el.closest("[hidden]");
  function select2(cell2, focus = true) {
    if (!visible2(cell2)) return;
    if (active !== cell2) {
      if (active) {
        active.tabIndex = -1;
        active.classList.remove("pl-grid-active");
      }
      column == null ? void 0 : column.classList.remove("pl-current-col");
      column = table.rows[0].cells[cell2.closest("td").cellIndex];
      column == null ? void 0 : column.classList.add("pl-current-col");
      active = cell2;
      cell2.tabIndex = 0;
      cell2.classList.add("pl-grid-active");
    }
    if (focus) {
      cell2.focus({ preventScroll: true });
      cell2.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  function move(cell2, key, shift) {
    var _a, _b;
    const td = cell2.closest("td"), row = td.parentElement;
    const horizontal = key === "ArrowLeft" || key === "ArrowRight" || key === "Tab";
    const delta = key === "ArrowLeft" || key === "ArrowUp" || shift && (key === "Tab" || key === "Enter") ? -1 : 1;
    const list = Array.from(row.querySelectorAll(".pl-editable"));
    if (key === "Home" || key === "End") return list[key === "Home" ? 0 : list.length - 1];
    if (horizontal) {
      const next = list[list.indexOf(cell2) + delta];
      if (next || key !== "Tab") return next;
    }
    const index = td.cellIndex;
    const rows = table.rows;
    for (let i = row.rowIndex + delta; i > 0 && i < rows.length; i += delta) {
      const candidate = rows[i];
      if (candidate.hidden) continue;
      if (key === "Tab") {
        const items = candidate.querySelectorAll(".pl-editable");
        return items[delta === 1 ? 0 : items.length - 1];
      }
      const next = candidate.cells[index];
      const item = (next == null ? void 0 : next.matches(".pl-editable")) ? next : next == null ? void 0 : next.querySelector(".pl-editable");
      if (item) return item;
    }
    if (!turnPage(delta)) return;
    const rowList = Array.from(table.tBodies[0].rows);
    if (delta < 0) rowList.reverse();
    for (const row2 of rowList) {
      const items = row2.querySelectorAll(".pl-editable");
      if (key === "Tab") return items[delta === 1 ? 0 : items.length - 1];
      const same = Array.from(items).find((el) => el.closest("td").cellIndex === index);
      if (same) return same;
    }
    return (_b = (_a = rowList[0]) == null ? void 0 : _a.querySelector(".pl-editable")) != null ? _b : void 0;
  }
  function open(cell2, seed, clear = false) {
    var _a, _b, _c, _d, _e;
    if (edit || disposed) return;
    select2(cell2);
    const { line: line3, f } = cells.get(cell2);
    const { product: p, sku, row } = line3;
    const key = (_a = f == null ? void 0 : f.key) != null ? _a : "name", record = target(line3, f);
    const initial = String((_b = f ? valueOf(record, f) : p.name) != null ? _b : "");
    const level = f ? scope(f) : "product";
    const wide = (f == null ? void 0 : f.wide) || (f == null ? void 0 : f.format) === "images";
    const label = (_c = f == null ? void 0 : f.label) != null ? _c : "\u4EA7\u54C1\u540D\u79F0";
    const count = (spec) => Math.max(1, spec.rows.length);
    const description = level === "product" ? "\u6574\u4E2A\u4EA7\u54C1 \xB7 " + (p.skus.reduce((n, x) => n + count(x), 0) || 1) + " \u884C" : level === "sku" ? (sku.spec || "\u8BE5\u89C4\u683C") + " \xB7 " + count(sku) + " \u884C" : (sku.spec || "\u5F53\u524D\u89C4\u683C") + " \xB7 " + (row == null ? void 0 : row.qty) + " \u4EF6 \xB7 \u7B2C " + (sku.rows.indexOf(row) + 1) + " \u6863";
    const hint = label + " \xB7 " + description;
    const related = [];
    if (level === "product" || level === "sku") {
      const index = cell2.closest("td").cellIndex;
      for (const tr of table.tBodies[0].rows) {
        const td = tr.cells[index];
        const peer = (_d = cells.get(td)) != null ? _d : td.firstElementChild && cells.get(td.firstElementChild);
        if (peer && target(peer.line, f) === record) {
          td.classList.add("pl-related");
          related.push(td);
        }
      }
    }
    const dlg = wide ? doc.createElement("dialog") : void 0;
    const host = dlg != null ? dlg : doc.createElement("div");
    host.className = wide ? "pl-cell-edit" : "pl-grid-inline";
    host.setAttribute("aria-label", "\u4FEE\u6539" + label);
    const input2 = wide ? doc.createElement("textarea") : key === "status" ? doc.createElement("select") : doc.createElement("input");
    input2.className = "pl-grid-input";
    input2.setAttribute("aria-label", label);
    if (key === "status") {
      for (const value2 of /* @__PURE__ */ new Set([
        initial,
        "\u5728\u552E",
        "\u4E0B\u67B6",
        ...collectFilterOptions(repo.data.products, "status")
      ])) {
        const opt = doc.createElement("option");
        opt.textContent = opt.value = value2;
        input2.append(opt);
      }
    }
    if (key === "brand" || key === "category") {
      const list = doc.createElement("datalist");
      list.id = "pl-grid-options-" + key;
      for (const value2 of collectFilterOptions(repo.data.products, key)) {
        const option = doc.createElement("option");
        option.value = value2;
        list.append(option);
      }
      input2.setAttribute("list", list.id);
      host.append(list);
    }
    if (f && "kind" in f && f.kind !== "text") input2.inputMode = f.kind === "count" ? "numeric" : "decimal";
    host.append(input2);
    input2.value = clear ? "" : seed != null ? seed : initial;
    if (f) attributeInput(host, input2, f, true);
    if ((f == null ? void 0 : f.format) === "multi") {
      const tags = host.querySelector(".pl-choices");
      if (tags) {
        const done = tags.createEl("button", { text: "\u5B8C\u6210", cls: "mod-cta" });
        done.onclick = () => commit();
      }
    }
    if (key === "status" && seed && !input2.value && !clear) input2.value = initial;
    report(hint);
    if (dlg) dlg.createEl("small", { text: hint });
    const error = host.createEl("div", { cls: "pl-grid-error", attr: { role: "alert" } });
    const release = repo.beginEdit();
    let busy = false;
    function position() {
      const rect = cell2.getBoundingClientRect();
      const width = doc.documentElement.clientWidth, height = doc.documentElement.clientHeight;
      if (!visible2(cell2)) return;
      if (!dlg) {
        error.style.left = rect.left + 185 < width ? "0" : "auto";
        error.style.right = rect.left + 185 < width ? "auto" : "0";
        error.style.top = rect.bottom + 70 < height ? "100%" : "auto";
        error.style.bottom = rect.bottom + 70 < height ? "auto" : "100%";
        host.style.width = Math.min(width - 12, Math.max(rect.width, 76)) + "px";
        input2.style.height = Math.max(rect.height, 32) + "px";
      }
      host.style.left = Math.max(4, Math.min(rect.left, width - host.offsetWidth - 6)) + "px";
      host.style.top = Math.max(4, Math.min(rect.top, height - host.offsetHeight - 6)) + "px";
    }
    function close() {
      var _a2;
      if ((edit == null ? void 0 : edit.cell) !== cell2) return;
      edit = void 0;
      release();
      for (const td of related) td.classList.remove("pl-related");
      doc.removeEventListener("scroll", position, true);
      (_a2 = doc.defaultView) == null ? void 0 : _a2.removeEventListener("resize", position);
      dlg == null ? void 0 : dlg.close();
      host.remove();
      cell2.classList.remove("pl-grid-editing");
    }
    function reset() {
      if (busy) return;
      close();
      report("\u5DF2\u53D6\u6D88");
      select2(cell2);
    }
    function commit(key2, shift = false, blur = false) {
      if (!busy) pending = save(key2, shift, blur);
    }
    async function save(navigation, shift = false, blur = false) {
      var _a2;
      if (busy || (edit == null ? void 0 : edit.cell) !== cell2) return;
      busy = true;
      try {
        if (input2.value !== initial) {
          const draft = clone(p);
          const spec = sku && draft.skus.find((x) => x.id === sku.id);
          const tier = row && (spec == null ? void 0 : spec.rows.find((x) => x.id === row.id));
          const dest = target({ product: draft, sku: spec, row: tier }, f);
          if (!dest) throw Error("\u539F\u8BB0\u5F55\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
          const v = f && "scope" in f ? parseValue(input2.value, f) : f ? normalizedInput(f, input2.value.trim()) : input2.value.trim();
          if ((key === "name" || key === "status") && !String(v != null ? v : "").trim()) throw Error(label + "\u4E0D\u80FD\u4E3A\u7A7A");
          Reflect.set(dest, key, v);
          const t = templateFor(s.config, draft);
          if (key === "category" && t.id !== templateFor(s.config, p).id)
            throw Error("\u54C1\u7C7B\u53D8\u66F4\u4F1A\u5207\u6362\u4EA7\u54C1\u6A21\u677F\uFF0C\u8BF7\u901A\u8FC7\u672C\u884C\u300C\u7F16\u8F91\u300D\u6838\u5BF9\u540E\u4FDD\u5B58");
          const rule = (_a2 = t.rules[key]) != null ? _a2 : {};
          const result = f ? valueOf(dest, f) : v;
          const problem = ruleError(result, rule, f);
          if (problem) throw Error(label + " " + problem);
          if (rule.duplicate && result != null && result !== "" && repo.data.products.some((x) => {
            const records = level === "product" ? [x] : level === "sku" ? x.skus : x.skus.flatMap((y) => y.rows);
            return records.some((o) => o !== record && Reflect.get(o, key) === v);
          }) && !confirm(label + " \u6709\u91CD\u590D\u503C\uFF0C\u7EE7\u7EED\u4FDD\u5B58\uFF1F"))
            throw Error("\u6709\u91CD\u590D\u503C\uFF0C\u8BF7\u6838\u5BF9");
          report("\u6B63\u5728\u4FDD\u5B58\u2026", "saving");
          if ("readOnly" in input2) input2.readOnly = true;
          else input2.disabled = true;
          if (!await repo.updateProduct(draft, p, s)) throw repo.lastError;
          if (disposed) return;
          report(label + (v == null || v === "" ? "\u5DF2\u6E05\u7A7A" : "\u5DF2\u4FDD\u5B58"), "saved");
        } else report("\u672A\u4FEE\u6539");
        close();
        if (!blur && active === cell2 && visible2(cell2)) {
          const next = navigation ? move(cell2, navigation, shift) : void 0;
          select2(next != null ? next : cell2);
        } else if (!visible2(cell2)) report("\u5F53\u524D\u8BB0\u5F55\u5DF2\u79FB\u51FA\u7ED3\u679C");
      } catch (e) {
        if (disposed) return;
        busy = false;
        input2.disabled = false;
        if ("readOnly" in input2) input2.readOnly = false;
        input2.setAttribute("aria-invalid", "true");
        const message = e instanceof Error ? e.message : String(e);
        error.setText(message);
        report(message, "error");
        position();
        requestAnimationFrame(() => {
          if ((edit == null ? void 0 : edit.cell) === cell2) input2.focus();
        });
      }
    }
    edit = { cell: cell2, close, position };
    cell2.classList.add("pl-grid-editing");
    if (dlg) {
      const tools = dlg.createEl("div", { cls: "pl-flex" });
      tools.createEl("button", { text: "\u6E05\u7A7A", cls: "pl-cell-clear" }).onclick = () => {
        input2.value = "";
        input2.focus();
      };
      tools.createEl("button", { text: "\u53D6\u6D88" }).onclick = reset;
      tools.createEl("button", { text: "\u4FDD\u5B58", cls: "mod-cta" }).onclick = () => void commit();
      dlg.oncancel = (e) => {
        e.preventDefault();
        reset();
      };
    } else input2.onblur = () => void commit(void 0, false, true);
    input2.oninput = () => {
      if (!error.textContent) return;
      input2.removeAttribute("aria-invalid");
      error.setText("");
      report(hint);
    };
    input2.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing || busy) return;
      if (e.key === "Escape") {
        e.preventDefault();
        reset();
      } else if (e.key === "Enter" && (!wide || e.ctrlKey || e.metaKey) || e.key === "Tab" && !wide) {
        e.preventDefault();
        void commit(e.key, e.shiftKey);
      }
    };
    doc.body.append(host);
    dlg == null ? void 0 : dlg.showModal();
    position();
    doc.addEventListener("scroll", position, true);
    (_e = doc.defaultView) == null ? void 0 : _e.addEventListener("resize", position);
    input2.focus({ preventScroll: true });
    if (seed === void 0 && "select" in input2) input2.select();
    if (clear) void commit();
  }
  const get = (e) => e.target.closest(".pl-editable");
  table.addEventListener("focusin", (e) => {
    const cell2 = get(e);
    if (cell2) select2(cell2, false);
  });
  table.onclick = (e) => {
    const cell2 = get(e);
    if (cell2) {
      if (e.detail >= 2 || "pointerType" in e && e.pointerType === "touch") open(cell2);
      else select2(cell2);
    }
  };
  table.ondblclick = (e) => {
    const cell2 = get(e);
    if (cell2) open(cell2);
  };
  table.onkeydown = (e) => {
    const cell2 = get(e);
    if (!cell2 || e.isComposing || e.altKey) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key !== "Home" && e.key !== "End") return;
      const items = table.querySelectorAll("tbody tr:not([hidden]) .pl-editable");
      if (items.length) select2(items[e.key === "Home" ? 0 : items.length - 1]);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (["Enter", "F2", "Process"].includes(e.key)) open(cell2);
    else if (e.key === "Delete" || e.key === "Backspace") open(cell2, "", true);
    else if (e.key.length === 1) open(cell2, e.key);
    else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"].includes(e.key)) {
      const next = move(cell2, e.key, e.shiftKey);
      if (next) select2(next);
      else if (e.key === "Tab") return;
    } else return;
    if (e.key !== "Process") e.preventDefault();
    e.stopPropagation();
  };
  table.oncopy = (e) => {
    var _a;
    const cell2 = get(e);
    if (!cell2 || !e.clipboardData || !((_a = doc.getSelection()) == null ? void 0 : _a.isCollapsed)) return;
    const { line: line3, f } = cells.get(cell2);
    const value2 = f ? valueOf(target(line3, f), f) : line3.product.name;
    e.clipboardData.setData("text/plain", String(value2 != null ? value2 : ""));
    e.preventDefault();
  };
  table.onpaste = (e) => {
    var _a;
    const cell2 = get(e), text = (_a = e.clipboardData) == null ? void 0 : _a.getData("text/plain");
    if (!cell2 || text === void 0) return;
    e.preventDefault();
    if (/[\t\r\n]/.test(text)) {
      report("\u4EC5\u652F\u6301\u5355\u683C\u7C98\u8D34");
      return;
    }
    open(cell2, text);
  };
  return {
    bind(cell2, line3, f) {
      var _a;
      cells.set(cell2, { line: line3, f });
      cell2.tabIndex = -1;
      cell2.classList.add("pl-editable");
      cell2.title = "\u53CC\u51FB\u4FEE\u6539" + ((_a = f == null ? void 0 : f.label) != null ? _a : "\u4EA7\u54C1\u540D\u79F0");
    },
    sync() {
      if (!visible2(active)) {
        const first = table.querySelector("tbody tr:not([hidden]) .pl-editable");
        if (first) select2(first, false);
      }
      edit == null ? void 0 : edit.position();
    },
    get editing() {
      return !!edit;
    },
    async ready() {
      await pending;
      return !disposed && !edit;
    },
    dispose() {
      disposed = true;
      edit == null ? void 0 : edit.close();
    }
  };
}

// src/ui/columns.ts
function bindColumns(table, keys, layout, save) {
  const head = table.rows[0];
  const tier = table.classList.contains("pl-tiers");
  const start = tier ? 0 : 1;
  let from = -1;
  function arrange() {
    var _a, _b;
    const rows = Array.from(table.rows);
    const end = Math.min(keys.length, start + ((_a = layout.freeze) != null ? _a : 1));
    for (const [i, key] of keys.entries()) {
      const width = (_b = layout.widths) == null ? void 0 : _b[key];
      const sticky = i >= start && i < end;
      for (const row of rows) {
        const cell2 = row.cells[i];
        if (!cell2) continue;
        if (width) {
          cell2.style.width = cell2.style.minWidth = cell2.style.maxWidth = width + "px";
          cell2.style.overflow = "hidden";
        }
        if (i >= start && key) {
          cell2.style.position = sticky || row === head ? "sticky" : "static";
          cell2.style.left = sticky ? "var(--pl-left-" + i + ")" : "";
          cell2.style.zIndex = sticky ? row === head ? "3" : "1" : "";
        }
        if (tier && i === keys.length - 1 && layout.right === false)
          cell2.style.position = row === head ? "sticky" : "static";
      }
    }
    offsets();
  }
  function offsets() {
    var _a;
    const widths = Array.from(head.cells).slice(start, start + ((_a = layout.freeze) != null ? _a : 1)).map((c) => c.offsetWidth);
    let left = 0;
    widths.forEach((w, i) => {
      table.style.setProperty("--pl-left-" + (i + start), left + "px");
      left += w;
    });
    if (!tier && table.parentElement) table.parentElement.style.scrollPaddingLeft = "min(" + left + "px, 65%)";
  }
  keys.forEach((key, i) => {
    if (!key) return;
    const th = head.cells[i];
    th.draggable = key !== "name" && key !== "qty";
    th.ondragstart = (e) => {
      var _a;
      from = i;
      (_a = e.dataTransfer) == null ? void 0 : _a.setData("text/plain", key);
    };
    th.ondragend = () => from = -1;
    th.ondragover = (e) => {
      if (from >= 0 && th.draggable) e.preventDefault();
    };
    th.ondrop = (e) => {
      var _a;
      e.preventDefault();
      if (from < 0 || !th.draggable || from === i) return;
      const order = keys.slice();
      order.splice(i, 0, order.splice(from, 1)[0]);
      layout.order = order.filter((k) => k && k !== "name").concat(((_a = layout.order) != null ? _a : []).filter((k) => !keys.includes(k)));
      from = -1;
      save();
    };
    const grip = th.createEl("span", { cls: "pl-grip", attr: { title: "\u62D6\u52A8\u8C03\u6574\u5217\u5BBD\uFF0C\u53CC\u51FB\u9002\u5E94\u5185\u5BB9" } });
    const resize = (w) => {
      var _a;
      ((_a = layout.widths) != null ? _a : layout.widths = {})[key] = Math.round(Math.max(76, Math.min(1200, w)));
      const width = layout.widths[key] + "px";
      for (const row of Array.from(table.rows)) {
        const cell2 = row.cells[i];
        if (!cell2) continue;
        cell2.style.width = cell2.style.minWidth = cell2.style.maxWidth = width;
        cell2.style.overflow = "hidden";
      }
      offsets();
    };
    grip.ondblclick = () => {
      const widths = Array.from(table.rows, (r) => {
        const cell2 = r.cells[i];
        const inp = cell2.querySelector("input");
        return ((inp == null ? void 0 : inp.value) || cell2.textContent || "").length * 15 + 42;
      });
      resize(widths.reduce((max, w) => Math.max(max, w), 76));
      save();
    };
    grip.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const draggable = th.draggable;
      th.draggable = false;
      grip.setPointerCapture(e.pointerId);
      const x = e.clientX, w = th.offsetWidth;
      let moved = false;
      grip.onpointermove = (ev) => {
        if (Math.abs(ev.clientX - x) > 2) {
          moved = true;
          resize(w + ev.clientX - x);
        }
      };
      grip.onlostpointercapture = () => {
        th.draggable = draggable;
        grip.onpointermove = null;
        if (moved) save();
      };
    };
  });
  arrange();
  return Object.assign(arrange, { offsets });
}

// src/ui/table.ts
var import_obsidian11 = require("obsidian");
function sheetLayout(fields, skuFields = SKU_FIELDS) {
  const status = fields.filter((f) => f.key === "status");
  const tail = [
    ...fields.filter((f) => f.key === "brand"),
    ...fields.filter((f) => f.key === "category"),
    ...fields.filter((f) => isCustom(f.key))
  ];
  const priority = [
    "spec",
    "code",
    "qty",
    "supplyPrice",
    "tmallPrice",
    "AC",
    "AF",
    "profitRate",
    "AG",
    "afterRate"
  ];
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
function copyText(lines, columns = sheetLayout(PRODUCT_TEXT_FIELDS).columns) {
  const values = lines.map(
    (line3) => line3.cells.map((v) => {
      const text = String(v != null ? v : "").replace(/[\r\n\t]+/g, " ");
      return typeof v === "string" && /^\s*[=+@-]/.test(text) ? "'" + text : text;
    })
  );
  return [columns, ...values].map((row) => row.join("	")).join("\r\n");
}
function renderTable(root, products, app, repo, actions) {
  var _a, _b, _c, _d, _e, _f, _g;
  const fields = activeFields(repo.data.fields);
  const s = setup(repo.data), layout = clone((_a = s.config.layouts.table) != null ? _a : {});
  const base = sheetLayout(fields, s.skuFields);
  const initial = [...base.status, ...base.details, ...base.tail];
  if (layout.hidden) initial.push(...fields.filter((f) => !initial.includes(f)));
  const visibleFields2 = ordered(initial, layout);
  const columns = [
    "\u4EA7\u54C1",
    ...visibleFields2.map(
      (f) => (visibleFields2.some((g) => g !== f && g.label === f.label) ? { sku: "SKU", row: "\u4EF7\u683C\u6863", product: "\u4EA7\u54C1" }[scope(f)] + " \xB7 " : "") + f.label + ("kind" in f && unit(f) ? " (" + unit(f) + ")" : "")
    ),
    "\u9884\u8B66",
    "\u8D44\u6599\u5F85\u6838\u5BF9"
  ];
  const editable = batchFields(s);
  const bar = root.createEl("div", { cls: "pl-sheet-tools" });
  const count = bar.createEl("span");
  const status = bar.createEl("span", {
    cls: "pl-edit-status",
    text: "\u53CC\u51FB\u7F16\u8F91 \xB7 Enter \u4FDD\u5B58 \xB7 Esc \u53D6\u6D88",
    attr: { role: "status" }
  });
  const copy = bar.createEl("button", { cls: "pl-btn" });
  const batch = bar.createEl("button", { cls: "pl-btn", text: "\u6279\u91CF\u4FEE\u6539" });
  const addField = bar.createEl("button", {
    text: "\uFF0B \u5B57\u6BB5",
    cls: "pl-btn",
    attr: { "aria-label": "\u6DFB\u52A0\u6216\u7BA1\u7406\u8868\u683C\u5B57\u6BB5" }
  });
  const pager = bar.createEl("div", { cls: "pl-sheet-page pl-flex" });
  const prev = pager.createEl("button", { text: "\u4E0A\u4E00\u9875", cls: "pl-btn" });
  const pageText = pager.createEl("span", { attr: { "aria-live": "polite" } });
  const next = pager.createEl("button", { text: "\u4E0B\u4E00\u9875", cls: "pl-btn" });
  const wrap = root.createEl("div", {
    cls: "pl-sheet-scroll",
    attr: { tabindex: "0", "aria-label": "\u4EA7\u54C1\u4E0E\u4EF7\u683C\u6863" }
  });
  const table = wrap.createEl("table", { cls: "pl-sheet" });
  table.dataset.density = (_b = layout.density) != null ? _b : "normal";
  const header = table.createEl("thead").createEl("tr");
  const master = header.createEl("th").createEl("input", { type: "checkbox", attr: { "aria-label": "\u5168\u9009\u5F53\u524D\u7ED3\u679C\u4E2D\u7684\u4EA7\u54C1" } });
  const body = table.createEl("tbody");
  const editor = createGridEditor(table, repo, s, status, turnPage);
  const keys = ["name", ...visibleFields2.map((f) => f.key), "warning", "missing"];
  const selected2 = /* @__PURE__ */ new Set();
  let visible2 = /* @__PURE__ */ new Set(), matches = [];
  let page = (_d = (_c = actions.position) == null ? void 0 : _c.page) != null ? _d : 0, sorted = keys.indexOf((_f = (_e = actions.sort) == null ? void 0 : _e.key) != null ? _f : ""), direction = ((_g = actions.sort) == null ? void 0 : _g.desc) ? -1 : 1;
  const pageSize = 200;
  const cache = /* @__PURE__ */ new WeakMap();
  function productRows(p) {
    const cached = cache.get(p);
    if (cached) return cached;
    const template = templateFor(s.config, p);
    const missing = missingFields(p, fields, s.skuFields).join("\u3001");
    const rows = [];
    for (const sku of p.skus.length ? p.skus : [void 0]) {
      for (const row of (sku == null ? void 0 : sku.rows.length) ? sku.rows : [void 0]) {
        const values = visibleFields2.map((f) => {
          var _a2, _b2;
          const record = "scope" in f ? f.scope === "sku" ? sku : row : p;
          return record && !((_a2 = template.hidden) == null ? void 0 : _a2.includes(f.key)) ? (_b2 = valueOf(record, f)) != null ? _b2 : null : null;
        });
        rows.push({
          product: p,
          sku,
          row,
          template,
          key: JSON.stringify([p.id, sku == null ? void 0 : sku.id, row == null ? void 0 : row.id]),
          cells: [p.name, ...values, row ? priceWarning(row, s.skuFields) : "", missing]
        });
      }
    }
    cache.set(p, rows);
    return rows;
  }
  let lines = [], result = [];
  const mounted = /* @__PURE__ */ new Map();
  function sync() {
    master.checked = !!visible2.size && selected2.size === visible2.size;
    master.indeterminate = !!selected2.size && !master.checked;
    batch.disabled = !selected2.size || !editable.length;
    count.setText(result.length + " \u884C" + (selected2.size ? " \xB7 \u5DF2\u9009 " + selected2.size + " \u4EF6\u4EA7\u54C1" : ""));
    copy.setText(selected2.size ? "\u590D\u5236\u6240\u9009" : "\u590D\u5236\u8868\u683C");
    for (const { line: line3, check: check2 } of mounted.values()) check2.checked = selected2.has(line3.product.id);
  }
  function select2(p, on) {
    var _a2, _b2;
    const id = p.id;
    if ((_a2 = actions.selection) == null ? void 0 : _a2.call(actions)) (_b2 = actions.pick) == null ? void 0 : _b2.call(actions, p, on);
    if (on) selected2.add(id);
    else selected2.delete(id);
  }
  master.onchange = () => {
    for (const p of matches) select2(p, master.checked);
    sync();
  };
  copy.onclick = async () => {
    if (editor.editing && !await editor.ready()) return;
    const rows = selected2.size ? result.filter((l) => selected2.has(l.product.id)) : result;
    try {
      await navigator.clipboard.writeText(copyText(rows, columns));
      new import_obsidian11.Notice("\u5DF2\u590D\u5236 " + rows.length + " \u884C\uFF0C\u53EF\u7C98\u8D34\u5230 Excel");
    } catch (e) {
      new import_obsidian11.Notice("\u526A\u8D34\u677F\u4E0D\u53EF\u7528\uFF0C\u8BF7\u6539\u7528\u5BFC\u51FA\u8868\u683C");
    }
  };
  batch.onclick = async () => {
    if (editor.editing && !await editor.ready()) return;
    editSelected(
      app,
      repo,
      matches.filter((p) => selected2.has(p.id)),
      editable,
      s
    );
  };
  function updateCell(td, i, value2) {
    var _a2, _b2;
    if (i === 0) {
      const [name, detail, edit] = Array.from(td.children);
      name.textContent = String(value2 || "\u672A\u547D\u540D\u4EA7\u54C1");
      detail.setAttribute("aria-label", "\u67E5\u770B " + value2);
      edit.setAttribute("aria-label", "\u7F16\u8F91 " + value2);
    } else {
      const field = visibleFields2[i - 1];
      td.setText(((field == null ? void 0 : field.format) ? formatted(field, value2) : String(value2 != null ? value2 : "")) || "\u2014");
      if (((_a2 = field == null ? void 0 : field.conditions) == null ? void 0 : _a2.length) || (field == null ? void 0 : field.optionColors)) td.style.color = (_b2 = fieldColor(field, value2)) != null ? _b2 : "";
      td.title = [
        td.classList.contains("pl-editable") ? "\u53CC\u51FB\u4FEE\u6539" + columns[i] : "",
        typeof value2 === "string" ? value2 : ""
      ].filter(Boolean).join(" \xB7 ");
      td.classList.toggle("pl-number", typeof value2 === "number");
      td.classList.toggle("pl-alert", keys[i] === "warning" && !!value2);
    }
  }
  function mount(data) {
    const line3 = { ...data };
    const tr = body.createEl("tr");
    tr.dataset.rowKey = line3.key;
    const check2 = tr.createEl("td").createEl("input", { type: "checkbox", attr: { "aria-label": "\u9009\u62E9\u4EA7\u54C1 " + line3.product.name } });
    check2.onchange = () => {
      select2(line3.product, check2.checked);
      sync();
    };
    line3.cells.forEach((value2, i) => {
      var _a2, _b2, _c2;
      const td = tr.createEl("td");
      td.dataset.field = keys[i];
      if (i === 0) {
        const name = td.createEl("button");
        editor.bind(name, line3);
        td.createEl("button", { text: "\u8BE6\u60C5" }).onclick = () => actions.detail(line3.product);
        td.createEl("button", { text: "\u7F16\u8F91" }).onclick = () => actions.edit(line3.product);
      } else {
        const f = visibleFields2[i - 1];
        if (f && !((_a2 = line3.template.hidden) == null ? void 0 : _a2.includes(f.key)) && (!("scope" in f) || (f.scope === "sku" ? line3.sku : line3.row)))
          editor.bind(td, line3, f);
      }
      if ((_c2 = (_b2 = s.config.pricing) == null ? void 0 : _b2.styles) == null ? void 0 : _c2[keys[i]]) tint(td, s.config.pricing, keys[i]);
      updateCell(td, i, value2);
    });
    mounted.set(line3.key, { line: line3, tr, check: check2 });
    return tr;
  }
  function paint(turning = false) {
    const pages = Math.ceil(result.length / pageSize);
    page = Math.max(0, Math.min(page, pages - 1));
    pager.hidden = pages <= 1;
    prev.disabled = !page;
    next.disabled = page + 1 >= pages;
    pageText.setText(page + 1 + " / " + pages);
    const slice = lines.length <= pageSize ? lines : result.slice(page * pageSize, (page + 1) * pageSize);
    if (turning) {
      slice.forEach((data, i) => {
        const tr = body.rows[i];
        if (!tr) return;
        const item = mounted.get(tr.dataset.rowKey);
        const old = item.line;
        if (old.template !== data.template || !!old.sku !== !!data.sku || !!old.row !== !!data.row) return;
        mounted.delete(old.key);
        tr.dataset.rowKey = data.key;
        mounted.set(data.key, item);
      });
    }
    const keep = new Set(slice.map((l) => l.key));
    let arrange = false;
    for (const [k, item] of mounted)
      if (!keep.has(k)) {
        item.tr.remove();
        mounted.delete(k);
      }
    slice.forEach((data, i) => {
      var _a2;
      const item = mounted.get(data.key);
      let tr;
      if (!item || item.line.template !== data.template) {
        item == null ? void 0 : item.tr.remove();
        tr = mount(data);
        arrange = true;
      } else {
        tr = item.tr;
        if (item.line.product !== data.product || item.line.key !== data.key) {
          const old = item.line.cells;
          Object.assign(item.line, data);
          if (old[0] !== data.cells[0]) item.check.setAttribute("aria-label", "\u9009\u62E9\u4EA7\u54C1 " + data.product.name);
          data.cells.forEach((v, c) => {
            if (v !== old[c]) updateCell(tr.cells[c + 1], c, v);
          });
        }
      }
      tr.hidden = !visible2.has(data.product.id);
      tr.classList.toggle("pl-product-start", i > 0 && slice[i - 1].product !== data.product);
      if (body.rows[i] !== tr) body.insertBefore(tr, (_a2 = body.rows[i]) != null ? _a2 : null);
    });
    bar.hidden = wrap.hidden = !matches.length;
    if (arrange) arrangeColumns();
    else if (turning) arrangeColumns.offsets();
    sync();
    editor.sync();
  }
  const collator = new Intl.Collator("zh-CN", { numeric: true });
  function sortRows() {
    var _a2;
    if (sorted < 0) return;
    lines.sort((a, b) => {
      const x = a.cells[sorted], y = b.cells[sorted];
      if (x === null || y === null) return Number(x === null) - Number(y === null);
      return direction * (typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y)));
    });
    (_a2 = actions.sorted) == null ? void 0 : _a2.call(actions, [...new Set(lines.map((l) => l.product.id))], { key: keys[sorted], desc: direction < 0 });
  }
  const open = (level, action2) => {
    const template = matches.length ? templateFor(s.config, matches[0]) : s.config.templates[0];
    const id = matches.every((p) => templateFor(s.config, p) === template) ? template.id : s.config.templates[0].id;
    manageFields(
      app,
      s,
      id,
      level,
      repo.data.products,
      async (next2) => {
        const ok = await repo.saveSetup(next2, JSON.stringify(s));
        if (!ok) new import_obsidian11.Notice(String(repo.lastError));
        return ok;
      },
      action2
    );
  };
  const options2 = async (evt, f) => {
    var _a2;
    evt.preventDefault();
    if (editor.editing && !await editor.ready()) return;
    const menu = new import_obsidian11.Menu();
    const item = (label, run) => menu.addItem((i) => i.setTitle(label).onClick(run));
    const visibility = async (key, show) => {
      const hidden = new Set(layout.hidden);
      if (show) hidden.delete(key);
      else hidden.add(key);
      if (!await repo.saveLayout("table", { ...layout, hidden: [...hidden] })) new import_obsidian11.Notice("\u4FDD\u5B58\u5217\u5E03\u5C40\u5931\u8D25");
    };
    if (f) {
      item("\u7F16\u8F91\u5B57\u6BB5\u4E0E\u989C\u8272", () => open(scope(f), f.key));
      item(
        "\u9002\u5E94\u5185\u5BB9\u5BBD\u5EA6",
        () => {
          var _a3, _b2;
          return (_b2 = (_a3 = header.cells[keys.indexOf(f.key) + 1]) == null ? void 0 : _a3.querySelector(".pl-grip")) == null ? void 0 : _b2.dispatchEvent(new MouseEvent("dblclick"));
        }
      );
      item("\u590D\u5236\u5B57\u6BB5", () => open(scope(f), "copy:" + f.key));
      if (!["spec", "qty"].includes(f.key)) {
        item("\u9690\u85CF\u5F53\u524D\u5217", () => void visibility(f.key, false));
        item("\u79FB\u9664\u5B57\u6BB5", () => open(scope(f), "remove:" + f.key));
      }
    } else {
      for (const level of ["product", "sku", "row"]) {
        const title = { product: "\u4EA7\u54C1\u5C5E\u6027", sku: "\u89C4\u683C\u5B57\u6BB5", row: "\u4EF7\u683C\u6863\u5B57\u6BB5" }[level];
        item("\u6DFB\u52A0" + title, () => open(level, "add"));
        item("\u7BA1\u7406" + title, () => open(level, "manage"));
      }
      for (const x of [...s.fields, ...s.skuFields])
        if (!x.removed && ((_a2 = layout.hidden) == null ? void 0 : _a2.includes(x.key)))
          item("\u663E\u793A\u5217 \xB7 " + x.label, () => void visibility(x.key, true));
    }
    menu.showAtMouseEvent(evt);
  };
  addField.onclick = (e) => void options2(e);
  columns.forEach((label, i) => {
    const th = header.createEl("th");
    th.dataset.field = keys[i];
    const field = visibleFields2[i - 1];
    if (field) {
      th.oncontextmenu = (e) => void options2(e, field);
      th.onkeydown = (e) => {
        if (e.key === "ContextMenu" || e.shiftKey && e.key === "F10") {
          e.preventDefault();
          const r = th.getBoundingClientRect();
          void options2(new MouseEvent("contextmenu", { clientX: r.left, clientY: r.bottom }), field);
        }
      };
    }
    if (sorted === i) th.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
    th.createEl("button", { text: label }).onclick = async () => {
      var _a2;
      if (editor.editing && !await editor.ready()) return;
      direction = sorted === i ? -direction : 1;
      sorted = i;
      (_a2 = header.querySelector("[aria-sort]")) == null ? void 0 : _a2.removeAttribute("aria-sort");
      th.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
      sortRows();
      result = lines.filter((l) => visible2.has(l.product.id));
      page = 0;
      paint();
      wrap.scrollTop = 0;
    };
  });
  const plus = header.lastElementChild.createEl("button", { text: "\uFF0B", attr: { "aria-label": "\u6DFB\u52A0\u5B57\u6BB5" } });
  plus.onclick = (e) => void options2(e);
  const arrangeColumns = bindColumns(
    table,
    ["", "name", ...visibleFields2.map((f) => f.key), "", ""],
    layout,
    async () => {
      if (!await repo.saveLayout("table", layout)) new import_obsidian11.Notice("\u8868\u683C\u5E03\u5C40\u4FDD\u5B58\u5931\u8D25");
    }
  );
  function turnPage(delta) {
    if (page + delta < 0 || (page + delta) * pageSize >= result.length) return false;
    page += delta;
    paint(true);
    wrap.scrollTop = delta > 0 ? 0 : wrap.scrollHeight;
    return true;
  }
  prev.onclick = async () => {
    if (await editor.ready()) turnPage(-1);
  };
  next.onclick = async () => {
    if (await editor.ready()) turnPage(1);
  };
  let source;
  function refresh(filtered) {
    var _a2, _b2;
    const restore = !source && actions.position;
    const all = source ? repo.data.products : products;
    const changed = all !== source;
    if (!changed && (filtered.length !== matches.length || filtered.some((p, i) => p.id !== matches[i].id))) {
      page = 0;
      wrap.scrollTop = 0;
    }
    if (changed) {
      source = all;
      lines = all.flatMap(productRows);
      sortRows();
    }
    matches = filtered;
    visible2 = new Set(matches.map((p) => p.id));
    result = lines.filter((l) => visible2.has(l.product.id));
    const ids = (_a2 = actions.selection) == null ? void 0 : _a2.call(actions);
    if (!changed || ids) selected2.clear();
    if (ids) {
      for (const id of visible2) if (ids.has(id)) selected2.add(id);
    }
    for (const id of selected2) if (!visible2.has(id)) selected2.delete(id);
    if (changed && sorted >= 0) {
      const key = (_b2 = body.querySelector('tr:has(.pl-editable[tabindex="0"])')) == null ? void 0 : _b2.getAttribute("data-row-key");
      const at = key ? result.findIndex((l) => l.key === key) : -1;
      if (at >= 0) page = Math.floor(at / pageSize);
    }
    paint();
    if (restore) wrap.scrollTo(restore.left, restore.top);
  }
  return Object.assign(refresh, {
    position: () => ({ page, top: wrap.scrollTop, left: wrap.scrollLeft }),
    dispose: editor.dispose,
    ready: editor.ready,
    editing: () => editor.editing
  });
}
function editSelected(app, repo, products, fields, s) {
  const modal = new DraftModal(app, repo);
  modal.contentEl.addClass("pl-batch");
  modal.titleEl.setText("\u6279\u91CF\u4FEE\u6539 \xB7 " + products.length + " \u4EF6\u4EA7\u54C1");
  const box = modal.contentEl;
  const field = box.createEl("select", { attr: { "aria-label": "\u8981\u4FEE\u6539\u7684\u5B57\u6BB5" } });
  for (const f of fields) {
    const title = { product: "\u4EA7\u54C1", sku: "SKU", row: "\u4EF7\u683C\u6863" }[scope(f)];
    field.createEl("option", {
      text: title + " \xB7 " + f.label + ("scope" in f && unit(f) ? " (" + unit(f) + ")" : ""),
      value: f.key
    });
  }
  const mode2 = box.createEl("select", { attr: { "aria-label": "\u4FEE\u6539\u65B9\u5F0F" } });
  for (const [value2, text] of [
    ["replace", "\u66FF\u6362\u539F\u503C"],
    ["fill", "\u4EC5\u586B\u7A7A\u767D"],
    ["clear", "\u6E05\u7A7A\u5B57\u6BB5"]
  ])
    mode2.createEl("option", { value: value2, text });
  const qty = box.createEl("select", { attr: { "aria-label": "\u6307\u5B9A\u4EF6\u6570" } });
  qty.createEl("option", { value: "", text: "\u8BF7\u9009\u62E9\u4EF6\u6570" });
  const quantities2 = new Set(products.flatMap((p) => p.skus.flatMap((s2) => s2.rows.map((r) => r.qty))));
  for (const n of [...quantities2].sort((a, b) => a - b))
    qty.createEl("option", { text: n + " \u4EF6 \xB7 \u5168\u90E8\u5339\u914D\u6863\u4F4D", value: String(n) });
  const host = box.createEl("div");
  let input2;
  const summary = box.createEl("div", { attr: { role: "status" } });
  const preview = box.createEl("div", { cls: "pl-batch-preview" });
  box.createEl("p", {
    cls: "pl-hint",
    text: "\u4EC5\u4FEE\u6539\u5339\u914D\u7684\u73B0\u6709\u8BB0\u5F55\uFF0C\u8DF3\u8FC7\u6A21\u677F\u9690\u85CF\u5B57\u6BB5\u3002\u4FDD\u5B58\u524D\u5C06\u8986\u76D6\u63D2\u4EF6\u76EE\u5F55\u4E2D\u7684 before-batch.json \u5907\u4EFD\u3002"
  });
  const save = box.createEl("button", { cls: "pl-btn pl-btn-primary" });
  const request = () => ({
    key: field.value,
    mode: mode2.value,
    value: input2.value,
    qty: Number(qty.value)
  });
  let pending;
  const update = () => {
    pending = void 0;
    const f = fields[field.selectedIndex];
    host.hidden = mode2.value === "clear";
    qty.hidden = scope(f) !== "row";
    preview.empty();
    save.disabled = true;
    save.setText(mode2.value === "clear" ? "\u786E\u8BA4\u6E05\u7A7A" : "\u786E\u8BA4\u4FEE\u6539");
    try {
      const { changes, affected, rows, skipped, after, duplicate } = planBatch(
        s,
        products,
        request(),
        repo.data.products
      );
      summary.setText(
        affected.size + " \u4EF6\u4EA7\u54C1 \xB7 " + changes.length + " \u5904\u4FEE\u6539 \xB7 \u5F71\u54CD " + rows + " \u884C" + (skipped ? " \xB7 \u6A21\u677F\u9690\u85CF\u8DF3\u8FC7 " + skipped + " \u4EF6" : "") + (duplicate ? " \xB7 \u5B58\u5728\u91CD\u590D\u503C" : "")
      );
      const suffix = "scope" in f ? unit(f) : "";
      for (const { path, before } of changes.slice(0, 100)) {
        const old = before == null || before === "" ? "\u672A\u586B" : String(before) + suffix;
        preview.createEl("div", {
          text: path + " \xB7 " + old + " \u2192 " + (mode2.value === "clear" ? "\u6E05\u7A7A" : String(after) + suffix)
        });
      }
      if (changes.length > 100)
        preview.createEl("div", { text: "\u4EC5\u5C55\u793A\u524D 100 \u5904\uFF0C\u63D0\u4EA4\u5C06\u4FEE\u6539\u5168\u90E8 " + changes.length + " \u5904" });
      if (changes.length) pending = { edit: request(), count: changes.length, duplicate };
      save.disabled = !changes.length;
      save.setText((mode2.value === "clear" ? "\u786E\u8BA4\u6E05\u7A7A " : "\u786E\u8BA4\u4FEE\u6539 ") + affected.size + " \u4EF6\u4EA7\u54C1");
    } catch (error) {
      summary.setText(error instanceof Error ? error.message : "\u8F93\u5165\u6709\u8BEF");
    }
  };
  const selectField = () => {
    const f = fields[field.selectedIndex];
    mode2.value = "replace";
    qty.value = "";
    host.empty();
    input2 = host.createEl("input", { type: "text", attr: { "aria-label": "\u65B0\u503C" } });
    if ("scope" in f) {
      if (f.kind !== "text") input2.inputMode = "decimal";
    }
    attributeInput(host, input2, f);
    input2.placeholder || (input2.placeholder = "\u8F93\u5165" + f.label);
    input2.oninput = update;
    update();
  };
  field.onchange = selectField;
  mode2.onchange = qty.onchange = update;
  selectField();
  save.onclick = async () => {
    if (box.inert || save.disabled || !pending) return;
    const { duplicate, edit, count } = pending;
    if (duplicate && !confirm("\u6709\u91CD\u590D\u503C\uFF0C\u7EE7\u7EED\u4FDD\u5B58\uFF1F")) return;
    if (edit.mode === "clear" && !confirm("\u5C06\u6E05\u7A7A\u300C" + fields[field.selectedIndex].label + "\u300D\u5171 " + count + " \u5904\u3002\u786E\u8BA4\u7EE7\u7EED\uFF1F"))
      return;
    box.inert = true;
    const ok = await repo.applyBatch(products, edit, s, duplicate);
    box.inert = false;
    if (ok) {
      modal.close();
      new import_obsidian11.Notice("\u6279\u91CF\u4FEE\u6539\u5DF2\u4FDD\u5B58");
    } else
      new import_obsidian11.Notice(
        repo.lastError instanceof Error ? repo.lastError.message : "\u6279\u91CF\u4FEE\u6539\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5907\u4EFD\u6743\u9650\u53CA\u6570\u636E\u662F\u5426\u5DF2\u53D8\u66F4"
      );
  };
  modal.open();
}

// src/ui/export-panel.ts
var import_obsidian12 = require("obsidian");
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  try {
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
  }
}
function backup(app, repo) {
  const m = new import_obsidian12.Modal(app);
  m.titleEl.setText("\u5B8C\u6574\u6570\u636E\u5907\u4EFD");
  m.contentEl.createEl("p", {
    text: "\u5BFC\u51FA\u5168\u90E8\u4EA7\u54C1\u3001\u624B\u586B\u4EF7\u683C\u3001\u5DF2\u505C\u7528\u5B57\u6BB5\u7684\u5386\u53F2\u503C\u3001\u914D\u7F6E\u548C\u5A92\u4F53\u8DEF\u5F84\u3002\u4E0D\u5305\u542B\u9644\u4EF6\u6587\u4EF6\u3002\u8BF7\u59A5\u5584\u4FDD\u7BA1\uFF0C\u52FF\u7528\u4F5C\u5BF9\u5916\u62A5\u4EF7\u3002"
  });
  const bar = flex(m.contentEl);
  button(bar, "\u53D6\u6D88", () => m.close());
  button(
    bar,
    "\u5BFC\u51FA\u5907\u4EFD",
    () => {
      try {
        const d = /* @__PURE__ */ new Date(), stamp = [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join("");
        download(
          new Blob([JSON.stringify(repo.data, null, 2)], { type: "application/json" }),
          "product-library-backup-" + stamp.slice(0, 8) + "-" + stamp.slice(8) + ".json"
        );
        m.close();
      } catch (e) {
        new import_obsidian12.Notice("\u5907\u4EFD\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
      }
    },
    "mod-cta"
  );
  m.open();
}
function exportPanel(app, repo, filtered, picked, order, single) {
  var _a, _b, _c, _d, _e;
  const modal = new import_obsidian12.Modal(app), root = modal.contentEl;
  modal.modalEl.addClass("pl-x-modal");
  root.addClass("pl-x");
  let data = repo.data, s = setup(data), cfg = (_a = s.config.exports) != null ? _a : defaults(s);
  const storage = "product-library.csv." + ((_d = (_c = (_b = app.vault).getName) == null ? void 0 : _c.call(_b)) != null ? _d : "preview");
  let t = clone(cfg.templates.find((x) => x.id === cfg.initial));
  try {
    const last = JSON.parse((_e = localStorage.getItem(storage)) != null ? _e : "null");
    const base = cfg.templates.find((x) => x.id === (last == null ? void 0 : last.id));
    if (base && last.initial === cfg.initial && last.signature === signature(base) && Array.isArray(last.quantities) && last.quantities.every((n) => Number.isSafeInteger(n) && n > 0) && typeof last.filename === "string")
      t = {
        ...clone(base),
        quantities: last.quantities,
        byQty: !!last.byQty,
        hideEmpty: !!last.hideEmpty,
        filename: last.filename
      };
  } catch (e) {
  }
  function signature(x) {
    return JSON.stringify([x.quantities, x.byQty, x.hideEmpty, x.filename]);
  }
  let scope2 = single ? "single" : picked.size ? "picked" : "current";
  let sort = "current", editing = false, stopped = false, stale = false, review2 = false;
  const omitted = /* @__PURE__ */ new Set();
  const ranked = new Map(order.map((id, i) => [id, i]));
  const unsubscribe = repo.subscribe(() => {
    if (repo.data === data) return;
    stopped = true;
    stale = true;
    root.empty();
    root.createEl("p", { text: "\u4EA7\u54C1\u5E93\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u6838\u5BF9\u9884\u89C8\u3002\u5177\u4F53\u89C4\u683C\u548C\u6863\u4F4D\u9700\u91CD\u65B0\u52FE\u9009\u3002" });
    button(root, "\u91CD\u65B0\u8F7D\u5165", () => {
      var _a2;
      data = repo.data;
      s = setup(data);
      cfg = (_a2 = s.config.exports) != null ? _a2 : defaults(s);
      omitted.clear();
      stale = false;
      review2 = true;
      draw();
    });
  });
  modal.onClose = () => {
    stopped = true;
    unsubscribe();
  };
  function source() {
    const products = scope2 === "all" ? [...data.products] : scope2 === "current" ? [...filtered()] : data.products.filter((p) => single ? p.id === single : picked.has(p.id));
    if (sort === "current" && ranked.size)
      products.sort((a, b) => {
        var _a2, _b2;
        return ((_a2 = ranked.get(a.id)) != null ? _a2 : Infinity) - ((_b2 = ranked.get(b.id)) != null ? _b2 : Infinity);
      });
    if (sort !== "current" && sort !== "original") {
      const k = sort === "brand" ? "brand" : sort === "category" ? "category" : "name";
      products.sort(
        (a, b) => {
          var _a2, _b2;
          return ((_a2 = a[k]) != null ? _a2 : "").localeCompare((_b2 = b[k]) != null ? _b2 : "", "zh-CN", { numeric: true }) * (sort === "desc" ? -1 : 1);
        }
      );
    }
    return products;
  }
  const key = (p, id, i) => JSON.stringify([p.id, id, i]);
  function subset(products) {
    if (!omitted.size) return products;
    return products.flatMap((p) => {
      if (!p.skus.length) return [p];
      const skus = p.skus.filter((x) => !omitted.has(key(p, x.id))).map((x) => ({ ...x, rows: x.rows.filter((r, i) => {
        var _a2;
        return !omitted.has(key(p, x.id, (_a2 = r.id) != null ? _a2 : i));
      }) }));
      return skus.length ? [{ ...p, skus }] : [];
    });
  }
  function draw() {
    modal.titleEl.setText(single ? "\u5BFC\u51FA\u5355\u4E2A\u4EA7\u54C1" : "\u5BFC\u51FA CSV");
    root.empty();
    const presets = flex(root);
    function use(next) {
      t = clone(next);
      editing = false;
      draw();
    }
    for (const id of cfg.favorites) {
      const x = cfg.templates.find((x2) => x2.id === id);
      button(presets, x.name, () => use(x)).setAttribute("aria-pressed", String(t.id === id));
    }
    select(
      root,
      "\u5BFC\u51FA\u6A21\u677F",
      Object.fromEntries(cfg.templates.map((x) => [x.id, x.name])),
      t.id,
      (id) => use(cfg.templates.find((x) => x.id === id))
    );
    if (!single)
      select(
        root,
        "\u5BFC\u51FA\u8303\u56F4",
        { current: "\u5F53\u524D\u7B5B\u9009", all: "\u5168\u90E8\u4EA7\u54C1", picked: "\u5DF2\u9009\u4EA7\u54C1 \xB7 " + picked.size },
        scope2,
        (v) => {
          scope2 = v;
          omitted.clear();
          draw();
        }
      );
    select(
      root,
      "\u4EA7\u54C1\u6392\u5E8F",
      {
        current: "\u8DDF\u968F\u5F53\u524D\u89C6\u56FE",
        original: "\u5E93\u5185\u987A\u5E8F",
        name: "\u540D\u79F0\u5347\u5E8F",
        desc: "\u540D\u79F0\u964D\u5E8F",
        brand: "\u6309\u54C1\u724C",
        category: "\u6309\u54C1\u7C7B"
      },
      sort,
      (v) => {
        sort = v;
        draw();
      }
    );
    const products = source();
    const area = root.createEl("div");
    const tiers = root.createEl("details");
    tiers.createEl("summary", { text: "\u9009\u62E9\u89C4\u683C\u4E0E\u5177\u4F53\u4EF7\u683C\u6863" });
    tiers.ontoggle = () => {
      if (!tiers.open || tiers.children.length > 1) return;
      const list = tiers.createEl("div", { cls: "pl-x-tiers" });
      for (const p of products)
        for (const sku of p.skus) {
          const id = key(p, sku.id), row = list.createEl("div");
          const slots = flex(row);
          const toggle2 = (k, v) => {
            if (v) omitted.delete(k);
            else omitted.add(k);
            update();
          };
          const master = check(row, p.name + " \xB7 " + (sku.spec || "\u672A\u547D\u540D\u89C4\u683C"), !omitted.has(id), (v) => {
            slots.hidden = !v;
            toggle2(id, v);
          });
          row.prepend(master.parentElement);
          slots.hidden = !master.checked;
          sku.rows.forEach((r, i) => {
            var _a2;
            const k = key(p, sku.id, (_a2 = r.id) != null ? _a2 : i);
            check(slots, r.qty + "\u4EF6 \xB7 \u6863" + (i + 1), !omitted.has(k), (v) => toggle2(k, v));
          });
        }
    };
    button(root, editing ? "\u6536\u8D77\u5B57\u6BB5" : "\u8C03\u6574\u5B57\u6BB5 \xB7 " + t.keys.length, () => {
      editing = !editing;
      draw();
    });
    const extra = root.createEl("div");
    const info = root.createEl("div", { cls: "pl-x-info", attr: { "aria-live": "polite" } });
    root.createEl("small", { text: "\u7F16\u7801\u4FDD\u7559\u539F\u6587\u3002\u7528 Excel \u5BFC\u5165\u65F6\u8BF7\u5C06\u957F\u7F16\u7801\u53CA\u6761\u5F62\u7801\u5217\u8BBE\u4E3A\u6587\u672C\u3002" });
    const bar = flex(root);
    const preview = button(bar, "\u9884\u89C8\u6570\u636E", () => show(result, file, count));
    const start = button(bar, "\u5BFC\u51FA CSV", () => void save(result, file, count), "mod-cta");
    let result, file = "", count = 0;
    function update() {
      try {
        const rows = subset(products);
        count = rows.length;
        result = matrix(rows, s, t);
        file = filename({ ...t, keys: t.keys.filter((k) => !result.missing.includes(k)) }, rows);
        info.setText(
          [
            file,
            summary(result, count),
            result.missing.length ? "\u5DF2\u8DF3\u8FC7\u505C\u7528\u6216\u5931\u6548\u5B57\u6BB5 " + result.missing.join("\u3001") : "",
            !result.identified ? "\u672A\u9009\u62E9\u4EA7\u54C1\u6216\u89C4\u683C\u8BC6\u522B\u5B57\u6BB5" : "",
            result.headers.length > 16384 || result.rows >= 1048576 ? "\u8D85\u8FC7\u5E38\u7528\u8868\u683C\u5BB9\u91CF\uFF0C\u6253\u5F00\u65F6\u53EF\u80FD\u622A\u65AD" : result.headers.length > 200 ? "\u5217\u6570\u8F83\u591A\uFF0C\u5EFA\u8BAE\u5148\u9884\u89C8" : "",
            review2 ? "\u6570\u636E\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u5148\u9884\u89C8" : ""
          ].filter(Boolean).join("\n")
        );
      } catch (err) {
        result = void 0;
        info.setText(String(err));
      }
      preview.disabled = !result;
      start.disabled = !result || review2;
    }
    options(area, t, products, update);
    if (editing) {
      names(extra, t, update);
      fieldsEditor(extra, s, t, update);
    }
    update();
  }
  function summary(m, n) {
    const range2 = { single: "\u5F53\u524D\u4EA7\u54C1", all: "\u5168\u90E8\u4EA7\u54C1", current: "\u5F53\u524D\u7B5B\u9009", picked: "\u5DF2\u9009\u4EA7\u54C1" }[scope2];
    return [
      range2,
      n + " \u4EF6\u4EA7\u54C1 \xB7 " + m.skus + " \u4E2A\u89C4\u683C \xB7 " + m.rows + " \u884C \xB7 " + m.headers.length + " \u5217",
      m.noSku ? m.noSku + " \u4EF6\u4EA7\u54C1\u65E0\u89C4\u683C\uFF0C\u4FDD\u7559\u4EA7\u54C1\u884C" : "",
      m.numbered ? "\u540C\u4EF6\u6570\u540C\u7EF4\u5EA6\u7684\u91CD\u590D\u6863\u6309\u5F55\u5165\u987A\u5E8F\u7F16\u53F7 #1\u3001#2\u2026" : ""
    ].filter(Boolean).join(" \xB7 ");
  }
  function show(m, file, n) {
    root.empty();
    modal.titleEl.setText("\u5BFC\u51FA\u9884\u89C8");
    review2 = false;
    const wrap = root.createEl("div", { cls: "pl-x-scroll" }), table = wrap.createEl("table");
    const top = table.createEl("thead").createEl("tr");
    for (const text of m.headers) top.createEl("th", { text, attr: { title: text } });
    const body = table.createEl("tbody");
    for (let i = 0; i < Math.min(m.rows, 20); i++) {
      const tr = body.createEl("tr");
      m.row(i).forEach((text, j) => {
        const td = tr.createEl("td", { text, cls: m.numeric[j] ? "pl-number" : "", attr: { title: text } });
        if (text.length > 12 || text.includes("\n")) {
          td.tabIndex = 0;
          td.onclick = () => td.classList.toggle("pl-x-open");
          td.onkeydown = (e) => {
            if (e.key === "Enter") td.click();
          };
        }
      });
    }
    root.createEl("p", { text: "\u9884\u89C8\u524D " + Math.min(m.rows, 20) + " \u884C \xB7 " + summary(m, n) });
    const bar = flex(root);
    button(bar, "\u8FD4\u56DE\u8C03\u6574", draw);
    button(bar, "\u786E\u8BA4\u5BFC\u51FA", () => void save(m, file, n), "mod-cta");
  }
  async function save(m, file, n) {
    if (stale) return;
    stopped = false;
    root.empty();
    modal.titleEl.setText("\u6B63\u5728\u751F\u6210 CSV");
    const progress = root.createEl("progress");
    progress.max = m.rows;
    progress.value = 0;
    const status = root.createEl("p");
    button(root, "\u53D6\u6D88\u5BFC\u51FA", () => {
      stopped = true;
    });
    try {
      const blob = await csvBlob(
        m,
        (i) => {
          progress.value = i;
          status.setText("\u5DF2\u751F\u6210 " + i + " / " + m.rows + " \u884C");
        },
        () => stopped || stale
      );
      if (stale) return;
      if (!blob || stopped) {
        if (root.isConnected) {
          draw();
          new import_obsidian12.Notice("\u5DF2\u53D6\u6D88\u5BFC\u51FA");
        }
        return;
      }
      download(blob, file);
      try {
        const base = cfg.templates.find((x) => x.id === t.id);
        if (base)
          localStorage.setItem(
            storage,
            JSON.stringify({
              id: t.id,
              initial: cfg.initial,
              signature: signature(base),
              quantities: t.quantities,
              byQty: t.byQty,
              hideEmpty: t.hideEmpty,
              filename: t.filename
            })
          );
      } catch (e) {
      }
      new import_obsidian12.Notice("CSV \u5DF2\u751F\u6210 \xB7 " + file + "\n" + summary(m, n));
      modal.close();
    } catch (e) {
      new import_obsidian12.Notice("\u5BFC\u51FA\u5931\u8D25 " + String(e));
      if (!stale) draw();
    }
  }
  draw();
  modal.open();
}

// src/ui/field-media.ts
var import_obsidian13 = require("obsidian");
function thumbnail(app, host, path, label) {
  var _a, _b;
  const file = (_b = (_a = app.vault).getAbstractFileByPath) == null ? void 0 : _b.call(_a, path);
  if (!(file instanceof import_obsidian13.TFile) || !IMAGE_EXT.includes(file.extension.toLowerCase())) return;
  const src = app.vault.adapter.getResourcePath(file.path);
  const b = button(
    host,
    "",
    () => {
      const m = new import_obsidian13.Modal(app);
      m.titleEl.setText(label);
      m.contentEl.createEl("img", { attr: { src, alt: label } });
      m.open();
    },
    "pl-attr-thumb"
  );
  b.createEl("img", { attr: { src, alt: label, loading: "lazy" } });
}
function fieldMedia(app, host, input2, f, upload) {
  if (f.format !== "image" && f.format !== "images") return;
  const multi = f.format === "images";
  const list = host.createEl("div", { cls: "pl-choices" });
  const paths = () => input2.value.split("\n").filter(Boolean);
  const set = (values) => {
    input2.value = values.join("\n");
    input2.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const add = (path) => set(multi ? [.../* @__PURE__ */ new Set([...paths(), path])] : [path]);
  const draw = () => {
    list.empty();
    paths().forEach((path, i, arr) => {
      const tile = list.createEl("div");
      thumbnail(app, tile, path, f.label);
      if (i)
        button(tile, "\u2190", () => {
          [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
          set(arr);
        }).setAttribute("aria-label", "\u56FE\u7247\u524D\u79FB");
      button(tile, "\xD7", () => set(arr.filter((_, n) => n !== i))).setAttribute("aria-label", "\u79FB\u9664\u56FE\u7247\u5F15\u7528");
    });
  };
  input2.addEventListener("input", draw);
  draw();
  const tools = host.createEl("div", { cls: "pl-choices" });
  button(tools, "\u4ED3\u5E93\u56FE\u7247", () => new MediaPickerModal(app, IMAGE_EXT, add).open());
  if (!upload) return;
  const file = tools.createEl("input", { type: "file", attr: { accept: "image/*" } });
  file.hidden = true;
  file.multiple = multi;
  const local = button(tools, "\u672C\u673A\u5BFC\u5165", () => file.click());
  const take = (files) => {
    const images = Array.from(files != null ? files : []).filter(isSupportedImageFile);
    if (images.length) void upload(multi ? images : images.slice(0, 1), local, add);
  };
  file.onchange = () => {
    take(file.files);
    file.value = "";
  };
  host.ondragover = (e) => e.preventDefault();
  host.ondrop = (e) => {
    var _a, _b;
    e.preventDefault();
    e.stopPropagation();
    take((_b = (_a = e.dataTransfer) == null ? void 0 : _a.files) != null ? _b : null);
  };
  host.onpaste = (e) => {
    var _a;
    if ((_a = e.clipboardData) == null ? void 0 : _a.files.length) {
      e.preventDefault();
      e.stopPropagation();
      take(e.clipboardData.files);
    }
  };
}
function fieldLink(host, url, label) {
  if (!/^https?:\/\//i.test(url)) return;
  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return;
  }
  host.empty();
  host.createEl("a", {
    text: label || parsed.hostname,
    attr: { href: parsed.href, target: "_blank", rel: "noopener noreferrer" }
  });
  button(host, "\u590D\u5236", async () => {
    try {
      await navigator.clipboard.writeText(url);
      new import_obsidian13.Notice("\u94FE\u63A5\u5DF2\u590D\u5236");
    } catch (e) {
      new import_obsidian13.Notice("\u526A\u8D34\u677F\u4E0D\u53EF\u7528");
    }
  });
}

// src/ui/detail.ts
var import_obsidian14 = require("obsidian");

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

// src/ui/detail.ts
var ProductDetailModal = class extends import_obsidian14.Modal {
  constructor(app, product, onEdit, fields = PRODUCT_TEXT_FIELDS, skuFields = SKU_FIELDS, config = fresh(), template, exportCsv) {
    super(app);
    this.fields = fields;
    this.skuFields = skuFields;
    this.config = config;
    this.template = template;
    this.exportCsv = exportCsv;
    this.product = normalizeCurrentProduct(product);
    this.onEdit = onEdit;
  }
  onOpen() {
    const { contentEl } = this;
    const p = this.product;
    this.titleEl.setText(p.name || "\u672A\u547D\u540D\u4EA7\u54C1");
    contentEl.addClass("pl-detail");
    const top = contentEl.createEl("div", { cls: "pl-detail-actions" });
    top.createEl("span", {
      text: p.skus.length + " SKU \xB7 " + p.skus.reduce((n, sku) => n + sku.rows.length, 0) + " \u4E2A\u4EF7\u683C\u6863"
    });
    if (this.exportCsv) top.createEl("button", { cls: "pl-btn", text: "\u5BFC\u51FA CSV" }).onclick = this.exportCsv;
    const editBtn = top.createEl("button", { cls: "pl-btn pl-btn-primary" });
    (0, import_obsidian14.setIcon)(editBtn.createEl("span"), "pencil");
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
    if (this.fields.length)
      this.section("\u4EA7\u54C1\u5C5E\u6027", (body) => {
        const rows = this.fields.filter((f) => p[f.key]);
        if (!rows.length) {
          body.createEl("div", { cls: "pl-detail-label", text: "\uFF08\u672A\u586B\u5199\u4EA7\u54C1\u5C5E\u6027\uFF09" });
          return;
        }
        const table = body.createEl("table", { cls: "pl-detail-table" });
        let group2 = "";
        rows.forEach((field) => {
          var _a, _b, _c;
          const { key, label } = field;
          const next = (_c = (_b = (_a = this.template) == null ? void 0 : _a.rules[key]) == null ? void 0 : _b.group) != null ? _c : "";
          if (next !== group2) {
            table.createEl("tr").createEl("th", { text: next || "\u672A\u5206\u7EC4", attr: { colspan: "2" } });
            group2 = next;
          }
          const tr = table.createEl("tr");
          tr.createEl("td", { cls: "pl-detail-key", text: label });
          this.renderValue(tr.createEl("td", { cls: "pl-detail-val" }), p, field);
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
          const cell2 = grid.createEl("div", { cls: "pl-face-cell" });
          cell2.createEl("div", { cls: "pl-face-title", text: it.label });
          const preview = cell2.createEl("button", {
            cls: "pl-face-preview",
            attr: { "aria-label": "\u653E\u5927" + it.label }
          });
          preview.onclick = () => {
            const viewer = new import_obsidian14.Modal(this.app);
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
      (body) => this.skuFields.some((f) => f.key === "tmallPrice") && renderPriceSummary(body.createEl("div", { cls: "pl-price" }), p.skus, "detail", this.skuFields)
    );
    this.section("SKU \u660E\u7EC6\uFF08" + p.skus.length + "\uFF09", (body) => {
      if (!p.skus.length) {
        body.createEl("span", { cls: "pl-ph", text: "\u6682\u65E0 SKU" });
        return;
      }
      const nav = body.createEl("div", { cls: "pl-flex" });
      const panels = [];
      const tabs = [];
      const select2 = (i) => {
        panels.forEach((panel, j) => panel.hidden = i >= 0 && i !== j);
        tabs.forEach(
          (btn, j) => btn.setAttribute("aria-pressed", String(i < 0 ? j === tabs.length - 1 : j === i))
        );
      };
      p.skus.forEach((s, si) => {
        const tab = nav.createEl("button", { text: s.spec || "SKU " + (si + 1) });
        tabs.push(tab);
        tab.onclick = () => select2(si);
        const sku = body.createEl("div", { cls: "pl-detail-sku" });
        panels.push(sku);
        const head = sku.createEl("div", { cls: "pl-sku-head" });
        head.createEl("span", { cls: "pl-sku-title", text: "SKU " + (si + 1) + (s.spec ? " \xB7 " + s.spec : "") });
        const info = sku.createEl("div", { cls: "pl-detail-sku-info" });
        for (const field of visibleFields("sku", this.skuFields)) {
          const value2 = this.format(s, field);
          if (value2) {
            const chip = info.createEl("span", { cls: "pl-meta-chip", text: field.label + " " });
            this.renderValue(chip.createEl("span"), s, field);
          }
        }
        const columns = visibleFields("row", this.skuFields);
        const simple = simpleLayout(this.skuFields, this.config);
        const more = sku.createEl("button", { text: "\u5C55\u5F00\u5168\u90E8\u5B57\u6BB5" });
        const wrap = sku.createEl("div", { cls: "pl-tier-scroll", attr: { tabindex: "0" } });
        const table = wrap.createEl("table", { cls: "pl-detail-table pl-detail-price-table" });
        const header = table.createEl("thead").createEl("tr");
        for (const f of columns) header.createEl("th", { text: f.label });
        header.createEl("th", { text: "\u9884\u8B66" });
        const tbody = table.createEl("tbody");
        for (const row of s.rows) {
          const tr = tbody.createEl("tr");
          for (const f of columns) this.renderValue(tr.createEl("td"), row, f);
          tr.createEl("td", { text: priceWarning(row, this.skuFields) });
        }
        let full = false;
        const update = () => {
          for (const row of Array.from(table.rows))
            columns.forEach(
              (f, i) => {
                var _a;
                return row.cells[i].hidden = !full && f.key !== "qty" && !!((_a = simple.hidden) == null ? void 0 : _a.includes(f.key));
              }
            );
          more.setText(full ? "\u53EA\u770B\u5E38\u7528\u5B57\u6BB5" : "\u5C55\u5F00\u5168\u90E8\u5B57\u6BB5");
        };
        more.onclick = () => {
          full = !full;
          update();
        };
        update();
      });
      const all = nav.createEl("button", { text: "\u5168\u90E8\u5C55\u5F00" });
      tabs.push(all);
      all.onclick = () => select2(-1);
      select2(0);
    });
  }
  renderValue(el, record, field) {
    var _a, _b;
    const val = valueOf(record, field);
    el.setText(
      ("scope" in field && !field.format ? this.format(record, field) : formatted(field, val)) || "\u2014"
    );
    el.style.color = (_a = fieldColor(field, val)) != null ? _a : "";
    if (!val) return;
    if (field.format === "url") fieldLink(el, String(val), (_b = field.linkLabel) != null ? _b : "");
    if (field.format === "images" || field.format === "image")
      for (const path of String(val).split("\n")) thumbnail(this.app, el, path, field.label);
  }
  format(record, f) {
    var _a, _b;
    const value2 = displayValue(record, f);
    const r = (_a = this.template) == null ? void 0 : _a.rules[f.key];
    if (!value2 || !r || f.kind === "text") return value2;
    const result = r.digits == null ? value2 : parseFloat(value2).toFixed(r.digits) + unit(f);
    return result + ((_b = r.unit) != null ? _b : "");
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

// src/ui/field-actions.ts
function holdField(el, open) {
  let timer;
  const cancel = () => {
    window.clearTimeout(timer);
    timer = void 0;
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    cancel();
    timer = window.setTimeout(() => {
      timer = void 0;
      open();
    }, 550);
  });
  for (const evt of ["pointerup", "pointercancel", "pointermove", "pointerleave"])
    el.addEventListener(evt, cancel);
}
function fieldActions(parent, level, manage) {
  const name = { product: "\u4EA7\u54C1\u5C5E\u6027", sku: "\u89C4\u683C\u5B57\u6BB5", row: "\u4EF7\u683C\u6863\u5B57\u6BB5" }[level];
  const tools = parent.createEl("div", { cls: "pl-field-actions" });
  tools.createEl("strong", { text: level === "row" ? "\u4EF7\u683C\u6863" : level === "sku" ? "\u89C4\u683C\u8D44\u6599" : "\u4EA7\u54C1\u5C5E\u6027" });
  button(tools, "\u7BA1\u7406", () => manage(level, "manage")).setAttribute("aria-label", "\u7BA1\u7406" + name);
  const add = button(tools, "\uFF0B", () => manage(level, "add"));
  add.title = "\u6DFB\u52A0" + name;
  add.setAttribute("aria-label", add.title);
}

// src/ui/editor.ts
var import_obsidian16 = require("obsidian");

// src/ui/sku-editor.ts
var import_obsidian15 = require("obsidian");
var SkuEditor = class {
  constructor(app, root, skus, fields = SKU_FIELDS, config = fresh(), template = config.templates[0], repo, manage, state, upload, optionAdded) {
    this.app = app;
    this.skus = skus;
    this.fields = fields;
    this.config = config;
    this.template = template;
    this.repo = repo;
    this.manage = manage;
    this.upload = upload;
    this.optionAdded = optionAdded;
    this.panels = /* @__PURE__ */ new Map();
    this.links = /* @__PURE__ */ new Map();
    this.showAll = false;
    var _a, _b, _c, _d, _e;
    root.addClass("pl-sku-editor");
    const bar = root.createEl("div", { cls: "pl-sku-bar" });
    bar.createEl("span", { cls: "pl-hint", text: "\u5404\u6863\u72EC\u7ACB\u624B\u586B\uFF0C\u7559\u7A7A\u8868\u793A\u672A\u586B\u5199\u3002\u53EF\u5728\u8BBE\u7F6E\u7684 SKU \u6807\u7B7E\u7BA1\u7406\u5B57\u6BB5\u3002" });
    bar.createEl("button", { cls: "pl-btn mod-cta", text: "+ \u6DFB\u52A0 SKU" }).onclick = () => {
      const s = emptySku();
      this.defaults(s);
      this.insert(s, skus.length);
    };
    bar.createEl("button", { text: "\u6279\u91CF\u521B\u5EFA" }).onclick = () => this.batch();
    (_b = (_a = this.config.layouts).tier) != null ? _b : _a.tier = {};
    this.config.layouts.tier = clone(this.config.layouts.tier);
    this.blank = root.createEl("div", { cls: "pl-sku-blank", text: "\u6682\u65E0 SKU\uFF0C\u53EF\u4EE5\u76F4\u63A5\u4FDD\u5B58\u4EA7\u54C1\u3002" });
    this.section = root.createEl("details");
    this.section.open = true;
    this.count = this.section.createEl("summary");
    const layout = this.section.createEl("div", { cls: "pl-sku-layout" });
    this.nav = layout.createEl("nav", { cls: "pl-sku-nav", attr: { "aria-label": "\u9009\u62E9 SKU" } });
    this.main = layout.createEl("div", { cls: "pl-sku-main" });
    this.showAll = (_c = state == null ? void 0 : state.all) != null ? _c : false;
    this.refresh((_d = skus.find((x) => x.id === (state == null ? void 0 : state.id))) != null ? _d : skus[0]);
    this.section.open = (_e = state == null ? void 0 : state.open) != null ? _e : true;
    if (manage) {
      const empty = root.createEl("div", { cls: "pl-empty-fields" });
      fieldActions(empty, "sku", manage);
      fieldActions(empty, "row", manage);
    }
  }
  defaults(s) {
    applyDefaults(s, visibleFields("sku", this.fields), this.template);
    for (const r of s.rows) applyDefaults(r, visibleFields("row", this.fields), this.template);
  }
  batch() {
    const m = new import_obsidian15.Modal(this.app);
    m.titleEl.setText("\u6279\u91CF\u521B\u5EFA\u89C4\u683C\u4E0E\u4EF6\u6570");
    const el = m.contentEl;
    el.addClass("pl-field-form");
    const names2 = el.createEl("textarea", { attr: { placeholder: "\u89C4\u683C\u540D\u79F0\uFF0C\u6362\u884C\u6216\u9017\u53F7\u5206\u9694" } });
    const qty = el.createEl("input", { type: "text", attr: { placeholder: "\u4EF6\u6570\uFF0C\u4F8B\u5982 1\uFF0C2\uFF0C3\uFF0C5" } });
    const note = el.createEl("p");
    const add = el.createEl("button", { text: "\u6DFB\u52A0\u5230\u8349\u7A3F", cls: "mod-cta" });
    let next = [];
    const update = () => {
      try {
        next = batchSkus(names2.value, qty.value, this.skus);
        note.setText(
          "\u65B0\u589E " + next.length + " \u4E2A\u89C4\u683C \xB7 " + next.reduce((n, s) => n + s.rows.length, 0) + " \u6863\u3002\u8DF3\u8FC7\u540C\u540D\u89C4\u683C\uFF0C\u4EF7\u683C\u7559\u7A7A\u3002"
        );
        add.disabled = !next.length;
      } catch (e) {
        note.setText(String(e));
        add.disabled = true;
      }
    };
    names2.oninput = qty.oninput = update;
    update();
    add.onclick = () => {
      this.skus.push(...next);
      this.refresh(next[0]);
      m.close();
    };
    m.open();
  }
  resetPanels() {
    this.panels.clear();
    this.main.empty();
    this.refresh(this.active);
  }
  state() {
    var _a;
    return { id: (_a = this.active) == null ? void 0 : _a.id, open: this.section.open, all: this.showAll };
  }
  focusField(record, key) {
    const s = this.skus.find((s2) => s2 === record || s2.rows.some((r) => r === record));
    if (!s) return;
    this.showAll = true;
    this.section.open = true;
    this.active = s;
    this.resetPanels();
    const panel = this.panels.get(s);
    const target2 = s === record ? panel : panel.querySelectorAll("tbody tr")[s.rows.findIndex((r) => r === record)];
    const el = target2 == null ? void 0 : target2.querySelector('[data-field="' + key + '"]');
    const box = el == null ? void 0 : el.closest("details");
    if (box) box.open = true;
    el == null ? void 0 : el.focus();
  }
  async saveLayout() {
    if (this.repo && !await this.repo.saveLayout(
      "tier",
      clone(this.config.layouts.tier),
      this.config.compact,
      this.config.layouts.simple ? clone(this.config.layouts.simple) : void 0
    ))
      new import_obsidian15.Notice("\u4EF7\u683C\u6863\u5E03\u5C40\u4FDD\u5B58\u5931\u8D25");
  }
  validate() {
    for (const [sku, panel] of this.panels) {
      if (panel.querySelector("input:invalid,textarea:invalid")) {
        this.select(sku);
        return this.check(panel);
      }
    }
    return true;
  }
  check(parent) {
    const invalid = parent.querySelector("input:invalid,textarea:invalid");
    if (!invalid) return true;
    this.section.open = true;
    const group2 = invalid.closest("details");
    if (group2) group2.open = true;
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
  refresh(selected2) {
    this.nav.empty();
    this.links.clear();
    this.blank.hidden = !!selected2;
    this.section.hidden = !selected2;
    this.count.setText("\u89C4\u683C\u4E0E\u4EF7\u683C\u6863 \xB7 " + this.skus.length + " \u4E2A SKU");
    for (const sku of this.skus) {
      const button2 = this.nav.createEl("button");
      button2.onclick = () => this.select(sku);
      button2.onkeydown = (event) => {
        var _a;
        const offset = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
        if (!offset) return;
        event.preventDefault();
        const next = this.skus[this.skus.indexOf(sku) + offset];
        if (!next) return;
        this.select(next);
        (_a = this.links.get(next)) == null ? void 0 : _a.focus();
      };
      this.links.set(sku, button2);
      this.label(sku);
    }
    this.select(selected2);
  }
  label(sku) {
    const button2 = this.links.get(sku);
    const code = enabled("code", this.fields) ? sku.code.trim() : "";
    const index = this.skus.indexOf(sku) + 1;
    button2.empty();
    button2.createEl("strong", { text: index + " \xB7 " + (sku.spec.trim() || "\u672A\u586B\u89C4\u683C") });
    button2.createEl("small", { text: (code ? code + " \xB7 " : "") + sku.rows.length + " \u6863" });
    button2.title = [sku.spec, code].filter(Boolean).join(" \xB7 ");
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
    this.section.open = true;
    const button2 = this.links.get(sku);
    button2.setAttribute("aria-current", "true");
    if (this.panels.size && (this.nav.scrollWidth > this.nav.clientWidth || this.nav.scrollHeight > this.nav.clientHeight)) {
      button2.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    if (!this.panels.has(sku)) this.render(sku);
    this.panels.get(sku).hidden = false;
  }
  fillOtherSkus(source) {
    var _a;
    if (!this.validate()) return;
    const additions = /* @__PURE__ */ new Map();
    let total = 0;
    for (const target2 of this.skus) {
      if (target2 === source) continue;
      const missing = missingQuantities(source, target2);
      if (missing.length) additions.set(target2, missing);
      total += missing.length;
      if (total > 2e3) return void new import_obsidian15.Notice("\u4E00\u6B21\u6700\u591A\u8865\u9F50 2000 \u6863");
    }
    if (!total) return void new import_obsidian15.Notice("\u5176\u4ED6 SKU \u5DF2\u5305\u542B\u8FD9\u4E9B\u4EF6\u6570\u548C\u6863\u6570");
    if (!confirm(
      "\u4E3A " + additions.size + " \u4E2A SKU \u8865\u9F50 " + total + " \u6863\uFF1F\u4EC5\u6309\u4EF6\u6570\u548C\u91CD\u590D\u6B21\u6570\u8FFD\u52A0\uFF0C\u4EF7\u683C\u548C\u5176\u4ED6\u5B57\u6BB5\u7559\u7A7A\uFF0C\u5DF2\u6709\u6863\u4F4D\u4FDD\u7559\u3002\u4FDD\u5B58\u4EA7\u54C1\u540E\u751F\u6548\u3002"
    ))
      return;
    for (const [target2, quantities2] of additions) {
      for (const qty of quantities2) target2.rows.push({ ...emptyRow(), qty });
      (_a = this.panels.get(target2)) == null ? void 0 : _a.remove();
      this.panels.delete(target2);
      this.label(target2);
    }
  }
  render(sku) {
    var _a;
    const panel = this.main.createEl("div");
    this.panels.set(sku, panel);
    const bar = panel.createEl("div", { cls: "pl-sku-bar" });
    bar.createEl("strong", { text: "\u89C4\u683C\u8D44\u6599" });
    bar.createEl("button", { text: "\u590D\u5236 SKU", attr: { title: "\u8FDE\u540C\u7F16\u7801\u3001\u6761\u5F62\u7801\u548C\u6240\u6709\u4EF7\u683C\u6863\u590D\u5236" } }).onclick = () => {
      if (this.check(panel)) this.insert(copySku(sku), this.skus.indexOf(sku) + 1);
    };
    bar.createEl("button", { text: "\u4EC5\u590D\u5236\u4EF6\u6570", attr: { title: "\u65B0\u589E\u7A7A\u767D SKU\uFF0C\u4EC5\u4FDD\u7559\u4EF6\u6570\u548C\u6863\u6570" } }).onclick = () => {
      if (this.check(panel)) this.insert(copyQuantities(sku), this.skus.indexOf(sku) + 1);
    };
    bar.createEl("button", { cls: "pl-btn-danger", text: "\u5220\u9664 SKU" }).onclick = () => {
      const modal = new import_obsidian15.Modal(this.app);
      modal.titleEl.setText("\u5220\u9664 SKU \u548C\u5168\u90E8\u4EF7\u683C\u6863\uFF1F");
      modal.contentEl.createEl("p", {
        text: "\u5C06\u79FB\u9664\u300C" + (sku.spec || "SKU " + (this.skus.indexOf(sku) + 1)) + "\u300D\u53CA\u5176 " + sku.rows.length + " \u4E2A\u4EF7\u683C\u6863\u3002\u4FDD\u5B58\u4EA7\u54C1\u540E\u751F\u6548\u3002"
      });
      const actions = modal.contentEl.createEl("div", { cls: "pl-editor-actions" });
      actions.createEl("button", { text: "\u53D6\u6D88" }).onclick = () => modal.close();
      actions.createEl("button", { cls: "mod-warning", text: "\u786E\u8BA4\u5220\u9664" }).onclick = () => {
        var _a2, _b, _c, _d;
        modal.close();
        const index = this.skus.indexOf(sku);
        this.skus.splice(index, 1);
        panel.remove();
        this.panels.delete(sku);
        this.refresh((_a2 = this.skus[index]) != null ? _a2 : this.skus[index - 1]);
        if (this.active) (_b = this.links.get(this.active)) == null ? void 0 : _b.focus();
        else (_d = (_c = this.blank.parentElement) == null ? void 0 : _c.querySelector(".pl-sku-bar button")) == null ? void 0 : _d.focus();
      };
      modal.open();
    };
    if (this.manage) fieldActions(panel, "sku", this.manage);
    for (const g of grouped(visibleFields("sku", this.fields), this.template)) {
      const section = g.name ? panel.createEl("details") : panel;
      if (section instanceof HTMLDetailsElement) {
        section.open = true;
        section.createEl("summary", { text: g.name });
      }
      const info = section.createEl("div", { cls: "pl-spec-grid" });
      for (const f of g.items) this.input(info, sku, f, () => this.label(sku));
    }
    const tools = panel.createEl("div", { cls: "pl-sku-bar" });
    if (this.manage) {
      button(panel, "\uFF0B \u6DFB\u52A0\u89C4\u683C\u5B57\u6BB5", () => this.manage("sku", "add"), "pl-field-more").after(tools);
      fieldActions(tools, "row", this.manage);
    } else tools.createEl("strong", { text: "\u4EF7\u683C\u6863" });
    tools.createEl("button", { text: "\u8865\u9F50\u5176\u4ED6 SKU \u4EF6\u6570" }).onclick = () => this.fillOtherSkus(sku);
    tools.createEl("button", { text: this.config.compact ? "\u5B8C\u6574\u6A21\u5F0F" : "\u7B80\u6D01\u6A21\u5F0F" }).onclick = () => {
      if (!this.validate()) return;
      this.showAll = false;
      this.config.compact = !this.config.compact;
      void this.saveLayout();
      this.resetPanels();
    };
    const add = tools.createEl("button", { text: "+ \u65B0\u589E\u6863\u4F4D" });
    const tips = panel.createEl("div", { cls: "pl-tier-tips", attr: { "aria-live": "polite" } });
    const scroll = panel.createEl("div", {
      cls: "pl-tier-scroll",
      attr: { tabindex: "0", "aria-label": "\u624B\u586B\u4EF7\u683C\u6863" }
    });
    const table = scroll.createEl("table", { cls: "pl-tiers" });
    const header = table.createEl("thead").createEl("tr");
    const layout = this.config.layouts.tier;
    const all = visibleFields("row", this.fields);
    const common2 = simpleLayout(this.fields, this.config);
    const full = this.showAll ? all : ordered(all, layout);
    const columns = (!this.showAll && this.config.compact ? ordered(full, common2) : full).sort(
      (a, b) => Number(b.key === "qty") - Number(a.key === "qty")
    );
    const groups = grouped(columns, this.template).filter((g) => g.name && g.items.some((f) => f.key !== "qty"));
    const collapse = /* @__PURE__ */ new Set();
    for (const g of groups) {
      const toggle2 = tools.createEl("button", { text: g.name });
      toggle2.setAttribute("aria-pressed", "true");
      toggle2.onclick = () => {
        if (!this.check(panel)) return;
        if (collapse.has(g.name)) collapse.delete(g.name);
        else collapse.add(g.name);
        toggle2.setAttribute("aria-pressed", String(!collapse.has(g.name)));
        update();
      };
    }
    let arrange;
    for (const f of columns) {
      const heading = header.createEl("th", {
        text: f.label + (((_a = this.template.rules[f.key]) == null ? void 0 : _a.required) ? " *" : "") + (unit(f) ? " (" + unit(f) + ")" : ""),
        attr: { scope: "col" }
      });
      if (this.manage) holdField(heading, () => this.manage("row", f.key));
    }
    const actionsHeader = header.createEl("th", { text: "\u64CD\u4F5C", attr: { scope: "col" } });
    if (this.manage)
      button(actionsHeader, "\uFF0B", () => this.manage("row", "add")).setAttribute("aria-label", "\u6DFB\u52A0\u4EF7\u683C\u6863\u5B57\u6BB5");
    const body = table.createEl("tbody");
    const update = () => {
      var _a2;
      for (const row of Array.from(table.rows))
        columns.forEach(
          (f, i) => {
            var _a3, _b;
            return row.cells[i].hidden = f.key !== "qty" && collapse.has((_b = (_a3 = this.template.rules[f.key]) == null ? void 0 : _a3.group) != null ? _b : "");
          }
        );
      arrange == null ? void 0 : arrange();
      const counts = /* @__PURE__ */ new Map();
      for (const row of sku.rows) counts.set(row.qty, ((_a2 = counts.get(row.qty)) != null ? _a2 : 0) + 1);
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
      actions.createEl("button", {
        text: "\u5220\u9664",
        cls: "pl-btn-danger",
        attr: { "aria-label": "\u5220\u9664\u6B64\u4EF7\u683C\u6863" }
      }).onclick = () => {
        var _a2;
        if (sku.rows.length < 2) return;
        const index2 = sku.rows.indexOf(row);
        sku.rows.splice(index2, 1);
        tr.remove();
        update();
        (_a2 = body.rows[Math.min(index2, sku.rows.length - 1)].querySelector("input")) == null ? void 0 : _a2.focus();
      };
      return tr;
    };
    const insertRow = (row, index) => {
      var _a2;
      sku.rows.splice(index, 0, row);
      const tr = addLine(row, index);
      update();
      scroll.scrollLeft = 0;
      (_a2 = tr.querySelector("input")) == null ? void 0 : _a2.select();
    };
    sku.rows.forEach(addLine);
    add.onclick = () => {
      const row = emptyRow();
      applyDefaults(row, all, this.template);
      insertRow(row, sku.rows.length);
    };
    arrange = bindColumns(table, [...columns.map((f) => f.key), ""], layout, () => {
      if (!this.validate()) return;
      if (!this.showAll && this.config.compact && common2.order)
        this.config.layouts.simple = { ...common2, order: layout.order };
      void this.saveLayout();
      this.resetPanels();
    });
    update();
  }
  input(parent, record, f, change) {
    var _a, _b;
    const label = parent.createEl(f.format ? "div" : "label", { cls: "pl-field-body" });
    const title = label.createEl("span", { text: f.label });
    if (this.manage) holdField(title, () => this.manage(f.scope, f.key));
    const input2 = f.wide || f.format === "images" ? label.createEl("textarea", { attr: { "aria-label": f.label, "data-field": f.key } }) : label.createEl("input", { type: "text", attr: { "aria-label": f.label, "data-field": f.key } });
    const rule = this.template.rules[f.key];
    const format2 = () => {
      const v = valueOf(record, f);
      if (f.format === "number" || f.format === "percent") return formatted(f, v);
      return typeof v === "number" && (rule == null ? void 0 : rule.digits) != null ? v.toFixed(rule.digits) + unit(f) : displayValue(record, f);
    };
    input2.value = format2();
    attributeInput(label, input2, f, false, this.optionAdded);
    fieldMedia(this.app, label, input2, f, this.upload);
    if (f.conditions || f.optionColors) input2.style.color = (_a = fieldColor(f, valueOf(record, f))) != null ? _a : "";
    input2.onfocus = () => {
      if (((rule == null ? void 0 : rule.digits) != null || f.format === "number" || f.format === "percent") && input2.validity.valid)
        input2.value = displayValue(record, f);
    };
    if (rule == null ? void 0 : rule.help) input2.title = rule.help;
    if (rule == null ? void 0 : rule.unit) label.createEl("small", { text: rule.unit });
    if (rule == null ? void 0 : rule.required) (_b = label.firstElementChild) == null ? void 0 : _b.append(" *");
    if (rule == null ? void 0 : rule.required) input2.setAttribute("aria-required", "true");
    input2.placeholder = f.kind === "discount" ? "\u5982 8\u6298" : f.kind === "percent" ? "\u5982 5%" : unit(f) || "\u2014";
    if (rule == null ? void 0 : rule.hint) input2.placeholder = rule.hint;
    if (f.kind !== "text") input2.inputMode = f.kind === "count" ? "numeric" : "decimal";
    input2.oninput = () => {
      try {
        Reflect.set(record, f.key, parseValue(input2.value, f));
        input2.setCustomValidity("");
        input2.removeAttribute("aria-invalid");
      } catch (error) {
        input2.setCustomValidity(error instanceof Error ? error.message : "\u683C\u5F0F\u6709\u8BEF");
        input2.setAttribute("aria-invalid", "true");
        return;
      }
      change();
    };
    input2.onblur = () => {
      if (input2.validity.valid) input2.value = format2();
      else new import_obsidian15.Notice(f.label + " \xB7 " + input2.validationMessage);
    };
    if (input2.tagName === "TEXTAREA") return;
    input2.onkeydown = (e) => {
      var _a2;
      if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.isComposing) return;
      const tr = input2.closest("tr");
      const target2 = e.shiftKey ? tr == null ? void 0 : tr.previousElementSibling : tr == null ? void 0 : tr.nextElementSibling;
      (_a2 = target2 == null ? void 0 : target2.querySelector('[data-field="' + f.key + '"]')) == null ? void 0 : _a2.select();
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
  constructor(app, product, options2) {
    var _a, _b, _c, _d, _e;
    super(app, options2.repository);
    this.fieldsChanged = false;
    this.collapsed = /* @__PURE__ */ new Set();
    this.uploadErrors = [];
    this.saving = false;
    this.saved = false;
    this.cancelling = false;
    /** 用户已通过取消按钮 / Esc / 关闭按钮关闭窗口 */
    this.closedByUser = false;
    this.cancelBtn = null;
    this.nameInput = null;
    this.manage = (level, action2) => {
      if (!this.repo || this.skuEditor && !this.skuEditor.validate()) return;
      manageFields(
        this.app,
        this.settings,
        this.template.id,
        level,
        this.repo.data.products,
        async (next) => {
          var _a, _b, _c, _d;
          const old = this.settings;
          const keys = new Set([...old.fields, ...old.skuFields].map((f) => f.key));
          const added = [...next.fields, ...next.skuFields].find((f) => !keys.has(f.key));
          const scroll = this.contentEl.scrollTop;
          const state = (_a = this.skuEditor) == null ? void 0 : _a.state();
          const candidate = deepClone(this.draft);
          try {
            applySetupChanges([candidate], old, { ...next, changes: (_d = next.changes) == null ? void 0 : _d.slice((_c = (_b = old.changes) == null ? void 0 : _b.length) != null ? _c : 0) });
          } catch (error) {
            new import_obsidian16.Notice(String(error));
            return false;
          }
          if (JSON.stringify(candidate) !== JSON.stringify(this.draft)) {
            Object.assign(this.draft, candidate);
          }
          this.settings = next;
          this.fieldsChanged = true;
          this.template = templateFor(next.config, this.draft, this.isNew);
          if (added && this.isNew && !("scope" in added)) applyDefaults(this.draft, [added], this.template);
          if (level === "product" || JSON.stringify(old.fields) !== JSON.stringify(next.fields)) this.buildFields();
          if (level !== "product" || this.draft.skus === candidate.skus || JSON.stringify(old.skuFields) !== JSON.stringify(next.skuFields))
            this.buildTiers(state);
          this.contentEl.scrollTop = scroll;
          if (added)
            requestAnimationFrame(() => {
              var _a2;
              if (!("scope" in added)) this.focusIssue(added.key);
              else if (this.draft.skus.length)
                this.focusIssue(
                  added.key,
                  (_a2 = state == null ? void 0 : state.id) != null ? _a2 : this.draft.skus[0].id,
                  added.scope === "row" ? 0 : void 0
                );
            });
          return true;
        },
        action2
      );
    };
    this.skuFields = options2.skuFields;
    this.fields = (_a = options2.fields) != null ? _a : PRODUCT_TEXT_FIELDS;
    this.isNew = (_b = options2.isNew) != null ? _b : !product;
    this.draft = product ? deepClone(normalizeCurrentProduct(product)) : emptyProduct();
    this.repo = options2.repository;
    this.settings = setup((_d = (_c = options2.repository) == null ? void 0 : _c.data) != null ? _d : {});
    this.expected = deepClone(this.settings);
    if (!options2.repository) {
      this.settings.fields = this.fields;
      this.settings.skuFields = (_e = this.skuFields) != null ? _e : this.settings.skuFields;
    }
    this.original = product && !this.isNew ? product : void 0;
    this.template = templateFor(this.settings.config, this.draft, this.isNew);
    if (!product) applyDefaults(this.draft, this.settings.fields, this.template);
    FACES.forEach((f) => {
      this.draft.images[f.key] = normalizeFaceImages(this.draft.images[f.key]);
    });
    this.onSave = options2.onSave;
    this.getExternalRefs = options2.getExternalRefs || (() => []);
    this.session = new AttachmentSession(createVaultAttachmentFs(app), getUploadFolder(app));
  }
  onOpen() {
    super.onOpen();
    const { contentEl } = this;
    this.titleEl.setText(this.isNew ? "\u65B0\u589E\u4EA7\u54C1" : "\u7F16\u8F91\u4EA7\u54C1");
    contentEl.addClass("pl-editor");
    this.section("\u57FA\u7840\u4FE1\u606F", (body) => {
      this.makeField(body, "\u4EA7\u54C1\u540D\u79F0", (f) => {
        const input2 = f.createEl("input", { type: "text", attr: { placeholder: "\u4F8B\u5982\uFF1A\u9189\u89E3\u6E05" } });
        input2.value = this.draft.name;
        input2.addEventListener("input", () => this.draft.name = input2.value);
        this.nameInput = input2;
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
    this.section("\u4EA7\u54C1\u5C5E\u6027", (body) => {
      if (this.repo) {
        const title = body.previousElementSibling;
        title.empty();
        fieldActions(title, "product", this.manage);
      }
      this.attrs = body;
      this.buildFields();
    });
    this.section("\u56FE\u7247\u4E0E\u89C6\u9891", (body) => {
      this.makeField(body, "\u516D\u9762\u56FE\uFF08\u53EF\u62D6\u5165\u56FE\u7247\uFF0C\u6216\u9009\u4E2D\u5BF9\u5E94\u533A\u57DF\u540E\u7C98\u8D34\uFF09", (f) => {
        const grid = f.createEl("div", { cls: "pl-face-grid" });
        FACES.forEach((face) => {
          if (!Array.isArray(this.draft.images[face.key])) {
            this.draft.images[face.key] = normalizeFaceImages(this.draft.images[face.key]);
          }
          const cell2 = grid.createEl("div", { cls: "pl-face-cell" });
          const title = cell2.createEl("div", { cls: "pl-face-title" });
          const thumbs = cell2.createEl("div", { cls: "pl-face-thumbs" });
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
                const first = thumb.createEl("button", {
                  cls: "pl-first",
                  text: "\u7F6E\u9876",
                  attr: { title: "\u8BBE\u4E3A\u8BE5\u9762\u7684\u7B2C\u4E00\u5F20\u56FE" }
                });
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
          const actions2 = cell2.createEl("div", { cls: "pl-face-actions" });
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
              new import_obsidian16.Notice("\u8BF7\u7B49\u672C\u6B21\u4E0A\u4F20\u6216\u4FDD\u5B58\u5B8C\u6210\u540E\u91CD\u8BD5");
              return;
            }
            const valid = files.filter(isSupportedImageFile);
            if (valid.length < files.length) new import_obsidian16.Notice("\u5DF2\u8DF3\u8FC7\u975E\u56FE\u7247\u6587\u4EF6");
            if (valid.length) void this.uploadLocalFiles(valid, localBtn, addImage);
          };
          fileInput.addEventListener("change", () => {
            upload(Array.from(fileInput.files || []));
            fileInput.value = "";
          });
          cell2.tabIndex = 0;
          cell2.setAttribute("aria-label", face.label + "\u56FE\u7247\uFF0C\u53EF\u62D6\u5165\u6216\u7C98\u8D34");
          cell2.addEventListener("dragover", (e) => {
            var _a;
            if ((_a = e.dataTransfer) == null ? void 0 : _a.types.includes("Files")) e.preventDefault();
          });
          cell2.addEventListener("drop", (e) => {
            var _a;
            if (!((_a = e.dataTransfer) == null ? void 0 : _a.files.length)) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.dataTransfer.files));
          });
          cell2.addEventListener("paste", (e) => {
            var _a;
            if (!((_a = e.clipboardData) == null ? void 0 : _a.files.length)) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.clipboardData.files));
          });
          const pick2 = actions2.createEl("button", { cls: "pl-face-pick", text: "\u9009\u62E9\u4ED3\u5E93\u56FE\u7247" });
          pick2.addEventListener("click", () => {
            new MediaPickerModal(this.app, IMAGE_EXT, addImage).open();
          });
          const addRow = cell2.createEl("div", { cls: "pl-face-add-row" });
          const input2 = addRow.createEl("input", {
            type: "text",
            attr: { placeholder: "\u7C98\u8D34\u56FE\u7247\u8DEF\u5F84 / \u94FE\u63A5\u540E\u6DFB\u52A0" }
          });
          const addBtn = addRow.createEl("button", { cls: "pl-face-pick", text: "\u6DFB\u52A0" });
          const commitInput = () => {
            const val = input2.value.trim();
            if (!val) return;
            addImage(val);
            input2.value = "";
          };
          addBtn.addEventListener("click", commitInput);
          input2.addEventListener("keydown", (e) => {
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
        const input2 = row.createEl("input", {
          type: "text",
          attr: { placeholder: "\u4ED3\u5E93\u8DEF\u5F84\u6216\u89C6\u9891\u94FE\u63A5" }
        });
        input2.value = this.draft.video;
        input2.addEventListener("input", () => {
          this.draft.video = input2.value;
          update();
        });
        const pick2 = row.createEl("button", { cls: "pl-face-pick", text: "\u9009\u62E9\u89C6\u9891" });
        pick2.addEventListener("click", () => {
          new MediaPickerModal(this.app, VIDEO_EXT, (path) => {
            this.draft.video = path;
            input2.value = path;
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
            new import_obsidian16.Notice("\u8BF7\u9009\u62E9\u89C6\u9891\u6587\u4EF6\uFF08" + VIDEO_EXT.join(" / ") + "\uFF09");
            return;
          }
          void this.uploadLocalFiles([file], localBtn, (path) => {
            this.draft.video = path;
            input2.value = path;
            update();
          });
        });
        update();
      });
    });
    this.section("SKU \u4E0E\u4EF7\u683C\u6863", (body) => {
      this.tiers = body;
      this.buildTiers();
    });
    const actions = contentEl.createEl("div", { cls: "pl-editor-actions" });
    const cancel = actions.createEl("button", { cls: "pl-btn", text: "\u53D6\u6D88" });
    this.cancelBtn = cancel;
    cancel.addEventListener("click", () => {
      if (this.saving) {
        new import_obsidian16.Notice("\u6B63\u5728\u4FDD\u5B58\uFF0C\u8BF7\u7B49\u5F85\u4FDD\u5B58\u7ED3\u679C");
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
  focusIssue(key, skuId, index) {
    var _a;
    if (skuId) {
      const sku = this.draft.skus.find((x) => x.id === skuId);
      const record = index === void 0 ? sku : sku == null ? void 0 : sku.rows[index];
      if (record) (_a = this.skuEditor) == null ? void 0 : _a.focusField(record, key);
      return;
    }
    const input2 = this.attrs.querySelector('[data-field="' + key + '"]');
    const box = input2 == null ? void 0 : input2.closest("details");
    if (box) box.open = true;
    input2 == null ? void 0 : input2.focus();
  }
  focusTier(skuId, index, key) {
    var _a;
    const sku = this.draft.skus.find((s) => s.id === skuId);
    if (sku == null ? void 0 : sku.rows[index]) (_a = this.skuEditor) == null ? void 0 : _a.focusField(sku.rows[index], key);
  }
  async handleSave(saveBtn) {
    var _a, _b;
    if (this.saving || this.closedByUser) return;
    if (!this.draft.name.trim()) {
      new import_obsidian16.Notice("\u8BF7\u586B\u5199\u4EA7\u54C1\u540D\u79F0");
      if (this.nameInput) this.nameInput.focus();
      return;
    }
    if (this.skuEditor && !this.skuEditor.validate()) return;
    if (this.settings && templateFor(this.settings.config, this.draft, this.isNew) !== this.template)
      this.switchTemplate();
    if (this.repo && !this.fieldsChanged) {
      const latest = setup(this.repo.data);
      const spec = (s) => JSON.stringify([s.fields, s.skuFields, s.config.templates]);
      if (spec(latest) !== spec(this.expected)) {
        const fields = new Map([...latest.fields, ...latest.skuFields].map((f) => [String(f.key), f]));
        for (const old of [...this.expected.fields, ...this.expected.skuFields]) {
          const current = fields.get(old.key);
          if (!current || current.removed !== old.removed || current.format !== old.format || "kind" in current && "kind" in old && current.kind !== old.kind) {
            new import_obsidian16.Notice("\u5B57\u6BB5\u5DF2\u79FB\u9664\u6216\u7C7B\u578B\u5DF2\u53D8\u5316\u3002\u5DF2\u4FDD\u7559\u8F93\u5165\uFF0C\u8BF7\u5148\u6838\u5BF9\u5B57\u6BB5\u914D\u7F6E\u3002");
            return;
          }
        }
        this.expected = deepClone(latest);
        this.settings = latest;
        this.template = templateFor(latest.config, this.draft, this.isNew);
        this.buildFields();
        this.buildTiers((_a = this.skuEditor) == null ? void 0 : _a.state());
        new import_obsidian16.Notice("\u5DF2\u540C\u6B65\u5B57\u6BB5\u914D\u7F6E\uFF0C\u8BF7\u6838\u5BF9\u540E\u518D\u6B21\u4FDD\u5B58\u3002");
        return;
      }
    }
    if (!this.checkRules()) return;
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
        new import_obsidian16.Notice("\u4EE5\u4E0B\u6587\u4EF6\u4E0A\u4F20\u5931\u8D25\uFF0C\u8349\u7A3F\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u5904\u7406\u540E\u91CD\u8BD5\uFF1A" + list);
        return;
      }
      const candidate = normalizeCurrentProduct({
        ...deepClone(this.draft),
        templateId: (_b = this.draft.templateId) != null ? _b : this.isNew && this.template && !this.template.categories.includes(this.draft.category.trim()) && this.template.id !== "base" ? this.template.id : void 0,
        updatedAt: Date.now()
      });
      let ok;
      if (this.repo && this.fieldsChanged) {
        ok = await this.repo.saveProductWithSetup(candidate, this.original, this.settings, this.expected);
        if (!ok && this.repo.lastError instanceof Error) throw this.repo.lastError;
      } else {
        if (this.repo) {
          const now = setup(this.repo.data);
          const schema = (s) => JSON.stringify([s.fields, s.skuFields, s.config.templates]);
          if (schema(now) !== schema(this.expected)) throw Error("\u5B57\u6BB5\u914D\u7F6E\u5DF2\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u4FDD\u7559\u8349\u7A3F\u5E76\u6838\u5BF9\u6700\u65B0\u8BBE\u7F6E");
        }
        ok = await this.onSave(candidate);
      }
      if (!ok) {
        new import_obsidian16.Notice("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8349\u7A3F\u4E0E\u9644\u4EF6\u5DF2\u4FDD\u7559\uFF0C\u53EF\u91CD\u8BD5");
        return;
      }
      this.session.commit();
      this.saved = true;
      this.draft = deepClone(candidate);
      new import_obsidian16.Notice(this.isNew ? "\u4EA7\u54C1\u5DF2\u6DFB\u52A0" : "\u4EA7\u54C1\u5DF2\u66F4\u65B0");
      if (!this.closedByUser) this.close();
    } catch (e) {
      new import_obsidian16.Notice("\u4FDD\u5B58\u5931\u8D25\uFF1A" + (e instanceof Error ? e.message : String(e)));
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
        new import_obsidian16.Notice("\u6E05\u7406\u9644\u4EF6\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.failed.map((f) => f.path).join("\u3001"));
      }
      if (report.ambiguous.length) {
        new import_obsidian16.Notice("\u4EE5\u4E0B\u9644\u4EF6\u5F52\u5C5E\u4E0D\u660E\u786E\uFF0C\u5DF2\u4FDD\u7559\uFF1A" + report.ambiguous.join("\u3001"));
      }
    } catch (e) {
      new import_obsidian16.Notice("\u6E05\u7406\u9644\u4EF6\u5F02\u5E38\uFF0C\u5DF2\u4FDD\u7559\u6587\u4EF6\uFF1A" + (e instanceof Error ? e.message : String(e)));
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
      new import_obsidian16.Notice("\u7F16\u8F91\u5668\u5DF2\u5173\u95ED\uFF0C\u65E0\u6CD5\u7EE7\u7EED\u4E0A\u4F20");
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
          new import_obsidian16.Notice(`\u4E0A\u4F20\u5931\u8D25\uFF08${name}\uFF09\uFF1A${msg}`);
        }
      }
      if (ok) new import_obsidian16.Notice(files.length > 1 ? `\u5DF2\u4E0A\u4F20 ${ok} \u4E2A\u6587\u4EF6` : "\u5DF2\u4E0A\u4F20");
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
  buildTiers(state) {
    if (!this.tiers) return;
    this.tiers.empty();
    this.skuFields = selected(this.settings.skuFields, this.template);
    this.skuEditor = new SkuEditor(
      this.app,
      this.tiers,
      this.draft.skus,
      this.skuFields,
      this.settings.config,
      this.template,
      this.repo,
      this.repo ? this.manage : void 0,
      state,
      this.uploadLocalFiles.bind(this),
      this.repo ? () => {
        this.fieldsChanged = true;
      } : void 0
    );
  }
  buildFields() {
    var _a;
    const root = this.attrs;
    root.empty();
    const c = this.settings.config;
    if (c.templates.length > 1) {
      const picker = root.createEl("select", { attr: { "aria-label": "\u4EA7\u54C1\u6A21\u677F" } });
      picker.add(
        new Option("\u81EA\u52A8\u5339\u914D \xB7 " + templateFor(c, { ...this.draft, templateId: void 0 }, this.isNew).name, "")
      );
      for (const t of c.templates) picker.add(new Option(t.name, t.id));
      picker.value = (_a = this.draft.templateId) != null ? _a : "";
      picker.onchange = () => {
        var _a2;
        if (this.skuEditor && !this.skuEditor.validate()) {
          picker.value = (_a2 = this.draft.templateId) != null ? _a2 : "";
          return;
        }
        this.draft.templateId = picker.value || void 0;
        this.switchTemplate();
      };
    }
    this.fields = selected(this.settings.fields, this.template);
    for (const g of grouped(this.fields, this.template)) {
      const parent = g.name ? root.createEl("details") : root;
      if (parent instanceof HTMLDetailsElement) {
        const id = this.template.id + "-" + g.name;
        parent.open = !this.collapsed.has(id);
        parent.ontoggle = () => {
          if (parent.open) this.collapsed.delete(id);
          else this.collapsed.add(id);
        };
        parent.createEl("summary", { text: g.name });
      }
      const grid = parent.createEl("div", { cls: "pl-form-grid" });
      for (const f of g.items) this.gridField(grid, f);
    }
    if (this.repo) button(root, "\uFF0B \u6DFB\u52A0\u4EA7\u54C1\u5C5E\u6027", () => this.manage("product", "add"), "pl-field-more");
  }
  switchTemplate() {
    var _a;
    const next = templateFor(this.settings.config, this.draft, this.isNew);
    if (next !== this.template && this.isNew) {
      for (const f of selected(this.settings.fields, next)) {
        if (!this.draft[f.key] && ((_a = next.rules[f.key]) == null ? void 0 : _a.initial)) this.draft[f.key] = next.rules[f.key].initial;
      }
    }
    this.template = next;
    this.buildFields();
    this.buildTiers();
  }
  checkRules() {
    var _a, _b, _c, _d;
    const warnings = /* @__PURE__ */ new Set();
    const old = this.original;
    const records = (p, f) => scope(f) === "product" ? [p] : scope(f) === "sku" ? p.skus : p.skus.flatMap((s) => s.rows);
    for (const f of [...this.fields, ...(_a = this.skuFields) != null ? _a : []]) {
      const rule = (_b = this.template.rules[f.key]) != null ? _b : {};
      if (!this.template.rules[f.key] && !("format" in f && f.format)) continue;
      const previous = old ? records(old, f) : [];
      const used = new Set(
        rule.duplicate ? (_c = this.repo) == null ? void 0 : _c.data.products.filter((p) => p.id !== this.draft.id).flatMap((p) => records(p, f).map((o) => valueOf(o, f))) : []
      );
      for (const [i, o] of records(this.draft, f).entries()) {
        const v = valueOf(o, f);
        const err = ruleError(v, rule, f);
        const label = f.label + ("scope" in f ? "\uFF08\u7B2C " + (i + 1) + " \u9879\uFF09" : "");
        if (err) {
          if (previous[i] && v === valueOf(previous[i], f)) warnings.add(label + " " + err + "\uFF08\u65E7\u503C\uFF09");
          else {
            new import_obsidian16.Notice(label + " " + err);
            if ("scope" in f) (_d = this.skuEditor) == null ? void 0 : _d.focusField(o, f.key);
            else this.focusIssue(f.key);
            return false;
          }
        }
        if (rule.duplicate && v != null && v !== "") {
          if (used.has(v)) warnings.add(label + " \u6709\u91CD\u590D\u503C");
          used.add(v);
        }
      }
    }
    return !warnings.size || confirm([...warnings].join("\n") + "\n\u4ECD\u8981\u4FDD\u5B58\uFF1F");
  }
  gridField(grid, meta) {
    var _a, _b;
    const cell2 = grid.createEl(meta.format ? "div" : "label", {
      cls: "pl-grid-field" + (meta.wide ? " is-wide" : "")
    });
    const title = cell2.createEl("span", { cls: "pl-field-label", text: meta.label });
    if (this.repo) holdField(title, () => this.manage("product", meta.key));
    const input2 = meta.wide || meta.format === "images" ? cell2.createEl("textarea", { cls: "pl-textarea", attr: { rows: "2" } }) : cell2.createEl("input", { type: "text" });
    const r = this.template.rules[meta.key];
    input2.dataset.field = meta.key;
    input2.setAttribute("aria-label", meta.label);
    input2.placeholder = (r == null ? void 0 : r.hint) || "\u624B\u52A8\u586B\u5199";
    if (r == null ? void 0 : r.required) (_a = cell2.firstElementChild) == null ? void 0 : _a.append(" *");
    if (r == null ? void 0 : r.required) input2.setAttribute("aria-required", "true");
    if (r == null ? void 0 : r.help) cell2.createEl("small", { text: r.help });
    if (meta.key === "category")
      input2.onchange = () => {
        if (!this.draft.templateId && templateFor(this.settings.config, this.draft, this.isNew) !== this.template && (!this.skuEditor || this.skuEditor.validate()))
          this.switchTemplate();
      };
    input2.value = (_b = this.draft[meta.key]) != null ? _b : "";
    attributeInput(
      cell2,
      input2,
      meta,
      false,
      this.repo ? () => {
        this.fieldsChanged = true;
      } : void 0
    );
    fieldMedia(this.app, cell2, input2, meta, this.uploadLocalFiles.bind(this));
    input2.addEventListener("input", () => {
      this.draft[meta.key] = normalizedInput(meta, input2.value);
    });
  }
};

// src/ui/library.ts
var ProductLibraryView = class extends import_obsidian17.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.fields = activeFields();
    this.groups = [];
    this.matched = 0;
    this.searchFrame = 0;
    this.overrides = {};
    this.local = /* @__PURE__ */ new Map();
    this.priceUpdates = /* @__PURE__ */ new WeakMap();
    this.defer = (target2, paint) => {
      var _a;
      this.priceUpdates.set(target2, paint);
      if (this.plugin.repository.data.products.length < 80 || typeof IntersectionObserver === "undefined") {
        paint();
        return;
      }
      (_a = this.observer) != null ? _a : this.observer = new IntersectionObserver(
        (entries) => {
          var _a2, _b;
          for (const e of entries)
            if (e.isIntersecting) {
              (_a2 = this.observer) == null ? void 0 : _a2.unobserve(e.target);
              e.target.classList.remove("pl-pending");
              (_b = this.priceUpdates.get(e.target)) == null ? void 0 : _b();
            }
        },
        { rootMargin: "500px" }
      );
      target2.classList.add("pl-pending");
      this.observer.observe(target2);
    };
    this.cards = /* @__PURE__ */ new Map();
    this.query = "";
    this.filter = emptyFilter();
    this.grid = null;
    this.countEl = null;
    this.filterBtn = null;
    this.activeView = "";
    this.selecting = false;
    this.picked = /* @__PURE__ */ new Set();
    this.tableOrder = [];
    this.plugin = plugin;
    const vm = plugin.repository.data.viewMode;
    this.viewMode = VIEW_MODES.includes(vm) ? vm : "masonry";
  }
  clearCards() {
    var _a;
    (_a = this.observer) == null ? void 0 : _a.disconnect();
    this.cards.clear();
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
    this.clearCards();
    this.disposeTable();
    this.grid = null;
    if (this.searchFrame) cancelAnimationFrame(this.searchFrame);
    this.searchFrame = 0;
    this.contentEl.empty();
  }
  disposeTable() {
    var _a;
    (_a = this.table) == null ? void 0 : _a.dispose();
    this.table = void 0;
  }
  refreshFromRepository() {
    var _a, _b, _c, _d;
    const previous = this.settings;
    this.settings = setup(this.plugin.repository.data);
    this.fields = activeFields(this.plugin.repository.data.fields);
    const state = currentFilters(
      this.plugin.repository.data.products,
      ordered(this.fields, this.settings.config.layouts.filter),
      this.filter
    );
    if (state.filter.conditions)
      state.filter.conditions = state.filter.conditions.filter(
        (c) => this.available().some((f) => f.key === c.key)
      );
    if (!this.activeView) this.filter = state.filter;
    this.groups = state.groups;
    const products = this.plugin.repository.data.products;
    const live = new Set(products.map((p) => p.id));
    for (const id of this.picked) if (!live.has(id)) this.picked.delete(id);
    for (const id of this.local.keys()) if (!live.has(id)) this.local.delete(id);
    const changed = JSON.stringify(previous) !== JSON.stringify(this.settings);
    if (this.activeView && !((_a = this.settings.config.savedViews) == null ? void 0 : _a.some((v) => v.id === this.activeView))) {
      this.activeView = "";
      this.filter = emptyFilter();
      this.search.value = this.query = "";
      this.tableSort = void 0;
    }
    if (changed && this.viewsBar) this.drawViews();
    if (changed) {
      if (!this.activeView) this.overrides = {};
      this.local.clear();
    }
    if (changed || this.viewMode === "table") this.clearCards();
    else {
      const old = new Map([...this.cards.keys()].map((p) => [p.id, p]));
      const retained = /* @__PURE__ */ new Map();
      for (const p of products) {
        const before = old.get(p.id);
        if (before && (before === p || JSON.stringify(before) === JSON.stringify(p))) {
          const node = this.cards.get(before);
          retained.set(p, node);
          this.cards.delete(before);
        }
      }
      for (const node of this.cards.values()) {
        const target2 = node.querySelector(".pl-rates");
        if (target2) (_b = this.observer) == null ? void 0 : _b.unobserve(target2);
        node.remove();
      }
      this.cards = retained;
    }
    if (this.grid) {
      const prev = changed ? this.grid.querySelector(".pl-sheet-scroll") : null;
      if (changed) {
        this.disposeTable();
        this.grid.empty();
      }
      this.renderStage();
      if (prev)
        (_c = this.grid.querySelector(".pl-sheet-scroll")) == null ? void 0 : _c.scrollTo(prev.scrollLeft, prev.scrollTop);
      (_d = this.panel) == null ? void 0 : _d.refresh(this.groups, this.filter, this.matched);
    }
  }
  syncPriceModes() {
    var _a, _b;
    if (!this.priceModes) return;
    this.priceModes.hidden = this.viewMode === "table";
    const current = mode((_b = this.overrides.price) != null ? _b : (_a = this.settings.config.layouts[this.viewMode]) == null ? void 0 : _a.price);
    this.priceModes.querySelectorAll("button").forEach((button2) => {
      const active = button2.dataset.mode === current;
      button2.classList.toggle("is-active", active);
      button2.setAttribute("aria-pressed", String(active));
    });
  }
  buildToolbar() {
    const bar = this.contentEl.createEl("div", { cls: "pl-toolbar" });
    const title = bar.createEl("div", { cls: "pl-toolbar-title" });
    (0, import_obsidian17.setIcon)(title.createEl("span", { cls: "pl-toolbar-icon" }), "library-big");
    title.createEl("span", { text: "\u4EA7\u54C1\u5E93" });
    this.countEl = title.createEl("span", { cls: "pl-count", attr: { "aria-live": "polite" } });
    this.viewsBar = bar.createEl("div", { cls: "pl-saved-views", attr: { "aria-label": "\u5DF2\u4FDD\u5B58\u89C6\u56FE" } });
    this.drawViews();
    const actions = bar.createEl("div", { cls: "pl-toolbar-actions" });
    const box = actions.createEl("div", { cls: "pl-search-box" });
    (0, import_obsidian17.setIcon)(box.createEl("span"), "search");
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
      if (!this.searchFrame)
        this.searchFrame = requestAnimationFrame(() => {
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
    (0, import_obsidian17.setIcon)(reload.createEl("span"), "refresh-cw");
    reload.createEl("span", { text: "\u5237\u65B0" });
    reload.onclick = async () => {
      if (reload.disabled) return;
      if (this.plugin.loadError) {
        new import_obsidian17.Notice("\u542F\u52A8\u65F6\u672A\u80FD\u52A0\u8F7D\u4EA7\u54C1\u5E93\uFF0C\u8BF7\u4FEE\u590D\u6570\u636E\u540E\u91CD\u65B0\u52A0\u8F7D\u63D2\u4EF6");
        return;
      }
      reload.disabled = true;
      reload.setAttribute("aria-busy", "true");
      const repo = this.plugin.repository;
      try {
        const ok = await repo.refresh(() => this.plugin.loadData());
        if (ok) new import_obsidian17.Notice("\u5DF2\u5237\u65B0 \xB7 " + repo.data.products.length + " \u4EF6\u4EA7\u54C1");
        else
          new import_obsidian17.Notice(
            "\u672A\u5237\u65B0\uFF0C\u4FDD\u7559\u5F53\u524D\u6570\u636E\u3002" + (repo.lastError instanceof Error ? repo.lastError.message : "\u8BF7\u68C0\u67E5\u6587\u4EF6")
          );
      } finally {
        reload.disabled = false;
        reload.removeAttribute("aria-busy");
      }
    };
    const settings = title.createEl("button", {
      cls: "pl-btn pl-open-settings",
      attr: { title: "\u4EA7\u54C1\u5E93\u8BBE\u7F6E", "aria-label": "\u4EA7\u54C1\u5E93\u8BBE\u7F6E", "aria-haspopup": "dialog" }
    });
    (0, import_obsidian17.setIcon)(settings.createEl("span"), "settings");
    settings.createEl("span", { text: "\u8BBE\u7F6E" });
    settings.disabled = !!this.plugin.loadError;
    settings.onclick = async () => {
      var _a;
      if (((_a = this.table) == null ? void 0 : _a.editing()) && !await this.table.ready()) return;
      this.plugin.openLibrarySettings();
    };
    const addBtn = title.createEl("button", { cls: "pl-btn pl-btn-primary" });
    (0, import_obsidian17.setIcon)(addBtn.createEl("span"), "plus");
    addBtn.createEl("span", { text: "\u65B0\u589E\u4EA7\u54C1" });
    addBtn.onclick = () => this.openEditor(null);
    this.filterBtn = actions.createEl("button", {
      cls: "pl-btn",
      attr: { "aria-haspopup": "dialog", "aria-label": "\u7B5B\u9009\u4EA7\u54C1" }
    });
    (0, import_obsidian17.setIcon)(this.filterBtn.createEl("span"), "sliders-horizontal");
    this.filterBtn.createEl("span", { text: "\u7B5B\u9009" });
    this.filterBtn.onclick = () => this.openFilters();
    const prices = this.pricesButton = actions.createEl("button", {
      cls: "pl-btn pl-window-prices",
      attr: { title: "\u5F53\u524D\u7A97\u53E3\u4EF7\u683C", "aria-label": "\u5F53\u524D\u7A97\u53E3\u4EF7\u683C" }
    });
    (0, import_obsidian17.setIcon)(prices.createEl("span"), "tags");
    prices.createEl("span", { text: "\u4EF7\u683C" });
    const refreshPrices = () => {
      this.syncPriceModes();
      for (const node of this.cards.values()) {
        const target2 = node.querySelector(".pl-rates");
        if (!target2 || target2.classList.contains("pl-pending")) continue;
        const paint = this.priceUpdates.get(target2);
        if (!paint) continue;
        if (target2.hidden) target2.hidden = false;
        this.defer(target2, paint);
      }
    };
    const switcher = this.priceModes = actions.createEl("div", {
      cls: "pl-price-modes pl-segments",
      attr: { role: "group", "aria-label": "\u4EF7\u683C\u5C55\u793A\u6A21\u5F0F" }
    });
    for (const [key, label, title2] of [
      ["matrix", "A", "A \u6A21\u5F0F \xB7 \u4EF7\u683C\u77E9\u9635"],
      ["segment", "B", "B \u6A21\u5F0F \xB7 \u5206\u6BB5\u5207\u6362"]
    ]) {
      const button2 = switcher.createEl("button", {
        text: label,
        attr: { title: title2, "aria-label": title2, "data-mode": key }
      });
      button2.onclick = () => {
        if (button2.getAttribute("aria-pressed") === "true") return;
        this.overrides.price = key;
        refreshPrices();
      };
    }
    prices.onclick = () => {
      var _a;
      return chooser(
        this.app,
        this.settings.skuFields,
        (_a = this.settings.config.layouts[this.viewMode]) != null ? _a : {},
        this.overrides,
        quantities(this.plugin.repository.data.products.flatMap((p) => p.skus)),
        (next) => {
          for (const key of Object.keys(this.overrides)) Reflect.deleteProperty(this.overrides, key);
          Object.assign(this.overrides, next);
          for (const local of this.local.values()) {
            delete local.qty;
            delete local.secondary;
            delete local.source;
            delete local.price;
          }
          refreshPrices();
        }
      );
    };
    const modes = actions.createEl("div", {
      cls: "pl-mode-group pl-segments",
      attr: { role: "group", "aria-label": "\u5C55\u793A\u65B9\u5F0F" }
    });
    const modeDefs = [
      { key: "masonry", label: "\u5361\u7247", icon: "panels-top-left" },
      { key: "grid", label: "\u7F51\u683C", icon: "layout-grid" },
      { key: "list", label: "\u5217\u8868", icon: "list" },
      { key: "table", label: "\u8868\u683C", icon: "table-2" }
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl("button", {
        cls: "pl-mode-btn" + (this.viewMode === m.key ? " is-active" : ""),
        attr: {
          title: m.label + "\u6A21\u5F0F",
          "aria-label": m.label + "\u6A21\u5F0F",
          "aria-pressed": String(this.viewMode === m.key)
        }
      });
      (0, import_obsidian17.setIcon)(b.createEl("span", { cls: "pl-mode-icon" }), m.icon);
      b.createEl("span", { cls: "pl-mode-label", text: m.label });
      b.addEventListener("click", async () => {
        var _a, _b, _c;
        if (this.viewMode === m.key) return;
        if (((_a = this.table) == null ? void 0 : _a.editing()) && !await this.table.ready()) return;
        if (this.table)
          this.tablePosition = { ...this.table.position(), filter: JSON.stringify([this.query, this.filter]) };
        const rebuild = this.viewMode === "table" || m.key === "table";
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll(".pl-mode-btn").forEach((el) => {
          el.removeClass("is-active");
          el.setAttribute("aria-pressed", "false");
        });
        b.addClass("is-active");
        b.setAttribute("aria-pressed", "true");
        const customCards = ["grid", "list", "masonry"].some((v) => v in this.settings.config.layouts);
        if (rebuild || customCards) {
          if (customCards) this.clearCards();
          prices.hidden = m.key === "table";
          this.disposeTable();
          (_b = this.grid) == null ? void 0 : _b.empty();
          this.renderStage();
        } else {
          (_c = this.grid) == null ? void 0 : _c.setAttribute("data-mode", m.key);
          this.syncPriceModes();
        }
      });
    });
    const multi = button(
      actions,
      "\u591A\u9009",
      () => {
        this.selecting = !this.selecting;
        multi.setAttribute("aria-pressed", String(this.selecting));
        multi.setText(this.selecting ? "\u9000\u51FA\u591A\u9009" : "\u591A\u9009");
        if (!this.selecting) this.picked.clear();
        this.renderStage();
      },
      "pl-btn"
    );
    const exportBtn = actions.createEl("button", {
      cls: "pl-btn pl-export",
      attr: { title: "\u5BFC\u51FA CSV", "aria-label": "\u5BFC\u51FA CSV" }
    });
    (0, import_obsidian17.setIcon)(exportBtn.createEl("span"), "download");
    exportBtn.createEl("span", { text: "\u5BFC\u51FA" });
    exportBtn.onclick = () => this.exportCsv();
    const more = actions.createEl("button", {
      cls: "pl-btn pl-more",
      attr: { title: "\u66F4\u591A", "aria-label": "\u66F4\u591A" }
    });
    (0, import_obsidian17.setIcon)(more, "more-horizontal");
    more.addEventListener("click", (e) => this.showMoreMenu(e));
    this.pickBar = bar.createEl("div", { cls: "pl-flex pl-x-pick" });
    this.pickCount = this.pickBar.createEl("span");
    for (const op of ["\u5168\u9009\u5F53\u524D\u7ED3\u679C", "\u53CD\u9009", "\u6E05\u7A7A"])
      button(this.pickBar, op, () => {
        if (op === "\u6E05\u7A7A") this.picked.clear();
        else for (const p of this.getFiltered()) this.pick(p.id, op === "\u5168\u9009\u5F53\u524D\u7ED3\u679C" || !this.picked.has(p.id));
        this.renderStage();
      });
    button(
      this.pickBar,
      "\u5BFC\u51FA\u6240\u9009",
      () => this.picked.size ? this.exportCsv() : new import_obsidian17.Notice("\u8BF7\u5148\u9009\u62E9\u4EA7\u54C1"),
      "mod-cta"
    );
    this.chips = bar.createEl("div", { cls: "pl-filters" });
  }
  drawViews() {
    var _a;
    const bar = this.viewsBar;
    bar.empty();
    const add = (name, v) => {
      var _a2;
      const b = button(bar, name, () => this.applyView(v));
      b.setAttribute("aria-pressed", String(this.activeView === ((_a2 = v == null ? void 0 : v.id) != null ? _a2 : "")));
    };
    add("\u5168\u90E8\u4EA7\u54C1");
    for (const v of (_a = this.settings.config.savedViews) != null ? _a : []) add(v.name, v);
    button(bar, "\uFF0B \u4FDD\u5B58\u89C6\u56FE", () => this.manageView());
    if (this.activeView)
      button(
        bar,
        "\u7BA1\u7406",
        () => {
          var _a2;
          return this.manageView((_a2 = this.settings.config.savedViews) == null ? void 0 : _a2.find((v) => v.id === this.activeView));
        }
      );
  }
  async applyView(v) {
    var _a, _b, _c, _d, _e, _f, _g;
    if (((_a = this.table) == null ? void 0 : _a.editing()) && !await this.table.ready()) return;
    this.tablePosition = void 0;
    this.activeView = (_b = v == null ? void 0 : v.id) != null ? _b : "";
    this.tableSort = v == null ? void 0 : v.sort;
    this.query = this.search.value = (_c = v == null ? void 0 : v.query) != null ? _c : "";
    this.filter = v ? clone(v.filter) : emptyFilter();
    this.overrides = clone((_d = v == null ? void 0 : v.prices) != null ? _d : {});
    this.local.clear();
    this.clearCards();
    this.disposeTable();
    (_e = this.grid) == null ? void 0 : _e.empty();
    if (v && this.viewMode !== v.mode)
      (_f = this.contentEl.querySelectorAll(".pl-mode-btn")[VIEW_MODES.indexOf(v.mode)]) == null ? void 0 : _f.click();
    this.drawViews();
    this.renderStage();
    if (v)
      (_g = this.viewsBar.querySelector("[aria-pressed=true]")) == null ? void 0 : _g.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  manageView(view) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
    const modal = new import_obsidian17.Modal(this.app), el = modal.contentEl;
    modal.titleEl.setText(view ? "\u7BA1\u7406\u89C6\u56FE" : "\u4FDD\u5B58\u5F53\u524D\u89C6\u56FE");
    const draft = clone(this.settings), expected = JSON.stringify(this.settings);
    const list = (_b = (_a = draft.config).savedViews) != null ? _b : _a.savedViews = [];
    const name = input(el, "\u540D\u79F0", (_c = view == null ? void 0 : view.name) != null ? _c : "", () => {
    });
    el.createEl("p", { text: "\u4FDD\u5B58\u641C\u7D22\u3001\u7B5B\u9009\u3001\u89C6\u56FE\u6A21\u5F0F\u548C\u7A97\u53E3\u4EF7\u683C\u8BBE\u7F6E\u3002\u4EA7\u54C1\u968F\u8D44\u6599\u66F4\u65B0\uFF0C\u5355\u5361\u4E34\u65F6\u8C03\u6574\u4E0D\u4F1A\u4FDD\u5B58\u3002" });
    const layout = draft.config.layouts[this.viewMode];
    const snapshot = {
      id: (_d = view == null ? void 0 : view.id) != null ? _d : uid(),
      name: "",
      query: this.query,
      filter: clone(this.filter),
      mode: this.viewMode,
      prices: {
        price: mode(layout == null ? void 0 : layout.price),
        source: (_e = layout == null ? void 0 : layout.source) != null ? _e : "tmallPrice",
        secondary: (_g = (_f = layout == null ? void 0 : layout.appearance) == null ? void 0 : _f.secondary) != null ? _g : [],
        ...clone(this.overrides)
      }
    };
    if (this.viewMode === "table") snapshot.sort = this.tableSort;
    else {
      snapshot.density = (_i = (_h = view == null ? void 0 : view.density) != null ? _h : layout == null ? void 0 : layout.density) != null ? _i : "normal";
      snapshot.image = (_k = (_j = view == null ? void 0 : view.image) != null ? _j : layout == null ? void 0 : layout.image) != null ? _k : true;
      select(
        el,
        "\u5361\u7247\u5BC6\u5EA6",
        { normal: "\u6807\u51C6", tight: "\u7D27\u51D1", loose: "\u5BBD\u677E" },
        snapshot.density,
        (v) => snapshot.density = v
      );
      check(el, "\u663E\u793A\u56FE\u7247", snapshot.image, (v) => snapshot.image = v);
    }
    const save = async (action2) => {
      const next = action2 === "rename" && view ? clone(view) : snapshot;
      next.name = name.value.trim();
      if (action2 !== "delete" && (!next.name || next.name === "\u5168\u90E8\u4EA7\u54C1" || list.some((x) => x.id !== next.id && x.name === next.name)))
        return void new import_obsidian17.Notice("\u8BF7\u586B\u5199\u4E0D\u91CD\u590D\u7684\u89C6\u56FE\u540D\u79F0");
      if (action2 === "delete" && !confirm("\u5220\u9664\u89C6\u56FE\u300C" + view.name + "\u300D\uFF1F\u4EA7\u54C1\u8D44\u6599\u4F1A\u4FDD\u7559\u3002")) return;
      draft.config.savedViews = action2 === "delete" ? list.filter((x) => x.id !== next.id) : view ? list.map((v) => v.id === next.id ? next : v) : [...list, next];
      el.inert = true;
      const repo = this.plugin.repository;
      if (!await repo.saveSetup(draft, expected)) {
        el.inert = false;
        new import_obsidian17.Notice(String(repo.lastError));
        return;
      }
      modal.close();
      this.applyView(action2 === "delete" ? void 0 : next);
    };
    const bar = flex(el);
    if (view) {
      button(bar, "\u5220\u9664\u89C6\u56FE", () => void save("delete"));
      button(bar, "\u4EC5\u6539\u540D", () => void save("rename"));
    }
    button(bar, "\u53D6\u6D88", () => modal.close());
    button(bar, view ? "\u7528\u5F53\u524D\u6761\u4EF6\u66F4\u65B0" : "\u4FDD\u5B58\u89C6\u56FE", () => void save("save"), "mod-cta");
    modal.open();
    name.focus();
  }
  updateFilterIndicator() {
    var _a, _b, _c, _d;
    this.chips.empty();
    const saved = (_a = this.settings.config.savedViews) == null ? void 0 : _a.find((v) => v.id === this.activeView);
    if (saved) {
      const hidden = [this.overrides.source, ...(_b = this.overrides.secondary) != null ? _b : [], (_c = this.tableSort) == null ? void 0 : _c.key].filter(
        (k) => this.settings.skuFields.some((f) => f.key === k && f.removed) || this.settings.fields.some((f) => f.key === k && f.removed)
      );
      if (hidden.length) this.chips.createEl("span", { text: "\u89C6\u56FE\u5B57\u6BB5\u5DF2\u505C\u7528 \xB7 " + hidden.join("\u3001") });
    }
    const blocked = this.unavailableFilters();
    if (blocked.length)
      this.chips.createEl("span", { text: "\u7B5B\u9009\u5B57\u6BB5\u4E0D\u53EF\u7528\uFF0C\u5DF2\u6682\u505C\u5339\u914D \xB7 " + blocked.join("\u3001") });
    for (const { key, label } of this.groups) {
      const value2 = this.filter[key];
      if (!value2) continue;
      const chip = this.chips.createEl("button", {
        cls: "pl-filter-chip",
        text: label + " \xB7 " + value2 + " \xD7",
        attr: { "aria-label": "\u79FB\u9664" + label + "\u7B5B\u9009 " + value2 }
      });
      chip.addEventListener("click", () => {
        var _a2;
        this.filter[key] = "";
        this.renderStage();
        (_a2 = this.filterBtn) == null ? void 0 : _a2.focus();
      });
    }
    (_d = this.filter.conditions) == null ? void 0 : _d.forEach((c, i) => {
      const f = this.available().find((f2) => f2.key === c.key);
      this.chips.createEl("button", {
        cls: "pl-filter-chip",
        text: [f == null ? void 0 : f.label, c.op, c.value, c.end, "\xD7"].filter(Boolean).join(" ")
      }).onclick = () => {
        this.filter.conditions.splice(i, 1);
        this.renderStage();
      };
    });
    if (this.filter.incomplete) {
      this.chips.createEl("button", { cls: "pl-filter-chip", text: "\u8D44\u6599\u5F85\u6838\u5BF9 \xD7" }).onclick = () => {
        var _a2;
        this.filter.incomplete = false;
        this.renderStage();
        (_a2 = this.filterBtn) == null ? void 0 : _a2.focus();
      };
    }
    if (isFilterActive(this.filter)) {
      this.chips.createEl("button", { cls: "pl-clear", text: "\u6E05\u9664\u7B5B\u9009" }).onclick = () => {
        var _a2;
        this.filter = emptyFilter();
        this.renderStage();
        (_a2 = this.filterBtn) == null ? void 0 : _a2.focus();
      };
    }
    if (this.filterBtn) this.filterBtn.toggleClass("is-filtered", isFilterActive(this.filter));
  }
  available() {
    return ordered(allFields(this.settings), this.settings.config.layouts.filter);
  }
  openFilters() {
    this.panel = new FilterPanel(
      this.app,
      this.groups,
      this.filter,
      this.matched,
      (filter) => {
        this.filter = filter;
        this.renderStage();
        return this.matched;
      },
      () => {
        var _a;
        this.panel = void 0;
        (_a = this.filterBtn) == null ? void 0 : _a.focus();
      },
      () => this.available()
    );
    this.panel.open();
  }
  pick(id, on) {
    if (on) this.picked.add(id);
    else this.picked.delete(id);
    this.pickCount.setText("\u5DF2\u9009 " + this.picked.size + " \u4EF6\u4EA7\u54C1");
  }
  exportCsv(product) {
    exportPanel(
      this.app,
      this.plugin.repository,
      () => this.getFiltered(),
      this.picked,
      this.viewMode === "table" ? this.tableOrder : [],
      product == null ? void 0 : product.id
    );
  }
  reviewData() {
    const repo = this.plugin.repository;
    const modal = new import_obsidian17.Modal(this.app);
    modal.titleEl.setText("\u5168\u5E93\u89C4\u5219\u6838\u5BF9");
    const draw = () => {
      const root = modal.contentEl;
      root.empty();
      const issues = review(repo.data.products, setup(repo.data));
      root.createEl("p", {
        text: issues.length ? new Set(issues.map((x) => x.product.id)).size + " \u4EF6\u4EA7\u54C1 \xB7 " + issues.length + " \u9879\u5F85\u6838\u5BF9" : "\u672A\u53D1\u73B0\u8FDD\u53CD\u5F53\u524D\u6A21\u677F\u89C4\u5219\u7684\u8D44\u6599\u3002"
      });
      root.createEl("small", { text: "\u68C0\u67E5\u5DF2\u8BBE\u7F6E\u7684\u5FC5\u586B\u3001\u6570\u503C\u8303\u56F4\u4E0E\u91CD\u590D\u63D0\u9192\u3002\u91CD\u590D\u503C\u5141\u8BB8\u4FDD\u7559\u3002" });
      let end = 0;
      const more = button(root, "\u663E\u793A\u66F4\u591A", () => append());
      const append = () => {
        const page = issues.slice(end, end + 50);
        for (const x of page) {
          const item = button(
            root,
            [x.product.name, x.label, x.reason].join(" \xB7 "),
            () => {
              modal.close();
              const editor = this.openEditor(x.product);
              editor == null ? void 0 : editor.focusIssue(x.key, x.skuId, x.index);
            },
            "pl-review-item"
          );
          more.before(item);
        }
        end += page.length;
        more.hidden = end >= issues.length;
      };
      append();
    };
    const unsubscribe = repo.subscribe(draw);
    modal.onClose = unsubscribe;
    modal.open();
    draw();
  }
  showMoreMenu(evt) {
    const menu = new import_obsidian17.Menu();
    menu.addItem(
      (item) => item.setTitle("\u5168\u5E93\u89C4\u5219\u6838\u5BF9").setIcon("list-checks").onClick(() => this.reviewData())
    );
    menu.addItem(
      (item) => item.setTitle("\u5B8C\u6574 JSON \u5907\u4EFD").setIcon("download").onClick(() => backup(this.app, this.plugin.repository))
    );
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
      new import_obsidian17.Notice("\u5DF2\u8F7D\u5165\u793A\u4F8B\u6570\u636E");
    } else {
      new import_obsidian17.Notice("\u8F7D\u5165\u793A\u4F8B\u6570\u636E\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
    }
  }
  unavailableFilters() {
    var _a;
    if (!this.activeView) return [];
    const keys = new Set(this.available().map((f) => f.key));
    return [
      .../* @__PURE__ */ new Set([
        ...Object.entries(this.filter).filter(
          ([k, v]) => v && typeof v === "string" && k !== "skuQuery" && !this.groups.some((g) => g.key === k)
        ).map(([k]) => k),
        ...((_a = this.filter.conditions) != null ? _a : []).filter((c) => !keys.has(c.key)).map((c) => c.key)
      ])
    ];
  }
  getFiltered() {
    if (this.unavailableFilters().length) return [];
    return filterProducts(
      this.plugin.repository.data.products,
      this.filter,
      this.query,
      this.fields,
      this.plugin.repository.data.skuFields
    );
  }
  renderStage() {
    var _a, _b, _c, _d, _e, _f;
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute("data-mode", this.viewMode);
    const appearance = (_a = this.settings.config.layouts[this.viewMode]) == null ? void 0 : _a.appearance;
    this.grid.style.setProperty("--pl-width", (appearance == null ? void 0 : appearance.width) ? appearance.width + "px" : "");
    this.grid.style.setProperty("--pl-gap", (appearance == null ? void 0 : appearance.gap) != null ? appearance.gap + "px" : "");
    this.syncPriceModes();
    if (this.pricesButton) this.pricesButton.hidden = this.viewMode === "table";
    this.grid.toggleClass("pl-checking", !!this.filter.incomplete);
    (_b = this.grid.querySelector(".pl-empty")) == null ? void 0 : _b.remove();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    this.pickBar.hidden = !this.selecting;
    this.pickCount.setText("\u5DF2\u9009 " + this.picked.size + " \u4EF6\u4EA7\u54C1");
    this.matched = products.length;
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (this.viewMode === "table") {
      if (!this.table && products.length) {
        this.tableOrder = [];
        this.table = renderTable(this.grid, all, this.app, this.plugin.repository, {
          position: ((_c = this.tablePosition) == null ? void 0 : _c.filter) === JSON.stringify([this.query, this.filter]) ? this.tablePosition : void 0,
          selection: () => this.selecting ? this.picked : void 0,
          pick: (p, on) => this.pick(p.id, on),
          sort: this.tableSort,
          sorted: (ids, sort) => {
            this.tableOrder = ids;
            this.tableSort = sort;
          },
          detail: (p) => this.openDetail(p),
          edit: (p) => this.openEditor(p)
        });
        this.tablePosition = void 0;
      }
      (_d = this.table) == null ? void 0 : _d.call(this, products);
    } else {
      const active = (_e = this.settings.config.savedViews) == null ? void 0 : _e.find((x) => x.id === this.activeView);
      const visible2 = new Set(products);
      let index = 0;
      for (const product of all) {
        let card = this.cards.get(product);
        if (!card) {
          card = this.renderCard(product, active);
          this.cards.set(product, card);
        } else if (!card.parentElement) this.grid.appendChild(card);
        if (this.grid.children[index] !== card) this.grid.insertBefore(card, (_f = this.grid.children[index]) != null ? _f : null);
        index++;
        const last = card.lastElementChild;
        let box = last instanceof HTMLInputElement && last.classList.contains("pl-x-check") ? last : null;
        if (this.selecting) {
          if (!box) {
            box = card.createEl("input", {
              cls: "pl-x-check",
              type: "checkbox",
              attr: { "aria-label": "\u9009\u62E9\u4EA7\u54C1 " + product.name }
            });
            box.onclick = (e) => e.stopPropagation();
            box.onchange = () => this.pick(product.id, box.checked);
          }
          box.checked = this.picked.has(product.id);
        } else box == null ? void 0 : box.remove();
        const hidden = !visible2.has(product);
        if (card.hidden !== hidden) card.hidden = hidden;
      }
    }
    if (products.length === 0) {
      const empty = this.grid.createEl("div", { cls: "pl-empty" });
      (0, import_obsidian17.setIcon)(empty.createEl("div", { cls: "pl-empty-icon" }), "package-open");
      const hasFilter = !!this.query || isFilterActive(this.filter);
      empty.createEl("div", {
        cls: "pl-empty-title",
        text: hasFilter ? "\u6CA1\u6709\u5339\u914D\u7684\u4EA7\u54C1" : "\u8FD8\u6CA1\u6709\u4EA7\u54C1"
      });
      empty.createEl("div", {
        cls: "pl-empty-desc",
        text: hasFilter ? "\u8BD5\u8BD5\u5176\u4ED6\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u7A7A\u6761\u4EF6\u67E5\u770B\u5168\u90E8\u4EA7\u54C1\u3002" : "\u5148\u6DFB\u52A0\u4EA7\u54C1\u540D\u79F0\uFF0C\u7A0D\u540E\u518D\u8865\u5145\u56FE\u7247\u548C\u4EF7\u683C\u3002"
      });
      empty.createEl("button", {
        cls: "pl-btn pl-btn-primary",
        text: hasFilter ? "\u67E5\u770B\u5168\u90E8\u4EA7\u54C1" : "\u65B0\u589E\u4EA7\u54C1"
      }).onclick = () => {
        if (!hasFilter) return this.openEditor(null);
        this.query = this.search.value = "";
        this.filter = emptyFilter();
        this.renderStage();
        this.search.focus();
      };
    }
  }
  renderCard(product, active) {
    var _a;
    const local = (_a = this.local.get(product.id)) != null ? _a : {};
    this.local.set(product.id, local);
    return renderCard(this.grid, this.app, product, this.settings, this.viewMode, {
      active,
      exportCsv: (p) => this.exportCsv(p),
      overrides: this.overrides,
      local,
      repo: this.plugin.repository,
      defer: this.defer,
      filterable: new Set(this.groups.map((g) => g.key)),
      filter: (key, val) => {
        var _a2;
        const g = this.groups.find((g2) => g2.key === key);
        if (!g) return;
        const norm = (v) => v == null ? void 0 : v.trim().toLowerCase();
        this.filter[g.key] = norm(this.filter[g.key]) === norm(val) ? "" : (_a2 = g.options.find((o) => norm(o) === norm(val))) != null ? _a2 : val;
        this.renderStage();
      },
      edit: (p, id, i, key) => this.openEditor(p, id, i, key),
      detail: (p) => this.openDetail(p),
      remove: (p) => void this.deleteProduct(p)
    });
  }
  openDetail(product) {
    const { config, fields, skuFields } = this.settings;
    const t = templateFor(config, product);
    const l = config.layouts.detail;
    new ProductDetailModal(
      this.app,
      product,
      () => {
        const latest = this.plugin.repository.data.products.find((p) => p.id === product.id);
        if (latest) this.openEditor(latest);
        else new import_obsidian17.Notice("\u6B64\u4EA7\u54C1\u5DF2\u5220\u9664");
      },
      selected(fields, t, l),
      selected(skuFields, t, l),
      config,
      t,
      () => this.exportCsv(product)
    ).open();
  }
  openEditor(product, skuId, index = 0, key = "qty") {
    const repository = this.plugin.repository;
    const original = product ? repository.data.products.find((p) => p.id === product.id) : void 0;
    if (skuId && JSON.stringify(original) !== JSON.stringify(product)) {
      new import_obsidian17.Notice("\u6B64\u4EA7\u54C1\u5DF2\u53D8\u66F4\u6216\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");
      return;
    }
    const modal = new ProductEditorModal(this.app, product, {
      repository,
      fields: this.fields,
      skuFields: this.plugin.repository.data.skuFields,
      isNew: !original,
      onSave: async (saved) => {
        const ok = await repository.updateProduct(saved, original, setup(repository.data));
        if (!ok && repository.lastError instanceof Error) throw repository.lastError;
        return ok;
      },
      getExternalRefs: () => {
        const refs = [];
        this.plugin.repository.data.products.forEach((p) => {
          var _a, _b;
          collectProductMediaPaths(p).forEach((x) => refs.push(x));
          for (const f of [...(_a = repository.data.fields) != null ? _a : [], ...(_b = repository.data.skuFields) != null ? _b : []]) {
            if (f.format !== "image" && f.format !== "images") continue;
            const records = !("scope" in f) ? [p] : f.scope === "sku" ? p.skus : p.skus.flatMap((x) => x.rows);
            for (const record of records) {
              const paths = Reflect.get(record, f.key);
              if (typeof paths === "string") refs.push(...paths.split("\n"));
            }
          }
        });
        return refs;
      }
    });
    modal.open();
    if (skuId)
      modal.focusTier(
        skuId,
        index,
        this.settings.skuFields.some((f) => f.key === key && f.scope === "row") ? key : "qty"
      );
    return modal;
  }
  async deleteProduct(product) {
    if (!window.confirm(`\u786E\u5B9A\u5220\u9664\u300C${product.name || "\u672A\u547D\u540D\u4EA7\u54C1"}\u300D\u5417\uFF1F`)) return;
    const ok = await this.plugin.repository.deleteProduct(product.id);
    if (ok) {
      new import_obsidian17.Notice("\u4EA7\u54C1\u5DF2\u5220\u9664");
    } else {
      new import_obsidian17.Notice("\u5220\u9664\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u662F\u5426\u53EF\u5199");
    }
  }
  importData() {
    const input2 = document.createElement("input");
    input2.type = "file";
    input2.accept = ".json,application/json";
    input2.addEventListener("change", () => {
      const file = input2.files && input2.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        void (async () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            const checked = checkProductData(Array.isArray(parsed) ? { products: parsed } : parsed);
            if (checked.status === "error") {
              new import_obsidian17.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A" + checked.error);
              return;
            }
            const incoming = checked.products.map((raw) => {
              const p = normalizeStoredProduct(raw, checked.version);
              if (!p.id || String(p.id).startsWith("sample-")) p.id = uid();
              return p;
            });
            const ok = await this.plugin.repository.importProducts(
              incoming,
              checked.fields,
              checked.skuFields,
              checked.config
            );
            if (!ok) {
              const error = this.plugin.repository.lastError;
              new import_obsidian17.Notice("\u5BFC\u5165\u5931\u8D25\uFF1A" + (error instanceof Error ? error.message : "\u6570\u636E\u6587\u4EF6\u5199\u5165\u5931\u8D25"));
              return;
            }
            new import_obsidian17.Notice(`\u5DF2\u5BFC\u5165 ${incoming.length} \u4EF6\u4EA7\u54C1`);
          } catch (e) {
            new import_obsidian17.Notice("\u5BFC\u5165\u5931\u8D25\uFF1AJSON \u683C\u5F0F\u4E0D\u6B63\u786E");
          }
        })();
      };
      reader.readAsText(file);
    });
    input2.click();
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
var ProductLibraryPlugin = class extends import_obsidian18.Plugin {
  constructor() {
    super(...arguments);
    this.loadError = "";
  }
  openLibrarySettings() {
    const { setting } = this.app;
    try {
      if ((setting == null ? void 0 : setting.open) && setting.openTabById) {
        setting.open();
        setting.openTabById(this.manifest.id);
        return;
      }
    } catch (e) {
    }
    new import_obsidian18.Notice("\u8BF7\u5728 Obsidian \u8BBE\u7F6E \u2192 \u7B2C\u4E09\u65B9\u63D2\u4EF6\u4E2D\u6253\u5F00\u4EA7\u54C1\u5E93\u8BBE\u7F6E");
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
      new import_obsidian18.Notice("\u4EA7\u54C1\u5E93\u52A0\u8F7D\u5931\u8D25\uFF1A" + this.loadError, 0);
    } else {
      this.repository = new Repository(result.data, (data) => this.saveData(data), async (previous, category) => {
        if (category && !await adapter.exists(backupsDir)) await adapter.mkdir(backupsDir);
        const path = category ? backupsDir + "/before-" + category + "-change.json" : pluginDir + "/before-batch.json";
        const raw = JSON.stringify(previous);
        await adapter.write(path, raw);
        if (await adapter.read(path) !== raw) throw new Error("\u64CD\u4F5C\u524D\u5907\u4EFD\u6821\u9A8C\u5931\u8D25\uFF0C\u672A\u4FDD\u5B58\u4FEE\u6539");
      });
      this.addSettingTab(new ProductSettings(this));
      if (result.status === "migrated") {
        new import_obsidian18.Notice(
          "\u5DF2\u5347\u7EA7\u4EA7\u54C1\u5E93\u5E76\u5907\u4EFD\u539F\u6587\u4EF6\u3002\u4EF7\u683C\u3001\u6210\u672C\u548C\u5229\u6DA6\u8BF7\u624B\u52A8\u586B\u5199\u3002"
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
        if (!(file instanceof import_obsidian18.TFile)) return;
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
