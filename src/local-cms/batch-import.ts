import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import path from 'node:path';
import { toMarkdown } from 'mdast-util-to-markdown';
import { siteImageUrl } from '../lib/blog-image-paths.mjs';
import { handleMarkdownImport } from './markdown-import';
import { imageSourceAttribute, markdownImages } from './markdown-images';
interface ArticlePlan {
  index: number;
  references: { url: string; fileIndex: number }[];
}

const imageDirectory = path.resolve('public/images/blog');
const articleDirectory = path.resolve('src/content/blog');
const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'];

async function rewriteImages(file: File, replacements: Map<string, string>) {
  const source = await file.text();
  const edits: { start: number; end: number; value: string }[] = [];
  for (const image of markdownImages(source)) {
    if (!image.url) throw new Error('文章包含未定义的图片引用：' + file.name);
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(image.url)) continue;
    const target = replacements.get(image.url);
    if (!target) throw new Error('未找到图片：' + image.url + '（' + file.name + '）');
    edits.push({
      start: image.start, end: image.end,
      value: image.kind === 'html'
        ? image.raw.replace(imageSourceAttribute, 'src="' + target + '"')
        : toMarkdown({ type: 'image', url: target, alt: image.alt, title: image.title ?? null }).trimEnd(),
    });
  }
  let result = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, edit.start) + edit.value + result.slice(edit.end);
  }
  return new File([result], file.name, { type: 'text/markdown' });
}

async function markdownAction(file: File, action: 'preview' | 'commit') {
  const form = new FormData();
  form.set('file', file, file.name);
  form.set('action', action);
  const response = await handleMarkdownImport(new Request('http://localhost/', { method: 'POST', body: form }));
  const result = await response.json();
  if (!response.ok) throw new Error(file.name + '：' + (result.error ?? '导入失败。'));
}

export const POST: APIRoute = async ({ request }) => {
  const created: string[] = [];
  try {
    const form = await request.formData();
    const files = form.getAll('files').filter((value): value is File => value instanceof File);
    const plans = JSON.parse(String(form.get('plans'))) as ArticlePlan[];
    if (!files.length || !Array.isArray(plans) || !plans.length) throw new Error('请选择文章。');
    const imageNames = new Map<number, string>();
    files.forEach((file, index) => {
      const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
      if (imageExtensions.includes(extension)) imageNames.set(index, randomUUID() + '.' + extension);
    });
    const prepared: File[] = [];
    const names = new Set<string>();
    for (const plan of plans) {
      const file = files[plan.index];
      if (!file || !file.name.toLowerCase().endsWith('.md')) throw new Error('文章文件无效。');
      if (names.has(file.name)) throw new Error('所选文章重名：' + file.name);
      names.add(file.name);
      const replacements = new Map<string, string>();
      for (const reference of plan.references) {
        const imageName = imageNames.get(reference.fileIndex);
        if (!imageName) throw new Error('未找到图片：' + reference.url);
        replacements.set(reference.url, siteImageUrl('/images/blog/' + imageName, undefined, '/'));
      }
      const article = await rewriteImages(file, replacements);
      await markdownAction(article, 'preview');
      prepared.push(article);
    }
    await mkdir(imageDirectory, { recursive: true });
    for (const [index, name] of imageNames) {
      const destination = path.join(imageDirectory, name);
      const handle = await open(destination, 'wx');
      created.push(destination);
      try { await handle.writeFile(new Uint8Array(await files[index].arrayBuffer())); }
      finally { await handle.close(); }
    }
    for (const article of prepared) {
      await markdownAction(article, 'commit');
      created.push(path.join(articleDirectory, article.name));
    }
    return Response.json({ articles: prepared.length, images: imageNames.size });
  } catch (error) {
    const cleanup = await Promise.allSettled(created.reverse().map((file) => unlink(file)));
    const incomplete = cleanup.some((result) => result.status === 'rejected');
    const message = error instanceof Error ? error.message : '导入失败。';
    return Response.json({ error: message + (incomplete ? ' 部分新增文件清理失败，请检查本地目录。' : '') }, { status: 400 });
  }
};
