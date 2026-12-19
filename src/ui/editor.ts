import { App, Modal, Notice } from 'obsidian';
import {
  CALC_COLS,
  FACES,
  IMAGE_EXT,
  PRODUCT_TEXT_FIELDS,
  VIDEO_EXT,
} from '../types';
import type { FaceImages, PriceRow, Product, Sku } from '../types';
import {
  cloneOverrides,
  emptyProduct,
  emptyRow,
  emptySku,
  normalizeCurrentProduct,
  normalizeFaceImages,
  uid,
} from '../domain/product';
import { calcRow, fmt, num } from '../domain/pricing';
import { AttachmentSession, type UploadLike } from '../storage/attachments';
import {
  MediaPickerModal,
  createVaultAttachmentFs,
  getUploadFolder,
  isSupportedImageFile,
  isSupportedVideoFile,
  resolveSrc,
} from './media';

export interface EditorOptions {
  onSave: (product: Product) => Promise<boolean>;
  /** 取消编辑时，外部（其它已保存产品）仍引用的附件路径 */
  getExternalRefs?: () => Iterable<string>;
}

interface UploadError {
  name: string;
  message: string;
}

function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export class ProductEditorModal extends Modal {
  private draft: Product;
  private isNew: boolean;
  private onSave: (product: Product) => Promise<boolean>;
  private getExternalRefs: () => Iterable<string>;
  private session: AttachmentSession;
  private uploadErrors: UploadError[] = [];
  private saving = false;
  private saved = false;
  private cancelling = false;
  /** 用户已通过取消按钮 / Esc / 关闭按钮关闭窗口 */
  private closedByUser = false;
  private cancelBtn: HTMLButtonElement | null = null;
  private nameInput: HTMLInputElement | null = null;
  private skuWrap: HTMLElement | null = null;

  constructor(app: App, product: Product | null, options: EditorOptions) {
    super(app);
    this.isNew = !product;
    this.draft = product ? deepClone(normalizeCurrentProduct(product)) : emptyProduct();
    // 编辑旧数据时补齐 face 数组字段
    FACES.forEach((f) => {
      this.draft.images[f.key] = normalizeFaceImages(this.draft.images[f.key]);
    });
    this.onSave = options.onSave;
    this.getExternalRefs = options.getExternalRefs || (() => []);
    this.session = new AttachmentSession(createVaultAttachmentFs(app), getUploadFolder(app));
  }

  onOpen(): void {
    const { contentEl } = this;
    this.titleEl.setText(this.isNew ? '新增产品' : '编辑产品');
    contentEl.addClass('pl-editor');

    // ---- 基础信息 ----
    this.section('基础信息', (body) => {
      this.makeField(body, '产品名称', (f) => {
        const input = f.createEl('input', { type: 'text', attr: { placeholder: '例如：醉解清' } });
        input.value = this.draft.name;
        input.addEventListener('input', () => (this.draft.name = input.value));
        this.nameInput = input;
      });
      this.makeField(body, '功效使用说明', (f) => {
        const ta = f.createEl('textarea', {
          cls: 'pl-textarea',
          attr: { placeholder: '填写功效、成分、用法用量等使用说明…', rows: '3' },
        });
        ta.value = this.draft.description;
        ta.addEventListener('input', () => (this.draft.description = ta.value));
      });
    });

    // ---- 产品属性（全部手动填写，无下拉）----
    this.section('产品属性（表格字段）', (body) => {
      const grid = body.createEl('div', { cls: 'pl-form-grid' });
      PRODUCT_TEXT_FIELDS.forEach((meta) => {
        this.gridField(grid, meta, (this.draft as unknown as Record<string, unknown>)[meta.key], (v) => {
          (this.draft as unknown as Record<string, string>)[meta.key] = v;
        });
      });
    });

    // ---- 媒体 ----
    this.section('图片与视频', (body) => {
      this.makeField(body, '六面图（每面可上传多张）', (f) => {
        const grid = f.createEl('div', { cls: 'pl-face-grid' });
        FACES.forEach((face) => {
          if (!Array.isArray(this.draft.images[face.key])) {
            this.draft.images[face.key] = normalizeFaceImages(this.draft.images[face.key]);
          }
          const cell = grid.createEl('div', { cls: 'pl-face-cell' });
          const title = cell.createEl('div', { cls: 'pl-face-title' });
          const thumbs = cell.createEl('div', { cls: 'pl-face-thumbs' });
          const renderList = (): void => {
            const arr = this.draft.images[face.key];
            title.setText(arr.length ? `${face.label}（${arr.length}）` : face.label);
            thumbs.empty();
            if (!arr.length) {
              thumbs.createEl('div', { cls: 'pl-face-empty', text: '无图片' });
              return;
            }
            arr.forEach((src, idx) => {
              const thumb = thumbs.createEl('div', { cls: 'pl-face-thumb' });
              const img = thumb.createEl('img', { attr: { alt: face.label } });
              img.src = resolveSrc(this.app, src);
              const rm = thumb.createEl('button', {
                cls: 'pl-thumb-del',
                text: '×',
                attr: { title: '移除这张图', 'aria-label': '移除这张图' },
              });
              rm.addEventListener('click', () => {
                this.draft.images[face.key].splice(idx, 1);
                renderList();
              });
            });
          };

          const actions = cell.createEl('div', { cls: 'pl-face-actions' });
          const localBtn = actions.createEl('button', { cls: 'pl-face-pick', text: '本地上传多张' });
          const fileInput = actions.createEl('input', {
            type: 'file',
            cls: 'pl-file-input',
            attr: { accept: 'image/*', multiple: 'multiple' },
          });
          localBtn.addEventListener('click', () => fileInput.click());
          fileInput.addEventListener('change', () => {
            const files = Array.from(fileInput.files || []);
            fileInput.value = '';
            if (!files.length) return;
            const valid = files.filter((file) => isSupportedImageFile(file));
            if (valid.length < files.length) {
              new Notice('已跳过非图片文件（支持 ' + IMAGE_EXT.join(' / ') + '）');
            }
            if (!valid.length) return;
            void this.uploadLocalFiles(valid, localBtn, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
            });
          });

          const pick = actions.createEl('button', { cls: 'pl-face-pick', text: '选择仓库图片' });
          pick.addEventListener('click', () => {
            new MediaPickerModal(this.app, IMAGE_EXT, (path) => {
              if (!this.draft.images[face.key].includes(path)) this.draft.images[face.key].push(path);
              renderList();
            }).open();
          });

          const addRow = cell.createEl('div', { cls: 'pl-face-add-row' });
          const input = addRow.createEl('input', {
            type: 'text',
            attr: { placeholder: '粘贴图片路径 / 链接后添加' },
          });
          const addBtn = addRow.createEl('button', { cls: 'pl-face-pick', text: '添加' });
          const commitInput = (): void => {
            const val = input.value.trim();
            if (!val) return;
            if (!this.draft.images[face.key].includes(val)) this.draft.images[face.key].push(val);
            input.value = '';
            renderList();
          };
          addBtn.addEventListener('click', commitInput);
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitInput();
            }
          });
          renderList();
        });
      });

      this.makeField(body, '产品视频', (f) => {
        const wrap = f.createEl('div', { cls: 'pl-video-field' });
        const videoBox = wrap.createEl('div', { cls: 'pl-video-preview' });
        const video = videoBox.createEl('video', {
          attr: { controls: 'controls', playsinline: 'playsinline' },
        });
        const ph = videoBox.createEl('span', { cls: 'pl-ph', text: '无视频' });
        const update = (): void => {
          const src = resolveSrc(this.app, this.draft.video);
          if (src) {
            video.src = src;
            video.style.display = '';
            ph.style.display = 'none';
          } else {
            video.removeAttribute('src');
            video.style.display = 'none';
            ph.style.display = '';
          }
        };
        const row = wrap.createEl('div', { cls: 'pl-media-input-row' });
        const input = row.createEl('input', {
          type: 'text',
          attr: { placeholder: '仓库路径或视频链接' },
        });
        input.value = this.draft.video;
        input.addEventListener('input', () => {
          this.draft.video = input.value;
          update();
        });
        const pick = row.createEl('button', { cls: 'pl-face-pick', text: '选择视频' });
        pick.addEventListener('click', () => {
          new MediaPickerModal(this.app, VIDEO_EXT, (path) => {
            this.draft.video = path;
            input.value = path;
            update();
          }).open();
        });
        const localBtn = row.createEl('button', { cls: 'pl-face-pick', text: '本地上传' });
        const fileInput = row.createEl('input', {
          type: 'file',
          cls: 'pl-file-input',
          attr: { accept: 'video/*' },
        });
        localBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => {
          const file = fileInput.files && fileInput.files[0];
          fileInput.value = '';
          if (!file) return;
          if (!isSupportedVideoFile(file)) {
            new Notice('请选择视频文件（' + VIDEO_EXT.join(' / ') + '）');
            return;
          }
          void this.uploadLocalFiles([file], localBtn, (path) => {
            this.draft.video = path;
            input.value = path;
            update();
          });
        });
        update();
      });
    });

    // ---- SKU 与件数档 ----
    this.section('SKU 与价格档（支持零 SKU、多规格 × 多件数）', (body) => {
      body.createEl('div', {
        cls: 'pl-hint',
        text: 'SKU 以「編碼」区分；每个 SKU 可添加多个件数档，产品允许没有 SKU。价格列自动计算：红线均价＝红线价÷件数，单品宝标价＝(天猫售价＋优惠券)÷折扣，成本＝供货价×件数＋运税费＋天猫售价×平台扣点，天猫均价＝天猫售价÷件数，利润＝天猫售价−成本，利润含提成推广费＝天猫售价−成本−提成−推广费。',
      });
      this.skuWrap = body.createEl('div', { cls: 'pl-sku-list' });
      this.renderSkus();
      const addSku = body.createEl('button', { cls: 'pl-btn pl-add-sku', text: '+ 添加 SKU' });
      addSku.addEventListener('click', () => {
        this.draft.skus.push(emptySku());
        this.renderSkus();
      });
    });

    const actions = contentEl.createEl('div', { cls: 'pl-editor-actions' });
    const cancel = actions.createEl('button', { cls: 'pl-btn', text: '取消' });
    this.cancelBtn = cancel;
    cancel.addEventListener('click', () => {
      if (this.saving) {
        new Notice('正在保存，请等待保存结果');
        return;
      }
      this.close();
    });
    const save = actions.createEl('button', {
      cls: 'pl-btn pl-btn-primary',
      text: this.isNew ? '添加产品' : '保存修改',
    });
    save.title = 'Ctrl / ⌘ + Enter';
    this.scope.register(['Mod'], 'Enter', (evt) => {
      if (evt.isComposing) return;
      save.click();
      return false;
    });
    save.addEventListener('click', () => {
      void this.handleSave(save);
    });
  }

  // ---------- 保存 / 取消生命周期 ----------

  private async handleSave(saveBtn: HTMLButtonElement): Promise<void> {
    if (this.saving || this.closedByUser) return;
    if (!this.draft.name.trim()) {
      new Notice('请填写产品名称');
      if (this.nameInput) this.nameInput.focus();
      return;
    }
    this.saving = true;
    const oldText = saveBtn.textContent || '';
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中…';
    if (this.cancelBtn) this.cancelBtn.disabled = true;
    try {
      // 等待进行中的上传全部完成
      await this.session.idle();
      if (this.uploadErrors.length) {
        const list = this.uploadErrors
          .map((e) => `${e.name}（${e.message}）`)
          .join('、');
        this.uploadErrors = [];
        new Notice('以下文件上传失败，草稿已保留，请处理后重试：' + list);
        return;
      }
      const candidate = normalizeCurrentProduct({
        ...deepClone(this.draft),
        updatedAt: Date.now(),
      });
      const ok = await this.onSave(candidate);
      if (!ok) {
        new Notice('保存失败，草稿与附件已保留，可重试');
        return;
      }
      // 写盘成功才提交附件会话并关闭；保存期间若窗口已关闭，附件仍保留（不清理）
      this.session.commit();
      this.saved = true;
      this.draft = deepClone(candidate);
      new Notice(this.isNew ? '产品已添加' : '产品已更新');
      if (!this.closedByUser) this.close();
    } catch (e) {
      new Notice('保存失败：' + (e instanceof Error ? e.message : String(e)));
    } finally {
      this.saving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = oldText;
      if (this.cancelBtn) this.cancelBtn.disabled = false;
      // 保存期间窗口已关闭：等保存结果确定后再决定是否清理（仅在未成功保存时清理）
      if (this.closedByUser && !this.saved) {
        void this.cancelSession();
      }
    }
  }

  private async cancelSession(): Promise<void> {
    if (this.cancelling) return;
    this.cancelling = true;
    try {
      const report = await this.session.cancel(this.getExternalRefs());
      if (report.failed.length) {
        new Notice('清理附件失败，已保留：' + report.failed.map((f) => f.path).join('、'));
      }
      if (report.ambiguous.length) {
        new Notice('以下附件归属不明确，已保留：' + report.ambiguous.join('、'));
      }
    } catch (e) {
      new Notice('清理附件异常，已保留文件：' + (e instanceof Error ? e.message : String(e)));
    }
  }

  onClose(): void {
    this.closedByUser = true;
    this.contentEl.empty();
    if (this.saved) return;
    // 保存进行中：不立即清理附件，等 handleSave 的 finally 在保存结果确定后处理
    if (this.saving) return;
    void this.cancelSession();
  }

  // ---------- 上传 ----------

  private async uploadLocalFiles(
    files: Array<File | UploadLike>,
    btn: HTMLButtonElement,
    applyOne: (path: string) => void
  ): Promise<void> {
    if (!files.length) return;
    if (this.session.isClosed) {
      new Notice('编辑器已关闭，无法继续上传');
      return;
    }
    const oldText = btn.textContent || '';
    btn.disabled = true;
    btn.textContent = '上传中…';
    let ok = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i] as UploadLike & { name?: string };
        btn.textContent = files.length > 1 ? `上传中 ${i + 1}/${files.length}…` : '上传中…';
        try {
          const path = await this.session.upload(file);
          if (path) {
            applyOne(path);
            ok++;
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          const name = file.name || '文件';
          this.uploadErrors.push({ name, message: msg });
          new Notice(`上传失败（${name}）：${msg}`);
        }
      }
      if (ok) new Notice(files.length > 1 ? `已上传 ${ok} 个文件` : '已上传');
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  // ---------- 表单构建 ----------

  private section(title: string, build: (body: HTMLElement) => void): void {
    const sec = this.contentEl.createEl('div', { cls: 'pl-section' });
    sec.createEl('div', { cls: 'pl-section-title', text: title });
    const body = sec.createEl('div', { cls: 'pl-section-body' });
    build(body);
  }

  private makeField(parent: HTMLElement, label: string, build: (f: HTMLElement) => void): void {
    const field = parent.createEl('div', { cls: 'pl-field' });
    field.createEl('label', { cls: 'pl-field-label', text: label });
    const body = field.createEl('div', { cls: 'pl-field-body' });
    build(body);
  }

  private gridField(
    grid: HTMLElement,
    meta: { key: string; label: string; wide?: boolean },
    value: unknown,
    onChange: (v: string) => void
  ): void {
    const cell = grid.createEl('div', { cls: 'pl-grid-field' + (meta.wide ? ' is-wide' : '') });
    cell.createEl('label', { cls: 'pl-field-label', text: meta.label });
    let input: HTMLInputElement | HTMLTextAreaElement;
    if (meta.wide) {
      input = cell.createEl('textarea', {
        cls: 'pl-textarea',
        attr: { rows: '2', placeholder: '手动填写' },
      });
      input.value = typeof value === 'string' ? value : '';
      input.addEventListener('input', () => onChange(input.value));
    } else {
      input = cell.createEl('input', { type: 'text', attr: { placeholder: '手动填写' } });
      input.value = typeof value === 'string' ? value : '';
      input.addEventListener('input', () => onChange(input.value));
    }
  }

  // ---------- SKU / 件数档 ----------

  private renderSkus(): void {
    const wrap = this.skuWrap;
    if (!wrap) return;
    wrap.empty();
    if (!this.draft.skus.length) {
      wrap.createEl('div', { cls: 'pl-hint', text: '当前产品没有 SKU（零 SKU 产品仍可保存与导出）。点击下方「+ 添加 SKU」手动添加。' });
      return;
    }
    this.draft.skus.forEach((sku, si) => {
      const box = wrap.createEl('div', { cls: 'pl-sku' });
      const head = box.createEl('div', { cls: 'pl-sku-head' });
      const title = head.createEl('span', {
        cls: 'pl-sku-title',
        text: `SKU ${si + 1}${sku.code ? ' · ' + sku.code : ''}${sku.spec ? ' · ' + sku.spec : ''}`,
      });
      const delSku = head.createEl('button', { cls: 'pl-btn pl-btn-danger pl-sku-del', text: '删除 SKU' });
      delSku.addEventListener('click', () => {
        this.draft.skus.splice(si, 1);
        this.renderSkus();
      });

      const fields = box.createEl('div', { cls: 'pl-sku-fields' });
      const refreshTitle = (): void => {
        title.setText(
          `SKU ${si + 1}${sku.code ? ' · ' + sku.code : ''}${sku.spec ? ' · ' + sku.spec : ''}`
        );
      };
      const addText = (label: string, key: 'spec' | 'code' | 'barcode', placeholder: string): void => {
        const c = fields.createEl('div', { cls: 'pl-grid-field' });
        c.createEl('label', { cls: 'pl-field-label', text: label });
        const inp = c.createEl('input', { type: 'text', attr: { placeholder } });
        inp.value = sku[key];
        inp.addEventListener('input', () => {
          sku[key] = inp.value;
          refreshTitle();
        });
      };
      const addNum = (label: string, key: 'supplyPrice'): void => {
        const c = fields.createEl('div', { cls: 'pl-grid-field' });
        c.createEl('label', { cls: 'pl-field-label', text: label });
        const inp = c.createEl('input', { type: 'number', attr: { step: 'any' } });
        inp.value = String(sku[key] ?? '');
        inp.addEventListener('input', () => {
          (sku[key] as number) = num(inp.value);
          this.refreshAllCalcs(box, sku);
        });
      };
      addText('规格', 'spec', '如 16粒');
      addText('編碼', 'code', '如 858');
      addText('条形码', 'barcode', '13位条码');
      addNum('供货价', 'supplyPrice');

      const rowsWrap = box.createEl('div', { cls: 'pl-rows' });
      sku.rows.forEach((row, ri) => this.renderRow(rowsWrap, sku, row, ri));
      const addRow = box.createEl('button', { cls: 'pl-btn pl-add-row', text: '+ 添加件数档' });
      addRow.addEventListener('click', () => {
        sku.rows.push(emptyRow());
        this.renderSkus();
      });
    });
  }

  private renderRow(parent: HTMLElement, sku: Sku, row: PriceRow, ri: number): void {
    const wrap = parent.createEl('div', { cls: 'pl-row' });
    const head = wrap.createEl('div', { cls: 'pl-row-head' });
    head.createEl('span', { cls: 'pl-row-title', text: `件数档 ${ri + 1}` });
    const del = head.createEl('button', { cls: 'pl-btn pl-btn-danger pl-row-del', text: '删除' });
    del.addEventListener('click', () => {
      if (sku.rows.length <= 1) {
        new Notice('每个 SKU 至少保留一个件数档');
        return;
      }
      sku.rows.splice(ri, 1);
      this.renderSkus();
    });

    const grid = wrap.createEl('div', { cls: 'pl-row-inputs' });
    const numField = (
      label: string,
      key: 'qty' | 'redLine' | 'coupon' | 'discount' | 'tmallPrice' | 'shipping' | 'commission',
      opts?: { min?: string; step?: string }
    ): void => {
      const c = grid.createEl('div', { cls: 'pl-grid-field' });
      c.createEl('label', { cls: 'pl-field-label', text: label });
      const inp = c.createEl('input', {
        type: 'number',
        attr: Object.assign({ step: 'any' }, opts || {}),
      });
      inp.value = row[key] == null ? '' : String(row[key]);
      inp.addEventListener('input', () => {
        (row[key] as number) = num(inp.value);
        this.refreshRowCalc(wrap, sku, row);
      });
    };
    numField('件数', 'qty', { min: '1', step: '1' });
    numField('红线价', 'redLine');
    numField('优惠券', 'coupon');
    numField('折扣', 'discount', { step: '0.01' });
    numField('天猫售价', 'tmallPrice');
    numField('运税费', 'shipping');
    numField('平台扣点', 'commission', { step: '0.001' });

    this.refreshRowCalc(wrap, sku, row);
  }

  private refreshRowCalc(wrap: HTMLElement, sku: Sku, row: PriceRow): void {
    let calc = wrap.querySelector<HTMLElement>('.pl-calc');
    if (!calc) calc = wrap.createEl('div', { cls: 'pl-calc' });
    calc.empty();
    const c = calcRow(row, sku);
    CALC_COLS.forEach((col) => {
      const cell = calc!.createEl('div', { cls: 'pl-calc-cell', attr: { title: col.formula } });
      cell.createEl('span', { cls: 'pl-calc-key', text: col.label });
      cell.createEl('span', { cls: 'pl-calc-val', text: fmt(c[col.key]) });
    });
  }

  private refreshAllCalcs(skuBox: HTMLElement, sku: Sku): void {
    skuBox.querySelectorAll<HTMLElement>('.pl-row').forEach((rowEl, i) => {
      const row = sku.rows[i];
      if (row) this.refreshRowCalc(rowEl, sku, row);
    });
  }
}

void cloneOverrides;
void uid;
