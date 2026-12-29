import { App, Modal, Notice } from 'obsidian';
import {
  allFields,
  clone,
  convertValues,
  dependencies,
  fieldUsage,
  ordered,
  scope,
  validateSetup,
  type Field,
  type Rule,
  type Setup,
  type Layout,
  type View,
} from '../domain/config';
import { filterFields } from '../domain/filter';
import { uid } from '../domain/product';
import { structural } from '../domain/sku';
import { productFormats, type Product, type ProductField, type SkuField } from '../types';
import { button, check, input, select, flex, reorder } from './controls';

type Level = ReturnType<typeof scope>;
const levels = { product: '产品属性', sku: '规格资料', row: '价格档' };
const types: Record<string, string> = { short: '单行文本', long: '多行文本', ...productFormats };
delete types.toggle;
function kindOf(f: Field) {
  return (
    f.format ??
    (f.wide
      ? 'long'
      : 'kind' in f && f.kind !== 'text'
        ? f.kind === 'rate' || f.kind === 'percent'
          ? 'percent'
          : 'number'
        : 'short')
  );
}
export function fieldKind(f: Field) {
  if ('kind' in f && f.kind === 'count') return '正整数';
  if ('kind' in f && f.kind === 'discount') return '折';
  return types[kindOf(f)] ?? '是 / 否';
}
function visible(l: Layout, key: string, show: boolean) {
  l.hidden = (l.hidden ?? []).filter((x) => x !== key);
  if (!show) l.hidden.push(key);
}
function makeField(level: Level, label: string, kind: string): Field {
  const options = {
    label: label.trim(),
    wide: kind === 'long',
    ...(['short', 'long'].includes(kind) ? {} : { format: kind as ProductField['format'] }),
  };
  return level === 'product'
    ? { ...options, key: ('custom_' + uid()) as ProductField['key'] }
    : {
        ...options,
        key: 'extra_' + uid(),
        scope: level,
        kind: kind === 'number' || kind === 'percent' ? 'number' : 'text',
      };
}

function insert(s: Setup, id: string, field: Field, rule: Rule, every: boolean, show: Set<View>) {
  const { key } = field;
  const allowed = filterFields(s.fields).map((f) => String(f.key));
  for (const view of ['grid', 'list', 'masonry', 'table', 'detail', 'filter'] as const) {
    if ('scope' in field && !['table', 'detail'].includes(view)) continue;
    const layout = (s.config.layouts[view] ??= {});
    if (!layout.hidden) {
      layout.hidden = s.fields
        .filter((f) =>
          ['grid', 'list', 'masonry'].includes(view)
            ? !allowed.includes(f.key)
            : view === 'table' && !f.key.startsWith('custom_') && !['brand', 'status', 'category'].includes(f.key),
        )
        .map((f) => f.key);
    }
    visible(layout, key, show.has(view));
  }
  if ('scope' in field) s.skuFields.push(field);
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

function retire(s: Setup, key: string, replacement: string) {
  const c = s.config;
  const field = allFields(s).find((f) => f.key === key)!;
  if (structural(key)) throw Error('规格和件数必须保留');
  const p = (c.pricing ??= {});
  const need = () => {
    if (!replacement) throw Error('请先选择替代价格字段');
    return replacement;
  };
  if ((p.external ?? 'tmallPrice') === key) p.external = need();
  if (p.dimension === key) delete p.dimension;
  for (const view of ['grid', 'list', 'masonry'] as const) {
    if ((c.layouts[view]?.source ?? 'tmallPrice') === key) (c.layouts[view] ??= {}).source = need();
  }
  for (const l of Object.values(c.layouts)) {
    if (l.source === key) l.source = need();
    if (l.appearance?.description === key) delete l.appearance.description;
  }
  for (const v of c.savedViews ?? []) {
    if (v.prices.source === key) v.prices.source = need();
    if (v.sort?.key === key) delete v.sort;
    if (v.filter.conditions) v.filter.conditions = v.filter.conditions.filter((x) => x.key !== key);
    if (Reflect.get(v.filter, key)) Reflect.set(v.filter, key, '');
  }
  field.removed = true;
}

export function manageFields(
  app: App,
  setup: Setup,
  templateId: string,
  level: Level,
  products: Product[],
  apply: (next: Setup) => Promise<boolean>,
  action = 'manage',
  draftOnly = false,
) {
  const modal = new Modal(app);
  const root = modal.contentEl;
  let dirty = false;
  const close = modal.close.bind(modal);
  modal.close = () => {
    if (!busy && (!dirty || confirm('放弃本次未完成的字段修改？'))) close();
  };
  root.addEventListener('input', (e) => {
    if ((e.target as HTMLInputElement).placeholder !== '名称、类型、分组') dirty = true;
  });
  const grip = modal.titleEl;
  grip.onpointerdown = (e) => {
    if (e.pointerType !== 'touch') return;
    const start = e.clientY;
    grip.setPointerCapture(e.pointerId);
    grip.onpointerup = (ev) => {
      if (ev.clientY > start + 80) modal.close();
    };
  };
  root.addClass('pl-field-form');
  root.addClass('pl-field-manager');
  let draft = clone(setup);
  const template = () => draft.config.templates.find((t) => t.id === templateId) ?? draft.config.templates[0];
  const id = template().id;
  let listMode = action === 'manage';
  const done = draftOnly ? '应用到草稿' : '完成';
  const folded = new Set<string>();
  let filter = '',
    status = 'active',
    busy = false;
  function page(title: string) {
    modal.titleEl.setText(title);
    root.empty();
    root.scrollTop = 0;
  }
  function error(e: unknown) {
    const msg = root.querySelector('pre') ?? root.createEl('pre', { cls: 'pl-alert', attr: { role: 'alert' } });
    msg.setText(e instanceof Error ? e.message : String(e));
    msg.scrollIntoView({ block: 'nearest' });
  }
  async function finish(next: Setup, stay = false) {
    if (busy) return;
    try {
      const valid = validateSetup(next);
      convertValues(products, setup, valid);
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
      throw Error('未保存。当前修改已保留，请核对后重试。');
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
  async function commit(next: Setup) {
    if ((await finish(next, listMode)) && listMode) list();
  }
  function lookup(key: string) {
    return allFields(draft).find((f) => f.key === key);
  }
  function usage(field: Field) {
    const n = fieldUsage(products, field);
    return (
      n.products +
      ' 件产品' +
      ('scope' in field
        ? ' · ' + n.skus + ' 个 SKU' + (field.scope === 'row' ? ' · ' + n.rows + ' 个价格档' : '')
        : '')
    );
  }
  function remove(f: Field) {
    page('移除「' + f.label + '」');
    const refs = dependencies(draft, f.key);
    root.createEl('p', { text: '已填写 · ' + usage(f) + '。移除后保留原值。' });
    if (refs.length) root.createEl('p', { cls: 'pl-hint', text: '涉及 ' + refs.join('、') });
    const key = f.key;
    const t = template();
    if (!t.hidden?.includes(key))
      button(root, '从当前模板移除', () => {
        const next = clone(draft);
        visible(next.config.templates.find((x) => x.id === id)!, key, false);
        void commit(next);
      });
    const c = draft.config;
    const needs =
      (c.pricing?.external ?? 'tmallPrice') === key ||
      ['grid', 'masonry', 'list'].some((v) => (c.layouts[v as View]?.source ?? 'tmallPrice') === key) ||
      c.savedViews?.some((v) => v.prices.source === key);
    let replacement = '';
    if (needs)
      select(
        root,
        '全库停用时替代主价格',
        {
          '': '请选择',
          ...Object.fromEntries(
            draft.skuFields
              .filter((x) => !x.removed && x.scope === 'row' && x.kind === 'number' && x.key !== key)
              .map((x) => [x.key, x.label]),
          ),
        },
        '',
        (v) => (replacement = v),
      );
    button(
      root,
      '全库停用',
      () => {
        try {
          const next = clone(draft);
          retire(next, key, replacement);
          if (confirm('所有模板将隐藏「' + f.label + '」，取消相关筛选与排序，保留数据。继续？'))
            void commit(next);
        } catch (e) {
          error(e);
        }
      },
      'pl-btn-danger',
    );
    button(root, '取消', back);
  }
  function list() {
    listMode = true;
    page(levels[level] + '管理');
    const tools = flex(root);
    button(tools, '＋ 添加字段', () => edit(), 'mod-cta');
    button(tools, '批量添加', batch);
    const search = input(root, '搜索字段', filter, (x) => {
      filter = x;
      draw();
    });
    search.placeholder = '名称、类型、分组';
    select(root, '显示范围', { active: '已启用', off: '已停用', all: '全部' }, status, (x) => {
      status = x;
      draw();
    });
    const data = root.createEl('div');
    const foot = flex(root);
    foot.addClass('pl-fm-foot');
    button(foot, '取消', () => modal.close());
    button(foot, done, () => void finish(draft), 'mod-cta');
    function draw() {
      data.empty();
      const t = template();
      const fields = allFields(draft).filter((f) => scope(f) === level);
      const active = ordered(fields, t, true);
      for (const name of [...t.groups, '', null]) {
        const items =
          name === null
            ? fields.filter((f) => f.removed)
            : active.filter((f) => (t.rules[f.key]?.group ?? '') === name);
        const label = name === null ? '已停用字段' : name || '未分组';
        const rows = items.filter(
          (f) =>
            (status === 'all' || (status === 'off') === !!f.removed) &&
            (f.label + ' ' + fieldKind(f) + ' ' + label).toLowerCase().includes(filter.trim().toLowerCase()),
        );
        if (!rows.length) continue;
        const box = data.createEl('details', { cls: 'pl-settings-group' });
        box.open = !folded.has(label) || !!filter;
        box.ontoggle = () => {
          if (!filter) box.open ? folded.delete(label) : folded.add(label);
        };
        box.createEl('summary', { text: label + ' · ' + rows.length });
        for (const f of rows) {
          const row = flex(box);
          row.addEventListener('click', () => {
            dirty = true;
          });
          row.addClass('pl-fm-row');
          const key = f.key;
          if (!f.removed && !structural(key)) {
            const b = button(row, '⊖', () => remove(f), 'pl-btn-danger');
            b.setAttribute('aria-label', '移除' + f.label);
          }
          const title = row.createEl('span', { text: f.label });
          title.createEl('small', { text: fieldKind(f) + (t.hidden?.includes(key) ? ' · 当前模板隐藏' : '') });
          if (f.removed) {
            button(row, '恢复', () => {
              delete f.removed;
              status = 'active';
              draw();
            });
            continue;
          }
          if (t.hidden?.includes(key))
            button(row, '显示', () => {
              visible(t, key, true);
              draw();
            });
          button(row, '编辑', () => edit(f));
          button(row, '复制', () => edit(undefined, f));
          reorder(
            row,
            items.map((x) => x.key),
            key,
            (next) => {
              t.order = [...next, ...(t.order ?? []).filter((k) => !next.includes(k))];
              draw();
            },
          );
        }
      }
      if (!data.childElementCount) data.createEl('p', { text: '没有匹配的字段' });
    }
    draw();
  }
  function batch() {
    page('批量添加 · ' + levels[level]);
    const box = root.createEl('div');
    function add() {
      const r = box.createEl('div', { cls: 'pl-fm-batch' });
      input(r, '字段名称', '', () => {});
      select(r, '类型', types, 'short', (v) => {
        extra.placeholder = ['single', 'multi'].includes(v) ? '选项用逗号分隔' : '单位（仅数字）';
      });
      const extra = input(r, '选项 / 单位', '', () => {});
      button(r, '移除', () => r.remove());
    }
    add();
    add();
    button(root, '＋ 添加一行', add);
    const every = check(root, '全部模板（默认仅当前模板）', false, () => {});
    const foot = flex(root);
    button(foot, '取消', back);
    button(
      foot,
      '统一创建',
      () => {
        const next = clone(draft);
        let count = 0;
        for (const row of box.children) {
          const [name, extra] = row.querySelectorAll('input');
          const kind = row.querySelector('select')!.value;
          if (!name.value.trim()) continue;
          const field = makeField(level, name.value, kind);
          if (kind === 'single' || kind === 'multi') field.options = parseOptions(extra.value);
          else if (kind === 'number' && extra.value) field.suffix = extra.value;
          insert(next, id, field, {}, every.checked, new Set(['table', 'detail']));
          count++;
        }
        if (!count) return error('请至少填写一行名称');
        void commit(next);
      },
      'mod-cta',
    );
  }
  function parseOptions(text: string) {
    return text
      .split(/[,，、]/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  let lastGroup = '',
    lastType = 'short';
  function edit(original?: Field, source?: Field) {
    const f = original ?? source;
    const t = template();
    const rule: Rule = f ? clone(t.rules[f.key] ?? {}) : { group: lastGroup };
    let dest: Level = level;
    let kind = f ? kindOf(f) : lastType;
    if (kind === 'toggle' && source) kind = 'single';
    const custom = !original || /^(custom_|extra_)/.test(original.key);
    page((original ? '编辑' : source ? '复制' : '添加') + levels[level]);
    if (f) root.createEl('small', { text: '全库已填写 · ' + usage(f) });
    const name = input(root, '全库字段名', f ? f.label + (source ? '（副本）' : '') : '', () => {});
    const kinds = custom
      ? types
      : 'scope' in original! || kind === 'toggle'
        ? { [kind]: fieldKind(original!) }
        : { short: '单行文本', long: '多行文本' };
    const type = select(root, '填写方式', kinds, kind, (v) => {
      kind = v;
      refresh();
    });
    type.disabled = Object.keys(kinds).length === 1;
    const options = root.createEl('div');
    const opts = input(
      options,
      '选项（逗号分隔）',
      f?.options?.join('，') ?? (f?.format === 'toggle' ? '是，否' : ''),
      () => drawOptions(),
    );
    const more = root.createEl('details');
    more.open = !!original;
    more.createEl('summary', { text: '更多设置' });
    const basic = more.createEl('div');
    const required = check(basic, '必填', !!rule.required, (v) => (rule.required = v));
    required.disabled = !!original && structural(original.key);
    check(basic, '重复值提醒', !!rule.duplicate, (v) => (rule.duplicate = v));
    select(
      basic,
      '分组',
      Object.fromEntries(['', ...t.groups].map((x) => [x, x || '未分组'])),
      rule.group ?? '',
      (v) => (rule.group = v),
    );
    input(basic, '输入提示', rule.hint, (v) => (rule.hint = v));
    input(basic, '填写说明', rule.help, (v) => (rule.help = v));
    const initial = input(basic, '默认值', rule.initial, (v) => (rule.initial = v));
    const fill = check(basic, '同时填充已有记录的空白值', false, () => {});
    if (original && structural(original.key)) fill.disabled = true;
    const copy = source ? check(basic, '同时复制原字段已有数据', false, () => {}) : undefined;
    if (source)
      select(basic, '复制到', levels, level, (v) => {
        dest = v as Level;
        copy!.checked = false;
        copy!.disabled = dest !== level;
        refresh();
      });
    const every = !original ? check(basic, '全部模板（默认仅当前模板）', false, () => {}) : undefined;
    const shown = new Set<View>(['detail', 'table']);
    const views = more.createEl('div');
    const groups: [string, View[]][] = [
      ['产品详情', ['detail']],
      ['表格视图', ['table']],
      ['产品卡片', ['masonry', 'grid', 'list']],
      ['筛选面板', ['filter']],
    ];
    function drawViews() {
      views.empty();
      if (original) return;
      views.createEl('h4', { text: '显示位置' });
      for (const [title, keys] of groups) {
        if (dest !== 'product' && !['detail', 'table'].includes(keys[0])) continue;
        if (kind === 'long' && keys[0] === 'filter') continue;
        check(views, title, shown.has(keys[0]), (on) =>
          keys.forEach((k) => (on ? shown.add(k) : shown.delete(k))),
        );
      }
    }
    const numeric = more.createEl('div');
    for (const key of ['min', 'max', 'digits'] as const)
      input(
        numeric,
        { min: '最小值', max: '最大值', digits: '小数位数' }[key],
        key === 'digits' ? (rule.digits ?? f?.digits) : rule[key],
        (v) => (rule[key] = v === '' ? undefined : Number(v)),
        true,
      );
    const prefix = input(numeric, '显示前缀', f?.prefix, () => {});
    const suffix = input(numeric, '显示后缀', f?.suffix, () => {});
    if (f && 'kind' in f) input(numeric, '固定显示单位', rule.unit, (v) => (rule.unit = v));
    const conditions = clone(f?.conditions ?? []);
    const colors = numeric.createEl('div');
    function renderColors() {
      colors.empty();
      for (const c of conditions) {
        const row = flex(colors);
        select(row, '条件', { lt: '小于', eq: '等于', gt: '大于' }, c.op, (v) => (c.op = v as typeof c.op));
        input(row, '值', c.value, (v) => (c.value = Number(v)), true);
        const color = input(row, '颜色', c.color, (v) => (c.color = v));
        color.type = 'color';
        button(row, '移除', () => {
          conditions.splice(conditions.indexOf(c), 1);
          renderColors();
        });
      }
      button(colors, '＋ 添加颜色条件', () => {
        conditions.push({ op: 'lt', value: 0, color: '#e5484d' });
        renderColors();
      });
    }
    renderColors();
    const date = select(
      more,
      '日期格式',
      { iso: '2026-12-18', cn: '2026年12月18日', slash: '2026/12/18' },
      f?.dateStyle ?? 'iso',
      () => {},
    );
    const link = input(more, '链接显示名', f?.linkLabel, () => {});
    const thumb = check(more, '用作规格图片', !!f?.thumbnail, () => {});
    const optSettings = more.createEl('details');
    optSettings.createEl('summary', { text: '选项管理' });
    const search = input(optSettings, '查找选项', '', drawOptions);
    const rows = optSettings.createEl('div');
    const optionColors: Record<string, string> = Object.assign(Object.create(null), f?.optionColors ?? {});
    const inactive = new Set(f?.inactive ?? []);
    const rename = new Map<string, string>();
    const originalCount = () => (f ? usage(f) : '无已有记录');
    function drawOptions() {
      rows.empty();
      const values = parseOptions(opts.value);
      for (const old of values) {
        if (!old.includes(search.value.trim())) continue;
        const row = flex(rows);
        row.addClass('pl-fm-row');
        const color = input(row, '颜色', optionColors[old] ?? '#007aff', (v) => (optionColors[old] = v));
        color.type = 'color';
        const title = input(row, '名称', old, () => {});
        title.onchange = () => {
          const next = title.value.trim();
          if (!next || next === old || values.includes(next) || /[,，、]/.test(next)) {
            title.value = old;
            return;
          }
          if (f?.options?.includes(old) && !confirm('保存后同步更新「' + old + '」的已有记录，继续？')) {
            title.value = old;
            return;
          }
          for (const origin of f?.options ?? [])
            if ((rename.get(origin) ?? origin) === old) rename.set(origin, next);
          if (optionColors[old]) {
            optionColors[next] = optionColors[old];
            delete optionColors[old];
          }
          if (inactive.delete(old)) inactive.add(next);
          opts.value = values.map((v) => (v === old ? next : v)).join('，');
          drawOptions();
        };
        const replacements = values.filter((x) => x !== old && !inactive.has(x));
        if (replacements.length) {
          const replace = select(
            row,
            '移除并替换',
            Object.fromEntries([['', '选择替代项'], ...replacements.map((x) => [x, x])]),
            '',
            (target) => {
              if (!target) return;
              if (
                !confirm(
                  '字段已填写 · ' +
                    originalCount() +
                    '。将已有「' +
                    old +
                    '」替换为「' +
                    target +
                    '」并移除原选项。确认？',
                )
              ) {
                replace.value = '';
                return;
              }
              for (const origin of f?.options ?? [])
                if ((rename.get(origin) ?? origin) === old) rename.set(origin, target);
              inactive.delete(old);
              opts.value = values.filter((v) => v !== old).join('，');
              drawOptions();
            },
          );
        }
        button(row, inactive.has(old) ? '恢复' : '停用', () => {
          if (!inactive.delete(old)) inactive.add(old);
          drawOptions();
        });
        reorder(row, values, old, (next) => {
          opts.value = next.join('，');
          drawOptions();
        });
      }
    }
    function refresh() {
      options.hidden = optSettings.hidden = !['single', 'multi'].includes(kind);
      numeric.hidden = !['number', 'percent'].includes(kind);
      link.parentElement!.hidden = kind !== 'url';
      date.parentElement!.hidden = kind !== 'date';
      thumb.parentElement!.hidden = dest !== 'sku' || !['image', 'images'].includes(kind);
      drawViews();
      drawOptions();
    }
    refresh();
    const foot = flex(root);
    foot.addClass('pl-fm-foot');
    button(foot, '取消', back);
    if (original) {
      if (!structural(original.key)) button(foot, '移除', () => remove(original), 'pl-btn-danger');
      button(foot, '复制', () => edit(undefined, original));
    }
    const save = async (again = false) => {
      try {
        const next = clone(draft);
        const base = makeField(dest, name.value, kind);
        const field = original ? allFields(next).find((x) => x.key === original.key)! : base;
        field.label = name.value.trim();
        if (!field.label) throw Error('请输入字段名称');
        if (
          !original &&
          allFields(next).some(
            (x) => scope(x) === dest && x.label.toLowerCase() === field.label.toLowerCase() && x.removed,
          )
        )
          throw Error('名称已停用，请在管理中恢复');
        if (original) {
          if (custom) {
            field.format = base.format;
            if ('kind' in field && 'kind' in base) field.kind = base.kind;
          }
          if (custom || !('kind' in field)) field.wide = kind === 'long';
        }
        const key = field.key;
        for (const k of [
          'options',
          'inactive',
          'optionColors',
          'conditions',
          'digits',
          'prefix',
          'suffix',
          'linkLabel',
          'dateStyle',
          'thumbnail',
        ] as const)
          delete field[k];
        if (!options.hidden) {
          const values = parseOptions(opts.value);
          field.options = values;
          field.inactive = values.filter((x) => inactive.has(x));
          field.optionColors = Object.fromEntries(
            values
              .filter((x) => Object.prototype.hasOwnProperty.call(optionColors, x))
              .map((x) => [x, optionColors[x]]),
          );
          if (original?.options) {
            const removed = original.options.filter((x) => !values.includes(rename.get(x) ?? x));
            if (
              removed.length &&
              !confirm(
                '字段已填写 · ' +
                  originalCount() +
                  '。选项「' +
                  removed.join('、') +
                  '」已移除，保留已有值并提示核对。继续？',
              )
            )
              return;
            if (rename.size) {
              if ([...rename.values()].some((v) => !values.includes(v))) throw Error('请保留新选项名称');
              (next.changes ??= []).push({ key, rename: Object.fromEntries(rename) });
              if (rule.initial)
                rule.initial = rule.initial
                  .split('、')
                  .map((x) => rename.get(x) ?? x)
                  .join('、');
            }
          }
        }
        if (!numeric.hidden) {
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
        if (kind === 'url' && link.value) field.linkLabel = link.value;
        if (kind === 'date') field.dateStyle = date.value;
        if (!thumb.parentElement!.hidden && thumb.checked) {
          for (const x of next.skuFields) delete x.thumbnail;
          field.thumbnail = true;
        }
        if (copy?.checked && source) (next.changes ??= []).push({ key, copyFrom: source.key });
        if (fill.checked) {
          if (!initial.value.trim()) throw Error('请先填写默认值');
          if (!confirm('只填充空白项，保留已有内容。继续？')) return;
          (next.changes ??= []).push({ key, fill: initial.value });
        }
        if (original) next.config.templates.find((x) => x.id === id)!.rules[key] = rule;
        else insert(next, id, field, rule, !!every?.checked, shown);
        if (again) {
          if (await finish(next, true)) {
            lastGroup = rule.group ?? '';
            lastType = kind;
            edit();
          }
        } else await commit(next);
      } catch (e) {
        error(e);
      }
    };
    if (!original) button(foot, '添加并继续', () => void save(true));
    button(foot, listMode ? '应用到草稿' : done, () => void save(), 'mod-cta');
    name.focus();
  }
  modal.open();
  if (action === 'manage') list();
  else if (action === 'batch') batch();
  else if (action === 'add') edit();
  else {
    const [mode, target] = action.split(':');
    const f = lookup(target ?? mode);
    if (!f || scope(f) !== level) {
      modal.close();
      new Notice('字段已变更，请刷新');
      return;
    }
    if (mode === 'copy') edit(undefined, f);
    else if (mode === 'remove') remove(f);
    else edit(f);
  }
}
