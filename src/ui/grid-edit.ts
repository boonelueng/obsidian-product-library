import { normalizedInput } from '../domain/fields';
import { attributeInput } from './controls';
import { clone, ruleError, scope, templateFor, valueOf, type Field, type Setup } from '../domain/config';
import { collectFilterOptions } from '../domain/filter';
import { parseValue } from '../domain/sku';
import type { Repository } from '../storage/repository';
import type { Line } from './table';

type Binding = { line: Line; f?: Field };

function target(line: Pick<Line, 'product' | 'sku' | 'row'>, f?: Field) {
  return !f || !('scope' in f) ? line.product : f.scope === 'sku' ? line.sku : line.row;
}

export function createGridEditor(
  table: HTMLTableElement,
  repo: Repository,
  s: Setup,
  status: HTMLElement,
  turnPage: (delta: number) => boolean,
) {
  const doc = table.ownerDocument;
  const cells = new WeakMap<HTMLElement, Binding>();
  let active: HTMLElement | undefined;
  let edit: { cell: HTMLElement; close(): void; position(): void } | undefined;
  let disposed = false;
  let pending: Promise<void> | undefined;
  let column: Element | undefined;
  function report(message: string, state = '') {
    status.dataset.state = state;
    status.setText(message);
  }
  const visible = (el?: HTMLElement) => el?.isConnected && !el.closest('[hidden]');
  function select(cell: HTMLElement, focus = true) {
    if (!visible(cell)) return;
    if (active !== cell) {
      if (active) {
        active.tabIndex = -1;
        active.classList.remove('pl-grid-active');
      }
      column?.classList.remove('pl-current-col');
      column = table.rows[0].cells[cell.closest('td')!.cellIndex];
      column?.classList.add('pl-current-col');
      active = cell;
      cell.tabIndex = 0;
      cell.classList.add('pl-grid-active');
    }
    if (focus) {
      cell.focus({ preventScroll: true });
      cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  function move(cell: HTMLElement, key: string, shift: boolean) {
    const td = cell.closest('td')!,
      row = td.parentElement as HTMLTableRowElement;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Tab';
    const delta =
      key === 'ArrowLeft' || key === 'ArrowUp' || (shift && (key === 'Tab' || key === 'Enter')) ? -1 : 1;
    const list = Array.from(row.querySelectorAll<HTMLElement>('.pl-editable'));
    if (key === 'Home' || key === 'End') return list[key === 'Home' ? 0 : list.length - 1];
    if (horizontal) {
      const next = list[list.indexOf(cell) + delta];
      if (next || key !== 'Tab') return next;
    }
    const index = td.cellIndex;
    const rows = table.rows;
    for (let i = row.rowIndex + delta; i > 0 && i < rows.length; i += delta) {
      const candidate = rows[i];
      if (candidate.hidden) continue;
      if (key === 'Tab') {
        const items = candidate.querySelectorAll<HTMLElement>('.pl-editable');
        return items[delta === 1 ? 0 : items.length - 1];
      }
      const next = candidate.cells[index];
      const item = next?.matches('.pl-editable') ? next : next?.querySelector<HTMLElement>('.pl-editable');
      if (item) return item;
    }
    if (!turnPage(delta)) return;
    const rowList = Array.from(table.tBodies[0].rows);
    if (delta < 0) rowList.reverse();
    for (const row of rowList) {
      const items = row.querySelectorAll<HTMLElement>('.pl-editable');
      if (key === 'Tab') return items[delta === 1 ? 0 : items.length - 1];
      const same = Array.from(items).find((el) => el.closest('td')!.cellIndex === index);
      if (same) return same;
    }
    return rowList[0]?.querySelector<HTMLElement>('.pl-editable') ?? undefined;
  }

  function open(cell: HTMLElement, seed?: string, clear = false) {
    if (edit || disposed) return;
    select(cell);
    const { line, f } = cells.get(cell)!;
    // The table reuses Line objects when a repository notification arrives.
    const { product: p, sku, row } = line;
    const key = f?.key ?? 'name',
      record = target(line, f)!;
    const initial = String((f ? valueOf(record, f) : p.name) ?? '');
    const level = f ? scope(f) : 'product';
    const wide = f?.wide || f?.format === 'images';
    const label = f?.label ?? '产品名称';
    const count = (spec: NonNullable<Line['sku']>) => Math.max(1, spec.rows.length);
    const description =
      level === 'product'
        ? '整个产品 · ' + (p.skus.reduce((n, x) => n + count(x), 0) || 1) + ' 行'
        : level === 'sku'
          ? (sku!.spec || '该规格') + ' · ' + count(sku!) + ' 行'
          : (sku!.spec || '当前规格') + ' · ' + row?.qty + ' 件 · 第 ' + (sku!.rows.indexOf(row!) + 1) + ' 档';
    const hint = label + ' · ' + description;
    const related: HTMLElement[] = [];
    if (level === 'product' || level === 'sku') {
      const index = cell.closest('td')!.cellIndex;
      for (const tr of table.tBodies[0].rows) {
        const td = tr.cells[index];
        const peer = cells.get(td) ?? (td.firstElementChild && cells.get(td.firstElementChild as HTMLElement));
        if (peer && target(peer.line, f) === record) {
          td.classList.add('pl-related');
          related.push(td);
        }
      }
    }
    const dlg = wide ? doc.createElement('dialog') : undefined;
    const host = dlg ?? doc.createElement('div');
    host.className = wide ? 'pl-cell-edit' : 'pl-grid-inline';
    host.setAttribute('aria-label', '修改' + label);
    const input = wide
      ? doc.createElement('textarea')
      : key === 'status'
        ? doc.createElement('select')
        : doc.createElement('input');
    input.className = 'pl-grid-input';
    input.setAttribute('aria-label', label);
    if (key === 'status') {
      for (const value of new Set([
        initial,
        '在售',
        '下架',
        ...collectFilterOptions(repo.data.products, 'status'),
      ])) {
        const opt = doc.createElement('option');
        opt.textContent = opt.value = value;
        input.append(opt);
      }
    }
    if (key === 'brand' || key === 'category') {
      const list = doc.createElement('datalist');
      list.id = 'pl-grid-options-' + key;
      for (const value of collectFilterOptions(repo.data.products, key)) {
        const option = doc.createElement('option');
        option.value = value;
        list.append(option);
      }
      input.setAttribute('list', list.id);
      host.append(list);
    }
    if (f && 'kind' in f && f.kind !== 'text') input.inputMode = f.kind === 'count' ? 'numeric' : 'decimal';
    host.append(input);
    input.value = clear ? '' : (seed ?? initial);
    if (f) attributeInput(host, input, f, true);
    if (f?.format === 'multi') {
      const tags = host.querySelector<HTMLElement>('.pl-choices');
      if (tags) {
        const done = tags.createEl('button', { text: '完成', cls: 'mod-cta' });
        done.onclick = () => commit();
      }
    }
    if (key === 'status' && seed && !input.value && !clear) input.value = initial;
    report(hint);
    if (dlg) dlg.createEl('small', { text: hint });
    const error = host.createEl('div', { cls: 'pl-grid-error', attr: { role: 'alert' } });
    const release = repo.beginEdit();
    let busy = false;
    function position() {
      const rect = cell.getBoundingClientRect();
      const width = doc.documentElement.clientWidth,
        height = doc.documentElement.clientHeight;
      if (!visible(cell)) return;
      if (!dlg) {
        error.style.left = rect.left + 185 < width ? '0' : 'auto';
        error.style.right = rect.left + 185 < width ? 'auto' : '0';
        error.style.top = rect.bottom + 70 < height ? '100%' : 'auto';
        error.style.bottom = rect.bottom + 70 < height ? 'auto' : '100%';
        host.style.width = Math.min(width - 12, Math.max(rect.width, 76)) + 'px';
        input.style.height = Math.max(rect.height, 32) + 'px';
      }
      host.style.left = Math.max(4, Math.min(rect.left, width - host.offsetWidth - 6)) + 'px';
      host.style.top = Math.max(4, Math.min(rect.top, height - host.offsetHeight - 6)) + 'px';
    }
    function close() {
      if (edit?.cell !== cell) return;
      edit = undefined;
      release();
      for (const td of related) td.classList.remove('pl-related');
      doc.removeEventListener('scroll', position, true);
      doc.defaultView?.removeEventListener('resize', position);
      dlg?.close();
      host.remove();
      cell.classList.remove('pl-grid-editing');
    }
    function reset() {
      if (busy) return;
      close();
      report('已取消');
      select(cell);
    }
    function commit(key?: string, shift = false, blur = false) {
      if (!busy) pending = save(key, shift, blur);
    }
    async function save(navigation?: string, shift = false, blur = false) {
      if (busy || edit?.cell !== cell) return;
      busy = true;
      try {
        if (input.value !== initial) {
          const draft = clone(p);
          const spec = sku && draft.skus.find((x) => x.id === sku.id);
          const tier = row && spec?.rows.find((x) => x.id === row.id);
          const dest = target({ product: draft, sku: spec, row: tier }, f);
          if (!dest) throw Error('原记录不可用，请重新打开');
          const v =
            f && 'scope' in f
              ? parseValue(input.value, f)
              : f
                ? normalizedInput(f, input.value.trim())
                : input.value.trim();
          if ((key === 'name' || key === 'status') && !String(v ?? '').trim()) throw Error(label + '不能为空');
          Reflect.set(dest, key, v);
          const t = templateFor(s.config, draft);
          if (key === 'category' && t.id !== templateFor(s.config, p).id)
            throw Error('品类变更会切换产品模板，请通过本行「编辑」核对后保存');
          const rule = t.rules[key] ?? {};
          const result = f ? valueOf(dest, f) : v;
          const problem = ruleError(result, rule, f);
          if (problem) throw Error(label + ' ' + problem);
          if (
            rule.duplicate &&
            result != null &&
            result !== '' &&
            repo.data.products.some((x) => {
              const records = level === 'product' ? [x] : level === 'sku' ? x.skus : x.skus.flatMap((y) => y.rows);
              return records.some((o) => o !== record && Reflect.get(o, key) === v);
            }) &&
            !confirm(label + ' 有重复值，继续保存？')
          )
            throw Error('有重复值，请核对');
          report('正在保存…', 'saving');
          if ('readOnly' in input) input.readOnly = true;
          else input.disabled = true;
          if (!(await repo.updateProduct(draft, p, s))) throw repo.lastError;
          if (disposed) return;
          report(label + (v == null || v === '' ? '已清空' : '已保存'), 'saved');
        } else report('未修改');
        close();
        if (!blur && active === cell && visible(cell)) {
          const next = navigation ? move(cell, navigation, shift) : undefined;
          select(next ?? cell);
        } else if (!visible(cell)) report('当前记录已移出结果');
      } catch (e) {
        if (disposed) return;
        busy = false;
        input.disabled = false;
        if ('readOnly' in input) input.readOnly = false;
        input.setAttribute('aria-invalid', 'true');
        const message = e instanceof Error ? e.message : String(e);
        error.setText(message);
        report(message, 'error');
        position();
        requestAnimationFrame(() => {
          if (edit?.cell === cell) input.focus();
        });
      }
    }
    edit = { cell, close, position };
    cell.classList.add('pl-grid-editing');
    if (dlg) {
      const tools = dlg.createEl('div', { cls: 'pl-flex' });
      tools.createEl('button', { text: '清空', cls: 'pl-cell-clear' }).onclick = () => {
        input.value = '';
        input.focus();
      };
      tools.createEl('button', { text: '取消' }).onclick = reset;
      tools.createEl('button', { text: '保存', cls: 'mod-cta' }).onclick = () => void commit();
      dlg.oncancel = (e) => {
        e.preventDefault();
        reset();
      };
    } else input.onblur = () => void commit(undefined, false, true);
    input.oninput = () => {
      if (!error.textContent) return;
      input.removeAttribute('aria-invalid');
      error.setText('');
      report(hint);
    };
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing || busy) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        reset();
      } else if ((e.key === 'Enter' && (!wide || e.ctrlKey || e.metaKey)) || (e.key === 'Tab' && !wide)) {
        e.preventDefault();
        void commit(e.key, e.shiftKey);
      }
    };
    doc.body.append(host);
    dlg?.showModal();
    position();
    doc.addEventListener('scroll', position, true);
    doc.defaultView?.addEventListener('resize', position);
    input.focus({ preventScroll: true });
    if (seed === undefined && 'select' in input) input.select();
    if (clear) void commit();
  }

  const get = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('.pl-editable');
  table.addEventListener('focusin', (e) => {
    const cell = get(e);
    if (cell) select(cell, false);
  });
  table.onclick = (e) => {
    const cell = get(e);
    if (cell) {
      if (e.detail >= 2 || ('pointerType' in e && e.pointerType === 'touch')) open(cell);
      else select(cell);
    }
  };
  table.ondblclick = (e) => {
    const cell = get(e);
    if (cell) open(cell);
  };
  table.onkeydown = (e) => {
    const cell = get(e);
    if (!cell || e.isComposing || e.altKey) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key !== 'Home' && e.key !== 'End') return;
      const items = table.querySelectorAll<HTMLElement>('tbody tr:not([hidden]) .pl-editable');
      if (items.length) select(items[e.key === 'Home' ? 0 : items.length - 1]);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (['Enter', 'F2', 'Process'].includes(e.key)) open(cell);
    else if (e.key === 'Delete' || e.key === 'Backspace') open(cell, '', true);
    else if (e.key.length === 1) open(cell, e.key);
    else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'].includes(e.key)) {
      const next = move(cell, e.key, e.shiftKey);
      if (next) select(next);
      else if (e.key === 'Tab') return;
    } else return;
    if (e.key !== 'Process') e.preventDefault();
    e.stopPropagation();
  };
  table.oncopy = (e) => {
    const cell = get(e);
    if (!cell || !e.clipboardData || !doc.getSelection()?.isCollapsed) return;
    const { line, f } = cells.get(cell)!;
    const value = f ? valueOf(target(line, f)!, f) : line.product.name;
    e.clipboardData.setData('text/plain', String(value ?? ''));
    e.preventDefault();
  };
  table.onpaste = (e) => {
    const cell = get(e),
      text = e.clipboardData?.getData('text/plain');
    if (!cell || text === undefined) return;
    e.preventDefault();
    if (/[\t\r\n]/.test(text)) {
      report('仅支持单格粘贴');
      return;
    }
    open(cell, text);
  };
  return {
    bind(cell: HTMLElement, line: Line, f?: Field) {
      cells.set(cell, { line, f });
      cell.tabIndex = -1;
      cell.classList.add('pl-editable');
      cell.title = '双击修改' + (f?.label ?? '产品名称');
    },
    sync() {
      if (!visible(active)) {
        const first = table.querySelector<HTMLElement>('tbody tr:not([hidden]) .pl-editable');
        if (first) select(first, false);
      }
      edit?.position();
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
      edit?.close();
    },
  };
}
