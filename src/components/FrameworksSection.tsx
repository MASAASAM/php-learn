import { useState } from 'react';
import { CheckCircle2, Circle, Layers } from 'lucide-react';
import { ASSETS, PHP_FRAMEWORKS } from '../data/phpContent';
import { CodeBlock } from './CodeBlock';
import { SafeImage } from './SafeImage';

interface FrameworksSectionProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
}

type ProjectGoal = 'all' | 'saas' | 'enterprise' | 'api' | 'lightweight';

const GOAL_OPTIONS: Array<{ id: ProjectGoal; label: string }> = [
  { id: 'all', label: 'すべて表示' },
  { id: 'saas', label: 'SaaS・Webアプリ' },
  { id: 'enterprise', label: '大規模・基幹システム' },
  { id: 'api', label: '高速REST API' },
  { id: 'lightweight', label: '小規模・学習向け' },
];

export function FrameworksSection({
  completedIds,
  onToggleComplete,
}: FrameworksSectionProps) {
  const [goalFilter, setGoalFilter] = useState<ProjectGoal>('all');
  const [selectedFwId, setSelectedFwId] = useState(PHP_FRAMEWORKS[0].id);

  const visibleFrameworks =
    goalFilter === 'all'
      ? PHP_FRAMEWORKS
      : PHP_FRAMEWORKS.filter((fw) => fw.goalMatch.includes(goalFilter));

  const activeFramework =
    visibleFrameworks.find((fw) => fw.id === selectedFwId) ??
    visibleFrameworks[0] ??
    PHP_FRAMEWORKS[0];

  const completedFwCount = PHP_FRAMEWORKS.filter((fw) =>
    completedIds.includes(fw.id)
  ).length;

  return (
    <div className="space-y-12">
      {/* Header + Ecosystem Visual */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="text-indigo-600 font-medium">第3章 · エコシステム</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              学習済み {completedFwCount} / {PHP_FRAMEWORKS.length}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            PHPの主要フレームワーク比較
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            実務のPHP開発では、ルーティング・認証・ORM・セキュリティ対策を標準装備したフレームワークを採用するのが一般的です。プロジェクト規模や目的に応じた選定基準と、同一APIの実装コードの違いを比較しましょう。
          </p>
        </div>
        <div className="lg:col-span-5 bg-slate-100 min-h-[220px]">
          <SafeImage
            src={ASSETS.frameworkEcosystem}
            alt="PHPフレームワークのモジュラー構造とレイヤー設計を示すアイソメトリック図"
            fallbackTitle="モジュラー・フレームワーク設計"
            className="w-full h-full lg:h-full object-cover"
          />
        </div>
      </div>

      {/* Interactive Goal Filter + Framework Detail */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              01. 用途別フレームワーク詳細とコード比較
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              開発目的に合うフレームワークを絞り込み、ルーティングやAPIの書き方を見比べられます。
            </p>
          </div>
          <div
            role="group"
            aria-label="開発目的で絞り込み"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            {GOAL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  const goal = opt.id;
                  setGoalFilter(goal);
                  const nextList =
                    goal === 'all'
                      ? PHP_FRAMEWORKS
                      : PHP_FRAMEWORKS.filter((fw) =>
                          fw.goalMatch.includes(goal)
                        );
                  if (nextList.length > 0 && !nextList.some((f) => f.id === selectedFwId)) {
                    setSelectedFwId(nextList[0].id);
                  }
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  goalFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Framework Selector Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {visibleFrameworks.map((fw) => {
            const isSelected = fw.id === activeFramework.id;
            const isDone = completedIds.includes(fw.id);
            return (
              <button
                key={fw.id}
                type="button"
                onClick={() => setSelectedFwId(fw.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold ${
                      isSelected ? 'text-indigo-700' : 'text-slate-900'
                    }`}
                  >
                    {fw.name}
                  </span>
                  {isDone && (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0"
                      aria-label="学習済み"
                    />
                  )}
                </div>
                <p className="text-xs font-mono text-indigo-700/90 tabular-nums">
                  {fw.latestVersion}
                </p>
                <p className="text-xs text-slate-500 line-clamp-1">{fw.category}</p>
              </button>
            );
          })}
        </div>

        {/* Selected Framework Deep Dive */}
        <article className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{activeFramework.category}</span>
                <span aria-hidden="true">·</span>
                <span>学習難易度: {activeFramework.learningCurve}</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900">
                {activeFramework.name}
              </h3>
              <p className="text-sm sm:text-base text-slate-600">
                {activeFramework.tagline}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleComplete(activeFramework.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                completedIds.includes(activeFramework.id)
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {completedIds.includes(activeFramework.id) ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>学習済み</span>
                </>
              ) : (
                <>
                  <Circle className="w-4 h-4 text-slate-300" aria-hidden="true" />
                  <span>学習済みにする</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-2">
            <div>
              <p className="text-xs text-slate-500">最新バージョン / LTS</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {activeFramework.latestVersion}
              </p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {activeFramework.ltsSupport}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">対応 PHP バージョン</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {activeFramework.phpRequirement}
              </p>
              <a
                href={activeFramework.officialReleaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs text-indigo-600 hover:text-indigo-700 underline underline-offset-4 mt-1.5"
              >
                公式リリース情報を見る →
              </a>
            </div>
            <div>
              <p className="text-xs text-slate-500">ORM / テンプレート</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {activeFramework.orm}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {activeFramework.templateEngine}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">適した用途</p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {activeFramework.bestFor}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">主な強み</h4>
            <ul className="space-y-2 text-sm text-slate-700">
              {activeFramework.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2.5">
                  <span className="text-indigo-600 font-mono text-xs mt-1 shrink-0">
                    —
                  </span>
                  <span className="leading-relaxed">{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 pt-2">
            <CodeBlock
              code={activeFramework.installCmd}
              language="bash"
              title={`${activeFramework.name} プロジェクト作成コマンド`}
            />
            <CodeBlock
              code={activeFramework.routeExampleCode}
              title={activeFramework.routeExampleTitle}
            />
          </div>
        </article>
      </section>

      {/* Comparison Matrix Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-600" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-slate-900">
            02. 主要5フレームワーク比較マトリクス
          </h2>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">フレームワーク</th>
                <th className="py-3.5 px-4">最新 / LTS</th>
                <th className="py-3.5 px-4">対応PHP</th>
                <th className="py-3.5 px-4">標準ORM</th>
                <th className="py-3.5 px-4">学習コスト</th>
                <th className="py-3.5 px-5">代表的な適性</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {PHP_FRAMEWORKS.map((fw) => (
                <tr
                  key={fw.id}
                  onClick={() => setSelectedFwId(fw.id)}
                  className={`transition-colors cursor-pointer ${
                    fw.id === activeFramework.id
                      ? 'bg-indigo-50/50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {fw.name}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                    {fw.latestVersion}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                    {fw.phpRequirement}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">{fw.orm}</td>
                  <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                    {fw.learningCurve}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">{fw.bestFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
