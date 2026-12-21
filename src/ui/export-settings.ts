import { Notice } from 'obsidian';
import { catalog, defaults, levels, type Layout } from '../export/csv';
import { clone, type Setup } from '../domain/config';
import { uid } from '../domain/product';
import { quantities } from '../domain/card-prices';
import type { Product } from '../types';
import { flex, button, check, input, select, reorder } from './controls';

export function options(root: HTMLElement, t: Layout, products: Product[], update: () => void, custom = false) {
  const bar = flex(root);
  for (const [name, flag] of [
    ['按字段分组', false],
    ['按件数分组', true],
  ] as const) {
    const b = button(bar, name, () => {
      t.byQty = flag;
      for (const x of Array.from(bar.children)) x.setAttribute('aria-pressed', String(x === b));
      update();
    });
    b.setAttribute('aria-pressed', String(t.byQty === flag));
  }
  check(root, '隐藏全空列', t.hideEmpty, (v) => {
    t.hideEmpty = v;
    update();
  });
  const box = flex(root);
  const available = quantities(products.flatMap((p) => p.skus));
  let fixed: HTMLInputElement | undefined;
  const draw = () => {
    const qs = [...new Set([...available, ...t.quantities])].sort((a, b) => a - b);
    box.empty();
    box.createEl('strong', { text: '件数' });
    const choose = (n?: number) => {
      t.quantities =
        n === undefined
          ? []
          : t.quantities.includes(n)
            ? t.quantities.filter((q) => q !== n)
            : [...t.quantities, n];
      if (fixed) {
        fixed.value = t.quantities.join(',');
        fixed.setCustomValidity('');
      }
      draw();
      update();
    };
    button(box, '全部', () => choose()).setAttribute('aria-pressed', String(!t.quantities.length));
    for (const n of qs)
      button(box, n + '件', () => choose(n)).setAttribute('aria-pressed', String(t.quantities.includes(n)));
  };
  if (custom) {
    fixed = input(root, '固定件数（逗号分隔）', t.quantities.join(','), (v) => {
      const ns = v.trim()
        ? v
            .trim()
            .split(/[,，、\s]+/)
            .map(Number)
        : [];
      const ok = ns.every((n) => Number.isSafeInteger(n) && n > 0);
      fixed!.setCustomValidity(ok ? '' : '请输入正整数件数');
      if (ok) {
        t.quantities = [...new Set(ns)];
        draw();
        update();
      }
    });
    fixed.placeholder = '留空跟随数据';
  }
  draw();
}
export function fieldsEditor(root: HTMLElement, s: Setup, t: Layout, update: () => void) {
  const all = catalog(s);
  const byKey = new Map(all.map((f) => [f.key, f]));
  const tabs = flex(root);
  tabs.addClass('pl-x-tabs');
  const panel = root.createEl('div', { cls: 'pl-x-dual' });
  const left = panel.createEl('div'),
    right = panel.createEl('div');
  for (const [i, name] of ['可用字段', '已选字段'].entries()) {
    const b = button(tabs, name, () => {
      panel.classList.toggle('pl-x-right', !!i);
      for (const x of Array.from(tabs.children)) x.setAttribute('aria-pressed', String(x === b));
    });
    b.setAttribute('aria-pressed', String(!i));
  }
  const search = input(left, '搜索字段', '', () => draw());
  const actions = flex(left),
    list = left.createEl('div');
  const set = (keys: string[]) => {
    t.keys = keys;
    draw();
    update();
  };
  const filtered = () => all.filter((f) => f.label.toLowerCase().includes(search.value.trim().toLowerCase()));
  for (const op of ['全选', '反选', '清空'])
    button(actions, op, () => {
      if (op === '清空' && !search.value.trim()) {
        set([]);
        return;
      }
      const keys = filtered().map((f) => f.key);
      const kept = t.keys.filter((k) => !keys.includes(k));
      set(
        op === '清空'
          ? kept
          : op === '全选'
            ? [...new Set([...t.keys, ...keys])]
            : [...kept, ...keys.filter((k) => !t.keys.includes(k))],
      );
    });
  function draw() {
    list.empty();
    right.empty();
    right.createEl('strong', { text: '已选字段 · ' + t.keys.length });
    for (const [scope, title] of Object.entries(levels)) {
      const group = filtered().filter((f) => f.scope === scope);
      if (!group.length) continue;
      list.createEl('h5', { text: title });
      for (const f of group)
        check(list, f.label, t.keys.includes(f.key), (v) =>
          set(v ? [...t.keys, f.key] : t.keys.filter((k) => k !== f.key)),
        );
    }
    for (const key of t.keys) {
      const row = right.createEl('div', { cls: 'pl-x-order' }),
        f = byKey.get(key);
      const alias = input(
        row,
        f ? levels[f.scope] + ' · ' + f.label : '已停用或失效 · ' + key,
        t.aliases[key] ?? '',
        (v) => {
          if (v.trim()) t.aliases[key] = v.trim();
          else delete t.aliases[key];
          update();
        },
      );
      alias.placeholder = '导出别名';
      alias.disabled = !f;
      reorder(row, t.keys, key, set);
      button(row, '×', () => set(t.keys.filter((k) => k !== key))).setAttribute(
        'aria-label',
        '移除 ' + (f?.label ?? key),
      );
    }
  }
  draw();
}
export function names(root: HTMLElement, t: Layout, update: () => void) {
  const example = root.createEl('small');
  function refresh() {
    example.setText('列名示例 · ' + t.pattern.split('{件数}').join('2').split('{字段}').join('售价'));
    update();
  }
  input(root, '价格列名', t.pattern, (v) => {
    t.pattern = v;
    refresh();
  });
  input(root, '文件名规则', t.filename, (v) => {
    t.filename = v;
    update();
  });
  root.createEl('small', { text: '可用变量  {模板} {日期} {时间} {数量} {产品名称} {品牌} {品类}' });
  refresh();
}
export function exportSettings(root: HTMLElement, s: Setup, products: Product[]) {
  const cfg = s.config.exports ?? defaults(s);
  const initial = JSON.stringify(cfg);
  const changed = () => {
    if (JSON.stringify(cfg) !== initial) s.config.exports = cfg;
  };
  let current = cfg.initial;
  root.addClass('pl-x');
  function draw() {
    root.empty();
    const t = cfg.templates.find((x) => x.id === current)!;
    changed();
    const choices = Object.fromEntries(cfg.templates.map((x) => [x.id, x.name]));
    select(root, '默认模板', choices, cfg.initial, (id) => {
      cfg.initial = id;
      changed();
    });
    const edit = select(root, '编辑模板', choices, current, (id) => {
      current = id;
      draw();
    });
    const bar = flex(root);
    for (const copy of [false, true])
      button(bar, copy ? '复制模板' : '新增模板', () => {
        const next = clone(copy ? t : defaults(s).templates[0]);
        next.name = (copy ? t.name + ' 副本' : '新模板') + ' ' + (cfg.templates.length + 1);
        next.id = current = uid();
        cfg.templates.push(next);
        draw();
      });
    if (!['full', 'quote'].includes(t.id))
      button(bar, '删除模板', () => {
        if (!confirm('删除导出模板「' + t.name + '」？')) return;
        cfg.templates = cfg.templates.filter((x) => x !== t);
        cfg.favorites = cfg.favorites.filter((id) => id !== current);
        if (cfg.initial === current) cfg.initial = cfg.templates[0].id;
        current = cfg.initial;
        draw();
      });
    const fav = cfg.favorites.includes(current);
    button(bar, fav ? '取消收藏' : '收藏模板', () => {
      if (!fav && cfg.favorites.length >= 3) return void new Notice('最多收藏三个模板');
      cfg.favorites = fav ? cfg.favorites.filter((id) => id !== current) : [...cfg.favorites, current];
      draw();
    });
    for (const id of cfg.favorites) {
      const r = flex(root);
      r.createEl('span', { text: '★ ' + choices[id] });
      reorder(r, cfg.favorites, id, (keys) => {
        cfg.favorites = keys;
        draw();
      });
    }
    input(root, '模板名称', t.name, (v) => {
      t.name = v;
      changed();
      edit.selectedOptions[0].textContent = v;
      for (const item of Array.from(root.querySelectorAll('option')))
        if (item.value === t.id) item.textContent = v;
    });
    options(root, t, products, changed, true);

    names(root, t, changed);
    root.createEl('p', { text: '拖动右侧字段或用箭头排序。件数由列名表示。新增字段需手动加入已保存的模板。' });
    fieldsEditor(root, s, t, changed);
  }
  draw();
}
