import { App, Modal, Notice } from 'obsidian';
import type { Product, Sku, SkuField } from '../types';
import { copyModes, format, numeric, quote, value, type Override, type Pricing } from '../domain/card-prices';
import { clone, ruleError, type Layout, type Template } from '../domain/config';
import { displayValue, entryValue, parseValue, priceWarning } from '../domain/sku';
import type { Repository } from '../storage/repository';
import { DraftModal } from './draft';

export interface CardActions {
  active?: import('../domain/config').SavedView;
  exportCsv?(p: Product): void;
  edit(p: Product, skuId?: string, index?: number, key?: string): void;
  detail(p: Product): void;
  remove(p: Product): void;
  defer?: (target: HTMLElement, paint: () => void) => void;
  filter(key: string, value: string): void;
  filterable: Set<string>;
  repo: Repository;
  overrides: Override;
  local: Override;
}
export interface Context {
  app: App;
  p: Product;
  t: Template;
  fields: SkuField[];
  prefs: Pricing;
  l: Layout;
  actions?: CardActions;
}
export function tint(el: HTMLElement, p: Pricing, key: string, base = 'var(--text-normal)', property = 'color') {
  const look = p.styles?.[key];
  if (!look?.light && !look?.dark) {
    el.style.setProperty(property, base);
    return;
  }
  el.style.setProperty('--tone-light', look.light || base);
  el.style.setProperty('--tone-dark', look.dark || base);
  el.classList.add('pl-tone');
  el.style.setProperty(property, 'var(--tone)');
}
export function action(el: HTMLElement, text: string, run: (b: HTMLButtonElement) => void, cls = '') {
  const b = el.createEl('button', { text, cls });
  b.type = 'button';
  b.onclick = (e) => {
    e.stopPropagation();
    run(b);
  };
  return b;
}
export function pick(
  el: HTMLElement,
  title: string,
  items: Record<string, string>,
  current: string,
  change: (v: string) => void,
) {
  const label = el.createEl('label', { cls: 'pl-pair' });
  label.createEl('span', { text: title });
  const s = label.createEl('select', { attr: { 'aria-label': title } });
  for (const [key, text] of Object.entries(items)) s.add(new Option(text, key));
  s.value = current;
  s.onchange = () => change(s.value);
  return s;
}
export function chooser(
  app: App,
  fields: SkuField[],
  layout: Layout,
  base: Override,
  quantities: number[],
  apply: (o: Override) => void,
  local = false,
) {
  const m = new Modal(app);
  m.titleEl.setText(local ? '本卡片价格' : '当前窗口价格');
  const el = m.contentEl;
  el.addClass('pl-price-panel');
  const next = clone(base);
  const choices = Object.fromEntries(
    fields.filter(numeric).map((f) => [f.key, f.label + (f.scope === 'sku' ? ' · 规格' : '')]),
  );
  if (!local)
    pick(
      el,
      '布局',
      { '': '跟随设置', segment: '分段切换', matrix: '价格矩阵', none: '隐藏价格' },
      next.price ?? '',
      (v) => {
        if (v) next.price = v;
        else delete next.price;
      },
    );
  pick(el, '主字段', choices, next.source ?? layout.source ?? 'tmallPrice', (v) => (next.source = v));
  const aux = [...(next.secondary ?? layout.appearance?.secondary ?? [])];
  for (let i = 0; i < 2; i++)
    pick(el, '辅助字段 ' + (i + 1), { '': '不显示', ...choices }, aux[i] ?? '', (v) => {
      aux[i] = v;
      next.secondary = aux.filter(Boolean);
    });
  if (!local)
    pick(
      el,
      '统一件数',
      { '': '按产品默认', ...Object.fromEntries(quantities.map((q) => [q, q + ' 件'])) },
      String(next.qty ?? ''),
      (v) => {
        if (v) next.qty = Number(v);
        else delete next.qty;
      },
    );
  el.createEl('p', {
    cls: 'pl-hint',
    text: local ? '仅影响这张卡片。' : '统一件数用于分段切换。应用后重置单卡片的临时选择，不修改产品。',
  });
  const bar = el.createEl('div', { cls: 'pl-flex' });
  action(bar, '恢复默认', () => {
    apply({});
    m.close();
  });
  action(
    bar,
    '完成',
    () => {
      apply(next);
      m.close();
    },
    'mod-cta',
  );
  m.open();
}
function near(m: Modal, anchor?: HTMLElement) {
  const rect = anchor?.getBoundingClientRect();
  m.modalEl.addClass('pl-float');
  m.contentEl.addClass('pl-price-panel');
  m.open();
  if (!rect || innerWidth < 640) return;
  const el = m.modalEl,
    w = el.offsetWidth,
    h = el.offsetHeight;
  el.style.left =
    Math.max(
      12,
      Math.min(innerWidth - w - 12, rect.right + 10 + w < innerWidth ? rect.right + 10 : rect.left - w - 10),
    ) + 'px';
  el.style.top = Math.max(12, Math.min(innerHeight - h - 12, rect.top - 30)) + 'px';
}
class Quick extends DraftModal {
  dirty = false;
  busy = false;
  close() {
    if (!this.busy && (!this.dirty || confirm('放弃尚未保存的价格修改？'))) super.close();
  }
}
function quick(c: Context, s: Sku, i: number, source: SkuField) {
  const { app, p, t, fields, prefs, actions: a } = c;
  if (!a) return;
  const m = new Quick(app, a.repo),
    el = m.contentEl;
  m.titleEl.setText('快速编辑 · ' + (s.spec || '未填规格') + ' · ' + s.rows[i].qty + '件');
  el.addClass('pl-price-panel');
  el.createEl('strong', { text: p.name });
  const current = s.rows[i];
  const keys = prefs.quick ?? ['tmallPrice', 'AC', 'AF'];
  const inputs = new Map<SkuField, HTMLInputElement>();
  for (const f of fields.filter(
    (f) => f.scope === 'row' && numeric(f) && (keys.includes(f.key) || f.key === source.key),
  )) {
    const label = el.createEl('label', { cls: 'pl-pair', text: f.label });
    const input = label.createEl('input', { type: 'text', attr: { 'aria-label': f.label } });
    input.inputMode = 'decimal';
    input.value = displayValue(current, f);
    input.placeholder = t.rules[f.key]?.hint || '留空表示未填写';
    input.oninput = () => (m.dirty = true);
    inputs.set(f, input);
  }
  const error = el.createEl('p', { cls: 'pl-alert', attr: { role: 'alert' } });
  const bar = el.createEl('div', { cls: 'pl-flex' });
  action(bar, '取消', () => m.close());
  action(bar, '完整编辑', () => {
    if (m.dirty && !confirm('放弃快速编辑中的修改并打开完整编辑？')) return;
    m.dirty = false;
    m.close();
    a.edit(p, s.id, i, source.key);
  });
  if (inputs.size)
    action(
      bar,
      '保存修改',
      async (b) => {
        if (m.busy) return;
        const draft = clone(p),
          tiers = draft.skus.find((x) => x.id === s.id)?.rows,
          row = current.id ? tiers?.find((x) => x.id === current.id) : tiers?.[i];
        if (!row) {
          new Notice('原价格档已变化，请重新打开');
          return;
        }
        const warnings: string[] = [];
        for (const [f, input] of inputs) {
          if (input.value === displayValue(s.rows[i], f)) continue;
          try {
            const parsed = parseValue(input.value, f);
            Reflect.set(row, f.key, parsed);
            const rule = t.rules[f.key] ?? {},
              err = ruleError(entryValue(row, f), rule);
            if (err) throw Error(err);
            if (
              rule.duplicate &&
              parsed != null &&
              a.repo.data.products.some((product) =>
                product.skus.some((sku) =>
                  sku.rows.some((r) => r !== s.rows[i] && Reflect.get(r, f.key) === parsed),
                ),
              )
            )
              warnings.push(f.label);
          } catch (e) {
            error.setText(f.label + ' · ' + String(e));
            input.focus();
            return;
          }
        }
        if (warnings.length && !confirm(warnings.join('、') + ' 存在重复值，继续保存？')) return;
        draft.updatedAt = Date.now();
        m.busy = true;
        el.inert = true;
        const ok = await a.repo.updateProduct(draft, p);
        m.busy = false;
        el.inert = false;
        if (!ok) {
          error.setText('保存失败，' + String(a.repo.lastError));
          return;
        }
        m.dirty = false;
        m.close();
        new Notice('价格档已保存');
      },
      'mod-cta',
    );
  m.open();
}
export function openTiers(
  c: Context,
  source: SkuField,
  items: { s: Sku; i: number }[],
  anchor: HTMLElement,
  title: string,
) {
  const { app, p, t, prefs, fields, actions: a } = c;
  if (!a) return;
  const m = new Modal(app),
    el = m.contentEl;
  m.titleEl.setText(title);
  el.createEl('div', { cls: 'pl-caption', text: p.name + ' · ' + items.length + ' 档' });
  const full = (s: Sku, i: number) => {
    const latest = a.repo.data.products.find((x) => x.id === p.id);
    if (JSON.stringify(latest) !== JSON.stringify(p)) {
      new Notice('产品已变更，请重新打开');
      return;
    }
    m.close();
    a.edit(p, s.id, i, source.key);
  };
  const show = (s: Sku, i: number) => {
    const r = s.rows[i],
      section = el.createEl('section', { cls: 'pl-tier-card' });
    section.createEl('strong', { text: (s.spec || '未填规格') + ' · ' + r.qty + ' 件 · 第 ' + (i + 1) + ' 档' });
    const alert = priceWarning(r, fields);
    if (alert && c.l.warnings !== false) section.createEl('div', { cls: 'pl-alert', text: alert });
    const common = prefs.details ?? ['supplyPrice', 'AC', 'AF', 'profitRate', 'redLine'];
    const more = section.createEl('details');
    more.createEl('summary', { text: '查看其他字段' });
    for (const f of [source, ...fields.filter((f) => f !== source && f.key !== 'qty' && f.key !== 'spec')]) {
      const v = value(s, i, f);
      const line = (common.includes(f.key) || f === source ? section : more).createEl('div', { cls: 'pl-pair' });
      line.createEl('span', { text: f.label });
      const text = line.createEl('strong', {
        text: typeof v === 'number' ? format(v, f, t, prefs) : v || '待填写',
      });
      tint(text, prefs, f.key);
    }
    section.appendChild(more);
    const bar = section.createEl('div', { cls: 'pl-flex' });
    const sel = bar.createEl('select', { attr: { 'aria-label': '复制格式' } });
    for (const [k, label] of Object.entries(copyModes)) sel.add(new Option(label, k));
    sel.value = prefs.copy ?? 'number';
    action(bar, '复制价格', async (b) => {
      try {
        const k = sel.value;
        let text = '';
        if (k === 'tiers' || k === 'all') {
          const field = fields.find((f) => f.key === (prefs.external ?? 'tmallPrice'));
          if (!field) throw Error('对外售价未启用');
          text = quote(p, k === 'all' ? p.skus : [s], field, t, prefs);
        } else {
          const v = value(s, i, source);
          if (typeof v !== 'number') throw Error('未填写，无法复制');
          text = format(v, source, t, prefs, k === 'number');
          if (k === 'sku' || k === 'product')
            text = [k === 'product' ? p.name : '', s.spec, r.qty + '件', source.label, text]
              .filter(Boolean)
              .join(' ');
        }
        await navigator.clipboard.writeText(text);
        b.setText('✓ 已复制');
        setTimeout(() => b.setText('复制价格'), 900);
      } catch (e) {
        new Notice(String(e));
      }
    });
    action(bar, '完整编辑', () => full(s, i));
    action(
      bar,
      '快速编辑',
      () => {
        m.close();
        quick(c, s, i, source);
      },
      'mod-cta',
    );
  };
  if (items.length === 1) show(items[0].s, items[0].i);
  else
    for (const { s, i } of items) {
      const v = value(s, i, source);
      const note = fields.find(
        (f) => f.key === c.l.appearance?.description && f.kind === 'text' && f.scope === 'row',
      );
      const label = [
        s.spec || '未填规格',
        s.rows[i].qty + '件',
        '第' + (i + 1) + '档',
        note ? String(value(s, i, note) ?? '') : '',
        typeof v === 'number' ? format(v, source, t, prefs) : '待填写',
        c.l.warnings === false ? '' : priceWarning(s.rows[i], fields),
      ].filter(Boolean);
      action(
        el,
        label.join(' · ') + ' ›',
        (b) => {
          el.empty();
          show(s, i);
        },
        'pl-tier-link',
      );
    }
  near(m, anchor);
}
