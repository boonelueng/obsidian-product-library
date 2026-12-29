import { ProductSettings } from './ui/settings';
import { Notice, Plugin, TFile, type DataAdapter, type WorkspaceLeaf } from 'obsidian';
import { IMAGE_EXT, VIDEO_EXT, VIEW_TYPE } from './types';
import { emptyProduct } from './domain/product';
import { Repository } from './storage/repository';
import {
  createDefaultData,
  loadAndMigrate,
  type MigrationIO,
} from './storage/migration';
import { ProductLibraryView } from './ui/library';

function createAdapterIO(adapter: DataAdapter): MigrationIO {
  return {
    exists: (path) => adapter.exists(path),
    read: (path) => adapter.read(path),
    write: (path, data) => adapter.write(path, data),
    remove: (path) => adapter.remove(path),
    mkdir: async (path) => {
      await adapter.mkdir(path);
    },
    listFiles: async (dir) => {
      if (!(await adapter.exists(dir))) return [];
      const listed = await adapter.list(dir);
      return listed.files.map((f) => f.split('/').pop() || f);
    },
  };
}

export default class ProductLibraryPlugin extends Plugin {
  repository!: Repository;
  loadError = '';

  openLibrarySettings(): void {
    // Obsidian 未在公开类型中声明设置导航接口。
    const { setting } = this.app as typeof this.app & {
      setting?: { open(): void; openTabById(id: string): void };
    };
    try {
      if (setting?.open && setting.openTabById) {
        setting.open();
        setting.openTabById(this.manifest.id);
        return;
      }
    } catch {
      // 旧版宿主可能没有对应插件标签页。
    }
    new Notice('请在 Obsidian 设置 → 第三方插件中打开产品库设置');
  }

  async onload(): Promise<void> {
    const adapter = this.app.vault.adapter;
    const manifestDir = (this.manifest as unknown as { dir?: string }).dir;
    const pluginDir = manifestDir || `${this.app.vault.configDir}/plugins/${this.manifest.id}`;
    const dataPath = `${pluginDir}/data.json`;
    const backupsDir = `${pluginDir}/backups`;

    let result;
    try {
      result = await loadAndMigrate(createAdapterIO(adapter), dataPath, backupsDir);
    } catch (e) {
      result = {
        status: 'error' as const,
        error: e instanceof Error ? e.message : String(e),
      };
    }

    if (result.status === 'error' || !result.data) {
      this.loadError = result.error || '未知错误';
      this.repository = new Repository(createDefaultData(), async () => {
        throw new Error(this.loadError);
      });
      new Notice('产品库加载失败：' + this.loadError, 0);
    } else {
      this.repository = new Repository(result.data, data => this.saveData(data), async (previous, category) => {
        if (category && !(await adapter.exists(backupsDir))) await adapter.mkdir(backupsDir);
        const path = category ? backupsDir + '/before-' + category + '-change.json' : pluginDir + '/before-batch.json';
        const raw = JSON.stringify(previous);
        await adapter.write(path, raw);
        if (await adapter.read(path) !== raw) throw new Error('操作前备份校验失败，未保存修改');
      });
      this.addSettingTab(new ProductSettings(this));
      if (result.status === 'migrated') {
        new Notice(
          '已升级产品库并备份原文件。价格、成本和利润请手动填写。'
        );
      }
    }

    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new ProductLibraryView(leaf, this));
    this.addRibbonIcon('library-big', '打开产品库', () => void this.activateView());
    this.addCommand({
      id: 'open-product-library',
      name: '打开产品库',
      callback: () => void this.activateView(),
    });
    this.addCommand({
      id: 'add-product',
      name: '新增产品',
      callback: () => {
        void this.activateView().then(() => {
          const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
          const view = leaves[0]?.view as ProductLibraryView | undefined;
          if (view && view.openEditor) view.openEditor(null);
        });
      },
    });
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (!(file instanceof TFile)) return;
        const ext = file.extension.toLowerCase();
        if (!IMAGE_EXT.includes(ext) && !VIDEO_EXT.includes(ext)) return;
        menu.addItem((item) =>
          item
            .setTitle('添加到产品库')
            .setIcon('library-big')
            .onClick(() => {
              const product = emptyProduct();
              if (IMAGE_EXT.includes(ext)) product.images.front.push(file.path);
              else product.video = file.path;
              const open = (view: ProductLibraryView | undefined): void => {
                if (view && view.openEditor) view.openEditor(product);
              };
              const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
              if (leaves.length) {
                open(leaves[0]?.view as ProductLibraryView | undefined);
              } else {
                void this.activateView().then(() => {
                  const ls = this.app.workspace.getLeavesOfType(VIEW_TYPE);
                  open(ls[0]?.view as ProductLibraryView | undefined);
                });
              }
            })
        );
      })
    );
  }

  async activateView(): Promise<WorkspaceLeaf | null> {
    const workspace = this.app.workspace;
    let leaf: WorkspaceLeaf | null = null;
    workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => {
      if (!leaf) leaf = l;
    });
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) || workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await workspace.revealLeaf(leaf);
    return leaf;
  }

  onunload(): void {
    /* views are cleaned up by Obsidian */
  }
}
