import { config, collection, fields } from '@keystatic/core';
import { categories } from './src/types/blog';

export default config({
  storage: { kind: 'local' },
  collections: {
    blog: collection({
      label: '博客文章',
      path: 'src/content/blog/*',
      slugField: 'title',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({
          name: { label: '标题', validation: { isRequired: true } },
          slug: {
            label: '独立 URL 标识',
            description: '手动填写小写英文、数字和连字符。已有文章请保留原标识。',
            generate: () => '',
            validation: {
              pattern: { regex: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: '请填写小写英文、数字和连字符组成的标识。' },
            },
          },
        }),
        description: fields.text({ label: '摘要', multiline: true, validation: { isRequired: true } }),
        pubDate: fields.date({ label: '发布日期', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        category: fields.select({
          label: '分类',
          options: categories.map((value) => ({ label: value, value })),
          defaultValue: 'C++',
        }),
        tags: fields.array(fields.text({ label: '标签', validation: { isRequired: true } }), {
          label: '标签',
          validation: { length: { min: 1 } },
        }),
        content: fields.markdoc({
          label: '正文',
          extension: 'md',
          options: {
            heading: { levels: [2, 3], schema: {} },
            image: {
              directory: 'public/images/blog',
              publicPath: '/images/blog/',
            },
          },
        }),
      },
    }),
  },
});
