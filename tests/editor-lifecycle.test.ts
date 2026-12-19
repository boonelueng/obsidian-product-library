import { beforeEach, describe, expect, it } from 'vitest';
import { notices, resetNotices } from './helpers/obsidian-stub';
import { ProductEditorModal } from '../src/ui/editor';
import { AttachmentSession, type AttachmentFs, type UploadLike } from '../src/storage/attachments';
import { emptyProduct } from '../src/domain/product';

class FakeAttachmentFs implements AttachmentFs {
  files = new Map<string, string>();
  removed: string[] = [];
  async saveFile(file: UploadLike, folder: string): Promise<string> {
    const p = `${folder}/${file.name || 'file'}`;
    this.files.set(p, 'content');
    return p;
  }
  async removeFile(p: string): Promise<void> {
    if (!this.files.has(p)) throw new Error('missing: ' + p);
    this.files.delete(p);
    this.removed.push(p);
  }
}

function uploadFile(name: string): UploadLike {
  return { name, arrayBuffer: () => Promise.resolve(new ArrayBuffer(2)) };
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
};

async function setup() {
  const fs = new FakeAttachmentFs();
  const session = new AttachmentSession(fs, 'attachments');
  const path = await session.upload(uploadFile('video.mp4'));
  expect(path).toBe('attachments/video.mp4');
  const draft = emptyProduct();
  draft.name = 'P0 视频产品';
  draft.video = path!;
  const app = { vault: {} } as never;
  return { fs, session, path: path!, draft, app };
}

const saveBtn = () => ({ textContent: '保存修改', disabled: false }) as unknown as HTMLButtonElement;

describe('P0 保存期间关闭窗口：附件清理必须等待保存结果', () => {
  beforeEach(() => {
    resetNotices();
  });

  it('保存进行中关闭窗口：不提前删附件；保存成功后保留附件且不执行取消清理', async () => {
    const { fs, session, path, draft, app } = await setup();
    const d = deferred<boolean>();
    let saveCalls = 0;
    const modal = new ProductEditorModal(app, draft, {
      onSave: async () => {
        saveCalls++;
        return d.promise;
      },
    });
    // 注入测试用附件会话（已上传视频）
    (modal as unknown as { session: AttachmentSession }).session = session;

    const running = (modal as unknown as { handleSave: (b: HTMLButtonElement) => Promise<void> }).handleSave(saveBtn());
    await flush();
    expect(saveCalls).toBe(1);

    // 数据仍在写入时关闭窗口（等价点击关闭 / Esc / 取消按钮触发的 onClose）
    modal.close();
    await flush();
    expect(fs.files.has(path)).toBe(true); // 关键：保存结果未定前绝不删文件
    expect(session.isClosed).toBe(false);

    // 保存成功
    d.resolve(true);
    await running;
    await flush();
    expect(fs.files.has(path)).toBe(true);
    expect(fs.removed).toEqual([]);
    expect(session.isCommitted).toBe(true);
    expect(notices).toContain('产品已更新');
  });

  it('保存进行中关闭窗口且保存失败：结果确定后才清理本次上传附件', async () => {
    const { fs, session, path, draft, app } = await setup();
    const d = deferred<boolean>();
    const modal = new ProductEditorModal(app, draft, {
      onSave: () => d.promise,
    });
    (modal as unknown as { session: AttachmentSession }).session = session;

    const running = (modal as unknown as { handleSave: (b: HTMLButtonElement) => Promise<void> }).handleSave(saveBtn());
    await flush();
    modal.close();
    await flush();
    // 结果未定：文件仍在
    expect(fs.files.has(path)).toBe(true);

    d.resolve(false);
    await running;
    await flush();
    // 结果确定失败：清理本次新建且未被采用的附件
    expect(fs.files.has(path)).toBe(false);
    expect(fs.removed).toEqual([path]);
    expect(session.isClosed).toBe(true);
    expect(notices.some((n) => n.includes('保存失败'))).toBe(true);
  });

  it('保存成功时即使已关闭窗口，也不会误删被产品引用的附件', async () => {
    const { fs, session, path, draft, app } = await setup();
    const d = deferred<boolean>();
    const modal = new ProductEditorModal(app, draft, { onSave: () => d.promise });
    (modal as unknown as { session: AttachmentSession }).session = session;
    const running = (modal as unknown as { handleSave: (b: HTMLButtonElement) => Promise<void> }).handleSave(saveBtn());
    await flush();
    // 多次关闭调用（窗口关闭 + 可能的 Esc）保持幂等
    modal.close();
    modal.close();
    d.resolve(true);
    await running;
    await flush();
    expect(fs.files.has(path)).toBe(true);
    expect(notices.filter((n) => n.includes('产品已更新')).length).toBe(1);
  });

  it('未保存直接关闭窗口：仍按原逻辑清理本次上传附件', async () => {
    const { fs, session, path, draft, app } = await setup();
    const modal = new ProductEditorModal(app, draft, { onSave: async () => true });
    (modal as unknown as { session: AttachmentSession }).session = session;
    modal.close();
    await flush();
    expect(fs.files.has(path)).toBe(false);
    expect(fs.removed).toEqual([path]);
  });

  it('保存期间重复点击保存只提交一次', async () => {
    const { fs, session, draft, app } = await setup();
    const d = deferred<boolean>();
    let saveCalls = 0;
    const modal = new ProductEditorModal(app, draft, {
      onSave: () => {
        saveCalls++;
        return d.promise;
      },
    });
    (modal as unknown as { session: AttachmentSession }).session = session;
    const fn = (modal as unknown as { handleSave: (b: HTMLButtonElement) => Promise<void> }).handleSave.bind(modal);
    const b = saveBtn();
    const p1 = fn(b);
    const p2 = fn(b); // 第二次直接返回
    await flush();
    expect(saveCalls).toBe(1);
    d.resolve(true);
    await Promise.all([p1, p2]);
    expect(fs.files.has('attachments/video.mp4')).toBe(true);
  });
});
