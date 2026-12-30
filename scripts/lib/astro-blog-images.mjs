import { fileURLToPath } from 'node:url';
import { siteImageUrl } from '../../src/lib/blog-image-paths.mjs';

export function blogPublicImages(base) {
  function articleFile(ctx) {
    return ctx.fileURL?.protocol === 'file:' ? fileURLToPath(ctx.fileURL) : undefined;
  }
  return [
    {
      name: 'blog-image-definitions',
      definition(node, ctx) {
        const definitions = ctx.data.blogImageDefinitions ??= new Map();
        if (!definitions.has(node.identifier)) definitions.set(node.identifier, { url: node.url, title: node.title });
      },
    },
    {
      name: 'blog-public-images',
      image(node, ctx) {
        const url = siteImageUrl(node.url, articleFile(ctx), base);
        if (url !== node.url) ctx.replaceNode(node, { ...node, url });
      },
      imageReference(node, ctx) {
        const definition = ctx.data.blogImageDefinitions?.get(node.identifier);
        if (!definition) return;
        const url = siteImageUrl(definition.url, articleFile(ctx), base);
        if (url !== definition.url) {
          ctx.replaceNode(node, { type: 'image', url, alt: node.alt, title: definition.title });
        }
      },
      html(node, ctx) {
        const value = node.value.replace(/<img\b[^>]*>/gi, (tag) => {
          const src = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
          if (!src) return tag;
          const original = src[1] ?? src[2] ?? src[3];
          const url = siteImageUrl(original, articleFile(ctx), base);
          return url === original ? tag : tag.replace(src[0], 'src="' + url + '"');
        });
        if (value !== node.value) ctx.replaceNode(node, { ...node, value });
      },
    },
  ];
}
