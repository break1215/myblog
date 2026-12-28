import type { APIRoute } from 'astro';
import { getSortedPosts, postPath } from '../lib/blog';

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  return Response.json(posts.map(({ id, data }) => ({
    title: data.title,
    description: data.description,
    category: data.category,
    tags: data.tags,
    url: postPath(id),
  })));
};
