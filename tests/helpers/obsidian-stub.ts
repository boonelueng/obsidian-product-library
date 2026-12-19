// Vitest 下替代 obsidian 运行时（仅在测试中通过 vitest.config.ts alias 使用）
export const notices: string[] = [];

export function resetNotices(): void {
  notices.length = 0;
}

export class Modal {
  app: unknown;
  contentEl = {
    empty(): void {},
    addClass(): void {},
    createEl(): Record<string, unknown> {
      return {};
    },
  };
  titleEl = { setText(): void {} };
  isClosed = false;
  constructor(app: unknown) {
    this.app = app;
  }
  open(): void {}
  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    const self = this as unknown as { onClose?: () => void };
    if (self.onClose) self.onClose();
  }
}

export class Notice {
  constructor(msg: unknown) {
    notices.push(String(msg));
  }
}

export class FuzzySuggestModal extends Modal {}
export class TFile {}
export const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
