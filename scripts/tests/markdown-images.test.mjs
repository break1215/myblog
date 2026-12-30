import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownImages } from '../../src/local-cms/markdown-images.ts';

test('识别 Markdown、引用式、HTML 和 Obsidian 图片并保留位置', () => {
  const source = [
    '![普通](./a.png)',
    '![引用][picture]',
    '<img alt="示例" src="./b.jpg">',
    '![[c.webp|300]]',
    '',
    '```md',
    '![代码中的文本](./ignored.png)',
    '```',
    '',
    '[picture]: ./d.gif',
  ].join('\n');
  const images = markdownImages(source);
  assert.deepEqual(images.map(({ url, kind }) => [url, kind]), [
    ['./a.png', 'markdown'],
    ['./d.gif', 'markdown'],
    ['./b.jpg', 'html'],
    ['c.webp', 'wiki'],
  ]);
  for (const image of images) assert.equal(source.slice(image.start, image.end), image.raw);
});
