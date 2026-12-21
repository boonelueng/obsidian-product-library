import { App, Modal } from 'obsidian';
import { resolveSrc } from './media';
import { action } from './price-panel';
export type ImageItem = { src: string; label: string };
export function gestures(
  el: HTMLElement,
  slide: (dir: number) => void,
  move?: (dx: number, dy: number) => boolean,
) {
  let x = 0,
    y = 0,
    start = 0,
    top = 0,
    drag = false;
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    start = x = e.clientX;
    top = y = e.clientY;
    drag = false;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (p) => {
      if (Math.hypot(p.clientX - start, p.clientY - top) > 6) drag = true;
      if (move?.(p.clientX - x, p.clientY - y)) start = p.clientX;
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
    'click',
    (e) => {
      if (drag && e.detail) {
        e.stopImmediatePropagation();
        drag = false;
      }
    },
    true,
  );
}
export function galleryModal(
  app: App,
  name: string,
  items: ImageItem[],
  idx: number,
  change: (i: number) => void,
) {
  const m = new Modal(app);
  m.modalEl.addClass('pl-gallery-dialog');
  const el = m.contentEl;
  const frame = el.createEl('div', { cls: 'pl-photo-frame' });
  const img = frame.createEl('img', { attr: { draggable: 'false' } });
  const bar = el.createEl('div', { cls: 'pl-photo-bar' });
  let zoom = 1,
    x = 0,
    y = 0;
  const pct = bar.createEl('span');
  const transform = () => {
    img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
    pct.setText(Math.round(zoom * 100) + '%');
  };
  const scale = (v: number) => {
    zoom = Math.min(6, Math.max(1, v));
    if (zoom === 1) x = y = 0;
    transform();
  };
  const thumbs = el.createEl('div', { cls: 'pl-thumbs' });
  const show = (n: number) => {
    idx = (n + items.length) % items.length;
    const it = items[idx];
    img.src = resolveSrc(app, it.src);
    img.alt = name + ' · ' + it.label;
    m.titleEl.setText(img.alt + '  ' + (idx + 1) + ' / ' + items.length);
    scale(1);
    change(idx);
    Array.from(thumbs.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
    thumbs.children[idx]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const step = (dir: number) => show(idx + dir);
  action(bar, '上一张', () => step(-1));
  action(bar, '−', () => scale(zoom - 0.25));
  bar.appendChild(pct);
  action(bar, '＋', () => scale(zoom + 0.25));
  action(bar, '复位', () => scale(1));
  action(bar, '下一张', () => step(1));
  items.forEach((it, i) => {
    const b = action(thumbs, it.label, () => show(i));
    b.createEl('img', { attr: { src: resolveSrc(app, it.src), alt: it.label, loading: 'lazy' } });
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
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  m.open();
  show(idx);
  bar.querySelector('button')?.focus();
}
