# 网站功能与配置

## 本地运行

```powershell
npx astro dev --background
npx astro dev status
npm run build
```

使用 `npx astro dev stop` 停止服务。搜索使用构建生成的静态索引，主题选择保存在浏览器本地存储中。选择「系统」可恢复跟随系统主题。

## 站点地址

Astro 的 site 固定为 `https://break1215.github.io`，base 固定为 `/myblog`。正式站点地址为 `https://break1215.github.io/myblog/`。

```powershell
npm run build
node scripts/check-pages.mjs
```

Canonical、RSS、Sitemap 和 robots.txt 均使用 Astro 的正式站点配置。本地预览入口为 `http://localhost:4321/myblog/`，生成的 SEO 地址仍指向正式站点。

启用 Pages 的 GitHub Actions 发布方式后，推送到 `main` 会自动构建和部署，也可在 Actions 页面手动运行。站点地址统一维护在 `astro.config.mjs`。

本地检查构建产物可运行 `node scripts/check-pages.mjs`。预览时打开 `http://localhost:4321/myblog/`，端口以命令输出为准。

## 输出与维护

- `/search/` 使用标题、摘要和标签匹配静态索引。
- `/rss.xml` 包含按发布时间排序的文章与 HTML 正文。
- `/sitemap.xml` 指向官方集成生成的站点地图分片。
- `/robots.txt` 声明站点地图位置。
- `/404.html` 为自定义未找到页面。托管平台需要将未知路径交给该页面。
- 新增 Markdown 图片时填写有意义的替代文本。装饰图片使用空的替代文本。
