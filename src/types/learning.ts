export type AppSection =
  | 'dashboard'
  | 'setup'
  | 'curriculum'
  | 'frameworks'
  | 'quiz'
  | 'sandbox';

export type CurriculumTrack = 'syntax' | 'api';

export type QuizCategory = 'syntax' | 'functions' | 'api' | 'frameworks';
export type QuizDifficulty = 'beginner' | 'intermediate' | 'practical';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  dateIso: string;
  category: QuizCategory | 'all';
  total: number;
  correct: number;
  percentage: number;
}

export interface LearningProgress {
  completedIds: string[];
  quizAttempts: QuizAttempt[];
  sandboxRuns: number;
  lastVisitedSection: AppSection;
  lastActivityIso: string | null;
}

export interface LearningModuleItem {
  id: string;
  track: 'setup' | 'syntax' | 'api' | 'frameworks';
  title: string;
  duration: string;
  level: string;
  targetSection: AppSection;
  subTrack?: CurriculumTrack;
}
