import { Modal, type App } from 'obsidian';
import type { Repository } from '../storage/repository';

export class DraftModal extends Modal {
  private release?: () => void;

  constructor(app: App, private repository?: Repository) {
    super(app);
  }

  onOpen(): void {
    this.release = this.repository?.beginEdit();
  }

  onClose(): void {
    this.release?.();
    this.release = undefined;
  }
}
