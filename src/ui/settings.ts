import { fieldValue, readSkuFields, structural } from '../domain/sku';
import { Modal, Notice, PluginSettingTab, Setting } from 'obsidian';
import type ProductLibraryPlugin from '../main';
import { uid } from '../domain/product';
import { isCustom, readFields } from '../domain/fields';
import type { ProductField, SkuField, SkuScope } from '../types';
import { DraftModal } from './draft';

type Field = ProductField | SkuField;
const kindNames = { text: '文本', number: '数字', count: '正整数', discount: '折', percent: '百分比', rate: '百分比' };

export class ProductSettings extends PluginSettingTab {
  private tab: 'product' | 'sku' = 'product';

  constructor(private library: ProductLibraryPlugin) {
    super(library.app, library);
  }

  display(): void {
    const root = this.containerEl;
    root.empty();
    root.addClass('pl-settings');
    const { data } = this.library.repository;
    const fields = readFields(data.fields);
    const tabs = root.createEl('div', { cls: 'pl-settings-tabs pl-segments', attr: { role: 'tablist', 'aria-label': '产品库设置' } });
    const panel = root.createEl('div', { attr: { role: 'tabpanel', id: 'pl-field-panel' } });
    const render = () => {
      panel.empty();
      if (this.tab === 'product') {
        this.group(panel, '产品属性', fields);
      } else {
        const skuFields = readSkuFields(data.skuFields, fields);
        panel.createEl('p', { cls: 'pl-hint', text: '每个 SKU 独立填写规格资料，每档单独填写价格和利润。规格和件数可改名，其他字段可移除。' });
        this.group(panel, '规格资料', skuFields.filter(f => f.scope === 'sku'), 'sku');
        this.group(panel, '价格档', skuFields.filter(f => f.scope === 'row'), 'row');
      }
    };
    for (const tab of ['product', 'sku'] as const) {
      const selected = this.tab === tab;
      const button = tabs.createEl('button', {
        text: tab === 'sku' ? 'SKU' : '产品属性',
        attr: { role: 'tab', 'aria-selected': String(selected), 'aria-controls': panel.id, id: 'pl-tab-' + tab },
      });
      button.tabIndex = selected ? 0 : -1;
      if (selected) panel.setAttribute('aria-labelledby', button.id);
      button.onclick = () => {
        if (tab === this.tab) return;
        this.tab = tab;
        for (const el of tabs.querySelectorAll('button')) {
          el.tabIndex = el === button ? 0 : -1;
          el.setAttribute('aria-selected', String(el === button));
        }
        panel.setAttribute('aria-labelledby', button.id);
        render();
        button.focus();
      };
      button.onkeydown = e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          tabs.querySelector<HTMLButtonElement>('[aria-selected=false]')?.click();
        }
      };
    }
    render();
  }

  private group(parent: HTMLElement, title: string, fields: Field[], scope?: SkuScope): void {
    const root = parent.createEl('section', { cls: 'pl-settings-group' });
    const { products } = this.library.repository.data;
    new Setting(root)
      .setName(title)
      .setDesc('改名保留原值，移除后可重新启用。')
      .addButton(b => b.setButtonText(scope ? '新增' + title + '字段' : '新增属性').setCta().onClick(() => this.edit(undefined, scope)));
    for (const field of fields.filter(f => !f.removed)) {
      const count = products.filter(p => 'scope' in field
        ? p.skus.some(s => (field.scope === 'sku' ? [s] : s.rows).some(r => String(fieldValue(r, field) ?? '').trim()))
        : p[field.key]?.trim()).length;
      const custom = isCustom(field.key) || field.key.startsWith('extra_');
      const kind = 'scope' in field ? kindNames[field.kind] : field.wide ? '多行文本' : '单行文本';
      const item = new Setting(root)
        .setName(field.label)
        .setDesc([custom ? '自定义' : '内置', kind, count + ' 件产品已填写'].join(' · '))
        .addButton(b => b.setButtonText('编辑').onClick(() => this.edit(field, scope)));
      if (!structural(field.key)) item.addButton(b => b.setButtonText('移除').onClick(() => this.remove(field, count)));
    }
    const removed = fields.filter(f => f.removed);
    if (removed.length) root.createEl('h3', { text: '已移除的' + title });
    for (const field of removed) {
      new Setting(root).setName(field.label).addButton(b => b.setButtonText('重新启用').onClick(async () => {
        b.setDisabled(true);
        if (!await this.save({ ...field, removed: false })) b.setDisabled(false);
      }));
    }
  }

  private edit(field?: Field, scope?: SkuScope): void {
    const modal = new DraftModal(this.app, this.library.repository);
    const title = scope === 'row' ? '价格档字段' : scope ? '规格资料字段' : '产品属性';
    modal.titleEl.setText((field ? '编辑' : '新增') + title);
    const form = modal.contentEl.createEl('form', { cls: 'pl-field-form' });
    const name = form.createEl('label', { text: scope ? '字段名称' : '属性名称' }).createEl('input', {
      type: 'text', attr: { placeholder: scope ? '填写字段名称' : '例如生产厂家、产地' },
    });
    name.value = field?.label || '';
    const kind = form.createEl('label', { text: '填写方式' }).createEl('select');
    if (field && 'scope' in field) {
      kind.createEl('option', { text: kindNames[field.kind], value: field.kind });
      kind.disabled = true;
    } else if (scope) {
      kind.createEl('option', { text: '文本', value: 'text' });
      kind.createEl('option', { text: '数字', value: 'number' });
      kind.value = scope === 'sku' ? 'text' : 'number';
    } else {
      kind.createEl('option', { text: '单行文本', value: 'short' });
      kind.createEl('option', { text: '多行文本', value: 'long' });
      kind.value = field?.wide ? 'long' : 'short';
    }
    const buttons = form.createEl('div', { cls: 'pl-editor-actions' });
    const cancel = buttons.createEl('button', { text: '取消' });
    cancel.type = 'button';
    cancel.onclick = () => modal.close();
    const submit = buttons.createEl('button', { cls: 'mod-cta', text: '保存' });
    submit.type = 'submit';
    form.onsubmit = async e => {
      e.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      const label = name.value;
      const updated: Field = field && 'scope' in field ? { ...field, label }
        : scope ? { scope, key: 'extra_' + uid(), label, kind: kind.value === 'text' ? 'text' : 'number' }
        : { key: field?.key ?? `custom_${uid()}`, label, wide: kind.value === 'long' };
      if (await this.save(updated)) {
        modal.close();
      } else {
        submit.disabled = false;
        name.focus();
      }
    };
    modal.open();
    name.focus();
  }

  private remove(field: Field, count: number): void {
    const modal = new Modal(this.app);
    modal.titleEl.setText('移除「' + field.label + '」？');
    modal.contentEl.createEl('p', { text: count + ' 件产品已填写该字段。已有值会保留在产品库和完整 JSON 备份中，重新启用后恢复显示。' });
    new Setting(modal.contentEl)
      .addButton(b => b.setButtonText('取消').onClick(() => modal.close()))
      .addButton(b => b.setButtonText('确认移除').setWarning().onClick(async () => {
        b.setDisabled(true);
        if (await this.save({ ...field, removed: true })) modal.close();
        else b.setDisabled(false);
      }));
    modal.open();
  }

  private async save(field: Field): Promise<boolean> {
    const repo = this.library.repository;
    const ok = await repo.saveField(field);
    if (!ok) {
      new Notice('字段未保存：' + (repo.lastError instanceof Error ? repo.lastError.message : '请检查写入权限'));
      return false;
    }
    const top = this.containerEl.scrollTop;
    this.display();
    this.containerEl.scrollTop = top;
    return true;
  }
}
