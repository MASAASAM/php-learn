import { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Cpu,
  Gauge,
  Info,
} from 'lucide-react';
import {
  PERFORMANCE_CASES,
  PERFORMANCE_MODULES,
  type PerformanceStatus,
} from '../data/performanceContent';
import { CodeBlock } from './CodeBlock';

interface PerformanceGuideViewProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  onOpenSandboxWithCode: (code: string) => void;
}

type StatusFilter = 'all' | 'design_antipattern' | 'still_slow' | 'optimized';

export function PerformanceGuideView({
  completedIds,
  onToggleComplete,
  onOpenSandboxWithCode,
}: PerformanceGuideViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');

  const designCount = PERFORMANCE_CASES.filter(
    (c) => c.status === 'design_antipattern'
  ).length;
  const stillSlowCount = PERFORMANCE_CASES.filter(
    (c) => c.status === 'still_slow'
  ).length;
  const optimizedCount = PERFORMANCE_CASES.filter(
    (c) =>
      c.status === 'compiler_optimized' || c.status === 'partially_optimized'
  ).length;

  const visibleCases = PERFORMANCE_CASES.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'design_antipattern') {
      return item.status === 'design_antipattern';
    }
    if (filter === 'still_slow') return item.status === 'still_slow';
    return (
      item.status === 'compiler_optimized' ||
      item.status === 'partially_optimized'
    );
  });

  const renderStatusMeta = (status: PerformanceStatus) => {
    if (status === 'design_antipattern') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
          <BookOpenCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>プログラミング共通アンチパターン（言語不問・設計改善）</span>
        </span>
      );
    }
    if (status === 'still_slow') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>現在も低速・要改善（コンパイラでは解消不可）</span>
        </span>
      );
    }
    if (status === 'compiler_optimized') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>コンパイラ / OPcache 最適化により解消済み</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>条件付き最適化（書き方次第で最適化が有効化）</span>
      </span>
    );
  };

  return (
    <div className="space-y-10">
      {/* Summary Overview Card */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="space-y-5">
          <div className="max-w-3xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600">
              <Gauge className="w-4 h-4" aria-hidden="true" />
              <span>設計アンチパターン・性能劣化・コンパイラ最適化</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              「言語共通の悪い設計」「本当に遅い処理」「コンパイラ最適化済み」の3視点で学ぶ
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              良いコードを書くには、異なるスコープでの変数名重複や深いネストといった<strong>言語を問わない設計上のアンチパターン</strong>、N+1 や計算量 O(N²) のような<strong>現在も確実に重くなる実装</strong>、そして PHP 8 コンパイラや OPcache が<strong>すでに自動最適化してくれる旧来の定説</strong>を切り分けて理解することが重要です。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-indigo-700 flex items-center gap-1.5">
                <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>プログラミング共通 ({designCount}選)</span>
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                変数名の重複・シャドーイング、マジックナンバー、深いネスト、グローバル副作用、例外握りつぶし、DRY違反。
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>現在も低速・要改善 ({stillSlowCount}選)</span>
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                N+1クエリ、in_array()ループ、array_merge()連打、全件メモリ展開、直列API呼び出し、ReDoS。
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>コンパイラ最適化済み ({optimizedCount}選)</span>
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                ダブルクォート展開、count()専用命令化、配列値渡し(CoW)、$i++、定数畳み込み、名前空間関数の境界。
              </p>
            </div>
          </div>
        </div>

        {/* Completion Toggles for the 3 Modules */}
        <div className="pt-5 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {PERFORMANCE_MODULES.map((mod) => {
            const done = completedIds.includes(mod.id);
            return (
              <div
                key={mod.id}
                className="flex flex-col justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">
                    {mod.level} · {mod.duration}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {mod.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleComplete(mod.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                    done
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span>完了済み</span>
                    </>
                  ) : (
                    <>
                      <Circle className="w-4 h-4 text-slate-300" aria-hidden="true" />
                      <span>完了にする</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            アンチパターン・最適化パターン比較一覧
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            カテゴリで絞り込み、悪い実装と改善例・コンパイラ最適化の有無を比較できます。
          </p>
        </div>

        <div
          role="group"
          aria-label="アンチパターン項目の絞り込み"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start lg:self-auto"
        >
          {(
            [
              ['all', `すべて (${PERFORMANCE_CASES.length})`],
              ['design_antipattern', `言語共通アンチパターン (${designCount})`],
              ['still_slow', `現在も低速 (${stillSlowCount})`],
              ['optimized', `コンパイラ最適化 (${optimizedCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Pattern Cards */}
      <div className="space-y-6">
        {visibleCases.map((item) => (
          <article
            key={item.id}
            className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6"
          >
            {/* Card Header */}
            <div className="space-y-2 pb-5 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">{item.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>影響領域: {item.impactArea}</span>
                </div>
                {renderStatusMeta(item.status)}
              </div>

              <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {item.summary}
              </p>
            </div>

            {/* Compiler / Design Analysis Callout */}
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                {item.status === 'design_antipattern' ? (
                  <BookOpenCheck
                    className="w-4 h-4 text-indigo-600 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Cpu
                    className="w-4 h-4 text-indigo-600 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{item.compilerNoteTitle}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {item.compilerNote}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                背景・注意点: {item.legacyMythOrCause}
              </p>
            </div>

            {/* Concrete Resolution / Refactoring Steps */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-900">
                解消方法・リファクタリング手順
              </h4>
              <ol className="space-y-2 text-sm text-slate-700">
                {item.resolutionSteps.map((step, idx) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-indigo-600 font-semibold mt-0.5 tabular-nums shrink-0">
                      {idx + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Side-by-side Code Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  {item.badLabel}
                </p>
                <CodeBlock code={item.badCode} title="before.php" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  {item.goodLabel}
                </p>
                <CodeBlock
                  code={item.goodCode}
                  title="after.php"
                  onRunInSandbox={
                    item.sandboxCode
                      ? () => onOpenSandboxWithCode(item.sandboxCode!)
                      : undefined
                  }
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
