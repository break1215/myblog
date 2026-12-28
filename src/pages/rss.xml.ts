import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getSortedPosts, postPath, sitePath } from '../lib/blog';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Configure Astro site to generate RSS.');
  const posts = await getSortedPosts();
  return rss({
    title: 'My Blog',
    description: 'C++、人工智能、计算机基础和项目实践技术笔记。',
    site: new URL(sitePath(''), site),
    items: posts.map((post) => {
      const link = new URL(postPath(post.id), site).href;
      const content = post.rendered?.html?.replace(
        /\b(href|src)="([^"]+)"/g,
        (_, attribute: string, value: string) => `${attribute}="${new URL(value, link).href}"`
      );
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        categories: [post.data.category, ...post.data.tags],
        link,
        content: content ?? post.data.description,
      };
    }),
  });
};
