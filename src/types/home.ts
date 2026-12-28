export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  stack: string[];
  githubUrl?: string;
  demo: true;
}
