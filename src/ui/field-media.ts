import { App, Modal, TFile, Notice } from 'obsidian';
import { IMAGE_EXT } from '../types';
import type { Field } from '../domain/config';
import { button } from './controls';
import { MediaPickerModal, isSupportedImageFile } from './media';
export type Upload = (files: File[], btn: HTMLButtonElement, add: (path: string) => void) => Promise<void>;

export function thumbnail(app: App, host: HTMLElement, path: string, label: string) {
  const file = app.vault.getAbstractFileByPath?.(path);
  if (!(file instanceof TFile) || !IMAGE_EXT.includes(file.extension.toLowerCase())) return;
  const src = app.vault.adapter.getResourcePath(file.path);
  const b = button(
    host,
    '',
    () => {
      const m = new Modal(app);
      m.titleEl.setText(label);
      m.contentEl.createEl('img', { attr: { src, alt: label } });
      m.open();
    },
    'pl-attr-thumb',
  );
  b.createEl('img', { attr: { src, alt: label, loading: 'lazy' } });
}
export function fieldMedia(
  app: App,
  host: HTMLElement,
  input: HTMLInputElement | HTMLTextAreaElement,
  f: Field,
  upload?: Upload,
) {
  if (f.format !== 'image' && f.format !== 'images') return;
  const multi = f.format === 'images';
  const list = host.createEl('div', { cls: 'pl-choices' });
  const paths = () => input.value.split('\n').filter(Boolean);
  const set = (values: string[]) => {
    input.value = values.join('\n');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const add = (path: string) => set(multi ? [...new Set([...paths(), path])] : [path]);
  const draw = () => {
    list.empty();
    paths().forEach((path, i, arr) => {
      const tile = list.createEl('div');
      thumbnail(app, tile, path, f.label);
      if (i)
        button(tile, '←', () => {
          [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
          set(arr);
        }).setAttribute('aria-label', '图片前移');
      button(tile, '×', () => set(arr.filter((_, n) => n !== i))).setAttribute('aria-label', '移除图片引用');
    });
  };
  input.addEventListener('input', draw);
  draw();
  const tools = host.createEl('div', { cls: 'pl-choices' });
  button(tools, '仓库图片', () => new MediaPickerModal(app, IMAGE_EXT, add).open());
  if (!upload) return;
  const file = tools.createEl('input', { type: 'file', attr: { accept: 'image/*' } });
  file.hidden = true;
  file.multiple = multi;
  const local = button(tools, '本机导入', () => file.click());
  const take = (files: FileList | null) => {
    const images = Array.from(files ?? []).filter(isSupportedImageFile);
    if (images.length) void upload(multi ? images : images.slice(0, 1), local, add);
  };
  file.onchange = () => {
    take(file.files);
    file.value = '';
  };
  host.ondragover = (e) => e.preventDefault();
  host.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    take(e.dataTransfer?.files ?? null);
  };
  host.onpaste = (e) => {
    if (e.clipboardData?.files.length) {
      e.preventDefault();
      e.stopPropagation();
      take(e.clipboardData.files);
    }
  };
}

export function fieldLink(host: HTMLElement, url: string, label: string) {
  if (!/^https?:\/\//i.test(url)) return;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }
  host.empty();
  host.createEl('a', {
    text: label || parsed.hostname,
    attr: { href: parsed.href, target: '_blank', rel: 'noopener noreferrer' },
  });
  button(host, '复制', async () => {
    try {
      await navigator.clipboard.writeText(url);
      new Notice('链接已复制');
    } catch {
      new Notice('剪贴板不可用');
    }
  });
}
