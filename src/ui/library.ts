import { activeFields, isCustom } from '../domain/fields';
import { checkProductData, normalizeStoredProduct } from '../storage/migration';
import { setIcon, ItemView, Menu, Notice, type WorkspaceLeaf } from 'obsidian';
import {
  FACES,
  VIEW_TYPE,
  VIEW_MODES,
} from '../types';
import type { FilterState, Product, ViewMode } from '../types';
import {
  currentFilters,
  type FilterGroup,
  emptyFilter,
  filterProducts,
  isFilterActive,
} from '../domain/filter';
import { FilterPanel } from './filter-panel';
import { renderTable } from './table';
import { renderPriceSummary } from './price';
import { enabled, priceWarning, SKU_FIELDS } from '../domain/sku';
import {
  collectProductMediaPaths,
  copyProduct,
  missingFields,
  emptyProduct,
  emptySku,
  emptyRow,
  normalizeFaceImages,
  uid,
} from '../domain/product';
import { buildExportCsv } from '../export/csv';
import type { Repository } from '../storage/repository';
import { ProductDetailModal } from './detail';
import { ProductEditorModal } from './editor';
import { resolveSrc } from './media';

export interface PluginHost {
  repository: Repository;
  loadData(): Promise<unknown>;
  loadError?: string;
}

interface GalleryItem {
  src: string;
  faceKey: string;
  label: string;
}

export class ProductLibraryView extends ItemView {
  private plugin: PluginHost;
  private viewMode: ViewMode;
  private fields = activeFields();
  private groups: FilterGroup[] = [];
  private panel?: FilterPanel;
  private unsubscribe?: () => void;
  private matched = 0;
  private searchFrame = 0;
  private cards = new Map<Product, HTMLElement>();
  private table?: ReturnType<typeof renderTable>;
  private chips!: HTMLElement;
  private search!: HTMLInputElement;
  private query = '';
  private filter: FilterState = emptyFilter();
  private grid: HTMLElement | null = null;
  private countEl: HTMLElement | null = null;
  private filterBtn: HTMLButtonElement | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: PluginHost) {
    super(leaf);
    this.plugin = plugin;
    const vm = plugin.repository.data.viewMode;
    this.viewMode = (VIEW_MODES as string[]).includes(vm) ? (vm as ViewMode) : 'masonry';
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return '产品库';
  }

  getIcon(): string {
    return 'library-big';
  }

  async onOpen(): Promise<void> {
    this.contentEl.addClass('pl-root');
    this.refreshFromRepository();
    this.unsubscribe = this.plugin.repository.subscribe(() => this.refreshFromRepository());
    this.buildToolbar();
    this.grid = this.contentEl.createEl('div', { cls: 'pl-stage' });
    this.renderStage();
  }

  async onClose(): Promise<void> {
    this.unsubscribe?.();
    this.panel?.close();
    this.cards.clear();
    this.table = undefined;
    this.grid = null;
    if (this.searchFrame) cancelAnimationFrame(this.searchFrame);
    this.searchFrame = 0;
    this.contentEl.empty();
  }

  private refreshFromRepository(): void {
    this.fields = activeFields(this.plugin.repository.data.fields);
    const state = currentFilters(this.plugin.repository.data.products, this.fields, this.filter);
    this.filter = state.filter;
    this.groups = state.groups;
    this.cards.clear();
    this.table = undefined;
    if (this.grid) {
      this.grid.empty();
      this.renderStage();
      this.panel?.refresh(this.groups, this.filter, this.matched);
    }
  }

  private buildToolbar(): void {
    const bar = this.contentEl.createEl('div', { cls: 'pl-toolbar' });
    const title = bar.createEl('div', { cls: 'pl-toolbar-title' });
    setIcon(title.createEl('span', { cls: 'pl-toolbar-icon' }), 'library-big');
    title.createEl('span', { text: '产品库' });
    this.countEl = title.createEl('span', { cls: 'pl-count', attr: { 'aria-live': 'polite' } });

    const actions = bar.createEl('div', { cls: 'pl-toolbar-actions' });
    const box = actions.createEl('div', { cls: 'pl-search-box' });
    setIcon(box.createEl('span'), 'search');
    const search = box.createEl('input', {
      type: 'search', cls: 'pl-search', attr: { 'aria-label': '搜索产品', placeholder: '搜索产品、品牌或编码' },
    });
    this.search = search;
    search.value = this.query;
    const searchNow = () => {
      const query = search.value.trim();
      if (query === this.query) return;
      this.query = query;
      if (!this.searchFrame) this.searchFrame = requestAnimationFrame(() => {
        this.searchFrame = 0;
        this.renderStage();
      });
    };
    search.oninput = e => { if (!(e as InputEvent).isComposing) searchNow(); };
    search.addEventListener('compositionend', searchNow);
    search.onkeydown = e => {
      if (e.key !== 'Escape' || e.isComposing || !search.value) return;
      e.preventDefault();
      e.stopPropagation();
      search.value = '';
      searchNow();
    };

    const reload = title.createEl('button', {
      cls: 'pl-btn pl-refresh', attr: { title: '从磁盘刷新产品库', 'aria-label': '刷新产品库' },
    });
    setIcon(reload.createEl('span'), 'refresh-cw');
    reload.createEl('span', { text: '刷新' });
    reload.onclick = async () => {
      if (reload.disabled) return;
      if (this.plugin.loadError) {
        new Notice('启动时未能加载产品库，请修复数据后重新加载插件');
        return;
      }
      reload.disabled = true;
      reload.setAttribute('aria-busy', 'true');
      const repo = this.plugin.repository;
      try {
        const ok = await repo.refresh(() => this.plugin.loadData());
        if (ok) new Notice('已刷新 · ' + repo.data.products.length + ' 件产品');
        else new Notice('未刷新，保留当前数据。' + (repo.lastError instanceof Error ? repo.lastError.message : '请检查文件'));
      } finally {
        reload.disabled = false;
        reload.removeAttribute('aria-busy');
      }
    };
    const addBtn = title.createEl('button', { cls: 'pl-btn pl-btn-primary' });
    setIcon(addBtn.createEl('span'), 'plus');
    addBtn.createEl('span', { text: '新增产品' });
    addBtn.onclick = () => this.openEditor(null);
    this.filterBtn = actions.createEl('button', { cls: 'pl-btn', attr: { 'aria-haspopup': 'dialog', 'aria-label': '筛选产品' } });
    setIcon(this.filterBtn.createEl('span'), 'sliders-horizontal');
    this.filterBtn.createEl('span', { text: '筛选' });
    this.filterBtn.onclick = () => this.openFilters();
    const modes = actions.createEl('div', { cls: 'pl-mode-group pl-segments', attr: { role: 'group', 'aria-label': '展示方式' } });
    const modeDefs: Array<{ key: ViewMode; label: string; icon: string }> = [
      { key: 'masonry', label: '卡片', icon: 'panels-top-left' },
      { key: 'grid', label: '网格', icon: 'layout-grid' },
      { key: 'list', label: '列表', icon: 'list' },
      { key: 'table', label: '表格', icon: 'table-2' },
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl('button', {
        cls: 'pl-mode-btn' + (this.viewMode === m.key ? ' is-active' : ''),
        attr: { title: m.label + '模式', 'aria-label': m.label + '模式', 'aria-pressed': String(this.viewMode === m.key) },
      });
      setIcon(b.createEl('span', { cls: 'pl-mode-icon' }), m.icon);
      b.createEl('span', { cls: 'pl-mode-label', text: m.label });
      b.addEventListener('click', () => {
        if (this.viewMode === m.key) return;
        const rebuild = this.viewMode === 'table' || m.key === 'table';
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll('.pl-mode-btn').forEach((el) => { el.removeClass('is-active'); el.setAttribute('aria-pressed', 'false'); });
        b.addClass('is-active');
        b.setAttribute('aria-pressed', 'true');
        if (rebuild) {
          this.table = undefined;
          this.grid?.empty();
          this.renderStage();
        } else this.grid?.setAttribute('data-mode', m.key);
      });
    });

    const exportBtn = actions.createEl('button', { cls: 'pl-btn pl-export', attr: { title: '导出表格或 JSON', 'aria-label': '导出表格或 JSON' } });
    setIcon(exportBtn.createEl('span'), 'download');
    exportBtn.createEl('span', { text: '导出' });
    exportBtn.addEventListener('click', (e) => this.showExportMenu(e));

    const more = actions.createEl('button', { cls: 'pl-btn pl-more', attr: { title: '更多', 'aria-label': '更多' } });
    setIcon(more, 'more-horizontal');
    more.addEventListener('click', (e) => this.showMoreMenu(e));
    this.chips = bar.createEl('div', { cls: 'pl-filters' });
  }

  private updateFilterIndicator(): void {
    this.chips.empty();
    for (const { key, label } of this.groups) {
      const value = this.filter[key];
      if (!value) continue;
      const chip = this.chips.createEl('button', {
        cls: 'pl-filter-chip', text: label + ' · ' + value + ' ×',
        attr: { 'aria-label': '移除' + label + '筛选 ' + value },
      });
      chip.addEventListener('click', () => {
        this.filter[key] = '';
        this.renderStage();
        this.filterBtn?.focus();
      });
    }
    if (this.filter.incomplete) {
      this.chips.createEl('button', { cls: 'pl-filter-chip', text: '资料待核对 ×' }).onclick = () => {
        this.filter.incomplete = false;
        this.renderStage();
        this.filterBtn?.focus();
      };
    }
    if (isFilterActive(this.filter)) {
      this.chips.createEl('button', { cls: 'pl-clear', text: '清除筛选' }).onclick = () => {
        this.filter = emptyFilter();
        this.renderStage();
        this.filterBtn?.focus();
      };
    }
    if (this.filterBtn) this.filterBtn.toggleClass('is-filtered', isFilterActive(this.filter));
  }

  private openFilters(): void {
    this.panel = new FilterPanel(this.app, this.groups, this.filter, this.matched, filter => {
      this.filter = filter;
      this.renderStage();
      return this.matched;
    }, () => {
      this.panel = undefined;
      this.filterBtn?.focus();
    });
    this.panel.open();
  }

  private showExportMenu(evt: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) =>
      item.setTitle('导出当前字段 (CSV)').setIcon('table').onClick(() => this.exportCsv())
    );
    menu.addItem(item => item.setTitle('导出原版 38 列（含已移除内置值）').setIcon('table').onClick(() => this.exportCsv(true)));
    menu.addItem((item) =>
      item.setTitle('导出完整 JSON').setIcon('export').onClick(() => this.exportJson())
    );
    menu.showAtMouseEvent(evt);
  }

  private showMoreMenu(evt: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) =>
      item.setTitle('导入 JSON').setIcon('import').onClick(() => this.importData())
    );
    menu.addItem((item) =>
      item.setTitle('载入示例数据').setIcon('sparkles').onClick(() => {
        void this.loadSamples();
      })
    );
    menu.showAtMouseEvent(evt);
  }

  private async loadSamples(): Promise<void> {
    const samples = buildSampleProducts();
    const ok = await this.plugin.repository.mutate((draft) => {
      draft.products = samples.concat(draft.products.filter((p) => !String(p.id).startsWith('sample-')));
    });
    if (ok) {
      new Notice('已载入示例数据');
    } else {
      new Notice('载入示例数据失败，请检查数据文件是否可写');
    }
  }

  private getFiltered(): Product[] {
    return filterProducts(this.plugin.repository.data.products, this.filter, this.query, this.fields, this.plugin.repository.data.skuFields);
  }

  private collectGallery(product: Product): GalleryItem[] {
    const items: GalleryItem[] = [];
    FACES.forEach((f) => {
      const arr = normalizeFaceImages(product.images[f.key]);
      arr.forEach((src) => {
        items.push({ src, faceKey: f.key, label: f.label });
      });
    });
    return items;
  }

  private renderStage(): void {
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute('data-mode', this.viewMode);
    this.grid.toggleClass('pl-checking', !!this.filter.incomplete);
    this.grid.querySelector('.pl-empty')?.remove();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    this.matched = products.length;
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (this.viewMode === 'table') {
      if (!this.table && products.length) {
        this.table = renderTable(this.grid, all, this.app, this.plugin.repository, {
          detail: p => this.openDetail(p),
          edit: p => this.openEditor(p),
        });
      }
      this.table?.(products);
    } else {
      const visible = new Set(products);
      for (const product of all) {
        let card = this.cards.get(product);
        if (!card) {
          card = this.renderCard(product);
          this.cards.set(product, card);
        } else if (!card.parentElement) this.grid.appendChild(card);
        const hidden = !visible.has(product);
        if (card.hidden !== hidden) card.hidden = hidden;
      }
    }
    if (products.length === 0) {
      const empty = this.grid.createEl('div', { cls: 'pl-empty' });
      setIcon(empty.createEl('div', { cls: 'pl-empty-icon' }), 'package-open');
      const hasFilter = !!this.query || isFilterActive(this.filter);
      empty.createEl('div', {
        cls: 'pl-empty-title',
        text: hasFilter ? '没有匹配的产品' : '还没有产品',
      });
      empty.createEl('div', {
        cls: 'pl-empty-desc',
        text: hasFilter ? '试试其他关键词，或清空条件查看全部产品。' : '先添加产品名称，稍后再补充图片和价格。',
      });
      empty.createEl('button', { cls: 'pl-btn pl-btn-primary', text: hasFilter ? '查看全部产品' : '新增产品' }).onclick = () => {
        if (!hasFilter) return this.openEditor(null);
        this.query = this.search.value = '';
        this.filter = emptyFilter();
        this.renderStage();
        this.search.focus();
      };
    }
  }

  private renderPrice(parent: HTMLElement, product: Product): void {
    const skus = product.skus || [];
    if (!skus.length) return; // 零 SKU 不显示价格块
    const box = parent.createEl('div', { cls: 'pl-price pl-price-sku-list' });
    const head = box.createEl('div', { cls: 'pl-price-head' });
    const fields = this.plugin.repository.data.skuFields;
    renderPriceSummary(head, skus, 'card', fields);
    const list = box.createEl('div', { cls: 'pl-sku-prices' });
    skus.forEach((s, si) => {
      const skuPrices = s.rows.map(r => r.tmallPrice).filter((v): v is number => v != null && v > 0);
      const row = list.createEl('div', { cls: 'pl-sku-price-row' });
      const label = row.createEl('span', { cls: 'pl-sku-price-label' });
      const parts: string[] = [];
      if (s.spec) parts.push(s.spec);
      if (enabled('code', fields) && s.code) parts.push(s.code);
      label.createEl('span', {
        cls: 'pl-sku-price-name',
        text: parts.length ? parts.join(' · ') : 'SKU ' + (si + 1),
      });
      const alerts = [...new Set(s.rows.map(r => priceWarning(r, fields)).filter(Boolean))];
      if (alerts.length) label.createEl('span', { cls: 'pl-alert', text: alerts.join(' / ') });
      if (!enabled('tmallPrice', fields)) return;
      let priceText = '暂无售价';
      if (skuPrices.length) {
        const mn = Math.min(...skuPrices);
        const mx = Math.max(...skuPrices);
        priceText = mn === mx ? '¥' + mn : '¥' + mn + ' 起';
      }
      row.createEl('span', { cls: 'pl-sku-price-val', text: priceText });
    });
  }

  private renderCard(product: Product): HTMLElement {
    const card = this.grid!.createEl('div', { cls: 'pl-card', attr: { 'data-id': product.id } });
    const media = card.createEl('div', { cls: 'pl-card-media' });
    const gallery = this.collectGallery(product);
    if (gallery.length) {
      const img = media.createEl('img', { attr: { loading: 'lazy', draggable: 'false' } });
      const total = gallery.length;
      let idx = 0;
      const info = media.createEl('span', { cls: 'pl-gallery-info' });
      const show = (): void => {
        const it = gallery[idx];
        img.alt = product.name + ' · ' + it.label;
        img.src = resolveSrc(this.app, it.src);
        info.setText(`${it.label} ${idx + 1}/${total}`);
      };
      const prev = media.createEl('button', {
        cls: 'pl-media-nav pl-media-prev',
        text: '‹',
        attr: { title: '上一张（手动切换）', 'aria-label': '上一张' },
      });
      const next = media.createEl('button', {
        cls: 'pl-media-nav pl-media-next',
        text: '›',
        attr: { title: '下一张（手动切换）', 'aria-label': '下一张' },
      });
      prev.addEventListener('click', (e) => {
        e.stopPropagation();
        idx = (idx - 1 + total) % total;
        show();
      });
      next.addEventListener('click', (e) => {
        e.stopPropagation();
        idx = (idx + 1) % total;
        show();
      });
      if (total <= 1) {
        prev.style.display = 'none';
        next.style.display = 'none';
        info.style.display = 'none';
      }
      show();
    } else {
      const ph = media.createEl('div', { cls: 'pl-card-ph', attr: { title: '暂无图片' } });
      setIcon(ph.createEl('span'), 'package');
    }

    const skuCount = product.skus.length;
    const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
    if (!skuCount && !gallery.length) media.createEl('span', { cls: 'pl-badge', text: '暂无 SKU' });
    if (skuCount) media.createEl('span', { cls: 'pl-badge', text: skuCount + ' SKU · ' + rowCount + ' 档' });
    if (product.video) media.createEl('span', { cls: 'pl-badge pl-badge-video', text: '▶ 视频' });

    const body = card.createEl('div', { cls: 'pl-card-body' });
    const heading = body.createEl('div', { cls: 'pl-card-heading' });
    const name = product.name || '未命名产品';
    heading.createEl('button', { cls: 'pl-card-name', text: name });
    const tools = heading.createEl('div', { cls: 'pl-card-tools', attr: { role: 'group', 'aria-label': name + '的操作' } });
    const actions = [
      { label: '编辑', icon: 'pencil', run: () => this.openEditor(product) },
      { label: '复制', icon: 'copy', title: '复制产品，保留 SKU 编码和条形码', run: () => this.openEditor(copyProduct(product)) },
      { label: '删除', icon: 'trash-2', run: () => void this.deleteProduct(product), danger: true },
    ];
    for (const { label, icon, title, run, danger } of actions) {
      const button = tools.createEl('button', {
        cls: danger ? 'pl-tools-btn pl-tools-del' : 'pl-tools-btn',
        attr: { title: title ?? label + '产品', 'aria-label': label + '「' + name + '」' },
      });
      setIcon(button.createEl('span'), icon);
      button.onclick = (event) => {
        event.stopPropagation();
        run();
      };
    }

    const meta = body.createEl('div', { cls: 'pl-card-meta' });
    for (const { key, label } of this.groups) {
      const value = product[key];
      if (value) meta.createEl('span', {
        cls: 'pl-meta-chip' + (key === 'status' ? ' is-status' : ''),
        text: isCustom(key) ? label + ' · ' + value : value,
        attr: { title: label },
      });
    }

    const missing = missingFields(product, this.fields, this.plugin.repository.data.skuFields);
    if (missing.length) body.createEl('div', { cls: 'pl-hint pl-missing', text: '请核对：' + missing.join('、') });
    this.renderPrice(body, product);

    card.addEventListener('click', () => this.openDetail(product));
    card.addEventListener('contextmenu', (e) => {
      const menu = new Menu();
      menu.addItem(item => item.setTitle('查看详情').setIcon('info').onClick(() => this.openDetail(product)));
      for (const { label, icon, run } of actions) {
        menu.addItem(item => item.setTitle(label + '产品').setIcon(icon).onClick(run));
      }
      menu.showAtMouseEvent(e);
    });
    return card;
  }

  private openDetail(product: Product): void {
    new ProductDetailModal(this.app, product, () => {
      const latest = this.plugin.repository.data.products.find(p => p.id === product.id);
      if (latest) this.openEditor(latest);
      else new Notice('此产品已删除');
    }, this.fields, this.plugin.repository.data.skuFields).open();
  }

  openEditor(product: Product | null): void {
    const repository = this.plugin.repository;
    const original = product ? repository.data.products.find(p => p.id === product.id) : undefined;
    const modal = new ProductEditorModal(this.app, product, {
      repository,
      fields: this.fields,
      skuFields: this.plugin.repository.data.skuFields,
      isNew: !original,
      onSave: async saved => {
        const ok = await repository.updateProduct(saved, original);
        if (!ok && repository.lastError instanceof Error) throw repository.lastError;
        return ok;
      },
      getExternalRefs: () => {
        const refs: string[] = [];
        this.plugin.repository.data.products.forEach((p) => {
          collectProductMediaPaths(p).forEach((x) => refs.push(x));
        });
        return refs;
      },
    });
    modal.open();
  }

  private async deleteProduct(product: Product): Promise<void> {
    if (!window.confirm(`确定删除「${product.name || '未命名产品'}」吗？`)) return;
    const ok = await this.plugin.repository.deleteProduct(product.id);
    if (ok) {
      new Notice('产品已删除');
    } else {
      new Notice('删除失败，请检查数据文件是否可写');
    }
  }

  private download(content: string, filename: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  private stamp(): string {
    const d = new Date();
    const p = (n: number): string => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }

  private exportCsv(original = false): void {
    const csv = buildExportCsv(this.getFiltered(), original ? undefined : this.fields,
      original ? undefined : this.plugin.repository.data.skuFields ?? SKU_FIELDS);
    this.download(csv, `产品库-${this.stamp()}.csv`, 'text/csv;charset=utf-8');
    new Notice('已导出为表格 (CSV)');
  }

  private exportJson(): void {
    const json = JSON.stringify(this.plugin.repository.data, null, 2);
    this.download(json, 'product-library.json', 'application/json');
    new Notice('已导出 JSON');
  }

  private importData(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        void (async () => {
          try {
            const parsed = JSON.parse(String(reader.result)) as unknown;
            const checked = checkProductData(Array.isArray(parsed) ? { products: parsed } : parsed);
            if (checked.status === 'error') {
              new Notice('导入失败：' + checked.error);
              return;
            }
            const incoming = checked.products.map((raw) => {
              const p = normalizeStoredProduct(raw, checked.version);
              if (!p.id || String(p.id).startsWith('sample-')) p.id = uid();
              return p;
            });
            const ok = await this.plugin.repository.importProducts(incoming, checked.fields, checked.skuFields);
            if (!ok) {
              const error = this.plugin.repository.lastError;
              new Notice('导入失败：' + (error instanceof Error ? error.message : '数据文件写入失败'));
              return;
            }
            new Notice(`已导入 ${incoming.length} 件产品`);
          } catch {
            new Notice('导入失败：JSON 格式不正确');
          }
        })();
      };
      reader.readAsText(file);
    });
    input.click();
  }
}

function buildSampleProducts(): Product[] {
  const mk = (
    id: string,
    name: string,
    description: string,
    code: string,
    spec: string,
    prices: number[],
    supplyPrice: number
  ): Product => {
    const p = emptyProduct();
    p.id = 'sample-' + id;
    p.name = name;
    p.description = description;
    p.status = '在售';
    const s = emptySku();
    s.code = code;
    s.spec = spec;
    s.supplyPrice = supplyPrice;
    s.rows = [1, 2, 3].map((q) => {
      const r = emptyRow();
      r.qty = q;
      r.tmallPrice = prices[q - 1];
      r.coupon = 9;
      r.discount = 0.8;
      return r;
    });
    p.skus = [s];
    return p;
  };
  return [
    mk('1', '便携咖啡机 Pro', '一键萃取，随行随饮。', 'CF001', '标准装', [138, 260, 380], 99),
    mk('2', '降噪蓝牙耳机 X2', '主动降噪 42dB，续航 36 小时。', 'EA002', '基础版', [268, 515, 754], 180),
  ];
}
