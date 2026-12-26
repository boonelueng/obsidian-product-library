import { tint } from './price-panel';
import { dependencies, fieldUsage } from '../domain/config';
import { flex, group, button, input, check, select, line, reorder } from './controls';
import { exportSettings } from './export-settings';
import { sizes, numeric, formats, mode, tones, copyModes } from '../domain/card-prices';
import { Modal, Notice, PluginSettingTab } from 'obsidian';
import type ProductLibraryPlugin from '../main';
import { uid, emptyProduct, emptySku } from '../domain/product';
import { structural } from '../domain/sku';
import { filterFields } from '../domain/filter';
import { productFormats, type ProductField } from '../types';
import { isCustom, formatError } from '../domain/fields';
import {
  selected,
  convertValues,
  templateFor,
  allFields,
  clone,
  ordered,
  setup,
  scope,
  views,
  validateSetup,
  mergeSetup,
  simpleLayout,
  valueOf,
  type Field,
  type Setup,
  type View,
  type Layout,
  type Rule,
} from '../domain/config';
import type { SkuScope, ViewMode } from '../types';
import { renderCard } from './card';

const scopes = { product: '产品属性', sku: '规格资料', row: '价格档' };
const kinds = { text: '文本', number: '数字', count: '正整数', rate: '百分比', percent: '百分比', discount: '折' };
function toggle(layout: Layout, key: string, show: boolean) {
  layout.hidden = (layout.hidden ?? []).filter((k) => k !== key);
  if (!show) layout.hidden.push(key);
}
export class ProductSettings extends PluginSettingTab {
  private tab = 0;
  private sub: SkuScope = 'sku';
  private view: View = 'grid';
  private current = 'base';
  private original = '';
  private draft!: Setup;
  private sample = '';
  private preview?: HTMLElement;
  private saving = false;
  private expanded = false;
  constructor(private library: ProductLibraryPlugin) {
    super(library.app, library);
  }
  private get repo() {
    return this.library.repository;
  }
  private get c() {
    return this.draft.config;
  }
  private get t() {
    return this.c.templates.find((t) => t.id === this.current) ?? this.c.templates[0];
  }
  private get fields() {
    return allFields(this.draft);
  }
  display() {
    if (!this.original) this.reset();
    this.draw();
  }
  private reset() {
    this.draft = setup(this.repo.data);
    this.original = JSON.stringify(this.draft);
    this.current = this.t.id;
  }
  hide() {
    if (!this.original || this.saving) return;
    if (
      JSON.stringify(this.draft) !== this.original &&
      !window.confirm('有未保存设置。放弃修改？取消可在下次打开时继续编辑。')
    )
      return;
    this.original = '';
  }
  private async save() {
    if (this.saving) return;
    const invalid = this.containerEl.querySelector<HTMLInputElement>('input:invalid');
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    try {
      const valid = validateSetup(this.draft);
      if (JSON.stringify(valid) === this.original) {
        new Notice('设置没有变化');
        return;
      }
      const previous=setup(this.repo.data);
      for(const f of valid.fields) {
        if (!f.format || f.removed) continue;
        const old=previous.fields.find(x=>x.key===f.key);
        if(old?.format===f.format && JSON.stringify(old.options)===JSON.stringify(f.options)) continue;
        const n=this.repo.data.products.filter(p=>formatError((p[f.key]??'').trim(),f)).length;
        if(n && !confirm('「'+f.label+'」有 '+n+' 件产品的原值不符合新格式，将保留原值。保存后可通过全库规则核对定位。继续？')) return;
      }
      const changes = convertValues(this.repo.data.products, previous, valid);
      if (changes && !confirm('将转换 ' + changes + ' 个字段值，保存前会自动备份。继续？')) return;
      this.saving = true;
      this.containerEl.inert = true;
      if (!(await this.repo.saveSetup(clone(valid), this.original))) throw this.repo.lastError;
      this.reset();
      this.draw();
      new Notice('设置已保存，已同步产品库');
    } catch (e) {
      new Notice(String(e));
    } finally {
      this.saving = false;
      this.containerEl.inert = false;
    }
  }
  private draw() {
    const root = this.containerEl;
    const top = root.scrollTop;
    root.empty();
    root.addClass('pl-settings');
    const tabs = root.createEl('div', { cls: 'pl-settings-tabs pl-segments', attr: { role: 'tablist' } });
    const labels = ['产品属性', 'SKU', '显示设置', '价格显示', '模板管理', '导出设置'];
    labels.forEach((label, i) => {
      const b = button(
        tabs,
        label,
        () => {
          this.tab = i;
          this.draw();
          this.containerEl.querySelector<HTMLElement>('[aria-selected=true]')?.focus();
        },
        this.tab === i ? 'is-active' : '',
      );
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === this.tab));
      b.tabIndex = i === this.tab ? 0 : -1;
      b.onkeydown = (e) => {
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          (
            tabs.children[
              (i + (e.key === 'ArrowLeft' ? labels.length - 1 : 1)) % labels.length
            ] as HTMLButtonElement
          ).click();
        }
      };
    });
    const body = root.createEl('div', { cls: 'pl-config-body', attr: { role: 'tabpanel' } });
    const main = body.createEl('div', { cls: 'pl-config-controls' });
    const foot = root.createEl('div', { cls: 'pl-config-footer pl-flex' });
    const previewToggle = button(
      foot,
      this.expanded ? '返回设置' : '预览效果',
      () => {
        this.expanded = !this.expanded;
        body.classList.toggle('is-expanded', this.expanded);
        previewToggle.setText(this.expanded ? '返回设置' : '预览效果');
        this.containerEl.scrollTop = 0;
      },
      'pl-preview-toggle',
    );
    button(foot, '取消', () => {
      this.reset();
      this.draw();
    });
    button(foot, '保存设置', () => void this.save(), 'mod-cta');
    if (this.tab === 5) {
      previewToggle.remove();
      body.style.display = 'block';
      exportSettings(main, this.draft, this.repo.data.products);
      root.scrollTop = top;
      return;
    }
    this.preview = body.createEl('div', { cls: 'pl-config-preview' });
    body.classList.toggle('is-expanded', this.expanded);
    if (this.tab === 3) this.priceSettings(main);
    else if (this.tab === 2) this.layouts(main);
    else {
      select(
        main,
        '当前模板',
        Object.fromEntries(this.c.templates.map((t) => [t.id, t.name])),
        this.t.id,
        (id) => {
          this.current = id;
          this.draw();
        },
      );
      if (this.tab === 4) this.templates(main);
      else {
        if (this.tab === 1) {
          const switcher = flex(main);
          for (const k of ['sku', 'row'] as const)
            button(switcher, scopes[k], () => {
              this.sub = k;
              this.draw();
            }).setAttribute('aria-pressed', String(this.sub === k));
        }
        this.list(main, this.tab === 0 ? 'product' : this.sub);
      }
    }
    this.showPreview();
    root.scrollTop = top;
  }
  private showPreview() {
    const el = this.preview!;
    el.empty();
    const products = this.repo.data.products;
    const p = products.find((p) => p.id === this.sample) ??
      products[0] ?? {
        ...emptyProduct(),
        name: '示例产品',
        brand: '示例品牌',
        skus: [{ ...emptySku(), spec: '标准装' }],
      };
    this.sample = p.id;
    if (products.length)
      select(el, '只读预览', Object.fromEntries(products.map((p) => [p.id, p.name])), p.id, (id) => {
        this.sample = id;
        this.showPreview();
      });
    const sample = { ...p, ...(this.tab !== 2 && this.tab !== 3 ? { templateId: this.t.id } : {}) };
    const v = this.tab === 2 || this.tab === 3 ? this.view : 'grid';
    if (this.tab === 2 && ['table', 'tier', 'simple'].includes(v)) {
      const t = templateFor(this.c, p);
      const l = this.layout(v);
      const list = selected(this.viewFields(v), t, l);
      const wrap = el.createEl('div', { cls: 'pl-sheet-scroll' });
      const table = wrap.createEl('table', { cls: 'pl-sheet' });
      if(v==='table')table.dataset.density=l.density??'normal';
      const head = table.createEl('thead').createEl('tr');
      for (const f of list) head.createEl('th', { text: f.label });
      const body = table.createEl('tbody');
      for (const sku of p.skus.length ? p.skus : [undefined])
        for (const row of sku?.rows ?? [undefined]) {
          const tr = body.createEl('tr');
          for (const f of list) {
            const target = 'scope' in f ? (f.scope === 'sku' ? sku : row) : p;
            const value=target?valueOf(target,f):null;
            const cell=tr.createEl('td',{text:String(value??'—')});
            if(typeof value==='number')cell.addClass('pl-number');
            if(v==='table'&&this.c.pricing?.styles?.[f.key])tint(cell,this.c.pricing,f.key);
          }
        }
      el.createEl('p', { cls: 'pl-hint', text: '左右滚动检查列顺序。实际列宽可在表头拖动调整。' });
      return;
    }
    const stage = el.createEl('div', {
      cls: 'pl-stage pl-root',
      attr: { 'data-mode': ['list', 'masonry'].includes(v) ? v : 'grid' },
    });
    const width = this.c.layouts[v]?.appearance?.width;
    if (width) stage.style.maxWidth = width + 'px';
    if ((this.tab !== 2 && this.tab !== 3) || ['grid', 'masonry', 'list'].includes(v))
      renderCard(stage, this.app, sample, this.draft, v as ViewMode);
    if ((this.tab !== 2 && this.tab !== 3) || !['grid', 'masonry', 'list'].includes(v)) {
      const fields =
        this.tab === 2
          ? this.viewFields(v)
          : this.fields.filter((f) => this.tab === 4 || scope(f) === (this.tab ? this.sub : 'product'));
      const t = this.tab === 2 ? templateFor(this.c, p) : this.t;
      const l = this.tab === 2 ? this.layout(v) : t;
      const list = group(el, this.tab === 2 ? views[v] : t.name);
      for (const f of selected(fields, t, l)) {
        const obj = 'scope' in f ? (f.scope === 'sku' ? p.skus[0] : p.skus[0]?.rows[0]) : p;
        const r = t.rules[f.key];
        const value = obj ? valueOf(obj, f) : null;
        line(list, (r?.group ? r.group + ' · ' : '') + f.label + (r?.required ? ' *' : '')).createEl('small', {
          text: String(value ?? '—'),
        });
      }
    }
  }
  private modal(title: string) {
    const m = new Modal(this.app);
    m.titleEl.setText(title);
    m.contentEl.addClass('pl-field-form');
    return m;
  }
  private prompt(title: string, value: string, fn: (s: string) => void) {
    const m = this.modal(title);
    let next = value;
    const i = input(m.contentEl, '名称', value, (s) => (next = s));
    const submit = () => {
      try {
        if (!next.trim()) throw Error('名称不能为空');
        fn(next.trim());
        m.close();
        this.draw();
      } catch (e) {
        new Notice(String(e));
      }
    };
    button(m.contentEl, '确定', submit, 'mod-cta');
    i.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) submit();
    };
    m.open();
    i.select();
  }
  private list(el: HTMLElement, k: 'product' | SkuScope) {
    const t = this.t;
    const fields = this.fields.filter((f) => scope(f) === k);
    const tools = flex(el);
    button(tools, '＋ 添加字段', () => this.edit(k), 'mod-cta');
    button(tools, '＋ 添加分组', () =>
      this.prompt('添加模板分组', '', (name) => {
        if (t.groups.includes(name)) throw Error('分组重名');
        t.groups.push(name);
      }),
    );
    el.createEl('p', {
      cls: 'pl-hint',
      text: '字段定义全库共用。勾选、排序、分组与填写规则仅用于当前模板。拖到组名可移组，拖动行或用箭头排序。',
    });
    for (const name of [...t.groups, '']) {
      const items = ordered(fields, t, true).filter((f) => (t.rules[f.key]?.group || '') === name);
      const box = el.createEl('details', { cls: 'pl-settings-group' });
      box.open = true;
      const title = box.createEl('summary', { text: (name || '未分组') + ' · ' + items.length });
      title.ondragover = (e) => e.preventDefault();
      title.ondrop = (e) => {
        e.preventDefault();
        const key = e.dataTransfer?.getData('text/plain');
        if (!key || !fields.some((f) => f.key === key)) return;
        (t.rules[key] ??= {}).group = name;
        this.draw();
      };
      if (name) {
        const bar = flex(box);
        reorder(bar, t.groups, name, (next) => {
          t.groups = next;
          this.draw();
        });
        button(bar, '改名', () =>
          this.prompt('重命名分组', name, (v) => {
            if (t.groups.includes(v) && v !== name) throw Error('分组重名');
            t.groups[t.groups.indexOf(name)] = v;
            for (const r of Object.values(t.rules)) if (r.group === name) r.group = v;
          }),
        );
        button(bar, '解散分组', () => {
          if (!confirm('本模板各层级的组内字段将移到未分组，继续？')) return;
          t.groups = t.groups.filter((g) => g !== name);
          for (const r of Object.values(t.rules)) if (r.group === name) delete r.group;
          this.draw();
        });
      }
      for (const f of items) {
        const row = flex(box);
        const b = check(
          row,
          f.label + (t.rules[f.key]?.required ? ' *' : ''),
          structural(f.key) || !t.hidden?.includes(f.key),
          (on) => {
            toggle(t, f.key, on);
            this.showPreview();
          },
        );
        b.disabled = structural(f.key);
        row.createEl('small', { text: 'kind' in f ? kinds[f.kind] : f.format ? productFormats[f.format] : f.wide ? '多行' : '单行' });
        reorder(
          row,
          items.map((f) => f.key),
          f.key,
          (next) => {
            t.order = [...next, ...(t.order ?? []).filter((k) => !next.includes(k))];
            this.draw();
          },
        );
        button(row, '编辑', () => this.edit(k, f));
      }
    }
    const inactive = fields.filter((f) => f.removed);
    if (inactive.length) {
      const box = group(el, '全库停用');
      for (const f of inactive)
        button(box, '重新启用 · ' + f.label, () => {
          delete f.removed;
          this.draw();
        });
    }
  }
  private edit(k: 'product' | SkuScope, f?: Field) {
    const m = this.modal((f ? '编辑' : '添加') + scopes[k]),
      el = m.contentEl;
    const t = this.t;
    const r: Rule = clone(f ? (t.rules[f.key] ?? {}) : {});
    let label = f?.label ?? '',
      kind = f
        ? 'kind' in f
          ? f.kind
          : f.format ?? (f.wide
            ? 'long'
            : 'short')
        : k === 'product'
          ? 'short'
          : k === 'sku'
            ? 'text'
            : 'number';
    const usage = (field: Field) => {
      const n = fieldUsage(this.repo.data.products, field);
      return n.products + ' 件产品' + (k === 'product' ? '' : ' · ' + n.skus + ' 个 SKU') +
        (k === 'row' ? ' · ' + n.rows + ' 个价格档' : '');
    };
    if (f) el.createEl('small', { text: '全库已填写 · ' + usage(f) });
    input(el, '全库字段名', label, (v) => (label = v));
    const choice = select(
      el,
      '填写方式',
      k === 'product'
        ? { short: '单行文本', long: '多行文本', ...(!f || isCustom(f.key) ? productFormats : {}) }
        : f && 'kind' in f && !f.key.startsWith('extra_')
          ? { [kind]: kinds[f.kind] }
          : { text: '文本', number: '数字' },
      kind,
      (v) => {
        kind = v;
        numeric.hidden = k === 'product' ? v !== 'number' : v === 'text';
        options.hidden = !['single','multi'].includes(v);
      },
    );
    const options=el.createEl('div');
    options.hidden=!['single','multi'].includes(kind);
    const items=input(options,'选项（逗号分隔）',f && 'options' in f ? f.options?.join('，') : '',()=>{});
    choice.disabled = !!f && k !== 'product' && !f.key.startsWith('extra_');
    const box = group(el, '模板 · ' + t.name);
    select(
      box,
      '分组',
      Object.fromEntries(['', ...t.groups].map((n) => [n, n || '未分组'])),
      r.group ?? '',
      (v) => (r.group = v),
    );
    input(box, '默认值', r.initial, (v) => (r.initial = v));
    input(box, '输入提示', r.hint, (v) => (r.hint = v));
    input(box, '填写说明', r.help, (v) => (r.help = v));
    check(box, '必填', !!r.required, (v) => (r.required = v));
    check(box, '重复值提醒', !!r.duplicate, (v) => (r.duplicate = v));
    const numeric = el.createEl('div');
    numeric.hidden = k === 'product' ? kind !== 'number' : kind === 'text';
    for (const key of ['min', 'max', 'digits'] as const)
      if (k !== 'product' || key !== 'digits') input(
        numeric,
        { min: '最小值', max: '最大值', digits: '小数位数' }[key],
        r[key],
        (v) => (r[key] = v === '' ? undefined : Number(v)),
        true,
      );
    if (k !== 'product' && (!f || kind === 'number' || f.key.startsWith('extra_')))
      input(numeric, '固定显示单位', r.unit, (v) => (r.unit = v));
    const bar = flex(el);
    if (f && !structural(f.key))
      button(
        bar,
        '全库停用',
        () => {
          const refs = dependencies(this.draft, f.key);
          if (
            !confirm(
              (refs.length ? '涉及以下配置\n' + refs.join('\n') + '\n\n' : '') +
                '已有 ' +
                usage(f) +
                ' 填写「' +
                f.label +
                '」。所有模板都将隐藏，保留数据，继续？',
            )
          )
            return;
          f.removed = true;
          m.close();
          this.draw();
        },
        'pl-btn-danger',
      );
    button(bar, '取消', () => m.close());
    button(
      bar,
      '应用到草稿',
      () => {
        try {
          const next = clone(this.draft),
            key = f?.key ?? (k === 'product' ? 'custom_' : 'extra_') + uid();
          const field = allFields(next).find((x) => x.key === key);
          if (field) {
            field.label = label;
            if (!('scope' in field)) field.wide = kind === 'long';
            else if (key.startsWith('extra_')) field.kind = kind === 'number' ? 'number' : 'text';
          } else if (k === 'product')
            next.fields.push({ key: key as `custom_${string}`, label, wide: kind === 'long' });
          else next.skuFields.push({ key, label, kind: kind === 'text' ? 'text' : 'number', scope: k });
          if(k==='product'){
            const attr=next.fields.find(x=>x.key===key)!;
            delete attr.options;
            delete attr.format;
            if(Object.prototype.hasOwnProperty.call(productFormats,kind)) attr.format=kind as ProductField['format'];
            if(!options.hidden) attr.options=items.value.split(/[,，、]/).map(x=>x.trim());
          }
          if (numeric.hidden) {
            delete r.min;
            delete r.max;
            delete r.digits;
            delete r.unit;
          }
          next.config.templates.find((x) => x.id === t.id)!.rules[key] = r;
          if (f && 'kind' in f && kind !== f.kind) {
            for (const l of Object.values(next.config.layouts)) {
              if (l.source === key) delete l.source;
              if (l.appearance?.description === key) delete l.appearance.description;
            }
            if (next.config.pricing?.external === key) delete next.config.pricing.external;
            convertValues(this.repo.data.products, setup(this.repo.data), next);
          }
          this.draft = validateSetup(next);
          m.close();
          this.draw();
        } catch (e) {
          let msg = el.querySelector('pre') ?? el.createEl('pre', { cls: 'pl-alert' });
          msg.setText(String(e));
          msg.scrollIntoView({ block: 'nearest' });
        }
      },
      'mod-cta',
    );
    m.open();
  }
  private templates(el: HTMLElement) {
    const t = this.t,
      box = group(el, '模板与品类');
    input(box, '模板名称', t.name, (v) => {
      t.name = v;
      this.showPreview();
    });
    input(
      box,
      '关联品类（逗号分隔）',
      t.categories.join('，'),
      (v) =>
        (t.categories = v
          .split(/[,，、]/)
          .map((x) => x.trim())
          .filter(Boolean)),
    );
    check(box, '新产品默认模板', t.id === this.c.fallback, (on) => {
      this.c.fallback = on ? t.id : 'base';
      this.draw();
    });
    const bar = flex(el);
    for (const copy of [false, true])
      button(bar, copy ? '复制模板' : '＋ 新建模板', () =>
        this.prompt(copy ? '复制模板' : '新建模板', copy ? t.name + ' 副本' : '', (name) => {
          if (this.c.templates.some((t) => t.name === name)) throw Error('模板名重复');
          this.current = uid();
          this.c.templates.push({
            ...(copy ? clone(t) : { groups: [], rules: {} }),
            name,
            id: this.current,
            categories: [],
          });
        }),
      );
    if (t.id !== 'base')
      button(
        bar,
        '删除模板',
        () => {
          const count = this.repo.data.products.filter((p) => templateFor(this.c, p).id === t.id).length;
          if (!confirm(count + ' 件关联产品将回到通用模板，保留数据。确认删除？')) return;
          this.c.templates = this.c.templates.filter((x) => x !== t);
          if (this.c.fallback === t.id) this.c.fallback = 'base';
          this.current = 'base';
          this.draw();
        },
        'pl-btn-danger',
      );
    el.createEl('p', {
      cls: 'pl-hint',
      text: '选择模板后到产品属性和 SKU 标签配置字段。手动指定优先于品类关联。',
    });
    const files = group(el, '配置迁移');
    button(files, '导出设置 JSON', () => {
      try {
        const data = validateSetup(this.draft);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ format: 'product-library-settings/1', ...data }, null, 2)], {
            type: 'application/json',
          }),
        );
        a.download = 'product-library-settings.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } catch (e) {
        new Notice(String(e));
      }
    });
    button(files, '导入设置 JSON', () => {
      const file = document.createElement('input');
      file.type = 'file';
      file.accept = '.json';
      file.onchange = async () => {
        try {
          if (!file.files?.length) return;
          const next = mergeSetup(this.draft, JSON.parse(await file.files[0].text()));
          const old = this.fields;
          const changed = allFields(next).filter(
            (f) => JSON.stringify(old.find((o) => o.key === f.key)) !== JSON.stringify(f),
          );
          if (
            !confirm(
              '将替换模板和显示布局。模板 ' +
                this.c.templates.length +
                ' → ' +
                next.config.templates.length +
                '，新增或修改 ' +
                changed.length +
                ' 个字段：' +
                changed.map((f) => f.label).join('、') +
                '。保留本地独有字段和产品值。载入草稿？',
            )
          )
            return;
          this.draft = next;
          this.current = 'base';
          this.draw();
        } catch (e) {
          new Notice(String(e));
        }
      };
      file.click();
    });
    button(files, '恢复全部视图布局', () => {
      this.c.layouts = {};
      this.c.compact = false;
      this.draw();
    });
  }
  private viewFields(v: View) {
    return this.fields.filter(
      (f) =>
        !f.removed &&
        (['simple', 'tier'].includes(v)
          ? scope(f) === 'row'
          : ['grid', 'list', 'masonry'].includes(v)
            ? scope(f) === 'product'
            : true),
    );
  }
  private layout(v: View): Layout {
    const l = this.c.layouts[v];
    if (v === 'simple') return simpleLayout(this.draft.skuFields, this.c);
    if (l?.hidden) return l;
    const allowed = filterFields(this.draft.fields).map((f) => String(f.key));
    const hidden = this.viewFields(v)
      .filter((f) => {
        if ('scope' in f) return false;
        if (['grid', 'masonry', 'list'].includes(v)) return !allowed.includes(f.key);
        if (v === 'table') return !isCustom(f.key) && !['brand', 'status', 'category'].includes(f.key);
        return false;
      })
      .map((f) => f.key);
    return { ...l, hidden };
  }
  private priceTab = 0;
  private styleField = 'tmallPrice';
  private priceSettings(el: HTMLElement) {
    if (!['grid', 'masonry', 'list'].includes(this.view)) this.view = 'grid';
    const v = this.view;
    select(el, '配置视图', { masonry: '卡片', grid: '网格', list: '列表' }, v, (x) => {
      this.view = x as View;
      this.draw();
    });
    const l = clone(this.layout(v));
    const a = (l.appearance ??= {});
    const p = clone(this.c.pricing ?? {});
    const update = () => {
      this.c.layouts[v] = l;
      this.c.pricing = p;
      this.showPreview();
    };
    const nav = flex(el);
    ['展示方式', '字段颜色', '明细与操作'].forEach((name, i) =>
      button(nav, name, () => {
        this.priceTab = i;
        this.draw();
      }).setAttribute('aria-pressed', String(this.priceTab === i)),
    );
    const nums = this.draft.skuFields.filter(numeric);
    const entries = Object.fromEntries(nums.map((f) => [f.key, f.label + (f.scope === 'sku' ? ' · 规格' : '')]));
    if (this.priceTab === 0) {
      select(
        el,
        '矩阵第二维度（全局）',
        {
          '': '关闭',
          ...Object.fromEntries(
            this.draft.skuFields
              .filter((f) => !f.removed && f.scope === 'row' && f.kind === 'text')
              .map((f) => [f.key, f.label]),
          ),
        },
        p.dimension ?? '',
        (key) => {
          if (key) p.dimension = key;
          else delete p.dimension;
          update();
        },
      );
      el.createEl('small', { text: 'A 模式按所选文本字段分列。CSV 仅在模板明确包含该字段时展开。' });
      const box = group(el, '价格布局');
      select(
        box,
        '展示方式',
        {
          segment: 'B · 分段切换',
          matrix: 'A · 价格矩阵',
          min: '全档最低价',
          range: '全档区间',
          none: '隐藏价格',
        },
        mode(l.price),
        (x) => {
          l.price = x;
          update();
        },
      );
      select(box, '主价格', entries, l.source ?? 'tmallPrice', (x) => {
        l.source = x;
        update();
      });
      select(
        box,
        '档位说明',
        {
          '': '按录入顺序',
          ...Object.fromEntries(
            this.draft.skuFields
              .filter((f) => !f.removed && f.scope === 'row' && f.kind === 'text')
              .map((f) => [f.key, f.label]),
          ),
        },
        a.description ?? '',
        (v) => {
          if (v) a.description = v;
          else delete a.description;
          update();
        },
      );
      const aux = [...(a.secondary ?? [])];
      for (let i = 0; i < 2; i++)
        select(box, '辅助字段 ' + (i + 1), { '': '不显示', ...entries }, aux[i] ?? '', (x) => {
          aux[i] = x;
          a.secondary = [...new Set(aux.filter(Boolean))];
          update();
        });
      input(
        box,
        '优先件数 · 0 选最小',
        a.preferred ?? 0,
        (x) => {
          a.preferred = Number(x);
          update();
        },
        true,
      );
      input(
        box,
        '矩阵件数列上限 · 0 不限',
        a.maxQty ?? 0,
        (x) => {
          a.maxQty = Number(x);
          update();
        },
        true,
      );
      check(box, '隐藏缺档规格', !!a.hideEmpty, (on) => {
        a.hideEmpty = on;
        update();
      });
      check(box, '显示汇总价格', !!a.summary, (on) => {
        a.summary = on;
        update();
      });
      check(box, '显示异常提醒', l.warnings !== false, (on) => {
        l.warnings = on;
        update();
      });
      button(el, '重置本视图价格', () => {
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
      const names = { ...entries, ...tones };
      const key = this.styleField in names ? this.styleField : 'name';
      const box = group(el, '全库字段及状态颜色');
      select(box, '调整项目', names, key, (k) => {
        this.styleField = k;
        this.draw();
      });
      const styles = (p.styles ??= {});
      const look = (styles[key] ??= {});
      for (const theme of ['light', 'dark'] as const) {
        const row = flex(box);
        const hex = input(row, theme === 'light' ? '浅色' : '深色', look[theme], (v) => {
          if (!v) {
            hex.setCustomValidity('');
            delete look[theme];
            update();
            return;
          }
          if (/^#[a-f0-9]{6}$/i.test(v)) {
            picker.value = v;
            set(v);
          } else hex.setCustomValidity('请输入 # 加六位色值');
        });
        hex.placeholder = '跟随主题';
        hex.maxLength = 7;
        const picker = row.createEl('input', { type: 'color', attr: { 'aria-label': '自定义颜色' } });
        picker.value = look[theme] ?? '#007aff';
        const warn = box.createEl('small');
        const set = (v: string) => {
          hex.setCustomValidity('');
          hex.value = v;
          picker.value = v;
          look[theme] = v;
          const rgb = [1, 3, 5]
            .map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
            .map((y) => (y <= 0.04045 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4));
          const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          warn.setText((theme === 'light' ? lum > 0.32 : lum < 0.17) ? '与常用背景对比度偏低，请核对预览' : '');
          update();
        };
        picker.oninput = () => set(picker.value);
        button(row, '默认', () => {
          delete look[theme];
          update();
          this.draw();
        });
        const swatches = flex(box);
        for (const color of [
          '#007aff',
          '#5856d6',
          '#af52de',
          '#ff375f',
          '#ff9500',
          '#34c759',
          '#8e8e93',
          '#202124',
          '#ffffff',
        ]) {
          const b = button(swatches, '', () => set(color), 'pl-swatch');
          b.style.background = color;
          b.title = color;
          b.setAttribute('aria-label', color);
        }
      }
      if (entries[key]) {
        const formatsBox = group(el, '数值显示 · 原值不变');
        select(formatsBox, '显示格式', formats, look.format ?? 'auto', (x) => {
          look.format = x as keyof typeof formats;
          update();
          this.draw();
        });
        if (look.format === 'custom')
          for (const k of ['prefix', 'suffix'] as const)
            input(formatsBox, k === 'prefix' ? '前缀' : '后缀', look[k], (x) => {
              look[k] = x;
              update();
            }).maxLength = 32;
      }
      button(el, '重置全部颜色', () => {
        for (const style of Object.values(styles)) {
          delete style.light;
          delete style.dark;
        }
        update();
        this.draw();
      });
    } else {
      const box = group(el, '价格复制');
      select(box, '默认格式', copyModes, p.copy ?? 'number', (x) => {
        p.copy = x as keyof typeof copyModes;
        update();
      });
      const external = nums.filter((f) => f.scope === 'row' && f.kind === 'number');
      select(
        box,
        '对外售价字段',
        Object.fromEntries(external.map((f) => [f.key, f.label])),
        p.external ?? 'tmallPrice',
        (x) => {
          if (x !== 'tmallPrice' && !confirm('批量复制仅使用此字段。确定它是可对外提供的售价？')) {
            this.draw();
            return;
          }
          p.external = x;
          update();
        },
      );
      for (const k of ['details', 'quick'] as const) {
        const part = group(el, k === 'details' ? '明细常用字段' : '快速编辑 · 当前档位');
        for (const f of nums.filter((f) => k === 'details' || f.scope === 'row')) {
          const defaults =
            k === 'details' ? ['supplyPrice', 'AC', 'AF', 'profitRate', 'redLine'] : ['tmallPrice', 'AC', 'AF'];
          check(part, f.label, (p[k] ?? defaults).includes(f.key), (on) => {
            const keys = new Set(p[k] ?? defaults);
            if (on) keys.add(f.key);
            else keys.delete(f.key);
            p[k] = [...keys];
            update();
          });
        }
      }
    }
  }
  private appearance(el: HTMLElement, l: Layout, update: () => void) {
    const a = (l.appearance ??= {});
    const box = group(el, '卡片外观');
    const names = {
      width: '目标宽度',
      radius: '圆角',
      gap: '卡片间距',
      titleSize: '产品名字号',
      skuSize: '规格字号',
      priceSize: '主价格字号',
      subSize: '辅助字号',
    };
    for (const k of Object.keys(sizes) as (keyof typeof sizes)[]) {
      const [min, max, def] = sizes[k];
      const label = line(box, names[k]);
      const i = label.createEl('input', { type: 'range' });
      i.min = String(min);
      i.max = String(max);
      i.value = String(a[k] ?? def);
      const n = label.createEl('small', { text: i.value + 'px' });
      i.oninput = () => {
        a[k] = Number(i.value);
        n.setText(i.value + 'px');
        update();
      };
    }
    select(
      box,
      '图片比例',
      { '4/3': '4:3', '1/1': '1:1', '16/9': '16:9', auto: '原比例' },
      a.ratio ?? '4/3',
      (x) => {
        a.ratio = x;
        update();
      },
    );
    select(box, '图片展示', { contain: '完整展示', cover: '裁剪填充' }, a.fit ?? 'contain', (x) => {
      a.fit = x;
      update();
    });
    for (const [k, name] of [
      ['shadow', '显示阴影'],
      ['bold', '主价格加粗'],
      ['motion', '启用动效'],
    ] as const)
      check(box, name, a[k] !== false, (on) => {
        a[k] = on;
        update();
      });
  }
  private layouts(el: HTMLElement) {
    const v = this.view;
    select(el, '配置视图', views, v, (x) => {
      this.view = x as View;
      this.draw();
    });
    const l = clone(this.layout(v));
    const update = () => {
      this.c.layouts[v] = l;
      this.showPreview();
    };
    const bar = flex(el);
    const sources = Object.entries(views).filter(
      ([k]) =>
        k !== v &&
        (['grid', 'masonry', 'list'].includes(v)
          ? ['grid', 'masonry', 'list'].includes(k)
          : ['simple', 'tier'].includes(v)
            ? ['simple', 'tier'].includes(k)
            : ['table', 'detail', 'filter'].includes(k)),
    );
    select(bar, '复制自', Object.fromEntries([['', '选择视图'], ...sources]), '', (s) => {
      if (s) {
        this.c.layouts[v] = clone(this.layout(s as View));
        this.draw();
      }
    });
    button(bar, '恢复默认', () => {
      delete this.c.layouts[v];
      this.draw();
    });
    if (['grid', 'masonry', 'list'].includes(v)) {
      const box = group(el, '卡片内容');
      const labels = {
        image: '产品图片',
        count: 'SKU 数量',
        tags: '属性标签',

        missing: '常显资料缺失',
        code: '编码',
        barcode: '条形码',
      };
      for (const key of Object.keys(labels) as (keyof typeof labels)[])
        check(box, labels[key], l[key] ?? !['barcode', 'quantity', 'missing'].includes(key), (on) => {
          l[key] = on;
          update();
        });
      density(box);
      this.appearance(el, l, update);
      for (const key of ['limit', 'skuLimit'] as const)
        input(
          box,
          (key === 'limit' ? '属性' : 'SKU') + ' 上限 · 0 不限',
          l[key] ?? (key === 'skuLimit' ? 3 : 0),
          (x) => {
            l[key] = Number(x);
            update();
          },
          true,
        );
    }
    if (['tier', 'table'].includes(v)) {
      input(
        el,
        '左侧冻结列数',
        l.freeze ?? 1,
        (x) => {
          l.freeze = Number(x);
          update();
        },
        true,
      );
      if (v === 'tier') {
        el.createEl('p', { cls: 'pl-hint', text: '选择「常用列」调整简洁模式显示的字段。' });
        check(el, '冻结右侧操作', l.right !== false, (on) => {
          l.right = on;
          update();
        });
        check(el, '使用简洁模式', this.c.compact, (on) => (this.c.compact = on));
      }
    }
    function density(parent:HTMLElement){
      select(parent,'信息密度',{tight:'紧凑',normal:'标准',loose:'宽松'},l.density??'normal',x=>{l.density=x;update()});
    }
    if(v==='table')density(el);
    const fields = ordered(this.viewFields(v), l, true);
    const list = group(el, '显示字段 · 拖动排序');
    for (const f of fields) {
      const row = flex(list);
      check(
        row,
        ('scope' in f ? scopes[f.scope] + ' · ' : '') + f.label,
        structural(f.key) || !l.hidden?.includes(f.key),
        (on) => {
          toggle(l, f.key, on);
          update();
        },
      ).disabled = structural(f.key);
      reorder(
        row,
        fields.map((f) => f.key),
        f.key,
        (order) => {
          l.order = order;
          update();
          this.draw();
        },
      );
    }
  }
}
