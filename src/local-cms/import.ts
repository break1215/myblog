import type { APIRoute } from 'astro';
import { handleMarkdownImport } from './markdown-import';

export const POST: APIRoute = ({ request }) => handleMarkdownImport(request);
