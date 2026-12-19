import { checkProductData } from '../storage/migration';
import { setIcon, ItemView, Menu, Notice, type WorkspaceLeaf } from 'obsidian';
import {
  ENUMS,
  FACES,
  VIEW_TYPE,
  VIEW_MODES,
} from '../types';
import type { FilterState, Product, ViewMode } from '../types';
import {
  collectFilterOptions,
  compareKey,
  emptyFilter,
  filterProducts,
  isFilterActive,
  type AttributeFilterKey,
} from '../domain/filter';
import { calcRow, fmt } from '../domain/pricing';
import {
  collectProductMediaPaths,
  emptyProduct,
  emptySku,
  emptyRow,
  normalizeCurrentProduct,
  normalizeFaceImages,
  normalizeLegacyProduct,
  uid,
} from '../domain/product';
import { buildExportCsv } from '../export/csv';
import type { Repository } from '../storage/repository';
import { ProductDetailModal } from './detail';
import { ProductEditorModal } from './editor';
import { resolveSrc } from './media';

export interface PluginHost {
  repository: Repository;
}

interface GalleryItem {
  src: string;
  faceKey: string;
  label: string;
}

export class ProductLibraryView extends ItemView {
  private plugin: PluginHost;
  private viewMode: ViewMode;
  private readonly groups: Array<{ key: AttributeFilterKey; label: string }> = [
    { key: 'status', label: '状态' },
    { key: 'priority', label: '优先级' },
    { key: 'category', label: '品类' },
    { key: 'brand', label: '品牌' },
    { key: 'form', label: '剂型' },
    { key: 'audience', label: '人群' },
  ];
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
    this.buildToolbar();
    this.grid = this.contentEl.createEl('div', { cls: 'pl-stage' });
    this.renderStage();
  }

  async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  private buildToolbar(): void {
    const bar = this.contentEl.createEl('div', { cls: 'pl-toolbar' });
    const title = bar.createEl('div', { cls: 'pl-toolbar-title' });
    setIcon(title.createEl('span', { cls: 'pl-toolbar-icon' }), 'library-big');
    title.createEl('span', { text: '产品库' });
    this.countEl = title.createEl('span', { cls: 'pl-count', attr: { 'aria-live': 'polite' } });

    const actions = bar.createEl('div', { cls: 'pl-toolbar-actions' });
    const search = actions.createEl('input', {
      type: 'search',
      cls: 'pl-search',
      attr: { 'aria-label': '搜索产品', placeholder: '搜索产品、品牌或编码…' },
    });
    this.search = search;
    search.value = this.query;
    search.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.isComposing || !search.value) return;
      event.preventDefault();
      event.stopPropagation();
      search.value = '';
      this.query = '';
      this.renderStage();
    });
    search.addEventListener('input', () => {
      this.query = search.value.trim();
      this.renderStage();
    });

    const addBtn = title.createEl('button', { cls: 'pl-btn pl-btn-primary', text: '+ 新增产品' });
    addBtn.addEventListener('click', () => this.openEditor(null));

    this.filterBtn = actions.createEl('button', { cls: 'pl-btn', text: '筛选' });
    this.filterBtn.addEventListener('click', (e) => this.showFilterMenu(e));

    const modes = actions.createEl('div', { cls: 'pl-mode-group' });
    const modeDefs: Array<{ key: ViewMode; label: string; icon: string }> = [
      { key: 'masonry', label: '卡片', icon: '▤' },
      { key: 'grid', label: '网格', icon: '▦' },
      { key: 'list', label: '列表', icon: '☰' },
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl('button', {
        cls: 'pl-mode-btn' + (this.viewMode === m.key ? ' is-active' : ''),
        attr: { title: m.label + '模式', 'aria-label': m.label + '模式', 'aria-pressed': String(this.viewMode === m.key) },
      });
      b.createEl('span', { cls: 'pl-mode-icon', text: m.icon });
      b.createEl('span', { cls: 'pl-mode-label', text: m.label });
      b.addEventListener('click', () => {
        if (this.viewMode === m.key) return;
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll('.pl-mode-btn').forEach((el) => { el.removeClass('is-active'); el.setAttribute('aria-pressed', 'false'); });
        b.addClass('is-active');
        b.setAttribute('aria-pressed', 'true');
        this.renderStage();
      });
    });

    const exportBtn = actions.createEl('button', { cls: 'pl-btn', text: '⇩ 导出表格' });
    exportBtn.addEventListener('click', (e) => this.showExportMenu(e));

    const more = actions.createEl('button', { cls: 'pl-btn', text: '⋮', attr: { title: '更多' } });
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
    if (isFilterActive(this.filter)) {
      this.chips.createEl('button', { cls: 'pl-clear', text: '清除筛选' }).onclick = () => {
        this.filter = emptyFilter();
        this.renderStage();
        this.filterBtn?.focus();
      };
    }
    if (this.filterBtn) this.filterBtn.toggleClass('is-filtered', isFilterActive(this.filter));
  }

  private showFilterMenu(evt: MouseEvent): void {
    const menu = new Menu();
    const products = this.plugin.repository.data.products;
    this.groups.forEach((g) => {
      const options = collectFilterOptions(products, g.key, ENUMS[g.key] || []);
      const activeKey = compareKey(this.filter[g.key]);
      menu.addItem((item) => item.setTitle(g.label).setDisabled(true));
      if (!options.length) {
        menu.addItem((item) => item.setTitle('（暂无可选值）').setDisabled(true));
      }
      options.forEach((opt) => {
        const active = !!activeKey && compareKey(opt) === activeKey;
        menu.addItem((item) =>
          item
            .setTitle((active ? '✓ ' : '    ') + opt)
            .setChecked(active)
            .onClick(() => {
              this.filter[g.key] = active ? '' : opt;
              this.renderStage();
            })
        );
      });
      menu.addSeparator();
    });
    menu.addItem((item) =>
      item
        .setTitle('清除全部筛选')
        .setIcon('x')
        .onClick(() => {
          this.filter = emptyFilter();
          this.renderStage();
        })
    );
    menu.showAtMouseEvent(evt);
  }

  private showExportMenu(evt: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) =>
      item.setTitle('导出为表格 (CSV)').setIcon('table').onClick(() => this.exportCsv())
    );
    menu.addItem((item) =>
      item.setTitle('导出 JSON').setIcon('export').onClick(() => this.exportJson())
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
      this.renderStage();
      new Notice('已载入示例数据');
    } else {
      new Notice('载入示例数据失败，请检查数据文件是否可写');
    }
  }

  private getFiltered(): Product[] {
    return filterProducts(this.plugin.repository.data.products, this.filter, this.query);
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
    this.grid.empty();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (products.length === 0) {
      const empty = this.grid.createEl('div', { cls: 'pl-empty' });
      empty.createEl('div', { cls: 'pl-empty-icon', text: '▧' });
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
      return;
    }
    products.forEach((p) => this.renderCard(p));
  }

  private renderPrice(parent: HTMLElement, product: Product): void {
    const skus = product.skus || [];
    if (!skus.length) return; // 零 SKU 不显示价格块
    const prices: number[] = [];
    const profits: number[] = [];
    skus.forEach((s) => {
      s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) prices.push(c.AD);
        profits.push(c.AF);
      });
    });

    const box = parent.createEl('div', { cls: 'pl-price pl-price-sku-list' });
    const head = box.createEl('div', { cls: 'pl-price-head' });
    const main = head.createEl('div', { cls: 'pl-price-main' });
    if (prices.length) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      main.createEl('span', {
        cls: 'pl-price-value',
        text: prices.length > 1 ? '¥' + fmt(min) + ' 起' : '¥' + fmt(min),
      });
      if (max > min) main.createEl('span', { cls: 'pl-price-range', text: '— ¥' + fmt(max) });
    } else {
      main.createEl('span', { cls: 'pl-price-empty', text: '暂无售价' });
    }

    const sub = head.createEl('div', { cls: 'pl-price-sub' });
    if (profits.length) {
      const avg = profits.reduce((a, b) => a + b, 0) / profits.length;
      sub.createEl('span', {
        cls: 'pl-profit ' + (avg >= 0 ? 'pl-profit-pos' : 'pl-profit-neg'),
        text: '利润 ' + (avg >= 0 ? '+' : '') + fmt(avg),
      });
    }
    sub.createEl('span', { cls: 'pl-price-count', text: skus.length + ' SKU' });

    const list = box.createEl('div', { cls: 'pl-sku-prices' });
    skus.forEach((s, si) => {
      const skuPrices: number[] = [];
      s.rows.forEach((r) => {
        const c = calcRow(r, s);
        if (c.AD > 0) skuPrices.push(c.AD);
      });
      const row = list.createEl('div', { cls: 'pl-sku-price-row' });
      const label = row.createEl('span', { cls: 'pl-sku-price-label' });
      const parts: string[] = [];
      if (s.spec) parts.push(s.spec);
      if (s.code) parts.push(s.code);
      label.createEl('span', {
        cls: 'pl-sku-price-name',
        text: parts.length ? parts.join(' · ') : 'SKU ' + (si + 1),
      });
      let priceText = '暂无售价';
      if (skuPrices.length) {
        const mn = Math.min(...skuPrices);
        const mx = Math.max(...skuPrices);
        priceText = mn === mx ? '¥' + fmt(mn) : '¥' + fmt(mn) + ' 起';
      }
      row.createEl('span', { cls: 'pl-sku-price-val', text: priceText });
    });
  }

  private renderCard(product: Product): void {
    if (!this.grid) return;
    const card = this.grid.createEl('div', { cls: 'pl-card', attr: { 'data-id': product.id } });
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
      media.createEl('div', { cls: 'pl-card-ph', text: '暂无图片' });
    }

    const skuCount = product.skus.length;
    const rowCount = product.skus.reduce((n, s) => n + s.rows.length, 0);
    if (skuCount) media.createEl('span', { cls: 'pl-badge', text: `${skuCount} SKU` });
    if (rowCount) media.createEl('span', { cls: 'pl-badge pl-badge-rows', text: `${rowCount} 档` });
    if (product.video) media.createEl('span', { cls: 'pl-badge pl-badge-video', text: '▶ 视频' });

    const body = card.createEl('div', { cls: 'pl-card-body' });
    body.createEl('button', { cls: 'pl-card-name', text: product.name || '未命名产品' });

    const meta = body.createEl('div', { cls: 'pl-card-meta' });
    [product.status, product.priority, product.category, product.brand, product.form, product.audience]
      .filter(Boolean)
      .forEach((v, i) => {
        meta.createEl('span', {
          cls: 'pl-meta-chip' + (i === 0 ? ' is-status' : ''),
          text: v,
        });
      });

    this.renderPrice(body, product);

    const tools = body.createEl('div', { cls: 'pl-card-tools' });
    const edit = tools.createEl('button', { cls: 'pl-tools-btn', text: '编辑' });
    edit.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openEditor(product);
    });
    const del = tools.createEl('button', { cls: 'pl-tools-btn pl-tools-del', text: '删除' });
    del.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.deleteProduct(product);
    });

    card.addEventListener('click', () => this.openDetail(product));
    card.addEventListener('contextmenu', (e) => {
      const menu = new Menu();
      menu.addItem((item) =>
        item.setTitle('查看详情').setIcon('info').onClick(() => this.openDetail(product))
      );
      menu.addItem((item) =>
        item.setTitle('编辑产品').setIcon('pencil').onClick(() => this.openEditor(product))
      );
      menu.addItem((item) =>
        item.setTitle('删除产品').setIcon('trash').onClick(() => void this.deleteProduct(product))
      );
      menu.showAtMouseEvent(e);
    });
  }

  private openDetail(product: Product): void {
    new ProductDetailModal(this.app, product, (p) => this.openEditor(p)).open();
  }

  openEditor(product: Product | null): void {
    const modal = new ProductEditorModal(this.app, product, {
      onSave: async (saved) => {
        const ok = await this.plugin.repository.updateProduct(saved);
        if (ok) this.renderStage();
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
      this.renderStage();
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

  private exportCsv(): void {
    const csv = buildExportCsv(this.getFiltered());
    this.download(csv, `产品库-${this.stamp()}.csv`, 'text/csv;charset=utf-8');
    new Notice('已导出为表格 (CSV)');
  }

  private exportJson(): void {
    const json = JSON.stringify({ products: this.plugin.repository.data.products }, null, 2);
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
            const normalize = checked.version === 0 ? normalizeLegacyProduct : normalizeCurrentProduct;
            const incoming = checked.products.map((raw) => {
              const p = normalize(raw);
              if (!p.id || String(p.id).startsWith('sample-')) p.id = uid();
              return p;
            });
            const ok = await this.plugin.repository.importProducts(incoming);
            if (!ok) {
              new Notice('导入失败：数据文件写入失败');
              return;
            }
            this.renderStage();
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
    tmallPrice: number,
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
      r.redLine = tmallPrice * 1.2 * q;
      r.tmallPrice = tmallPrice * q;
      r.coupon = 9;
      r.discount = 0.8;
      return r;
    });
    p.skus = [s];
    return p;
  };
  return [
    mk('1', '便携咖啡机 Pro', '一键萃取，随行随饮。', 'CF001', '标准装', 138, 99),
    mk('2', '降噪蓝牙耳机 X2', '主动降噪 42dB，续航 36 小时。', 'EA002', '基础版', 268, 180),
  ];
}
