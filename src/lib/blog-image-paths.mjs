import path from 'node:path';

const projectRoot = path.resolve('.');
const contentRoot = path.join(projectRoot, 'src/content');
const blogRoot = path.join(contentRoot, 'blog');
export const publicRoot = path.join(projectRoot, 'public');

function inside(root, file) {
  const relative = path.relative(root, file);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

// Legacy content images have a stable public location without changing Markdown.
export function legacyPublicFile(file) {
  const absolute = path.resolve(file);
  const relative = inside(blogRoot, absolute) ? path.relative(blogRoot, absolute)
    : 'legacy/' + path.relative(inside(contentRoot, absolute) ? contentRoot : projectRoot, absolute);
  return path.join(publicRoot, 'images/blog', relative);
}

export function siteImageUrl(url, articleFile, base = '/myblog') {
  if (!url || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url)) return url;
  const split = url.search(/[?#]/);
  const pathname = split < 0 ? url : url.slice(0, split);
  const suffix = split < 0 ? '' : url.slice(split);
  const prefix = base.replace(/\/$/, '');
  if (pathname.startsWith('/')) {
    const publicPath = pathname === '/myblog' ? '/' : pathname.replace(/^\/myblog(?=\/)/, '');
    return prefix + publicPath + suffix;
  }
  if (!articleFile || !inside(blogRoot, articleFile)) return url;
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { decoded = pathname; }
  const file = path.resolve(path.dirname(articleFile), decoded);
  const relative = path.relative(publicRoot, legacyPublicFile(file));
  return prefix + '/' + relative.split(path.sep).map(encodeURIComponent).join('/') + suffix;
}
