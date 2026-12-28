# My Blog

基于 Astro 的个人技术博客与项目展示站点，记录 C++、人工智能和计算机基础知识。

- [正式网站](https://break1215.github.io/myblog/)
- [GitHub 仓库](https://github.com/break1215/myblog)

## 技术栈

- Astro 7、TypeScript、原生 CSS
- Markdown 与 Astro Content Collections
- GitHub Actions、GitHub Pages

站点静态生成，支持分类浏览、文章搜索、RSS、站点地图和主题切换。

## 本地运行

需要 Node.js 22.23.4 或更高版本及 npm。项目的 Actions 使用 Node.js 24。

```powershell
npm ci
npx astro dev --background
npx astro dev status
```

访问终端输出的地址，默认是 `http://localhost:4321/myblog/`。使用 `npx astro dev stop` 停止开发服务。

## 构建与预览

```powershell
npm run build
node scripts/check-pages.mjs
npm run preview
```

构建产物位于 `dist/`。预览时访问终端输出的地址下的 `/myblog/` 路径。Canonical 和订阅地址使用正式站点域名。

## 目录结构

```text
src/
  components/       # 导航、文章卡片、列表等组件
  content/blog/     # Markdown 文章
  content.config.ts # 内容集合与元数据校验
  layouts/          # 页面布局
  lib/              # 文章排序、日期与路径工具
  pages/            # 首页、文章、搜索与静态端点
  styles/           # 全局样式与主题
  types/            # 类型与分类定义
public/             # 原样输出的静态资源
scripts/            # 构建产物检查
docs/               # 项目配置说明
.github/workflows/  # Pages 部署工作流
```

## 编写文章

在 `src/content/blog/` 下创建 Markdown 文件。建议使用小写英文和连字符命名，例如 `cpp-template-basics.md`，文件名用于生成文章 URL。

```markdown
---
title: "C++ 模板基础"
description: "介绍函数模板与类模板的基本用法。"
pubDate: "2026-12-28"
category: "C++"
tags: ["模板", "C++"]
---

## 函数模板

在这里编写正文。
```

必填字段为 `title`、`description`、`pubDate`、`category` 和 `tags`。分类可选 `C++`、`AI`、`计算机基础`、`项目实践`，标签至少填写一项。

文章按发布时间倒序展示。同日期文章按 ID 排序。使用二级、三级标题生成目录，代码围栏填写语言名以启用语法高亮。正文图片应填写适当的替代文本。

## GitHub Pages

站点配置位于 `astro.config.mjs`，site 为 `https://break1215.github.io`，base 为 `/myblog`。内部链接通过 `import.meta.env.BASE_URL` 处理子路径。

仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。工作流 `.github/workflows/deploy.yml` 在推送到 `main` 时安装锁定依赖、构建并检查产物，然后部署至 Pages。也可从 Actions 页面手动运行。

更多配置说明见 [docs/site-features.md](docs/site-features.md)。
