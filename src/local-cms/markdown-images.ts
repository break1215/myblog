import { unified } from 'unified';
import remarkParse from 'remark-parse';

interface Node {
  type: string;
  url?: string;
  identifier?: string;
  alt?: string | null;
  title?: string | null;
  children?: Node[];
  position?: { start: { offset?: number }; end: { offset?: number } };
}

export interface ImageReference {
  url: string;
  start: number;
  end: number;
  kind: 'markdown' | 'html' | 'wiki';
  alt: string;
  title?: string | null;
  raw: string;
}

const parser = unified().use(remarkParse);
export const imageSourceAttribute = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;

export function markdownImages(source: string): ImageReference[] {
  const nodes: Node[] = [];
  function visit(node: Node) {
    nodes.push(node);
    node.children?.forEach(visit);
  }
  visit(parser.parse(source) as Node);
  const definitions = new Map(nodes.filter((node) => node.type === 'definition')
    .map((node) => [node.identifier, node]));
  const images: ImageReference[] = [];
  for (const node of nodes) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) continue;
    const raw = source.slice(start, end);
    if (node.type === 'image' || node.type === 'imageReference') {
      const image = node.type === 'image' ? node : definitions.get(node.identifier);
      images.push({ url: image?.url ?? '', start, end, kind: 'markdown',
        alt: node.alt ?? '', title: image?.title, raw });
    } else if (node.type === 'html') {
      for (const tag of raw.matchAll(/<img\b[^>]*>/gi)) {
        const attr = tag[0].match(imageSourceAttribute);
        if (!attr) continue;
        const offset = start + tag.index!;
        images.push({ url: attr[1] ?? attr[2] ?? attr[3], start: offset,
          end: offset + tag[0].length, kind: 'html', alt: '', raw: tag[0] });
      }
    } else if (node.type === 'text') {
      for (const embed of raw.matchAll(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
        const offset = start + embed.index!;
        images.push({ url: embed[1], start: offset, end: offset + embed[0].length,
          kind: 'wiki', alt: '', raw: embed[0] });
      }
    }
  }
  return images;
}
