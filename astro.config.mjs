// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import { satteri } from '@astrojs/markdown-satteri';
import { blogPublicImages } from './scripts/lib/astro-blog-images.mjs';
import { copyFile } from 'node:fs/promises';

const localCms = process.env.KEYSTATIC_LOCAL === '1' && process.argv.includes('dev');

// Keystatic's router expects the origin root. In CMS development only, serve
// uploaded images at their production URLs as well.
/** @returns {import('vite').Plugin} */
const localBlogImages = () => ({
  name: 'local-blog-images',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url ?? '';
      if (url.startsWith('/myblog/images/blog/')) {
        req.url = url.slice('/myblog'.length);
      }
      next();
    });
  },
});

/** @returns {import('astro').AstroIntegration} */
const localContentTools = () => ({
  name: 'local-content-tools',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({ pattern: '/keystatic/[...params]', entrypoint: new URL('./src/local-cms/dashboard.astro', import.meta.url), prerender: false });
      injectRoute({ pattern: '/api/keystatic/[...params]', entrypoint: new URL('./src/local-cms/keystatic-api.ts', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content', entrypoint: new URL('./src/local-cms/index.astro', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content/export.zip', entrypoint: new URL('./src/local-cms/export.ts', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content/import', entrypoint: new URL('./src/local-cms/import.astro', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content/import.md', entrypoint: new URL('./src/local-cms/import.ts', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content/publish', entrypoint: new URL('./src/local-cms/publish.astro', import.meta.url), prerender: false });
      injectRoute({ pattern: '/local-content/batch-import', entrypoint: new URL('./src/local-cms/batch-import.ts', import.meta.url), prerender: false });
    },
  },
});

export default defineConfig({
  site: 'https://break1215.github.io',
  base: localCms ? '/' : '/myblog',
  markdown: {
    processor: satteri({ mdastPlugins: blogPublicImages(localCms ? '/' : '/myblog') }),
  },
  ...(localCms ? {
    vite: {
      plugins: [localBlogImages()],
      resolve: { dedupe: ['react', 'react-dom'] },
      optimizeDeps: { include: ['react', 'react-dom/client', '@keystatic/core/ui', '@keystatic/astro/ui'] },
    },
  } : {}),
  integrations: [
    ...(localCms ? [react(), localContentTools()] : []),
    sitemap({ filter: (url) => !new URL(url).pathname.endsWith('/404/') }),
    {
      name: 'sitemap-alias',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          await copyFile(new URL('sitemap-index.xml', dir), new URL('sitemap.xml', dir));
        },
      },
    },
  ],
});
