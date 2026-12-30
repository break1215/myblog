import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { siteImageUrl } from '../../src/lib/blog-image-paths.mjs';

const parser = unified().use(remarkParse);
const imageExtension = /\.(?:png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i;
export const blogRoot = path.resolve('src/content/blog');
export const contentRoot = path.resolve('src/content');
export const publicRoot = path.resolve('public');

export function pathKey(file) {
  const resolved = path.resolve(file);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else if (entry.isFile()) files.push(file);
  }
  return files;
}

function markdownImages(text) {
  const tree = parser.parse(text);
  const nodes = [];
  function visit(node) {
    nodes.push(node);
    node.children?.forEach(visit);
  }
  visit(tree);
  const definitions = new Map(nodes.filter((node) => node.type === 'definition')
    .map((node) => [node.identifier, node.url]));
  const refs = [];
  for (const node of nodes) {
    const line = node.position?.start.line ?? 1;
    if (node.type === 'image' || node.type === 'imageReference') {
      const url = node.type === 'image' ? node.url : definitions.get(node.identifier);
      if (url !== undefined) refs.push({ url, line });
    } else if (node.type === 'html') {
      for (const tag of node.value.matchAll(/<img\b[^>]*>/gi)) {
        const src = tag[0].match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        if (src) refs.push({ url: src[1] ?? src[2] ?? src[3], line: line + node.value.slice(0, tag.index).split('\n').length - 1 });
      }
    } else if (node.type === 'text') {
      for (const embed of node.value.matchAll(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
        refs.push({ url: embed[1], line: line + node.value.slice(0, embed.index).split('\n').length - 1, wiki: true });
      }
      for (const ref of node.value.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) {
        const identifier = (ref[2] || ref[1]).trim().replace(/\s+/g, ' ').toLowerCase();
        if (!definitions.has(identifier)) {
          refs.push({ url: ref[0], line: line + node.value.slice(0, ref.index).split('\n').length - 1, undefinedReference: true });
        }
      }
    }
  }
  return refs;
}

export async function scanBlogImages() {
  const blogFiles = await walk(blogRoot);
  const images = [...await walk(contentRoot), ...await walk(publicRoot)].filter((file) => imageExtension.test(file));
  const inventory = new Map(images.map((file) => [pathKey(file), file]));
  const references = [];
  const problems = [];
  for (const article of blogFiles.filter((file) => file.endsWith('.md'))) {
    const text = await readFile(article, 'utf8');
    for (const ref of markdownImages(text)) {
      if (ref.undefinedReference || !ref.url) {
        problems.push({ article, ...ref, reason: '图片引用为空或未定义' });
        continue;
      }
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(ref.url)) continue;
      let url;
      try { url = decodeURIComponent(ref.url.split(/[?#]/, 1)[0]); }
      catch { problems.push({ article, ...ref, reason: 'URL 编码无效' }); continue; }
      let candidates;
      if (ref.wiki) {
        const normalized = url.replaceAll('\\', '/');
        const direct = [
          path.resolve(path.dirname(article), normalized),
          path.resolve(blogRoot, normalized),
        ];
        candidates = direct.some((file) => inventory.has(pathKey(file))) ? direct
          : images.filter((file) => pathKey(file).startsWith(pathKey(blogRoot) + path.sep)
            && path.basename(file).toLowerCase() === path.basename(normalized).toLowerCase());
      } else {
        const published = siteImageUrl(ref.url, article, '/myblog');
        const publishedPath = decodeURIComponent(published.split(/[?#]/, 1)[0].replace(/^\/myblog\//, ''));
        candidates = [path.resolve(publicRoot, publishedPath)];
      }
      const matches = [...new Set(candidates.map(pathKey).filter((key) => inventory.has(key)))];
      if (matches.length !== 1) {
        problems.push({ article, ...ref, reason: matches.length ? '图片路径不明确' : '图片不存在' });
        continue;
      }
      const original = !ref.wiki && !url.startsWith('/')
        ? inventory.get(pathKey(path.resolve(path.dirname(article), url))) : undefined;
      references.push({ article, ...ref, image: inventory.get(matches[0]), original });
    }
  }
  return { images, references, problems };
}
