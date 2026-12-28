export const categories = ['C++', 'AI', '计算机基础', '项目实践'] as const;
export type BlogCategory = (typeof categories)[number];

export const categorySlugs: Record<BlogCategory, string> = {
  'C++': 'cpp',
  AI: 'ai',
  '计算机基础': 'cs',
  '项目实践': 'projects',
};
