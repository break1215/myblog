import type { ProjectSummary } from '../types/home';

export const projects: ProjectSummary[] = [
  {
    id: 'cpp-toolkit',
    name: 'C++ Toolkit',
    description: '用于演示常用数据结构与算法封装方式的工具库概念。',
    stack: ['C++', 'CMake'],
    demo: true,
  },
  {
    id: 'llm-playground',
    name: 'LLM Playground',
    description: '用于演示模型调用与结果展示流程的实验项目概念。',
    stack: ['Python', 'LLM'],
    demo: true,
  },
];

// Add verified personal and repository URLs when available.
export const githubProfileUrl: string | undefined = undefined;
