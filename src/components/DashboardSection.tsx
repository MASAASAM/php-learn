import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_LEARNING_MODULES,
  ASSETS,
} from '../data/phpContent';
import type {
  AppSection,
  CurriculumTrack,
  LearningProgress,
} from '../types/learning';
import { SafeImage } from './SafeImage';

interface DashboardSectionProps {
  progress: LearningProgress;
  onNavigate: (section: AppSection, subTrack?: CurriculumTrack) => void;
  onResetProgress: () => void;
}

const TRACK_META: Array<{
  key: 'setup' | 'syntax' | 'api' | 'performance' | 'frameworks';
  title: string;
  description: string;
  section: AppSection;
  subTrack?: CurriculumTrack;
}> = [
  {
    key: 'setup',
    title: '01. 環境構築と設定',
    description: 'OS別インストール、php.ini、Composer、ビルトインサーバー',
    section: 'setup',
  },
  {
    key: 'syntax',
    title: '02. PHP 8 基礎文法と関数',
    description: '変数・配列関数・match式・アロー関数・クラス設計・セキュリティ',
    section: 'curriculum',
    subTrack: 'syntax',
  },
  {
    key: 'api',
    title: '03. Web API 利用と REST 構築',
    description: 'JSON処理、cURL、Guzzleクライアント、PHP REST APIサーバー',
    section: 'curriculum',
    subTrack: 'api',
  },
  {
    key: 'performance',
    title: '04. アンチパターンとコンパイラ最適化',
    description: '変数名重複・深いネストなど言語共通の悪い設計、性能劣化、OPcache最適化の真実',
    section: 'curriculum',
    subTrack: 'performance',
  },
  {
    key: 'frameworks',
    title: '05. 主要フレームワーク比較',
    description: 'Laravel、Symfony、CakePHP、Slim、CodeIgniter 4',
    section: 'frameworks',
  },
];

export function DashboardSection({
  progress,
  onNavigate,
  onResetProgress,
}: DashboardSectionProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const totalModules = ALL_LEARNING_MODULES.length;
  const completedCount = ALL_LEARNING_MODULES.filter((m) =>
    progress.completedIds.includes(m.id)
  ).length;
  const overallPercent =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;
  const remainingCount = Math.max(0, totalModules - completedCount);

  const nextRecommendedModules = useMemo(() => {
    return ALL_LEARNING_MODULES.filter(
      (m) => !progress.completedIds.includes(m.id)
    ).slice(0, 4);
  }, [progress.completedIds]);

  const resumeTarget = nextRecommendedModules[0];

  return (
    <div className="space-y-10">
      {/* Hero 2-Column Split */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-indigo-600">
              PHP 8.5 / 8.6 総合学習スタジオ
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.18]">
              環境構築からAPI・フレームワークまで、手を動かして学ぶPHP
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              インストール手順、php.ini設計、モダンPHP文法、REST API連携、アンチパターン対策、主要5フレームワーク比較に加え、ブラウザ上で即座に動くPHPサンドボックスをひとつに統合しました。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                resumeTarget
                  ? onNavigate(resumeTarget.targetSection, resumeTarget.subTrack)
                  : onNavigate('sandbox')
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>
                {completedCount === 0
                  ? '環境構築から学習を始める'
                  : resumeTarget
                  ? '次のレッスンへ進む'
                  : 'サンドボックスで実践する'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('sandbox')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Play className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              <span>PHPサンドボックスを開く</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-100 min-h-[260px]">
          <SafeImage
            src={ASSETS.heroStudio}
            alt="モダンPHPサーバーサイド開発アーキテクチャのアイソメトリック技術イラスト"
            fallbackTitle="PHP 8.5 / 8.6 総合学習スタジオ"
            className="w-full h-full lg:h-full object-cover"
          />
        </div>
      </section>

      {/* Full-Width 4-Column KPI Progress Strip */}
      <section
        aria-label="学習進捗サマリー"
        className="bg-white rounded-xl border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-6 space-y-1">
          <p className="text-xs text-slate-500">全体の学習進捗率</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums">
            {overallPercent}%
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            全 {totalModules} モジュール基準
          </p>
        </div>

        <div className="p-6 space-y-1">
          <p className="text-xs text-slate-500">完了したレッスン</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums">
            {completedCount}
            <span className="text-base font-medium text-slate-400">
              {' '}
              / {totalModules}
            </span>
          </p>
          <p className="text-xs text-slate-500">
            各画面で「完了」チェック可能
          </p>
        </div>

        <div className="p-6 space-y-1">
          <p className="text-xs text-slate-500">残りモジュール</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums">
            {remainingCount}
            <span className="text-base font-medium text-slate-400"> 件</span>
          </p>
          <p className="text-xs text-slate-500">
            {remainingCount === 0 ? 'すべて完了しました' : '5つの学習トラック'}
          </p>
        </div>

        <div className="p-6 space-y-1">
          <p className="text-xs text-slate-500">サンドボックス実行回数</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums">
            {progress.sandboxRuns}
            <span className="text-base font-medium text-slate-400"> 回</span>
          </p>
          <p className="text-xs text-slate-500">
            ブラウザ内PHPインタプリタ
          </p>
        </div>
      </section>

      {/* Track Mastery + Recommended Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: 4 Curriculum Tracks Progress */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                カリキュラム別の進捗状況
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                トラックをクリックすると該当の学習ガイドへ直接移動します。
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {TRACK_META.map((track) => {
              const items = ALL_LEARNING_MODULES.filter(
                (m) => m.track === track.key
              );
              const done = items.filter((m) =>
                progress.completedIds.includes(m.id)
              ).length;
              const pct =
                items.length > 0 ? Math.round((done / items.length) * 100) : 0;

              return (
                <div key={track.key} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => onNavigate(track.section, track.subTrack)}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors cursor-pointer text-left"
                      >
                        {track.title}
                      </button>
                      <p className="text-xs text-slate-500">
                        {track.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="text-sm font-semibold text-slate-900">
                        {pct}%
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        ({done}/{items.length})
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Next Recommended Steps */}
        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              次におすすめの学習ステップ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              未完了のモジュールを優先順に表示しています。
            </p>
          </div>

          {nextRecommendedModules.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {nextRecommendedModules.map((mod) => (
                <div
                  key={mod.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-slate-500">
                      {mod.level} · {mod.duration}
                    </p>
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {mod.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.targetSection, mod.subTrack)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>開く</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2
                className="w-8 h-8 text-emerald-600 mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-slate-900">
                全カリキュラムを完了しました
              </p>
              <p className="text-xs text-slate-600">
                サンドボックスで自由なコードを書いて実践力をさらに磨きましょう。
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Inline Progress Reset Bar */}
      <section className="bg-white rounded-xl border border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>
          学習進捗はこのブラウザに自動保存されています。
        </span>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>学習履歴をリセット</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-red-700 font-medium">
              本当にすべて初期化しますか？
            </span>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="px-2.5 py-1 rounded bg-red-600 text-white font-medium hover:bg-red-700 cursor-pointer"
            >
              初期化する
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              キャンセル
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
