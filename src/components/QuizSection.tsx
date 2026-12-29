import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_CATEGORY_LABELS,
  QUIZ_DIFFICULTY_LABELS,
  QUIZ_QUESTIONS,
} from '../data/quizData';
import type {
  QuizCategory,
  QuizDifficulty,
  QuizQuestion,
} from '../types/learning';

interface QuizSectionProps {
  onRecordAttempt: (
    category: QuizCategory | 'all',
    correct: number,
    total: number
  ) => void;
  onGoToDashboard: () => void;
}

type QuizPhase = 'config' | 'playing' | 'summary';

const CATEGORIES: Array<QuizCategory | 'all'> = [
  'all',
  'syntax',
  'functions',
  'api',
  'frameworks',
];

const DIFFICULTIES: Array<QuizDifficulty | 'all'> = [
  'all',
  'beginner',
  'intermediate',
  'practical',
];

export function QuizSection({
  onRecordAttempt,
  onGoToDashboard,
}: QuizSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<QuizDifficulty | 'all'>('all');
  const [questionLimit, setQuestionLimit] = useState<number>(6);

  const [phase, setPhase] = useState<QuizPhase>('config');
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<
    Array<{ question: QuizQuestion; chosenIndex: number; isCorrect: boolean }>
  >([]);

  const filteredPool = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => {
      const catMatch =
        selectedCategory === 'all' || q.category === selectedCategory;
      const diffMatch =
        selectedDifficulty === 'all' || q.difficulty === selectedDifficulty;
      return catMatch && diffMatch;
    });
  }, [selectedCategory, selectedDifficulty]);

  const startQuiz = () => {
    if (filteredPool.length === 0) return;
    // Shuffle deterministically per start via Fisher-Yates
    const copy = [...filteredPool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const chosen = copy.slice(0, Math.min(questionLimit, copy.length));
    setSessionQuestions(chosen);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setPhase('playing');
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const q = sessionQuestions[currentIndex];
    const isCorrect = optIdx === q.correctIndex;
    setAnswers((prev) => [...prev, { question: q, chosenIndex: optIdx, isCorrect }]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < sessionQuestions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      const total = sessionQuestions.length;
      const correct = answers.filter((a) => a.isCorrect).length;
      onRecordAttempt(selectedCategory, correct, total);
      setPhase('summary');
    }
  };

  const currentQuestion = sessionQuestions[currentIndex];

  // Summary breakdown
  const totalCorrect = answers.filter((a) => a.isCorrect).length;
  const accuracy =
    answers.length > 0 ? Math.round((totalCorrect / answers.length) * 100) : 0;

  const categoryBreakdown = useMemo(() => {
    const map = new Map<QuizCategory, { correct: number; total: number }>();
    for (const a of answers) {
      const entry = map.get(a.question.category) ?? { correct: 0, total: 0 };
      entry.total++;
      if (a.isCorrect) entry.correct++;
      map.set(a.question.category, entry);
    }
    return Array.from(map.entries());
  }, [answers]);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-slate-200">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-medium text-indigo-600">
            第4章 · 自動採点スキルチェック
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            PHP 理解度クイズ
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            基礎文法・配列関数・API連携・主要フレームワークの4分野から出題されます。回答ごとに解説が表示され、結果は学習進捗ダッシュボードに自動記録されます。
          </p>
        </div>
        <div className="text-sm text-slate-600 tabular-nums shrink-0">
          収録問題数: <span className="font-semibold text-slate-900">{QUIZ_QUESTIONS.length}</span> 問
        </div>
      </div>

      {/* PHASE 1: Configuration */}
      {phase === 'config' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-8 max-w-4xl">
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900">
              1. 出題分野を選ぶ
            </label>
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {QUIZ_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-900">
                2. 難易度で絞り込む
              </label>
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedDifficulty === diff
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {QUIZ_DIFFICULTY_LABELS[diff]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-900">
                3. 出題数を選ぶ
              </label>
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
                {[5, 6, 10, 24].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionLimit(count)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      questionLimit === count
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count === 24 ? '全問' : `${count}問`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600 tabular-nums">
              条件に一致する問題:{' '}
              <span className="font-semibold text-slate-900">
                {filteredPool.length} 問
              </span>
              {filteredPool.length > 0 && (
                <span>
                  {' '}
                  （このうち {Math.min(questionLimit, filteredPool.length)} 問を出題）
                </span>
              )}
            </p>
            <button
              type="button"
              disabled={filteredPool.length === 0}
              onClick={startQuiz}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>クイズを開始する</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: Playing */}
      {phase === 'playing' && currentQuestion && (
        <div className="max-w-3xl space-y-6">
          {/* Progress header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <div className="flex items-center gap-2">
                <span>
                  問題 {currentIndex + 1} / {sessionQuestions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{QUIZ_CATEGORY_LABELS[currentQuestion.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{QUIZ_DIFFICULTY_LABELS[currentQuestion.difficulty]}</span>
              </div>
              <button
                type="button"
                onClick={() => setPhase('config')}
                className="text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
              >
                設定に戻る
              </button>
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-transform duration-200 origin-left"
                style={{
                  transform: `scaleX(${(currentIndex + 1) / sessionQuestions.length})`,
                }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {currentQuestion.prompt}
            </h2>

            {currentQuestion.code && (
              <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-[13px] font-mono overflow-x-auto leading-relaxed">
                <code>{currentQuestion.code}</code>
              </pre>
            )}

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isChosen = selectedOption === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;

                let stateClasses =
                  'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-800';
                if (answered) {
                  if (isCorrectOpt) {
                    stateClasses =
                      'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                  } else if (isChosen && !isCorrectOpt) {
                    stateClasses =
                      'bg-red-50 border-red-400 text-red-950';
                  } else {
                    stateClasses = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center justify-between gap-4 min-h-[48px] ${
                      answered ? 'cursor-default' : 'cursor-pointer'
                    } ${stateClasses}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs text-slate-400 mt-0.5 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="text-sm leading-relaxed">{opt}</span>
                    </div>
                    {answered && isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>正解</span>
                      </span>
                    )}
                    {answered && isChosen && !isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>不正解</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Explanation */}
            {selectedOption !== null && (
              <div className="pt-5 border-t border-slate-100 space-y-4">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                  <p
                    className={`text-xs font-semibold flex items-center gap-1.5 ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'text-emerald-700'
                        : 'text-red-700'
                    }`}
                  >
                    {selectedOption === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>正解です</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>
                          不正解 — 正しい選択肢は{' '}
                          {String.fromCharCode(65 + currentQuestion.correctIndex)} です
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>
                      {currentIndex + 1 < sessionQuestions.length
                        ? '次の問題へ'
                        : '採点結果を見る'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PHASE 3: Automated Score Summary */}
      {phase === 'summary' && (
        <div className="max-w-4xl space-y-8">
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-indigo-600">
                  自動採点完了 · {QUIZ_CATEGORY_LABELS[selectedCategory]}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {totalCorrect} / {answers.length} 問正解（正答率 {accuracy}%）
                </h2>
                <p className="text-sm text-slate-600">
                  {accuracy >= 80
                    ? '素晴らしい理解度です。実務レベルのコードやフレームワーク学習へ進めます。'
                    : accuracy >= 50
                    ? '基礎は押さえられています。不正解だった項目の解説を復習して定着させましょう。'
                    : 'まずは基礎文法やAPIガイドをサンドボックスで試しながら再挑戦してみましょう。'}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setPhase('config')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>もう一度挑戦</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToDashboard}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <span>進捗ダッシュボードへ</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {categoryBreakdown.map(([cat, stats]) => {
                const pct = Math.round((stats.correct / stats.total) * 100);
                return (
                  <div
                    key={cat}
                    className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1"
                  >
                    <p className="text-xs text-slate-500">
                      {QUIZ_CATEGORY_LABELS[cat]}
                    </p>
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {pct}%
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {stats.correct} / {stats.total} 問正解
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review List */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <h3 className="text-lg font-semibold text-slate-900">
              解答レビュー
            </h3>
            <div className="divide-y divide-slate-100">
              {answers.map((ans, idx) => (
                <div key={ans.question.id} className="py-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 tabular-nums">
                      Q{idx + 1} · {QUIZ_CATEGORY_LABELS[ans.question.category]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        ans.isCorrect ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {ans.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>正解</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>不正解</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {ans.question.prompt}
                  </p>
                  <p className="text-xs text-slate-600">
                    正解:{' '}
                    <span className="font-medium text-slate-900">
                      {ans.question.options[ans.question.correctIndex]}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ans.question.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
