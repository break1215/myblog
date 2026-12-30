---
title: 使用介绍
description: 打开本地网页、编辑后台、导出
pubDate: 2026-12-31
category: 其他
tags:
  - 介绍
---
- `启动本地网站：`

  ```
  npx astro dev stop                        # 停止之前后台运行的 Astro 服务，防止端口被占用
  $env:KEYSTATIC_LOCAL = '1'                # 设置环境变量，开启 Keystatic 本地模式
  npx astro dev --background                # 后台启动 Astro 开发服务器，不阻塞终端
  Remove-Item Env:KEYSTATIC_LOCAL           # 删除环境变量，保持终端环境干净
  ```

- `启动编辑后台：`

  ```
  cd D:\code\myblog
  npm run dev                               # 开发时：本地预览，改代码自动刷新
  http://localhost:4321/keystatic/
  ```
