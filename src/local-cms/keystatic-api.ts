import { makeHandler } from '@keystatic/astro/api';
import config from '../../keystatic.config';
import type { APIRoute } from 'astro';
import { collectDeletedArticleImages, removeUnusedArticleImages } from './deleted-article-images';

const handler = makeHandler({ config });
export const ALL: APIRoute = async (context) => {
  let images = new Set<string>();
  if (context.request.method === 'POST' && new URL(context.request.url).pathname.endsWith('/update')) {
    try {
      const update = await context.request.clone().json();
      if (Array.isArray(update.deletions)) images = await collectDeletedArticleImages(update.deletions);
    } catch (error) {
      // Preserve images if their references cannot be determined.
      console.warn('无法收集待删除文章的图片引用，已保留图片。', error);
    }
  }
  const response = await handler(context);
  if (response.ok && images.size) {
    try { await removeUnusedArticleImages(images); }
    catch (error) { console.warn('文章已删除，图片清理未完成。', error); }
  }
  return response;
};
export const prerender = false;
