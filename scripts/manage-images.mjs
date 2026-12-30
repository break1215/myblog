import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { pathKey, scanBlogImages } from './lib/blog-images.mjs';

const [mode, target, ...flags] = process.argv.slice(2);
const { images, references, problems } = await scanBlogImages();
const display = (file) => path.relative(process.cwd(), file).split(path.sep).join('/');

if (mode === 'check') {
  for (const problem of problems) {
    console.error(display(problem.article) + ':' + problem.line + ' ' + problem.reason + ' ' + problem.url);
  }
  console.log('检查了 ' + references.length + ' 个有效本地图片引用，发现 ' + problems.length + ' 个问题。');
  if (problems.length) process.exitCode = 1;
} else if (mode === 'refs' || mode === 'delete') {
  if (!target || target.startsWith('--') || flags.some((flag) => flag !== '--confirm')) {
    console.error('请提供图片路径，例如 npm run images:refs -- src/content/blog/test/bg.webp');
    process.exitCode = 1;
  } else {
    const image = images.find((file) => pathKey(file) === pathKey(target));
    const used = references.filter((ref) => [ref.image, ref.original].some((file) => file && pathKey(file) === pathKey(target)));
    if (!image) {
      console.error('未找到受管理的图片：' + target);
      process.exitCode = 1;
    } else if (used.length) {
      console.error('图片仍被以下文章引用，不能删除。');
      for (const ref of used) console.error(display(ref.article) + ':' + ref.line + ' ' + ref.url);
      process.exitCode = 1;
    } else if (problems.length) {
      console.error('存在无法解析的图片引用，请先运行 images:check 并修复。');
      process.exitCode = 1;
    } else if (mode === 'delete' && flags.includes('--confirm')) {
      await unlink(image);
      console.log('已删除未被引用的图片：' + display(image));
    } else {
      console.log('没有文章引用：' + display(image));
      if (mode === 'delete') console.log('尚未删除。确认后在命令末尾添加 --confirm。');
    }
  }
} else {
  console.error('用法：node scripts/manage-images.mjs check|refs|delete [图片路径] [--confirm]');
  process.exitCode = 1;
}
