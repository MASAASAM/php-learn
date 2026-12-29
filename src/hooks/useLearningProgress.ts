import { useCallback, useEffect, useState } from 'react';
import type { AppSection, LearningProgress, QuizAttempt, QuizCategory } from '../types/learning';

const STORAGE_KEY = 'php_craft_learning_progress_v1';

const DEFAULT_PROGRESS: LearningProgress = {
  completedIds: [],
  quizAttempts: [],
  sandboxRuns: 0,
  lastVisitedSection: 'dashboard',
  lastActivityIso: null,
};

function readInitialProgress(): LearningProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      sandboxRuns: typeof parsed.sandboxRuns === 'number' ? parsed.sandboxRuns : 0,
      lastVisitedSection: parsed.lastVisitedSection ?? 'dashboard',
      lastActivityIso: parsed.lastActivityIso ?? null,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useLearningProgress() {
  const [progress, setProgress] = useState<LearningProgress>(readInitialProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [progress]);

  const toggleComplete = useCallback((id: string) => {
    setProgress((prev) => {
      const exists = prev.completedIds.includes(id);
      const completedIds = exists
        ? prev.completedIds.filter((item) => item !== id)
        : [...prev.completedIds, id];
      return {
        ...prev,
        completedIds,
        lastActivityIso: new Date().toISOString(),
      };
    });
  }, []);

  const markComplete = useCallback((id: string) => {
    setProgress((prev) => {
      if (prev.completedIds.includes(id)) return prev;
      return {
        ...prev,
        completedIds: [...prev.completedIds, id],
        lastActivityIso: new Date().toISOString(),
      };
    });
  }, []);

  const recordQuizAttempt = useCallback(
    (category: QuizCategory | 'all', correct: number, total: number) => {
      const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
      const attempt: QuizAttempt = {
        id: `quiz_${Date.now()}`,
        dateIso: new Date().toISOString(),
        category,
        correct,
        total,
        percentage,
      };
      setProgress((prev) => ({
        ...prev,
        quizAttempts: [attempt, ...prev.quizAttempts].slice(0, 30),
        lastActivityIso: new Date().toISOString(),
      }));
    },
    []
  );

  const incrementSandboxRuns = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      sandboxRuns: prev.sandboxRuns + 1,
      lastActivityIso: new Date().toISOString(),
    }));
  }, []);

  const setLastVisited = useCallback((section: AppSection) => {
    setProgress((prev) => {
      if (prev.lastVisitedSection === section) return prev;
      return {
        ...prev,
        lastVisitedSection: section,
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    progress,
    toggleComplete,
    markComplete,
    recordQuizAttempt,
    incrementSandboxRuns,
    setLastVisited,
    resetProgress,
  };
}
