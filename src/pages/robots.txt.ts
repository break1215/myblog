import type { APIRoute } from 'astro';
import { sitePath } from '../lib/blog';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Configure Astro site to generate robots.txt.');
  const sitemap = new URL(sitePath('sitemap.xml'), site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
