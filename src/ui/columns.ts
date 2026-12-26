import type { Layout } from '../domain/config';

// 空标识用于选择框、警告和行操作，不参与拖动。
export function bindColumns(table: HTMLTableElement, keys: string[], layout: Layout, save: () => void) {
  const head = table.rows[0];
  const tier = table.classList.contains('pl-tiers');
  const start = tier ? 0 : 1;
  let from = -1;
  function arrange() {
    const rows = Array.from(table.rows);
    const end = Math.min(keys.length, start + (layout.freeze ?? 1));
    for (const [i, key] of keys.entries()) {
      const width = layout.widths?.[key];
      const sticky = i >= start && i < end;
      for (const row of rows) {
        const cell = row.cells[i];
        if (!cell) continue;
        if (width) {
          cell.style.width = cell.style.minWidth = cell.style.maxWidth = width + 'px';
          cell.style.overflow = 'hidden';
        }
        if (i >= start && key) {
          cell.style.position = sticky || row === head ? 'sticky' : 'static';
          cell.style.left = sticky ? 'var(--pl-left-' + i + ')' : '';
          cell.style.zIndex = sticky ? (row === head ? '3' : '1') : '';
        }
        if (tier && i === keys.length - 1 && layout.right === false)
          cell.style.position = row === head ? 'sticky' : 'static';
      }
    }
    offsets();
  }
  function offsets() {
    const widths = Array.from(head.cells)
      .slice(start, start + (layout.freeze ?? 1))
      .map((c) => c.offsetWidth);
    let left = 0;
    widths.forEach((w, i) => {
      table.style.setProperty('--pl-left-' + (i + start), left + 'px');
      left += w;
    });
    if (!tier && table.parentElement) table.parentElement.style.scrollPaddingLeft = 'min(' + left + 'px, 65%)';
  }
  keys.forEach((key, i) => {
    if (!key) return;
    const th = head.cells[i];
    th.draggable = key !== 'name' && key !== 'qty';
    th.ondragstart = (e) => {
      from = i;
      e.dataTransfer?.setData('text/plain', key);
    };
    th.ondragend = () => (from = -1);
    th.ondragover = (e) => {
      if (from >= 0 && th.draggable) e.preventDefault();
    };
    th.ondrop = (e) => {
      e.preventDefault();
      if (from < 0 || !th.draggable || from === i) return;
      const order = keys.slice();
      order.splice(i, 0, order.splice(from, 1)[0]);
      layout.order = order
        .filter((k) => k && k !== 'name')
        .concat((layout.order ?? []).filter((k) => !keys.includes(k)));
      from = -1;
      save();
    };
    const grip = th.createEl('span', { cls: 'pl-grip', attr: { title: '拖动调整列宽，双击适应内容' } });
    const resize = (w: number) => {
      (layout.widths ??= {})[key] = Math.round(Math.max(76, Math.min(1200, w)));
      const width = layout.widths[key] + 'px';
      for (const row of Array.from(table.rows)) {
        const cell = row.cells[i];
        if (!cell) continue;
        cell.style.width = cell.style.minWidth = cell.style.maxWidth = width;
        cell.style.overflow = 'hidden';
      }
      offsets();
    };
    grip.ondblclick = () => {
      const widths = Array.from(table.rows, (r) => {
        const cell = r.cells[i];
        const inp = cell.querySelector('input');
        return (inp?.value || cell.textContent || '').length * 15 + 42;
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
      const x = e.clientX,
        w = th.offsetWidth;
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
