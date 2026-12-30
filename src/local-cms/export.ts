import type { APIRoute } from 'astro';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { zipSync } from 'fflate';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { toMarkdown } from 'mdast-util-to-markdown';
import { publicRoot, siteImageUrl } from '../lib/blog-image-paths.mjs';

interface MarkdownNode {
  type: string;
  url?: string;
  alt?: string | null;
  title?: string | null;
  identifier?: string;
  value?: string;
  children?: MarkdownNode[];
  position?: { start: { offset?: number }; end: { offset?: number } };
}

const contentRoot = path.resolve('src/content/blog');
const parser = unified().use(remarkParse);

function imageNodes(text: string) {
  const nodes: MarkdownNode[] = [];
  function visit(node: MarkdownNode) {
    nodes.push(node);
    node.children?.forEach(visit);
  }
  visit(parser.parse(text) as MarkdownNode);
  const definitions = new Map(nodes.filter((node) => node.type === 'definition')
    .map((node) => [node.identifier, node]));
  return { nodes, definitions };
}

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const selected = form.getAll('post').filter((value): value is string => typeof value === 'string');
  const articles = new Map((await readdir(contentRoot, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => [entry.name.slice(0, -3), path.join(contentRoot, entry.name)]));
  if (!selected.length || selected.some((id) => !articles.has(id))) {
    return new Response('请选择有效的文章。', { status: 400 });
  }

  if (form.get('format') === 'md') {
    if (selected.length !== 1) return new Response('Markdown 下载一次只能选择一篇文章。', { status: 400 });
    return new Response(await readFile(articles.get(selected[0])!), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="article.md"; filename*=UTF-8\'\'' + encodeURIComponent(selected[0] + '.md'),
      },
    });
  }

  const files: Record<string, Uint8Array> = {};
  const warnings: string[] = [];
  for (const id of new Set(selected)) {
    const article = articles.get(id)!;
    const text = await readFile(article, 'utf8');
    const { nodes, definitions } = imageNodes(text);
    const replacements: { start: number; end: number; value: string }[] = [];
    const exported = new Map<string, string>();

    async function exportImage(url: string): Promise<string> {
      if (!url || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url)) return url;
      const siteUrl = siteImageUrl(url, article, '/myblog');
      if (exported.has(siteUrl)) return exported.get(siteUrl)!;
      let publicPath: string;
      try {
        publicPath = decodeURIComponent(new URL(siteUrl, 'https://example.invalid').pathname
          .replace(/^\/myblog\//, ''));
      } catch {
        warnings.push(id + ': 无法解析图片 ' + url);
        return url;
      }
      const filename = path.basename(publicPath) || 'image';
      const archivePath = id + '/images/' + String(exported.size + 1).padStart(3, '0') + '-' + filename;
      const relative = './' + archivePath.split('/').map(encodeURIComponent).join('/');
      exported.set(siteUrl, relative);
      try {
        files[archivePath] = await readFile(path.join(publicRoot, publicPath));
      } catch {
        warnings.push(id + ': 图片不存在或无法读取 ' + url);
      }
      return relative;
    }

    for (const node of nodes) {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (start === undefined || end === undefined) continue;
      if (node.type === 'image' || node.type === 'imageReference') {
        const source = node.type === 'image' ? node : definitions.get(node.identifier);
        if (!source?.url) continue;
        const url = await exportImage(source.url);
        if (url === source.url) continue;
        const value = toMarkdown({ type: 'image', url, alt: node.alt ?? '', title: source.title ?? null }).trimEnd();
        replacements.push({ start, end, value });
      } else if (node.type === 'html' && node.value) {
        let value = node.value;
        for (const tag of node.value.matchAll(/<img\b[^>]*>/gi)) {
          const src = tag[0].match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
          if (!src) continue;
          const original = src[1] ?? src[2] ?? src[3];
          const url = await exportImage(original);
          if (url !== original) value = value.replace(tag[0], tag[0].replace(src[0], 'src="' + url + '"'));
        }
        if (value !== node.value) replacements.push({ start, end, value });
      }
    }
    let result = text;
    for (const replacement of replacements.sort((a, b) => b.start - a.start)) {
      result = result.slice(0, replacement.start) + replacement.value + result.slice(replacement.end);
    }
    files[path.basename(article)] = new TextEncoder().encode(result);
  }

  if (warnings.length) {
    files['export-report.txt'] = new TextEncoder().encode('图片导出报告\n' + warnings.join('\n') + '\n');
  }
  const zip = zipSync(files);
  return new Response(new Uint8Array(zip), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="blog-articles.zip"',
      'X-Export-Warning-Count': String(warnings.length),
    },
  });
};
