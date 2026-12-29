import { input, flex, check, select } from './controls';
import { chooser } from './price-panel';
import { mode, quantities, type Override } from '../domain/card-prices';
import { renderCard } from './card';
import {
  clone,
  type SavedView,
  allFields,
  setup,
  selected,
  ordered,
  templateFor,
  type Setup,
} from '../domain/config';
import { activeFields } from '../domain/fields';
import { checkProductData, normalizeStoredProduct } from '../storage/migration';
import { Modal, setIcon, ItemView, Menu, Notice, type WorkspaceLeaf } from 'obsidian';
import { VIEW_TYPE, VIEW_MODES } from '../types';
import type { FilterState, Product, ViewMode } from '../types';
import { currentFilters, type FilterGroup, emptyFilter, filterProducts, isFilterActive } from '../domain/filter';
import { FilterPanel } from './filter-panel';
import { review } from '../domain/review';
import { renderTable } from './table';
import { button } from './controls';
import { collectProductMediaPaths, emptyProduct, emptySku, emptyRow, uid } from '../domain/product';
import { exportPanel, backup } from './export-panel';
import type { Repository } from '../storage/repository';
import { ProductDetailModal } from './detail';
import { ProductEditorModal } from './editor';

export interface PluginHost {
  repository: Repository;
  loadData(): Promise<unknown>;
  openLibrarySettings(): void;
  loadError?: string;
}

export class ProductLibraryView extends ItemView {
  private plugin: PluginHost;
  private viewMode: ViewMode;
  private settings!: Setup;
  private fields = activeFields();
  private groups: FilterGroup[] = [];
  private panel?: FilterPanel;
  private unsubscribe?: () => void;
  private matched = 0;
  private searchFrame = 0;
  private overrides: Override = {};
  private local = new Map<string, Override>();
  private observer?: IntersectionObserver;
  private priceModes?: HTMLElement;
  private pricesButton?: HTMLButtonElement;
  private priceUpdates = new WeakMap<Element, () => void>();
  private defer = (target: HTMLElement, paint: () => void) => {
    this.priceUpdates.set(target, paint);
    if (this.plugin.repository.data.products.length < 80 || typeof IntersectionObserver === 'undefined') {
      paint();
      return;
    }
    this.observer ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            this.observer?.unobserve(e.target);
            e.target.classList.remove('pl-pending');
            this.priceUpdates.get(e.target)?.();
          }
      },
      { rootMargin: '500px' },
    );
    target.classList.add('pl-pending');
    this.observer.observe(target);
  };
  private clearCards() {
    this.observer?.disconnect();
    this.cards.clear();
  }
  private cards = new Map<Product, HTMLElement>();
  private table?: ReturnType<typeof renderTable>;
  private tablePosition?: { page: number; top: number; left: number; filter: string };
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
    this.clearCards();
    this.disposeTable();
    this.grid = null;
    if (this.searchFrame) cancelAnimationFrame(this.searchFrame);
    this.searchFrame = 0;
    this.contentEl.empty();
  }

  private disposeTable() {
    this.table?.dispose();
    this.table = undefined;
  }

  private refreshFromRepository(): void {
    const previous = this.settings;
    this.settings = setup(this.plugin.repository.data);
    this.fields = activeFields(this.plugin.repository.data.fields);
    const state = currentFilters(
      this.plugin.repository.data.products,
      ordered(this.fields, this.settings.config.layouts.filter),
      this.filter,
    );
    if (state.filter.conditions)
      state.filter.conditions = state.filter.conditions.filter((c) =>
        this.available().some((f) => f.key === c.key),
      );
    if (!this.activeView) this.filter = state.filter;
    this.groups = state.groups;
    const products = this.plugin.repository.data.products;
    const live = new Set(products.map((p) => p.id));
    for (const id of this.picked) if (!live.has(id)) this.picked.delete(id);
    for (const id of this.local.keys()) if (!live.has(id)) this.local.delete(id);
    const changed = JSON.stringify(previous) !== JSON.stringify(this.settings);
    if (this.activeView && !this.settings.config.savedViews?.some((v) => v.id === this.activeView)) {
      this.activeView = '';
      this.filter = emptyFilter();
      this.search.value = this.query = '';
      this.tableSort = undefined;
    }
    if (changed && this.viewsBar) this.drawViews();
    if (changed) {
      if (!this.activeView) this.overrides = {};
      this.local.clear();
    }
    if (changed || this.viewMode === 'table') this.clearCards();
    else {
      const old = new Map([...this.cards.keys()].map((p) => [p.id, p]));
      const retained = new Map<Product, HTMLElement>();
      for (const p of products) {
        const before = old.get(p.id);
        if (before && (before === p || JSON.stringify(before) === JSON.stringify(p))) {
          const node = this.cards.get(before)!;
          retained.set(p, node);
          this.cards.delete(before);
        }
      }
      for (const node of this.cards.values()) {
        const target = node.querySelector('.pl-rates');
        if (target) this.observer?.unobserve(target);
        node.remove();
      }
      this.cards = retained;
    }
    if (this.grid) {
      const prev = changed ? this.grid.querySelector<HTMLElement>('.pl-sheet-scroll') : null;
      if (changed) {
        this.disposeTable();
        this.grid.empty();
      }
      this.renderStage();
      if (prev)
        this.grid.querySelector<HTMLElement>('.pl-sheet-scroll')?.scrollTo(prev.scrollLeft, prev.scrollTop);
      this.panel?.refresh(this.groups, this.filter, this.matched);
    }
  }

  private syncPriceModes() {
    if (!this.priceModes) return;
    this.priceModes.hidden = this.viewMode === 'table';
    const current = mode(this.overrides.price ?? this.settings.config.layouts[this.viewMode]?.price);
    this.priceModes.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.mode === current;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  private buildToolbar(): void {
    const bar = this.contentEl.createEl('div', { cls: 'pl-toolbar' });
    const title = bar.createEl('div', { cls: 'pl-toolbar-title' });
    setIcon(title.createEl('span', { cls: 'pl-toolbar-icon' }), 'library-big');
    title.createEl('span', { text: '产品库' });
    this.countEl = title.createEl('span', { cls: 'pl-count', attr: { 'aria-live': 'polite' } });

    this.viewsBar = bar.createEl('div', { cls: 'pl-saved-views', attr: { 'aria-label': '已保存视图' } });
    this.drawViews();
    const actions = bar.createEl('div', { cls: 'pl-toolbar-actions' });
    const box = actions.createEl('div', { cls: 'pl-search-box' });
    setIcon(box.createEl('span'), 'search');
    const search = box.createEl('input', {
      type: 'search',
      cls: 'pl-search',
      attr: { 'aria-label': '搜索产品', placeholder: '搜索产品、品牌或编码' },
    });
    this.search = search;
    search.value = this.query;
    const searchNow = () => {
      const query = search.value.trim();
      if (query === this.query) return;
      this.query = query;
      if (!this.searchFrame)
        this.searchFrame = requestAnimationFrame(() => {
          this.searchFrame = 0;
          this.renderStage();
        });
    };
    search.oninput = (e) => {
      if (!(e as InputEvent).isComposing) searchNow();
    };
    search.addEventListener('compositionend', searchNow);
    search.onkeydown = (e) => {
      if (e.key !== 'Escape' || e.isComposing || !search.value) return;
      e.preventDefault();
      e.stopPropagation();
      search.value = '';
      searchNow();
    };

    const reload = title.createEl('button', {
      cls: 'pl-btn pl-refresh',
      attr: { title: '从磁盘刷新产品库', 'aria-label': '刷新产品库' },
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
        else
          new Notice(
            '未刷新，保留当前数据。' + (repo.lastError instanceof Error ? repo.lastError.message : '请检查文件'),
          );
      } finally {
        reload.disabled = false;
        reload.removeAttribute('aria-busy');
      }
    };
    const settings = title.createEl('button', {
      cls: 'pl-btn pl-open-settings',
      attr: { title: '产品库设置', 'aria-label': '产品库设置', 'aria-haspopup': 'dialog' },
    });
    setIcon(settings.createEl('span'), 'settings');
    settings.createEl('span', { text: '设置' });
    settings.disabled = !!this.plugin.loadError;
    settings.onclick = async () => {
      if (this.table?.editing() && !(await this.table.ready())) return;
      this.plugin.openLibrarySettings();
    };
    const addBtn = title.createEl('button', { cls: 'pl-btn pl-btn-primary' });
    setIcon(addBtn.createEl('span'), 'plus');
    addBtn.createEl('span', { text: '新增产品' });
    addBtn.onclick = () => this.openEditor(null);
    this.filterBtn = actions.createEl('button', {
      cls: 'pl-btn',
      attr: { 'aria-haspopup': 'dialog', 'aria-label': '筛选产品' },
    });
    setIcon(this.filterBtn.createEl('span'), 'sliders-horizontal');
    this.filterBtn.createEl('span', { text: '筛选' });
    this.filterBtn.onclick = () => this.openFilters();
    const prices = (this.pricesButton = actions.createEl('button', {
      cls: 'pl-btn pl-window-prices',
      attr: { title: '当前窗口价格', 'aria-label': '当前窗口价格' },
    }));
    setIcon(prices.createEl('span'), 'tags');
    prices.createEl('span', { text: '价格' });
    const refreshPrices = () => {
      this.syncPriceModes();
      for (const node of this.cards.values()) {
        const target = node.querySelector<HTMLElement>('.pl-rates');
        if (!target || target.classList.contains('pl-pending')) continue;
        const paint = this.priceUpdates.get(target);
        if (!paint) continue;
        if (target.hidden) target.hidden = false;
        this.defer(target, paint);
      }
    };
    const switcher = (this.priceModes = actions.createEl('div', {
      cls: 'pl-price-modes pl-segments',
      attr: { role: 'group', 'aria-label': '价格展示模式' },
    }));
    for (const [key, label, title] of [
      ['matrix', 'A', 'A 模式 · 价格矩阵'],
      ['segment', 'B', 'B 模式 · 分段切换'],
    ]) {
      const button = switcher.createEl('button', {
        text: label,
        attr: { title, 'aria-label': title, 'data-mode': key },
      });
      button.onclick = () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        this.overrides.price = key;
        refreshPrices();
      };
    }
    prices.onclick = () =>
      chooser(
        this.app,
        this.settings.skuFields,
        this.settings.config.layouts[this.viewMode] ?? {},
        this.overrides,
        quantities(this.plugin.repository.data.products.flatMap((p) => p.skus)),
        (next) => {
          for (const key of Object.keys(this.overrides)) Reflect.deleteProperty(this.overrides, key);
          Object.assign(this.overrides, next);
          for (const local of this.local.values()) {
            delete local.qty;
            delete local.secondary;
            delete local.source;
            delete local.price;
          }
          refreshPrices();
        },
      );
    const modes = actions.createEl('div', {
      cls: 'pl-mode-group pl-segments',
      attr: { role: 'group', 'aria-label': '展示方式' },
    });
    const modeDefs: Array<{ key: ViewMode; label: string; icon: string }> = [
      { key: 'masonry', label: '卡片', icon: 'panels-top-left' },
      { key: 'grid', label: '网格', icon: 'layout-grid' },
      { key: 'list', label: '列表', icon: 'list' },
      { key: 'table', label: '表格', icon: 'table-2' },
    ];
    modeDefs.forEach((m) => {
      const b = modes.createEl('button', {
        cls: 'pl-mode-btn' + (this.viewMode === m.key ? ' is-active' : ''),
        attr: {
          title: m.label + '模式',
          'aria-label': m.label + '模式',
          'aria-pressed': String(this.viewMode === m.key),
        },
      });
      setIcon(b.createEl('span', { cls: 'pl-mode-icon' }), m.icon);
      b.createEl('span', { cls: 'pl-mode-label', text: m.label });
      b.addEventListener('click', async () => {
        if (this.viewMode === m.key) return;
        if (this.table?.editing() && !(await this.table.ready())) return;
        if (this.table)
          this.tablePosition = { ...this.table.position(), filter: JSON.stringify([this.query, this.filter]) };
        const rebuild = this.viewMode === 'table' || m.key === 'table';
        this.viewMode = m.key;
        void this.plugin.repository.setViewMode(m.key);
        modes.querySelectorAll('.pl-mode-btn').forEach((el) => {
          el.removeClass('is-active');
          el.setAttribute('aria-pressed', 'false');
        });
        b.addClass('is-active');
        b.setAttribute('aria-pressed', 'true');
        const customCards = ['grid', 'list', 'masonry'].some((v) => v in this.settings.config.layouts);
        if (rebuild || customCards) {
          if (customCards) this.clearCards();
          prices.hidden = m.key === 'table';
          this.disposeTable();
          this.grid?.empty();
          this.renderStage();
        } else {
          this.grid?.setAttribute('data-mode', m.key);
          this.syncPriceModes();
        }
      });
    });

    const multi = button(
      actions,
      '多选',
      () => {
        this.selecting = !this.selecting;
        multi.setAttribute('aria-pressed', String(this.selecting));
        multi.setText(this.selecting ? '退出多选' : '多选');
        if (!this.selecting) this.picked.clear();
        this.renderStage();
      },
      'pl-btn',
    );
    const exportBtn = actions.createEl('button', {
      cls: 'pl-btn pl-export',
      attr: { title: '导出 CSV', 'aria-label': '导出 CSV' },
    });
    setIcon(exportBtn.createEl('span'), 'download');
    exportBtn.createEl('span', { text: '导出' });
    exportBtn.onclick = () => this.exportCsv();

    const more = actions.createEl('button', {
      cls: 'pl-btn pl-more',
      attr: { title: '更多', 'aria-label': '更多' },
    });
    setIcon(more, 'more-horizontal');
    more.addEventListener('click', (e) => this.showMoreMenu(e));
    this.pickBar = bar.createEl('div', { cls: 'pl-flex pl-x-pick' });
    this.pickCount = this.pickBar.createEl('span');
    for (const op of ['全选当前结果', '反选', '清空'])
      button(this.pickBar, op, () => {
        if (op === '清空') this.picked.clear();
        else for (const p of this.getFiltered()) this.pick(p.id, op === '全选当前结果' || !this.picked.has(p.id));
        this.renderStage();
      });
    button(
      this.pickBar,
      '导出所选',
      () => (this.picked.size ? this.exportCsv() : new Notice('请先选择产品')),
      'mod-cta',
    );
    this.chips = bar.createEl('div', { cls: 'pl-filters' });
  }

  private viewsBar!: HTMLElement;
  private activeView = '';
  private tableSort?: SavedView['sort'];
  private drawViews() {
    const bar = this.viewsBar;
    bar.empty();
    const add = (name: string, v?: SavedView) => {
      const b = button(bar, name, () => this.applyView(v));
      b.setAttribute('aria-pressed', String(this.activeView === (v?.id ?? '')));
    };
    add('全部产品');
    for (const v of this.settings.config.savedViews ?? []) add(v.name, v);
    button(bar, '＋ 保存视图', () => this.manageView());
    if (this.activeView)
      button(bar, '管理', () =>
        this.manageView(this.settings.config.savedViews?.find((v) => v.id === this.activeView)),
      );
  }
  private async applyView(v?: SavedView) {
    if (this.table?.editing() && !(await this.table.ready())) return;
    this.tablePosition = undefined;
    this.activeView = v?.id ?? '';
    this.tableSort = v?.sort;
    this.query = this.search.value = v?.query ?? '';
    this.filter = v ? clone(v.filter) : emptyFilter();
    this.overrides = clone(v?.prices ?? {});
    this.local.clear();
    this.clearCards();
    this.disposeTable();
    this.grid?.empty();
    if (v && this.viewMode !== v.mode)
      this.contentEl.querySelectorAll<HTMLButtonElement>('.pl-mode-btn')[VIEW_MODES.indexOf(v.mode)]?.click();
    this.drawViews();
    this.renderStage();
    if (v)
      this.viewsBar
        .querySelector<HTMLElement>('[aria-pressed=true]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  private manageView(view?: SavedView) {
    const modal = new Modal(this.app),
      el = modal.contentEl;
    modal.titleEl.setText(view ? '管理视图' : '保存当前视图');
    const draft = clone(this.settings),
      expected = JSON.stringify(this.settings);
    const list = (draft.config.savedViews ??= []);
    const name = input(el, '名称', view?.name ?? '', () => {});
    el.createEl('p', { text: '保存搜索、筛选、视图模式和窗口价格设置。产品随资料更新，单卡临时调整不会保存。' });
    const layout = draft.config.layouts[this.viewMode];
    const snapshot: SavedView = {
      id: view?.id ?? uid(),
      name: '',
      query: this.query,
      filter: clone(this.filter),
      mode: this.viewMode,
      prices: {
        price: mode(layout?.price),
        source: layout?.source ?? 'tmallPrice',
        secondary: layout?.appearance?.secondary ?? [],
        ...clone(this.overrides),
      },
    };
    if (this.viewMode === 'table') snapshot.sort = this.tableSort;
    else {
      snapshot.density = view?.density ?? layout?.density ?? 'normal';
      snapshot.image = view?.image ?? layout?.image ?? true;
      select(
        el,
        '卡片密度',
        { normal: '标准', tight: '紧凑', loose: '宽松' },
        snapshot.density,
        (v) => (snapshot.density = v),
      );
      check(el, '显示图片', snapshot.image, (v) => (snapshot.image = v));
    }
    const save = async (action: 'save' | 'rename' | 'delete') => {
      const next = action === 'rename' && view ? clone(view) : snapshot;
      next.name = name.value.trim();
      if (
        action !== 'delete' &&
        (!next.name || next.name === '全部产品' || list.some((x) => x.id !== next.id && x.name === next.name))
      )
        return void new Notice('请填写不重复的视图名称');
      if (action === 'delete' && !confirm('删除视图「' + view!.name + '」？产品资料会保留。')) return;
      draft.config.savedViews =
        action === 'delete'
          ? list.filter((x) => x.id !== next.id)
          : view
            ? list.map((v) => (v.id === next.id ? next : v))
            : [...list, next];
      el.inert = true;
      const repo = this.plugin.repository;
      if (!(await repo.saveSetup(draft, expected))) {
        el.inert = false;
        new Notice(String(repo.lastError));
        return;
      }
      modal.close();
      this.applyView(action === 'delete' ? undefined : next);
    };
    const bar = flex(el);
    if (view) {
      button(bar, '删除视图', () => void save('delete'));
      button(bar, '仅改名', () => void save('rename'));
    }
    button(bar, '取消', () => modal.close());
    button(bar, view ? '用当前条件更新' : '保存视图', () => void save('save'), 'mod-cta');
    modal.open();
    name.focus();
  }
  private updateFilterIndicator(): void {
    this.chips.empty();
    const saved = this.settings.config.savedViews?.find((v) => v.id === this.activeView);
    if (saved) {
      const hidden = [this.overrides.source, ...(this.overrides.secondary ?? []), this.tableSort?.key].filter(
        (k) =>
          this.settings.skuFields.some((f) => f.key === k && f.removed) ||
          this.settings.fields.some((f) => f.key === k && f.removed),
      );
      if (hidden.length) this.chips.createEl('span', { text: '视图字段已停用 · ' + hidden.join('、') });
    }
    const blocked = this.unavailableFilters();
    if (blocked.length)
      this.chips.createEl('span', { text: '筛选字段不可用，已暂停匹配 · ' + blocked.join('、') });
    for (const { key, label } of this.groups) {
      const value = this.filter[key];
      if (!value) continue;
      const chip = this.chips.createEl('button', {
        cls: 'pl-filter-chip',
        text: label + ' · ' + value + ' ×',
        attr: { 'aria-label': '移除' + label + '筛选 ' + value },
      });
      chip.addEventListener('click', () => {
        this.filter[key] = '';
        this.renderStage();
        this.filterBtn?.focus();
      });
    }
    this.filter.conditions?.forEach((c, i) => {
      const f = this.available().find((f) => f.key === c.key);
      this.chips.createEl('button', {
        cls: 'pl-filter-chip',
        text: [f?.label, c.op, c.value, c.end, '×'].filter(Boolean).join(' '),
      }).onclick = () => {
        this.filter.conditions!.splice(i, 1);
        this.renderStage();
      };
    });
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

  private available() {
    return ordered(allFields(this.settings), this.settings.config.layouts.filter);
  }
  private openFilters(): void {
    this.panel = new FilterPanel(
      this.app,
      this.groups,
      this.filter,
      this.matched,
      (filter) => {
        this.filter = filter;
        this.renderStage();
        return this.matched;
      },
      () => {
        this.panel = undefined;
        this.filterBtn?.focus();
      },
      () => this.available(),
    );
    this.panel.open();
  }

  private selecting = false;
  private picked = new Set<string>();
  private pickBar!: HTMLElement;
  private pickCount!: HTMLElement;
  private tableOrder: string[] = [];
  private pick(id: string, on: boolean) {
    if (on) this.picked.add(id);
    else this.picked.delete(id);
    this.pickCount.setText('已选 ' + this.picked.size + ' 件产品');
  }
  private exportCsv(product?: Product) {
    exportPanel(
      this.app,
      this.plugin.repository,
      () => this.getFiltered(),
      this.picked,
      this.viewMode === 'table' ? this.tableOrder : [],
      product?.id,
    );
  }
  private reviewData() {
    const repo = this.plugin.repository;
    const modal = new Modal(this.app);
    modal.titleEl.setText('全库规则核对');
    const draw = () => {
      const root = modal.contentEl;
      root.empty();
      const issues = review(repo.data.products, setup(repo.data));
      root.createEl('p', {
        text: issues.length
          ? new Set(issues.map((x) => x.product.id)).size + ' 件产品 · ' + issues.length + ' 项待核对'
          : '未发现违反当前模板规则的资料。',
      });
      root.createEl('small', { text: '检查已设置的必填、数值范围与重复提醒。重复值允许保留。' });
      let end = 0;
      const more = button(root, '显示更多', () => append());
      const append = () => {
        const page = issues.slice(end, end + 50);
        for (const x of page) {
          const item = button(
            root,
            [x.product.name, x.label, x.reason].join(' · '),
            () => {
              modal.close();
              const editor = this.openEditor(x.product);
              editor?.focusIssue(x.key, x.skuId, x.index);
            },
            'pl-review-item',
          );
          more.before(item);
        }
        end += page.length;
        more.hidden = end >= issues.length;
      };
      append();
    };
    const unsubscribe = repo.subscribe(draw);
    modal.onClose = unsubscribe;
    modal.open();
    draw();
  }

  private showMoreMenu(evt: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) =>
      item
        .setTitle('全库规则核对')
        .setIcon('list-checks')
        .onClick(() => this.reviewData()),
    );
    menu.addItem((item) =>
      item
        .setTitle('完整 JSON 备份')
        .setIcon('download')
        .onClick(() => backup(this.app, this.plugin.repository)),
    );
    menu.addItem((item) =>
      item
        .setTitle('导入 JSON')
        .setIcon('import')
        .onClick(() => this.importData()),
    );
    menu.addItem((item) =>
      item
        .setTitle('载入示例数据')
        .setIcon('sparkles')
        .onClick(() => {
          void this.loadSamples();
        }),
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

  private unavailableFilters() {
    if (!this.activeView) return [];
    const keys = new Set(this.available().map((f) => f.key));
    return [
      ...new Set([
        ...Object.entries(this.filter)
          .filter(
            ([k, v]) => v && typeof v === 'string' && k !== 'skuQuery' && !this.groups.some((g) => g.key === k),
          )
          .map(([k]) => k),
        ...(this.filter.conditions ?? []).filter((c) => !keys.has(c.key)).map((c) => c.key),
      ]),
    ];
  }
  private getFiltered(): Product[] {
    if (this.unavailableFilters().length) return [];
    return filterProducts(
      this.plugin.repository.data.products,
      this.filter,
      this.query,
      this.fields,
      this.plugin.repository.data.skuFields,
    );
  }

  private renderStage(): void {
    if (!this.grid) return;
    this.updateFilterIndicator();
    this.grid.setAttribute('data-mode', this.viewMode);
    const appearance = this.settings.config.layouts[this.viewMode]?.appearance;
    this.grid.style.setProperty('--pl-width', appearance?.width ? appearance.width + 'px' : '');
    this.grid.style.setProperty('--pl-gap', appearance?.gap != null ? appearance.gap + 'px' : '');
    this.syncPriceModes();
    if (this.pricesButton) this.pricesButton.hidden = this.viewMode === 'table';
    this.grid.toggleClass('pl-checking', !!this.filter.incomplete);
    this.grid.querySelector('.pl-empty')?.remove();
    const all = this.plugin.repository.data.products;
    const products = this.getFiltered();
    this.pickBar.hidden = !this.selecting;
    this.pickCount.setText('已选 ' + this.picked.size + ' 件产品');
    this.matched = products.length;
    if (this.countEl) this.countEl.setText(`${products.length} / ${all.length}`);
    if (this.viewMode === 'table') {
      if (!this.table && products.length) {
        this.tableOrder = [];
        this.table = renderTable(this.grid, all, this.app, this.plugin.repository, {
          position:
            this.tablePosition?.filter === JSON.stringify([this.query, this.filter])
              ? this.tablePosition
              : undefined,
          selection: () => (this.selecting ? this.picked : undefined),
          pick: (p, on) => this.pick(p.id, on),
          sort: this.tableSort,
          sorted: (ids, sort) => {
            this.tableOrder = ids;
            this.tableSort = sort;
          },
          detail: (p) => this.openDetail(p),
          edit: (p) => this.openEditor(p),
        });
        this.tablePosition = undefined;
      }
      this.table?.(products);
    } else {
      const active = this.settings.config.savedViews?.find((x) => x.id === this.activeView);
      const visible = new Set(products);
      let index = 0;
      for (const product of all) {
        let card = this.cards.get(product);
        if (!card) {
          card = this.renderCard(product, active);
          this.cards.set(product, card);
        } else if (!card.parentElement) this.grid.appendChild(card);
        if (this.grid.children[index] !== card) this.grid.insertBefore(card, this.grid.children[index] ?? null);
        index++;
        const last = card.lastElementChild;
        let box = last instanceof HTMLInputElement && last.classList.contains('pl-x-check') ? last : null;
        if (this.selecting) {
          if (!box) {
            box = card.createEl('input', {
              cls: 'pl-x-check',
              type: 'checkbox',
              attr: { 'aria-label': '选择产品 ' + product.name },
            });
            box.onclick = (e) => e.stopPropagation();
            box.onchange = () => this.pick(product.id, box!.checked);
          }
          box.checked = this.picked.has(product.id);
        } else box?.remove();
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
      empty.createEl('button', {
        cls: 'pl-btn pl-btn-primary',
        text: hasFilter ? '查看全部产品' : '新增产品',
      }).onclick = () => {
        if (!hasFilter) return this.openEditor(null);
        this.query = this.search.value = '';
        this.filter = emptyFilter();
        this.renderStage();
        this.search.focus();
      };
    }
  }

  private renderCard(product: Product, active?: SavedView) {
    const local = this.local.get(product.id) ?? {};
    this.local.set(product.id, local);
    return renderCard(this.grid!, this.app, product, this.settings, this.viewMode, {
      active,
      exportCsv: (p) => this.exportCsv(p),
      overrides: this.overrides,
      local,
      repo: this.plugin.repository,
      defer: this.defer,
      filterable: new Set(this.groups.map((g) => g.key)),
      filter: (key, val) => {
        const g = this.groups.find((g) => g.key === key);
        if (!g) return;
        const norm = (v?: string) => v?.trim().toLowerCase();
        this.filter[g.key] =
          norm(this.filter[g.key]) === norm(val) ? '' : (g.options.find((o) => norm(o) === norm(val)) ?? val);
        this.renderStage();
      },
      edit: (p, id, i, key) => this.openEditor(p, id, i, key),
      detail: (p) => this.openDetail(p),
      remove: (p) => void this.deleteProduct(p),
    });
  }
  private openDetail(product: Product): void {
    const { config, fields, skuFields } = this.settings;
    const t = templateFor(config, product);
    const l = config.layouts.detail;
    new ProductDetailModal(
      this.app,
      product,
      () => {
        const latest = this.plugin.repository.data.products.find((p) => p.id === product.id);
        if (latest) this.openEditor(latest);
        else new Notice('此产品已删除');
      },
      selected(fields, t, l),
      selected(skuFields, t, l),
      config,
      t,
      () => this.exportCsv(product),
    ).open();
  }

  openEditor(product: Product | null, skuId?: string, index = 0, key = 'qty') {
    const repository = this.plugin.repository;
    const original = product ? repository.data.products.find((p) => p.id === product.id) : undefined;
    if (skuId && JSON.stringify(original) !== JSON.stringify(product)) {
      new Notice('此产品已变更或删除，请重新打开');
      return;
    }
    const modal = new ProductEditorModal(this.app, product, {
      repository,
      fields: this.fields,
      skuFields: this.plugin.repository.data.skuFields,
      isNew: !original,
      onSave: async (saved) => {
        const ok = await repository.updateProduct(saved, original, setup(repository.data));
        if (!ok && repository.lastError instanceof Error) throw repository.lastError;
        return ok;
      },
      getExternalRefs: () => {
        const refs: string[] = [];
        this.plugin.repository.data.products.forEach((p) => {
          collectProductMediaPaths(p).forEach((x) => refs.push(x));
          for (const f of [...(repository.data.fields ?? []), ...(repository.data.skuFields ?? [])]) {
            if (f.format !== 'image' && f.format !== 'images') continue;
            const records = !('scope' in f) ? [p] : f.scope === 'sku' ? p.skus : p.skus.flatMap((x) => x.rows);
            for (const record of records) {
              const paths = Reflect.get(record, f.key);
              if (typeof paths === 'string') refs.push(...paths.split('\n'));
            }
          }
        });
        return refs;
      },
    });
    modal.open();
    if (skuId)
      modal.focusTier(
        skuId,
        index,
        this.settings.skuFields.some((f) => f.key === key && f.scope === 'row') ? key : 'qty',
      );
    return modal;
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
            const ok = await this.plugin.repository.importProducts(
              incoming,
              checked.fields,
              checked.skuFields,
              checked.config,
            );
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
    supplyPrice: number,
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
