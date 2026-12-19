export interface UploadLike {
  name?: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface AttachmentFs {
  /** 保存文件到仓库，返回写入后的仓库路径 */
  saveFile(file: UploadLike, folder: string): Promise<string>;
  /** 删除仓库文件；失败需抛出异常 */
  removeFile(path: string): Promise<void>;
}

export interface CancelReport {
  removed: string[];
  kept: string[];
  /** 路径不在本会话目录内、归属不明确而被保留的文件 */
  ambiguous: string[];
  failed: Array<{ path: string; error: string }>;
}

/**
 * 单次编辑会话的附件生命周期：
 * - 只记录本次通过 upload() 新建的文件；已有文件（引用）不记录、不删除；
 * - commit()（保存成功）后保留全部文件；
 * - cancel() 后停止接收新任务，等待在途上传结束后执行归属检查：
 *   只删除「本次创建 + 位于本会话目录内 + 未被外部引用」的文件；
 *   引用不明确（路径不在会话目录内）或删除失败时保留并写入报告。
 */
export class AttachmentSession {
  private created = new Set<string>();
  private tasks = new Set<Promise<unknown>>();
  private closed = false;
  private committed = false;

  constructor(private fs: AttachmentFs, private folder = 'attachments') {}

  get isClosed(): boolean {
    return this.closed;
  }

  get isCommitted(): boolean {
    return this.committed;
  }

  /** 本次会话创建过的附件路径（副本） */
  get createdPaths(): string[] {
    return Array.from(this.created);
  }

  private isOwned(path: string): boolean {
    const folder = this.folder.replace(/\/+$/, '') + '/';
    return path.startsWith(folder);
  }

  /**
   * 上传一个文件。若会话已关闭或在上传期间被关闭，返回 null；
   * 文件若已写入，会被记录到 created 以便取消时清理。
   */
  upload(file: UploadLike): Promise<string | null> {
    if (this.closed) return Promise.resolve(null);
    const task = (async (): Promise<string | null> => {
      const path = await this.fs.saveFile(file, this.folder);
      this.created.add(path);
      // 迟到完成：取消流程会等待本任务结束后统一做归属检查与清理
      if (this.closed && !this.committed) return null;
      return path;
    })();
    this.tasks.add(task);
    const clear = (): void => {
      this.tasks.delete(task);
    };
    task.then(clear, clear);
    return task;
  }

  /** 等待所有在途上传结束（成功或失败） */
  async idle(): Promise<void> {
    while (this.tasks.size) {
      await Promise.allSettled(Array.from(this.tasks));
    }
  }

  /** 保存成功：保留所有已上传文件并关闭会话 */
  commit(): void {
    this.committed = true;
    this.closed = true;
  }

  /**
   * 取消编辑：停止接收新任务 -> 等待在途上传 -> 清理本次创建且未被采用的文件。
   * @param externalRefs 外部仍引用的路径（例如已保存产品使用的附件），这些文件不会被删除
   */
  async cancel(externalRefs: Iterable<string> = []): Promise<CancelReport> {
    this.closed = true;
    if (this.committed) {
      // 已保存成功的会话不再删除任何附件
      return { removed: [], kept: Array.from(this.created), ambiguous: [], failed: [] };
    }
    await this.idle();
    const external = new Set(externalRefs);
    const report: CancelReport = { removed: [], kept: [], ambiguous: [], failed: [] };
    for (const path of this.created) {
      if (external.has(path)) {
        report.kept.push(path);
        continue;
      }
      if (!this.isOwned(path)) {
        // 引用不明确：保留并记录
        report.kept.push(path);
        report.ambiguous.push(path);
        continue;
      }
      try {
        await this.fs.removeFile(path);
        report.removed.push(path);
      } catch (e) {
        report.failed.push({ path, error: e instanceof Error ? e.message : String(e) });
        report.kept.push(path);
      }
    }
    this.created.clear();
    return report;
  }
}
