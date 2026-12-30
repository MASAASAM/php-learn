export type AppSection =
  | 'dashboard'
  | 'setup'
  | 'curriculum'
  | 'frameworks'
  | 'sandbox';

export type CurriculumTrack = 'syntax' | 'api' | 'performance';

export interface LearningProgress {
  completedIds: string[];
  sandboxRuns: number;
  lastVisitedSection: AppSection;
  lastActivityIso: string | null;
}

export interface LearningModuleItem {
  id: string;
  track: 'setup' | 'syntax' | 'api' | 'performance' | 'frameworks';
  title: string;
  duration: string;
  level: string;
  targetSection: AppSection;
  subTrack?: CurriculumTrack;
}
