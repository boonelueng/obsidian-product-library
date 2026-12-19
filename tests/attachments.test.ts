import { describe, expect, it } from 'vitest';
import { AttachmentSession, type AttachmentFs, type UploadLike } from '../src/storage/attachments';
import { Repository } from '../src/storage/repository';
import { SCHEMA_VERSION } from '../src/types';
import { emptyProduct } from '../src/domain/product';

function file(name: string, content = 'x'): UploadLike {
  return { name, arrayBuffer: () => Promise.resolve(new TextEncoder().encode(content).buffer) };
}

class FakeFs implements AttachmentFs {
  files = new Map<string, string>();
  saveCalls: Array<{ name?: string; folder: string }> = [];
  removed: string[] = [];
  failNames = new Set<string>();
  failRemove = new Set<string>();
  overridePath: ((file: UploadLike, folder: string) => string) | null = null;
  delays = new Map<string, { promise: Promise<void>; resolve: () => void }>();
  private seq = 0;

  constructor(initial: Record<string, string> = {}) {
    Object.entries(initial).forEach(([p, c]) => this.files.set(p, c));
  }

  addDelay(name: string): { promise: Promise<void>; resolve: () => void } {
    let resolve!: () => void;
    const promise = new Promise<void>((r) => {
      resolve = r;
    });
    this.delays.set(name, { promise, resolve });
    return { promise, resolve };
  }

  async saveFile(f: UploadLike, folder: string): Promise<string> {
    this.saveCalls.push({ name: f.name, folder });
    const delay = this.delays.get(f.name || '');
    if (delay) await delay.promise;
    if (this.failNames.has(f.name || '')) throw new Error('upload failed: ' + f.name);
    if (this.overridePath) {
      const p = this.overridePath(f, folder);
      this.files.set(p, 'content');
      return p;
    }
    const safe = (f.name || 'file').replace(/[^\w.-]+/g, '_');
    const p = `${folder}/${safe}`;
    this.files.set(p, 'content');
    this.seq++;
    return p;
  }

  async removeFile(p: string): Promise<void> {
    if (this.failRemove.has(p)) throw new Error('remove denied: ' + p);
    if (!this.files.has(p)) throw new Error('not found: ' + p);
    this.files.delete(p);
    this.removed.push(p);
  }
}

describe('S2 / Q5 附件生命周期', () => {
  it('取消编辑：只清理本次上传且未被采用的文件，已有附件不受影响', async () => {
    const fs = new FakeFs({ 'attachments/old.png': 'existing' });
    const s = new AttachmentSession(fs, 'attachments');
    const a = await s.upload(file('a.png'));
    const b = await s.upload(file('b.png'));
    expect(a).toBe('attachments/a.png');
    expect(b).toBe('attachments/b.png');
    expect(s.createdPaths.sort()).toEqual(['attachments/a.png', 'attachments/b.png']);

    const report = await s.cancel();
    expect(report.removed.sort()).toEqual(['attachments/a.png', 'attachments/b.png']);
    expect(report.failed).toEqual([]);
    expect(fs.files.has('attachments/old.png')).toBe(true);
    expect(fs.files.has('attachments/a.png')).toBe(false);
    expect(fs.files.has('attachments/b.png')).toBe(false);
  });

  it('复用已有附件（非本次创建）：取消时绝不删除', async () => {
    const fs = new FakeFs({ 'attachments/existing.png': 'existing' });
    const s = new AttachmentSession(fs, 'attachments');
    await s.upload(file('new.png'));
    const report = await s.cancel(['attachments/existing.png']);
    expect(report.removed).toEqual(['attachments/new.png']);
    expect(fs.files.has('attachments/existing.png')).toBe(true);
    expect(fs.removed).not.toContain('attachments/existing.png');
  });

  it('被外部已保存产品引用的附件不会删除', async () => {
    const fs = new FakeFs();
    const s = new AttachmentSession(fs, 'attachments');
    const p = await s.upload(file('shared.png'));
    expect(p).toBe('attachments/shared.png');
    const report = await s.cancel(['attachments/shared.png']);
    expect(report.removed).toEqual([]);
    expect(report.kept).toEqual(['attachments/shared.png']);
    expect(fs.files.has('attachments/shared.png')).toBe(true);
  });

  it('路径归属不明确时保留并报告 ambiguous', async () => {
    const fs = new FakeFs();
    fs.overridePath = () => 'elsewhere/odd.png';
    const s = new AttachmentSession(fs, 'attachments');
    const p = await s.upload(file('odd.png'));
    expect(p).toBe('elsewhere/odd.png');
    const report = await s.cancel();
    expect(report.removed).toEqual([]);
    expect(report.kept).toEqual(['elsewhere/odd.png']);
    expect(report.ambiguous).toEqual(['elsewhere/odd.png']);
    expect(fs.files.has('elsewhere/odd.png')).toBe(true);
  });

  it('删除失败时保留文件并给出失败列表', async () => {
    const fs = new FakeFs();
    fs.failRemove.add('attachments/x.png');
    const s = new AttachmentSession(fs, 'attachments');
    await s.upload(file('x.png'));
    const report = await s.cancel();
    expect(report.removed).toEqual([]);
    expect(report.kept).toEqual(['attachments/x.png']);
    expect(report.failed).toHaveLength(1);
    expect(report.failed[0].path).toBe('attachments/x.png');
    expect(report.failed[0].error).toContain('remove denied');
    expect(fs.files.has('attachments/x.png')).toBe(true);
  });

  it('取消后停止接收新上传任务', async () => {
    const fs = new FakeFs();
    const s = new AttachmentSession(fs, 'attachments');
    await s.cancel();
    const before = fs.saveCalls.length;
    const p = await s.upload(file('late.png'));
    expect(p).toBeNull();
    expect(fs.saveCalls.length).toBe(before);
    expect(s.isClosed).toBe(true);
  });

  it('上传中取消：迟到完成的文件仍执行归属检查并被清理', async () => {
    const fs = new FakeFs();
    const d = fs.addDelay('slow.png');
    const s = new AttachmentSession(fs, 'attachments');
    const uploadPromise = s.upload(file('slow.png'));
    // 上传尚未完成时取消
    const cancelPromise = s.cancel();
    // 放行迟到的上传
    d.resolve();
    const uploadResult = await uploadPromise;
    expect(uploadResult).toBeNull(); // 会话已关闭，不返回可用路径
    const report = await cancelPromise;
    expect(report.removed).toEqual(['attachments/slow.png']);
    expect(fs.files.has('attachments/slow.png')).toBe(false);
  });

  it('上传失败：异常抛出给调用方，不记录为已创建文件', async () => {
    const fs = new FakeFs();
    fs.failNames.add('bad.png');
    const s = new AttachmentSession(fs, 'attachments');
    await expect(s.upload(file('bad.png'))).rejects.toThrow('upload failed');
    expect(s.createdPaths).toEqual([]);
    const report = await s.cancel();
    expect(report.removed).toEqual([]);
  });

  it('commit（保存成功）后保留上传文件，之后即使调用 cancel 也不删除', async () => {
    const fs = new FakeFs();
    const s = new AttachmentSession(fs, 'attachments');
    await s.upload(file('saved.png'));
    s.commit();
    expect(s.isCommitted).toBe(true);
    expect(s.isClosed).toBe(true);
    const afterCommit = await s.upload(file('after.png'));
    expect(afterCommit).toBeNull();
    const report = await s.cancel();
    expect(report.removed).toEqual([]);
    expect(fs.files.has('attachments/saved.png')).toBe(true);
    expect(fs.files.has('attachments/after.png')).toBe(false);
  });

  it('保存失败保留草稿和附件，重试成功后再提交；期间不误删', async () => {
    const fs = new FakeFs();
    const s = new AttachmentSession(fs, 'attachments');
    const p = await s.upload(file('draft.png'));
    expect(p).toBe('attachments/draft.png');

    // 模拟仓储写盘首次失败：编辑器不提交 session，附件仍在
    let failFirst = true;
    const repo = new Repository(
      { schemaVersion: SCHEMA_VERSION, products: [], viewMode: 'masonry' },
      async () => {
        if (failFirst) {
          failFirst = false;
          throw new Error('disk full');
        }
      }
    );
    const product = emptyProduct();
    product.id = 'p1';
    product.name = '草稿';
    product.images.front = [p!];
    const first = await repo.updateProduct(product);
    expect(first).toBe(false);
    expect(repo.data.products).toEqual([]);
    expect(fs.files.has('attachments/draft.png')).toBe(true); // 附件仍可恢复

    // 重试成功 -> commit（保存成功）-> 文件保留
    const retry = await repo.updateProduct(product);
    expect(retry).toBe(true);
    s.commit();
    expect(repo.data.products[0].images.front).toEqual(['attachments/draft.png']);
    expect(fs.files.has('attachments/draft.png')).toBe(true);
    await s.cancel();
    expect(fs.files.has('attachments/draft.png')).toBe(true);
  });

  it('删除产品不触发附件删除（已保存附件保留）', async () => {
    const fs = new FakeFs({ 'attachments/keep.png': 'content' });
    const repo = new Repository(
      { schemaVersion: SCHEMA_VERSION, products: [], viewMode: 'masonry' },
      async () => {}
    );
    const product = emptyProduct();
    product.id = 'p1';
    product.name = '产品';
    product.images.front = ['attachments/keep.png'];
    expect(await repo.updateProduct(product)).toBe(true);
    expect(await repo.deleteProduct('p1')).toBe(true);
    expect(repo.data.products).toEqual([]);
    expect(fs.files.has('attachments/keep.png')).toBe(true);
    expect(fs.removed).toEqual([]);
  });
});
