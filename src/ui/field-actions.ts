import { button } from './controls';
import type { SkuScope } from '../types';
export function holdField(el: HTMLElement, open: () => void) {
  let timer: number | undefined;
  const cancel = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    cancel();
    timer = window.setTimeout(() => {
      timer = undefined;
      open();
    }, 550);
  });
  for (const evt of ['pointerup', 'pointercancel', 'pointermove', 'pointerleave'])
    el.addEventListener(evt, cancel);
}
export type Manage = (level: 'product' | SkuScope, action: string) => void;
export function fieldActions(parent: HTMLElement, level: Parameters<Manage>[0], manage: Manage) {
  const name = { product: '产品属性', sku: '规格字段', row: '价格档字段' }[level];
  const tools = parent.createEl('div', { cls: 'pl-field-actions' });
  tools.createEl('strong', { text: level === 'row' ? '价格档' : level === 'sku' ? '规格资料' : '产品属性' });
  button(tools, '管理', () => manage(level, 'manage')).setAttribute('aria-label', '管理' + name);
  const add = button(tools, '＋', () => manage(level, 'add'));
  add.title = '添加' + name;
  add.setAttribute('aria-label', add.title);
}
