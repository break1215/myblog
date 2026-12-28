// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { copyFile } from 'node:fs/promises';

export default defineConfig({
  site: 'https://break1215.github.io',
  base: '/myblog',
  integrations: [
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
