import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const cli = fileURLToPath(new URL('../manage-images.mjs', import.meta.url));

test('检查图片引用并阻止删除仍在使用的图片', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'blog-images-test-'));
  const blog = path.join(root, 'src/content/blog');
  try {
    await mkdir(blog, { recursive: true });
    await mkdir(path.join(root, 'public/images'), { recursive: true });
    await mkdir(path.join(root, 'public/images/blog'), { recursive: true });
    for (const name of ['inline.png', 'reference.png', 'wiki.png', 'unused.png']) {
      await writeFile(path.join(blog, name), 'fixture');
    }
    await writeFile(path.join(root, 'public/images/html.png'), 'fixture');
    for (const name of ['inline.png', 'reference.png']) {
      await writeFile(path.join(root, 'public/images/blog', name), 'fixture');
    }
    await writeFile(path.join(blog, 'post.md'), [
      '![inline](./inline.png)',
      '![reference][picture]',
      '![remote](https://example.com/remote.png)',
      '<img src="/myblog/images/html.png">',
      '',
      '![[wiki.png]]',
      '',
      '[picture]: ./reference.png',
    ].join('\n'));
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
    const check = run('check');
    assert.equal(check.status, 0, check.stderr);
    assert.match(check.stdout, /4 个有效本地图片引用/);
    const blocked = run('delete', 'src/content/blog/inline.png', '--confirm');
    assert.equal(blocked.status, 1);
    await access(path.join(blog, 'inline.png'));
    assert.equal(run('delete', 'src/content/blog/unused.png').status, 0);
    await access(path.join(blog, 'unused.png'));
    await writeFile(path.join(blog, 'disposable.png'), 'fixture');
    assert.equal(run('delete', 'src/content/blog/disposable.png', '--confirm').status, 0);
    await assert.rejects(access(path.join(blog, 'disposable.png')));
    await writeFile(path.join(blog, 'broken.md'), '![missing](./missing.png)');
    assert.equal(run('check').status, 1);
    assert.equal(run('delete', 'src/content/blog/unused.png', '--confirm').status, 1);
    await access(path.join(blog, 'unused.png'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
