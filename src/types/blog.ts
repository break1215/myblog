export const categories = ['C++', 'AI', '计算机基础', '其他'] as const;
export type BlogCategory = (typeof categories)[number];

export const categorySlugs: Record<BlogCategory, string> = {
  'C++': 'cpp',
  AI: 'ai',
  '计算机基础': 'cs',
  '其他': 'projects',
};
