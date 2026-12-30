import { access, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { blogSchema } from '../types/blog-schema';

const blogDirectory = path.resolve('src/content/blog');
const maxBytes = 1024 * 1024;

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export async function handleMarkdownImport(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: '无法解析上传表单，请重新选择文件后重试。' }, 400);
  }
  const file = form.get('file');
  const action = form.get('action');
  if (!(file instanceof File) || !['preview', 'commit'].includes(String(action))) {
    return json({ error: '请选择 Markdown 文件并预览。' }, 400);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(file.name)) {
    return json({ error: '文件名须由小写英文、数字和连字符组成，并以 .md 结尾。' }, 400);
  }
  if (file.size > maxBytes) return json({ error: 'Markdown 文件不能超过 1 MiB。' }, 400);
  const text = await file.text();
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!frontmatter) return json({ error: '缺少 YAML Frontmatter。' }, 400);
  try {
    const document = parseDocument(frontmatter[1]);
    if (document.errors.length) return json({ error: 'Frontmatter 的 YAML 格式有误。' }, 400);
    const parsed = blogSchema.safeParse(document.toJS());
    if (!parsed.success) return json({ error: 'Frontmatter 字段不符合博客文章规范，请检查标题、摘要、日期、分类和标签。' }, 400);
    const destination = path.join(blogDirectory, file.name);
    let exists = false;
    try { await access(destination); exists = true; } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    if (exists) return json({ error: '同名文章已存在，请先更改文件名。' }, 409);
    if (action === 'commit') {
      await writeFile(destination, new Uint8Array(await file.arrayBuffer()), { flag: 'wx' });
      return json({ imported: file.name });
    }
    const { title, description, pubDate, category, tags } = parsed.data;
    return json({ filename: file.name, title, description, pubDate: pubDate.toISOString().slice(0, 10), category, tags });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return json({ error: '同名文章已存在，请先更改文件名。' }, 409);
    return json({ error: '无法读取或保存文章，请检查文件格式和本地目录。' }, 400);
  }
}
