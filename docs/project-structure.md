# 项目目录规划

按需创建目录。当前保留 Astro 模板文件，后续开发页面时再替换示例内容。

```text
src/
  pages/          # 文件路由和页面入口
  layouts/        # 页面与文章的公共布局
  components/     # 可复用的导航、文章摘要等组件
  content/        # Markdown 或 MDX 文章及内容集合配置
  styles/         # 全局样式、设计变量和排版规则
  types/          # 跨模块共享的 TypeScript 类型
  assets/         # 由 Astro 处理的图片等资源
public/           # 原样输出的静态资源
docs/             # 项目说明和开发规划
```

文章可以按主题组织，具体分类和内容集合结构在编写文章功能时确定。GitHub Actions 工作流在部署阶段按需放入 .github/workflows/。
