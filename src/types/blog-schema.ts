import { z } from 'astro/zod';
import { categories } from './blog';

export const blogSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  pubDate: z.coerce.date(),
  category: z.enum(categories),
  tags: z.array(z.string().min(1)).min(1),
});
