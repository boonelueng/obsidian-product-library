import { fieldMedia } from './field-media';
import { normalizedInput } from '../domain/fields';
import { manageFields } from './field-manager';
import { fieldActions, holdField, type Manage } from './field-actions';
import { attributeInput, button } from './controls';
import {
  setup,
  templateFor,
  selected,
  grouped,
  applyDefaults,
  valueOf,
  ruleError,
  scope,
  type Setup,
  type Template,
  type Field,
} from '../domain/config';
import { App, Notice } from 'obsidian';
import { FACES, IMAGE_EXT, PRODUCT_TEXT_FIELDS, VIDEO_EXT } from '../types';
import type { Product, ProductField, SkuField } from '../types';
import { emptyProduct, normalizeCurrentProduct, normalizeFaceImages } from '../domain/product';
import { applySetupChanges, type Repository } from '../storage/repository';
import { DraftModal } from './draft';
import { SkuEditor } from './sku-editor';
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
  isNew?: boolean;
  repository?: Repository;
  fields?: ProductField[];
  skuFields?: SkuField[];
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

export class ProductEditorModal extends DraftModal {
  private expected: Setup;
  private fieldsChanged = false;
  private collapsed = new Set<string>();
  private settings: Setup;
  private template: Template;
  private repo?: Repository;
  private original?: Product;
  private attrs!: HTMLElement;
  private tiers?: HTMLElement;
  private draft: Product;
  private fields: ProductField[];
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
  private skuFields?: SkuField[];
  private skuEditor?: SkuEditor;

  constructor(app: App, product: Product | null, options: EditorOptions) {
    super(app, options.repository);
    this.skuFields = options.skuFields;
    this.fields = options.fields ?? PRODUCT_TEXT_FIELDS;
    this.isNew = options.isNew ?? !product;
    this.draft = product ? deepClone(normalizeCurrentProduct(product)) : emptyProduct();
    this.repo = options.repository;
    this.settings = setup(options.repository?.data ?? {});
    this.expected = deepClone(this.settings);
    if (!options.repository) {
      this.settings.fields = this.fields;
      this.settings.skuFields = this.skuFields ?? this.settings.skuFields;
    }
    this.original = product && !this.isNew ? product : undefined;
    this.template = templateFor(this.settings.config, this.draft, this.isNew);
    if (!product) applyDefaults(this.draft, this.settings.fields, this.template);
    // 编辑旧数据时补齐 face 数组字段
    FACES.forEach((f) => {
      this.draft.images[f.key] = normalizeFaceImages(this.draft.images[f.key]);
    });
    this.onSave = options.onSave;
    this.getExternalRefs = options.getExternalRefs || (() => []);
    this.session = new AttachmentSession(createVaultAttachmentFs(app), getUploadFolder(app));
  }

  onOpen(): void {
    super.onOpen();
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

    this.section('产品属性', (body) => {
      if (this.repo) {
        const title = body.previousElementSibling as HTMLElement;
        title.empty();
        fieldActions(title, 'product', this.manage);
      }
      this.attrs = body;
      this.buildFields();
    });

    // ---- 媒体 ----
    this.section('图片与视频', (body) => {
      this.makeField(body, '六面图（可拖入图片，或选中对应区域后粘贴）', (f) => {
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
              if (idx > 0) {
                const first = thumb.createEl('button', {
                  cls: 'pl-first',
                  text: '置顶',
                  attr: { title: '设为该面的第一张图' },
                });
                first.onclick = () => {
                  arr.splice(idx, 1);
                  arr.unshift(src);
                  renderList();
                };
              }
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
          const addImage = (path: string): void => {
            const images = this.draft.images[face.key];
            if (!images.includes(path)) images.push(path);
            renderList();
          };
          const upload = (files: File[]): void => {
            if (this.saving || localBtn.disabled) {
              new Notice('请等本次上传或保存完成后重试');
              return;
            }
            const valid = files.filter(isSupportedImageFile);
            if (valid.length < files.length) new Notice('已跳过非图片文件');
            if (valid.length) void this.uploadLocalFiles(valid, localBtn, addImage);
          };
          fileInput.addEventListener('change', () => {
            upload(Array.from(fileInput.files || []));
            fileInput.value = '';
          });
          cell.tabIndex = 0;
          cell.setAttribute('aria-label', face.label + '图片，可拖入或粘贴');
          cell.addEventListener('dragover', (e) => {
            if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
          });
          cell.addEventListener('drop', (e) => {
            if (!e.dataTransfer?.files.length) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.dataTransfer.files));
          });
          cell.addEventListener('paste', (e) => {
            if (!e.clipboardData?.files.length) return;
            e.preventDefault();
            e.stopPropagation();
            upload(Array.from(e.clipboardData.files));
          });
          const pick = actions.createEl('button', { cls: 'pl-face-pick', text: '选择仓库图片' });
          pick.addEventListener('click', () => {
            new MediaPickerModal(this.app, IMAGE_EXT, addImage).open();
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
            addImage(val);
            input.value = '';
          };
          addBtn.addEventListener('click', commitInput);
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing && !e.ctrlKey && !e.metaKey) {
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
        const update = (): void => {
          const src = resolveSrc(this.app, this.draft.video);
          videoBox.hidden = !src;
          if (src) video.src = src;
          else video.removeAttribute('src');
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

    this.section('SKU 与价格档', (body) => {
      this.tiers = body;
      this.buildTiers();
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

  focusIssue(key: string, skuId?: string, index?: number) {
    if (skuId) {
      const sku = this.draft.skus.find((x) => x.id === skuId);
      const record = index === undefined ? sku : sku?.rows[index];
      if (record) this.skuEditor?.focusField(record, key);
      return;
    }
    const input = this.attrs.querySelector<HTMLElement>('[data-field="' + key + '"]');
    const box = input?.closest('details');
    if (box) box.open = true;
    input?.focus();
  }
  focusTier(skuId: string, index: number, key: string) {
    const sku = this.draft.skus.find((s) => s.id === skuId);
    if (sku?.rows[index]) this.skuEditor?.focusField(sku.rows[index], key);
  }
  private async handleSave(saveBtn: HTMLButtonElement): Promise<void> {
    if (this.saving || this.closedByUser) return;
    if (!this.draft.name.trim()) {
      new Notice('请填写产品名称');
      if (this.nameInput) this.nameInput.focus();
      return;
    }
    if (this.skuEditor && !this.skuEditor.validate()) return;
    if (this.settings && templateFor(this.settings.config, this.draft, this.isNew) !== this.template)
      this.switchTemplate();
    if (this.repo && !this.fieldsChanged) {
      const latest = setup(this.repo.data);
      const spec = (s: Setup) => JSON.stringify([s.fields, s.skuFields, s.config.templates]);
      if (spec(latest) !== spec(this.expected)) {
        const fields = new Map([...latest.fields, ...latest.skuFields].map((f) => [String(f.key), f]));
        for (const old of [...this.expected.fields, ...this.expected.skuFields]) {
          const current = fields.get(old.key);
          if (
            !current ||
            current.removed !== old.removed ||
            current.format !== old.format ||
            ('kind' in current && 'kind' in old && current.kind !== old.kind)
          ) {
            new Notice('字段已移除或类型已变化。已保留输入，请先核对字段配置。');
            return;
          }
        }
        this.expected = deepClone(latest);
        this.settings = latest;
        this.template = templateFor(latest.config, this.draft, this.isNew);
        this.buildFields();
        this.buildTiers(this.skuEditor?.state());
        new Notice('已同步字段配置，请核对后再次保存。');
        return;
      }
    }
    if (!this.checkRules()) return;
    this.saving = true;
    this.contentEl.inert = true;
    const oldText = saveBtn.textContent || '';
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中…';
    if (this.cancelBtn) this.cancelBtn.disabled = true;
    try {
      // 等待进行中的上传全部完成
      await this.session.idle();
      if (this.uploadErrors.length) {
        const list = this.uploadErrors.map((e) => `${e.name}（${e.message}）`).join('、');
        this.uploadErrors = [];
        new Notice('以下文件上传失败，草稿已保留，请处理后重试：' + list);
        return;
      }
      const candidate = normalizeCurrentProduct({
        ...deepClone(this.draft),
        templateId:
          this.draft.templateId ??
          (this.isNew &&
          this.template &&
          !this.template.categories.includes(this.draft.category.trim()) &&
          this.template.id !== 'base'
            ? this.template.id
            : undefined),
        updatedAt: Date.now(),
      });
      let ok: boolean;
      if (this.repo && this.fieldsChanged) {
        ok = await this.repo.saveProductWithSetup(candidate, this.original, this.settings, this.expected);
        if (!ok && this.repo.lastError instanceof Error) throw this.repo.lastError;
      } else {
        if (this.repo) {
          const now = setup(this.repo.data);
          const schema = (s: Setup) => JSON.stringify([s.fields, s.skuFields, s.config.templates]);
          if (schema(now) !== schema(this.expected)) throw Error('字段配置已发生变化，请保留草稿并核对最新设置');
        }
        ok = await this.onSave(candidate);
      }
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
      this.contentEl.inert = false;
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
    super.onClose();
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
    applyOne: (path: string) => void,
  ): Promise<void> {
    if (!files.length) return;
    if (this.saving) return;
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

  private manage: Manage = (level, action) => {
    if (!this.repo || (this.skuEditor && !this.skuEditor.validate())) return;
    manageFields(
      this.app,
      this.settings,
      this.template.id,
      level,
      this.repo.data.products,
      async (next) => {
        const old = this.settings;
        const keys = new Set([...old.fields, ...old.skuFields].map((f) => f.key));
        const added = [...next.fields, ...next.skuFields].find((f) => !keys.has(f.key));
        const scroll = this.contentEl.scrollTop;
        const state = this.skuEditor?.state();
        const candidate = deepClone(this.draft);
        try {
          applySetupChanges([candidate], old, { ...next, changes: next.changes?.slice(old.changes?.length ?? 0) });
        } catch (error) {
          new Notice(String(error));
          return false;
        }
        if (JSON.stringify(candidate) !== JSON.stringify(this.draft)) {
          Object.assign(this.draft, candidate);
        }
        this.settings = next;
        this.fieldsChanged = true;
        this.template = templateFor(next.config, this.draft, this.isNew);
        if (added && this.isNew && !('scope' in added)) applyDefaults(this.draft, [added], this.template);
        if (level === 'product' || JSON.stringify(old.fields) !== JSON.stringify(next.fields)) this.buildFields();
        if (
          level !== 'product' ||
          this.draft.skus === candidate.skus ||
          JSON.stringify(old.skuFields) !== JSON.stringify(next.skuFields)
        )
          this.buildTiers(state);
        this.contentEl.scrollTop = scroll;
        if (added)
          requestAnimationFrame(() => {
            if (!('scope' in added)) this.focusIssue(added.key);
            else if (this.draft.skus.length)
              this.focusIssue(
                added.key,
                state?.id ?? this.draft.skus[0].id,
                added.scope === 'row' ? 0 : undefined,
              );
          });
        return true;
      },
      action,
    );
  };
  private buildTiers(state?: ReturnType<SkuEditor['state']>) {
    if (!this.tiers) return;
    this.tiers.empty();
    this.skuFields = selected(this.settings.skuFields, this.template);
    this.skuEditor = new SkuEditor(
      this.app,
      this.tiers,
      this.draft.skus,
      this.skuFields,
      this.settings.config,
      this.template,
      this.repo,
      this.repo ? this.manage : undefined,
      state,
      this.uploadLocalFiles.bind(this),
      this.repo
        ? () => {
            this.fieldsChanged = true;
          }
        : undefined,
    );
  }

  private buildFields() {
    const root = this.attrs;
    root.empty();
    const c = this.settings.config;
    if (c.templates.length > 1) {
      const picker = root.createEl('select', { attr: { 'aria-label': '产品模板' } });
      picker.add(
        new Option('自动匹配 · ' + templateFor(c, { ...this.draft, templateId: undefined }, this.isNew).name, ''),
      );
      for (const t of c.templates) picker.add(new Option(t.name, t.id));
      picker.value = this.draft.templateId ?? '';
      picker.onchange = () => {
        if (this.skuEditor && !this.skuEditor.validate()) {
          picker.value = this.draft.templateId ?? '';
          return;
        }
        this.draft.templateId = picker.value || undefined;
        this.switchTemplate();
      };
    }
    this.fields = selected(this.settings.fields, this.template);
    for (const g of grouped(this.fields, this.template)) {
      const parent = g.name ? root.createEl('details') : root;
      if (parent instanceof HTMLDetailsElement) {
        const id = this.template.id + '-' + g.name;
        parent.open = !this.collapsed.has(id);
        parent.ontoggle = () => {
          if (parent.open) this.collapsed.delete(id);
          else this.collapsed.add(id);
        };
        parent.createEl('summary', { text: g.name });
      }
      const grid = parent.createEl('div', { cls: 'pl-form-grid' });
      for (const f of g.items) this.gridField(grid, f);
    }
    if (this.repo) button(root, '＋ 添加产品属性', () => this.manage('product', 'add'), 'pl-field-more');
  }

  private switchTemplate() {
    const next = templateFor(this.settings.config, this.draft, this.isNew);
    if (next !== this.template && this.isNew) {
      for (const f of selected(this.settings.fields, next)) {
        if (!this.draft[f.key] && next.rules[f.key]?.initial) this.draft[f.key] = next.rules[f.key].initial!;
      }
    }
    this.template = next;
    this.buildFields();
    this.buildTiers();
  }

  private checkRules() {
    const warnings = new Set<string>();
    const old = this.original;
    const records = (p: Product, f: Field) =>
      scope(f) === 'product' ? [p] : scope(f) === 'sku' ? p.skus : p.skus.flatMap((s) => s.rows);
    for (const f of [...this.fields, ...(this.skuFields ?? [])]) {
      const rule = this.template.rules[f.key] ?? {};
      if (!this.template.rules[f.key] && !('format' in f && f.format)) continue;
      const previous = old ? records(old, f) : [];
      const used = new Set(
        rule.duplicate
          ? this.repo?.data.products
              .filter((p) => p.id !== this.draft.id)
              .flatMap((p) => records(p, f).map((o) => valueOf(o, f)))
          : [],
      );
      for (const [i, o] of records(this.draft, f).entries()) {
        const v = valueOf(o, f);
        const err = ruleError(v, rule, f);
        const label = f.label + ('scope' in f ? '（第 ' + (i + 1) + ' 项）' : '');
        if (err) {
          if (previous[i] && v === valueOf(previous[i], f)) warnings.add(label + ' ' + err + '（旧值）');
          else {
            new Notice(label + ' ' + err);
            if ('scope' in f) this.skuEditor?.focusField(o, f.key);
            else this.focusIssue(f.key);
            return false;
          }
        }
        if (rule.duplicate && v != null && v !== '') {
          if (used.has(v)) warnings.add(label + ' 有重复值');
          used.add(v);
        }
      }
    }
    return !warnings.size || confirm([...warnings].join('\n') + '\n仍要保存？');
  }

  private gridField(grid: HTMLElement, meta: ProductField): void {
    const cell = grid.createEl(meta.format ? 'div' : 'label', {
      cls: 'pl-grid-field' + (meta.wide ? ' is-wide' : ''),
    });
    const title = cell.createEl('span', { cls: 'pl-field-label', text: meta.label });
    if (this.repo) holdField(title, () => this.manage('product', meta.key));
    const input =
      meta.wide || meta.format === 'images'
        ? cell.createEl('textarea', { cls: 'pl-textarea', attr: { rows: '2' } })
        : cell.createEl('input', { type: 'text' });
    const r = this.template.rules[meta.key];
    input.dataset.field = meta.key;
    input.setAttribute('aria-label', meta.label);
    input.placeholder = r?.hint || '手动填写';
    if (r?.required) cell.firstElementChild?.append(' *');
    if (r?.required) input.setAttribute('aria-required', 'true');
    if (r?.help) cell.createEl('small', { text: r.help });
    if (meta.key === 'category')
      input.onchange = () => {
        if (
          !this.draft.templateId &&
          templateFor(this.settings.config, this.draft, this.isNew) !== this.template &&
          (!this.skuEditor || this.skuEditor.validate())
        )
          this.switchTemplate();
      };
    input.value = this.draft[meta.key] ?? '';
    attributeInput(
      cell,
      input,
      meta,
      false,
      this.repo
        ? () => {
            this.fieldsChanged = true;
          }
        : undefined,
    );
    fieldMedia(this.app, cell, input, meta, this.uploadLocalFiles.bind(this));
    input.addEventListener('input', () => {
      this.draft[meta.key] = normalizedInput(meta, input.value);
    });
  }
}
