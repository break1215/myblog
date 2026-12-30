import { markdownImages } from './markdown-images';

export async function imageReferences(article: File, files: File[]) {
  const images = markdownImages(await article.text());
  const articlePath = (article.webkitRelativePath || article.name).split('/').map(encodeURIComponent).join('/');
  const selected = new Map(files.map((file, index) => [
    (file.webkitRelativePath || file.name).split('/').map(encodeURIComponent).join('/'), index,
  ]));
  return images.map(({ url, kind }) => {
    if (!url) return { url: '(未定义的图片引用)', state: 'missing' as const };
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(url)) return { url, state: 'remote' as const };
    if (url.startsWith('/')) return { url, state: 'site' as const };
    try {
      const pathname = new URL(url, 'https://preview.invalid/' + articlePath).pathname.slice(1);
      const fileIndex = selected.get(pathname);
      if (fileIndex !== undefined) return { url, state: 'matched' as const, fileIndex };
      if (kind === 'wiki') {
        const matches = files.flatMap((file, index) => file.name === url ? [index] : []);
        if (matches.length === 1) return { url, state: 'matched' as const, fileIndex: matches[0] };
        if (matches.length > 1) return { url, state: 'ambiguous' as const };
      }
      return { url, state: 'missing' as const };
    } catch {
      return { url, state: 'missing' as const };
    }
  });
}
