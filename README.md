# 产品库 Product Library（Obsidian 插件）

v1.3.0 · 基于 TypeScript 源码、esbuild 构建与 Vitest 测试。

## 安装

发布包只需三个文件：`main.js`、`manifest.json`、`styles.css`。将这三个文件放入
`<你的仓库>/.obsidian/plugins/product-library/` 后，在 Obsidian「第三方插件」中启用即可。
`data.json` 是用户数据，不随安装包覆盖。

## 功能

- 产品 → SKU（按編碼区分）→ 件数档（多档价格）三层结构；产品允许零个 SKU。
- 产品属性全部手动填写；在售/下架为产品级状态。
- 六面图每面可上传多张图片（本地上传或从仓库选择），首页手动切换查看，不自动轮播。
- 卡片 / 网格 / 列表三种视图；卡片逐 SKU 显示价格；搜索与筛选（忽略首尾空白和英文大小写）。
- 价格公式严格对应表格：红线均价、单品宝标价、成本、天猫均价、利润、利润含提成推广费、推广成本、折后价、折让额、最终差额；保留历史公式特例。
- 导出 38 列 CSV（零 SKU 产品输出一行产品级数据）、JSON 导出/导入。
- 数据使用 `schemaVersion` 管理升级：升级前自动备份（保留最近 5 份），备份失败停止迁移，写入失败回滚原文，未知高版本/损坏文件拒绝覆盖。

## 开发

```bash
npm install
npm run typecheck   # TypeScript 严格检查
npm run test        # Vitest 自动化测试
npm run build       # 构建到 dist/（仅 main.js、manifest.json、styles.css）
npm run verify      # 依次执行以上全部
```

仓库根目录的 `main.js`、`manifest.json`、`styles.css` 为可安装发布文件；`dist/` 为构建输出目录。

## 目录

```
src/
  main.ts                 插件入口
  types.ts                公共类型与常量
  domain/product.ts       产品/SKU/件数档归一化、旧格式兼容
  domain/pricing.ts       价格公式引擎
  domain/filter.ts        搜索、筛选、选项去重
  export/csv.ts           38 列 CSV 导出
  storage/migration.ts    版本化迁移与备份
  storage/repository.ts   串行写入仓储
  storage/attachments.ts  编辑会话附件生命周期
  ui/                     界面（library / editor / detail / media）
tests/                    单元与集成测试（含真实数据升级演练）
```
