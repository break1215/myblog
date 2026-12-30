import { readFile, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { publicRoot, siteImageUrl } from '../lib/blog-image-paths.mjs';
import { markdownImages } from './markdown-images';

const blogRoot = path.resolve('src/content/blog');
const imageRoot = path.resolve(publicRoot, 'images/blog');

function articleImages(text: string, article: string) {
  const images = new Set<string>();
  for (const { url } of markdownImages(text)) {
    if (!url || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url)) continue;
    const published = siteImageUrl(url, article, '/myblog');
    const pathname = decodeURIComponent(new URL(published, 'https://example.invalid').pathname);
    if (!pathname.startsWith('/myblog/images/blog/')) continue;
    const file = path.resolve(publicRoot, pathname.slice('/myblog/'.length));
    const relative = path.relative(imageRoot, file);
    if (relative && !relative.startsWith('..') && !path.isAbsolute(relative)) images.add(file);
  }
  return images;
}

export async function collectDeletedArticleImages(deletions: { path: string }[]) {
  const images = new Set<string>();
  for (const deletion of deletions) {
    if (!/^src\/content\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(deletion.path)) continue;
    const article = path.join(blogRoot, path.basename(deletion.path));
    const text = await readFile(article, 'utf8');
    for (const image of articleImages(text, article)) images.add(image);
  }
  return images;
}

export async function removeUnusedArticleImages(candidates: Set<string>) {
  if (!candidates.size) return;
  const used = new Set<string>();
  async function scan(directory: string) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await scan(file);
      else if (entry.isFile() && entry.name.endsWith('.md')) {
        for (const image of articleImages(await readFile(file, 'utf8'), file)) used.add(image);
      }
    }
  }
  await scan(blogRoot);
  for (const image of candidates) {
    if (!used.has(image)) {
      try { await unlink(image); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
  }
}
