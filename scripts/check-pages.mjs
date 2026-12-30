import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const base = '/myblog/';
const expectedOrigin = 'https://break1215.github.io';
const home = await readFile(path.join(dist, 'index.html'), 'utf8');
const canonical = home.match(/rel="canonical"\s+href="([^"]+)"/)?.[1];
if (!canonical) throw new Error('Missing homepage canonical URL.');
const origin = new URL(canonical).origin;
if (canonical !== `${expectedOrigin}${base}`) {
  throw new Error(`Unexpected homepage canonical: ${canonical}`);
}
const errors = [];
const warnings = [];
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.name === '.env' || entry.name.startsWith('.env.')) errors.push(`Unexpected environment file: ${file}`);
    const relative = path.relative(dist, file).split(path.sep).join('/');
    if (/^(?:keystatic(?:\/|$)|api\/keystatic(?:\/|$)|local-content(?:\/|$)|_astro\/[^/]*keystatic)/i.test(relative)) {
      errors.push(`Unexpected local CMS output: ${file}`);
    }
    if (entry.isDirectory()) await walk(file);
    else files.push(file);
  }
}

function pageUrl(file) {
  const relative = path.relative(dist, file).split(path.sep).join('/');
  return new URL(base + relative.replace(/index\.html$/, ''), origin);
}

async function checkReference(value, source, image = false) {
  if (!value || /^(?:data:|mailto:|tel:|javascript:|blob:)/i.test(value)) return;
  const report = (message) => (image ? warnings : errors).push(message);
  let url;
  try { url = new URL(value.replaceAll('&amp;', '&'), pageUrl(source)); }
  catch { report(`Invalid URL in ${source}: ${value}`); return; }
  if (url.origin !== origin) return;
  if (!url.pathname.startsWith(base)) {
    report(`Outside ${base} in ${source}: ${value}`);
    return;
  }
  try {
    const relative = decodeURIComponent(url.pathname.slice(base.length));
    const target = path.join(dist, relative, url.pathname.endsWith('/') ? 'index.html' : '');
    if (!(await stat(target)).isFile()) throw new Error('Not a file');
    if (url.hash && target.endsWith('.html')) {
      const html = await readFile(target, 'utf8');
      const id = decodeURIComponent(url.hash.slice(1));
      if (!html.includes(`id="${id}"`) && !html.includes(`id='${id}'`)) {
        errors.push(`Missing anchor in ${source}: ${value}`);
      }
    }
  } catch { report(`Missing file in ${source}: ${value}`); }
}

await walk(dist);
for (const file of files) {
  if (file.endsWith('.html')) {
    const html = await readFile(file, 'utf8');
    if (path.basename(file) !== '404.html') {
      const pageCanonical = html.match(/rel="canonical"\s+href="([^"]+)"/)?.[1];
      if (pageCanonical !== pageUrl(file).href) errors.push(`Unexpected canonical in ${file}: ${pageCanonical}`);
    }
    for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
      const src = tag.match(/\bsrc="([^"]*)"/i)?.[1];
      if (src) await checkReference(src, file, true);
    }
    const otherHtml = html.replace(/<img\b[^>]*>/gi, '');
    for (const match of otherHtml.matchAll(/\b(?:href|src)="([^"]*)"/g)) await checkReference(match[1], file);
    for (const match of html.matchAll(/url\(["']?([^)"']+)["']?\)/g)) await checkReference(match[1], file);
  } else if (file.endsWith('.css')) {
    const css = await readFile(file, 'utf8');
    for (const match of css.matchAll(/url\(["']?([^)"']+)["']?\)/g)) await checkReference(match[1], file);
  }
}
const index = JSON.parse(await readFile(path.join(dist, 'search-index.json'), 'utf8'));
for (const entry of index) await checkReference(entry.url, path.join(dist, 'index.html'));
for (const name of ['rss.xml', 'sitemap.xml', 'sitemap-0.xml']) {
  const xml = await readFile(path.join(dist, name), 'utf8');
  for (const match of xml.matchAll(/<(?:loc|link)>([^<]+)<\/(?:loc|link)>/g)) {
    if (!match[1].startsWith(`${expectedOrigin}${base}`)) errors.push(`Unexpected site URL in ${name}: ${match[1]}`);
    await checkReference(match[1], path.join(dist, name));
  }
}
const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
const sitemap = robots.match(/^Sitemap:\s*(\S+)/m)?.[1];
if (sitemap) await checkReference(sitemap, path.join(dist, 'robots.txt'));
else errors.push('Missing sitemap declaration in robots.txt.');
for (const required of ['index.html', 'blog/index.html', 'search/index.html', '404.html', 'rss.xml', 'sitemap.xml', 'robots.txt']) {
  try { await stat(path.join(dist, required)); }
  catch { errors.push(`Missing output: ${required}`); }
}
if (warnings.length) console.warn(warnings.join('\n'));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${files.length} files and ${index.length} search entries under ${base}.`);
}
