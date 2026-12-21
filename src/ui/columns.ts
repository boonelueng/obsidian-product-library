import type { Layout } from '../domain/config';

// 空标识用于选择框、警告和行操作，不参与拖动。
export function bindColumns(table: HTMLTableElement, keys: string[], layout: Layout, save: () => void) {
  const head = table.rows[0];
  const tier = table.classList.contains('pl-tiers');
  const start = tier ? 0 : 1;
  let from = -1;
  function arrange() {
    let left = 0;
    const freeze = layout.freeze ?? 1;
    for (const [i, key] of keys.entries()) {
      const width = layout.widths?.[key];
      for (const row of Array.from(table.rows)) {
        const cell = row.cells[i];
        if (!cell) continue;
        if (width) {
          cell.style.width = cell.style.minWidth = cell.style.maxWidth = width + 'px';
          cell.style.overflow = 'hidden';
        }
        if (i >= start && key) {
          const sticky = i < start + freeze;
          cell.style.position = sticky || !row.rowIndex ? 'sticky' : 'static';
          cell.style.left = sticky ? left + 'px' : '';
          cell.style.zIndex = sticky ? (row.rowIndex ? '1' : '3') : '';
        }
        if (tier && i === keys.length - 1 && layout.right === false)
          cell.style.position = row.rowIndex ? 'static' : 'sticky';
      }
      if (i >= start && i < start + freeze) left += head.cells[i]?.offsetWidth || 0;
    }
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
      arrange();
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
  return arrange;
}
