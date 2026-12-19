# 产品库 Product Library（Obsidian 插件）

v1.3.1 · TypeScript 源码 · esbuild 构建 · Vitest 自动化测试

## 安装

发布包只包含三个文件：`main.js`、`manifest.json`、`styles.css`。

1. 将这三个文件放入 `<仓库>/.obsidian/plugins/product-library/`
2. 在 Obsidian「设置 → 第三方插件」中启用「产品库 Product Library」
3. 重载 Obsidian 或重新加载插件

`data.json` 是用户数据，不随安装包发布或覆盖。

## 功能

- 产品 → SKU（按編碼区分）→ 件数档（多档价格）三层结构；产品允许零个 SKU。
- 产品属性（状态、优先级、品类、品牌、有效期、剂型、单位、人群、服用方式、症状、功效、成分、用法）全部手动填写。
- 在售/下架为产品级状态，不挂在 SKU 上。
- 六面图每个面可上传多张图片（本地上传多选 / 从仓库选择 / 粘贴路径），首页手动切换查看，不自动轮播；产品视频支持本地上传。
- 卡片 / 网格 / 列表三种视图；卡片逐 SKU 显示价格；搜索与筛选（忽略首尾空白和英文大小写）。
- 价格公式严格对应表格：红线均价、单品宝标价、成本、天猫均价、利润、利润含提成推广费、推广成本、折后价、折让额、最终差额；保留历史公式特例（AF/AG/AL）。
- 导出 38 列 CSV（零 SKU 产品输出一行产品级数据，空价格列留空不写 0）、JSON 导出/导入。

## 数据安全与版本迁移

- `data.json` 使用 `schemaVersion` 管理结构升级。
- 当前版本直接加载，不重复备份；旧版本先校验**原始结构**再转换。
- 合法的零 SKU 为 `skus: []`；缺失 `skus`、非数组、SKU/件数档结构损坏等异常数据会拒绝加载，不会静默清空或覆盖原文。
- 升级前自动备份原 `data.json` 到插件目录 `backups/`，备份回读核对一致后才写新版本；写入后回读验证，失败自动回滚原文。
- 仅保留最近 5 份由插件生成的备份（`data-v*-to-v*-*.json`），不会清理其它文件。
- 更高版本（未来版本）或损坏 JSON 会被拒绝加载并提示，原文件保持不动。

### 备份与恢复

- 备份位置：`<仓库>/.obsidian/plugins/product-library/backups/`
- 手动恢复：退出/禁用插件后，将目标备份复制回 `<仓库>/.obsidian/plugins/product-library/data.json`，再启用插件。
- 回退旧版插件时，同时恢复旧版 `main.js`、`manifest.json`、`styles.css` 与迁移前 `data.json`。

## 开发

```bash
npm install
npm run typecheck   # TypeScript 严格检查
npm run test        # Vitest 自动化测试
npm run build       # 构建发布包到 dist/（仅 main.js、manifest.json、styles.css）
npm run verify      # 类型检查 + 测试 + 构建
```

- 源码位于 `src/`：`domain/`（产品/价格/筛选）、`storage/`（迁移/仓储/附件）、`export/`（CSV）、`ui/`（界面）。
- 测试位于 `tests/`；仓库根目录不放真实用户数据，测试使用 `tests/fixtures/legacy-sample.json` 合成样本。
- 可选真实数据副本演练（不硬编码本机路径）：

```bash
PRODUCT_LIBRARY_REHEARSAL_DATA=<data.json 副本路径> npm test
```

## 目录

```
src/
  main.ts                 插件入口
  types.ts                公共类型与常量
  domain/product.ts       产品/SKU/件数档归一化、原始结构校验、旧格式兼容
  domain/pricing.ts       价格公式引擎
  domain/filter.ts        搜索、筛选、选项去重
  export/csv.ts           38 列 CSV 导出
  storage/migration.ts    版本化迁移、备份轮换与失败回滚
  storage/repository.ts   串行写入仓储
  storage/attachments.ts  编辑会话附件生命周期
  ui/                     界面（library / editor / detail / media）
tests/                    单元、界面生命周期与升级演练测试
```
