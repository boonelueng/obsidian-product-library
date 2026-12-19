import { App, FuzzySuggestModal, TFile, normalizePath } from 'obsidian';
import { IMAGE_EXT, VIDEO_EXT } from '../types';
import { uid } from '../domain/product';
import type { AttachmentFs, UploadLike } from '../storage/attachments';

export function resolveSrc(app: App, src: string): string {
  if (!src || typeof src !== 'string') return '';
  const s = src.trim();
  if (!s) return '';
  if (/^(https?:\/\/|data:|blob:|file:\/\/|app:\/\/)/i.test(s)) return s;
  try {
    const file = app.vault.getAbstractFileByPath(normalizePath(s));
    if (file instanceof TFile) return app.vault.adapter.getResourcePath(file.path);
  } catch {
    /* fall through */
  }
  return s;
}

export function sanitizeFileName(name: string): string {
  const base = String(name || 'file')
    .replace(/[\\/:*?"<>|#^\[\]]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return base || 'file';
}

export function getUploadFolder(app: App): string {
  let cfg = '';
  try {
    const vault = app.vault as unknown as { getConfig?: (key: string) => unknown };
    cfg = vault.getConfig ? String(vault.getConfig('attachmentFolderPath') || '') : '';
  } catch {
    /* ignore */
  }
  cfg = cfg.trim();
  if (!cfg || cfg === '.' || cfg === './' || cfg === '/') return 'attachments';
  cfg = cfg.replace(/^\.?\//, '').replace(/^\/+|\/+$/g, '');
  return cfg || 'attachments';
}

async function ensureVaultFolder(app: App, folder: string): Promise<string> {
  const path = normalizePath(folder);
  if (app.vault.getAbstractFileByPath(path)) return path;
  try {
    const exists = await app.vault.adapter.exists(path);
    if (!exists) await app.vault.createFolder(path);
  } catch (e) {
    const ok =
      app.vault.getAbstractFileByPath(path) ||
      (await app.vault.adapter.exists(path).catch(() => false));
    if (!ok) throw e;
  }
  return path;
}

export async function saveLocalFileToVault(
  app: App,
  file: UploadLike,
  folder?: string
): Promise<string> {
  const dir = await ensureVaultFolder(app, folder || getUploadFolder(app));
  const original = sanitizeFileName(file.name || 'file');
  const dot = original.lastIndexOf('.');
  const rawBase = (dot > 0 ? original.slice(0, dot) : original).slice(0, 80) || 'file';
  const ext = dot > 0 ? original.slice(dot).toLowerCase() : '';
  let path = normalizePath(`${dir}/${rawBase}${ext}`);
  let attempt = 0;
  while (
    app.vault.getAbstractFileByPath(path) ||
    (await app.vault.adapter.exists(path).catch(() => false))
  ) {
    const suffix = uid().slice(-5);
    path = normalizePath(`${dir}/${rawBase}-${suffix}${ext}`);
    if (++attempt > 20) throw new Error('无法生成唯一文件名');
  }
  const data = await file.arrayBuffer();
  await app.vault.createBinary(path, data);
  return path;
}

export function createVaultAttachmentFs(app: App): AttachmentFs {
  return {
    saveFile: async (file: UploadLike, folder: string) => saveLocalFileToVault(app, file, folder),
    removeFile: async (path: string) => {
      const normalized = normalizePath(path);
      const file = app.vault.getAbstractFileByPath(normalized);
      if (file) {
        await app.vault.delete(file);
      } else if (await app.vault.adapter.exists(normalized)) {
        await app.vault.adapter.remove(normalized);
      } else {
        throw new Error('附件不存在：' + normalized);
      }
    },
  };
}

export function isSupportedImageFile(file: { name?: string; type?: string }): boolean {
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  return IMAGE_EXT.includes(ext) || /^image\//i.test(file.type || '');
}

export function isSupportedVideoFile(file: { name?: string; type?: string }): boolean {
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  return VIDEO_EXT.includes(ext) || /^video\//i.test(file.type || '');
}

export class MediaPickerModal extends FuzzySuggestModal<TFile> {
  private extensions: string[];
  private onPick: (path: string) => void;

  constructor(app: App, extensions: string[], onPick: (path: string) => void) {
    super(app);
    this.extensions = extensions.map((e) => e.toLowerCase());
    this.onPick = onPick;
    this.setPlaceholder('选择当前仓库中的媒体文件…');
  }

  getItems(): TFile[] {
    return this.app.vault
      .getFiles()
      .filter((f) => this.extensions.includes(f.extension.toLowerCase()))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile): void {
    this.onPick(file.path);
  }
}
