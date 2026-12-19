import type { MigrationIO } from '../../src/storage/migration';

export interface MemFile {
  content: string;
  mtime: number;
}

export class MemIO implements MigrationIO {
  files = new Map<string, MemFile>();
  folders = new Set<string>();
  failWrite: ((path: string, content: string, callIndex: number) => boolean) | null = null;
  failRemove: ((path: string) => boolean) | null = null;
  failMkdir: ((path: string) => boolean) | null = null;
  private writeCalls = 0;
  private clock = 1000;

  constructor(initial: Record<string, string> = {}) {
    Object.entries(initial).forEach(([path, content]) => {
      this.files.set(path, { content, mtime: this.clock++ });
    });
  }

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.folders.has(path);
  }

  async read(path: string): Promise<string> {
    const f = this.files.get(path);
    if (!f) throw new Error('ENOENT: ' + path);
    return f.content;
  }

  async write(path: string, data: string): Promise<void> {
    const callIndex = this.writeCalls++;
    if (this.failWrite && this.failWrite(path, data, callIndex)) {
      throw new Error('simulated write failure: ' + path);
    }
    this.files.set(path, { content: data, mtime: this.clock++ });
  }

  async remove(path: string): Promise<void> {
    if (this.failRemove && this.failRemove(path)) {
      throw new Error('simulated remove failure: ' + path);
    }
    if (!this.files.delete(path)) throw new Error('ENOENT: ' + path);
  }

  async mkdir(path: string): Promise<void> {
    if (this.failMkdir && this.failMkdir(path)) throw new Error('simulated mkdir failure');
    this.folders.add(path);
  }

  async listFiles(dir: string): Promise<string[]> {
    const prefix = dir.replace(/\/+$/, '') + '/';
    const names: string[] = [];
    for (const path of this.files.keys()) {
      if (path.startsWith(prefix)) {
        const rest = path.slice(prefix.length);
        if (!rest.includes('/')) names.push(rest);
      }
    }
    return names;
  }
}
