import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Play,
  RotateCcw,
  Terminal,
  Variable,
} from 'lucide-react';
import { SANDBOX_PRESETS } from '../data/phpContent';
import {
  executePhpCode,
  type PhpExecutionResult,
} from '../engine/phpInterpreter';

interface SandboxSectionProps {
  initialCode?: string | null;
  onConsumeInitialCode?: () => void;
  onRecordRun: () => void;
}

const SUPPORTED_FUNCTIONS_GUIDE = [
  { group: '出力・デバッグ', items: 'echo, print, var_dump(), print_r(), sprintf(), printf()' },
  { group: '文字列操作', items: 'strlen(), mb_strlen(), trim(), str_replace(), substr(), str_contains(), explode(), implode(), htmlspecialchars(), number_format()' },
  { group: '配列・高階関数', items: 'count(), array_map(), array_filter(), array_reduce(), array_merge(), array_sum(), in_array(), array_keys(), sort(), range()' },
  { group: 'JSON・API・日付', items: 'json_encode(), json_decode(), http_build_query(), urlencode(), base64_encode(), date(), time()' },
  { group: 'PHP 8 構文', items: 'match式, アロー関数 fn() =>, Null合体 ??, Nullsafe ?->, コンストラクタプロパティ昇格, class / try-catch' },
];

export function SandboxSection({
  initialCode,
  onConsumeInitialCode,
  onRecordRun,
}: SandboxSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SANDBOX_PRESETS[0].id
  );
  const [code, setCode] = useState<string>(
    initialCode ?? SANDBOX_PRESETS[0].code
  );
  const [result, setResult] = useState<PhpExecutionResult>(() =>
    executePhpCode(initialCode ?? SANDBOX_PRESETS[0].code)
  );
  const [outputTab, setOutputTab] = useState<'stdout' | 'variables'>('stdout');
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const runCode = useCallback(
    (source: string, record = true) => {
      const res = executePhpCode(source);
      setResult(res);
      if (record) onRecordRun();
    },
    [onRecordRun]
  );

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      setSelectedPresetId('custom');
      runCode(initialCode, true);
      onConsumeInitialCode?.();
    }
  }, [initialCode, onConsumeInitialCode, runCode]);

  const handleSelectPreset = (presetId: string) => {
    const preset = SANDBOX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setCode(preset.code);
    runCode(preset.code, true);
  };

  const handleReset = () => {
    const preset =
      SANDBOX_PRESETS.find((p) => p.id === selectedPresetId) ??
      SANDBOX_PRESETS[0];
    setCode(preset.code);
    runCode(preset.code, false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter / Cmd+Enter to run immediately
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode(code, true);
      return;
    }

    // Tab inserts 4 spaces cleanly
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextCode = code.slice(0, start) + '    ' + code.slice(end);
      setCode(nextCode);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const lineCount = Math.max(code.split('\n').length, 14);
  const hasErrors = result.errors.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-medium text-indigo-600">
            インタラクティブ実行環境
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            PHP コードサンドボックス
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            ローカル環境をインストールする前でも、ブラウザ上で直接PHP 8コードを記述・実行して出力結果や変数の状態を即座に確認できます。
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>リセット</span>
          </button>
          <button
            type="button"
            onClick={() => runCode(code, true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>コードを実行</span>
          </button>
        </div>
      </div>

      {/* Preset Selector Strip */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500">
          プリセットテンプレート（クリックで読み込み＆実行）
        </p>
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
          {SANDBOX_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPresetId === preset.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {preset.title}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox Stage (Left Editor 7 cols / Right Output & Inspector 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Code Editor */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-slate-950 overflow-hidden min-h-[440px]">
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
              <span>sandbox.php</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-slate-400">Ctrl + Enter で実行</span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-400">コピー済み</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>コピー</span>
                </>
              )}
            </button>
          </div>

          <div className="relative flex flex-1 overflow-auto font-mono text-[13px] leading-6">
            {/* Line Numbers */}
            <div
              aria-hidden="true"
              className="select-none py-4 px-3 text-right text-slate-500 bg-slate-900/60 border-r border-slate-800 tabular-nums shrink-0"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx + 1}>{idx + 1}</div>
              ))}
            </div>

            {/* Editable Textarea */}
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setSelectedPresetId('custom');
              }}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              aria-label="PHPコードエディタ"
              className="code-editor flex-1 w-full min-h-[380px] py-4 px-4 bg-transparent text-slate-100 resize-none focus:outline-none leading-6"
            />
          </div>
        </div>

        {/* Right Zone: Execution Result & Variable Inspector */}
        <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden min-h-[440px]">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOutputTab('stdout')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  outputTab === 'stdout'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>実行結果</span>
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('variables')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  outputTab === 'variables'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Variable className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                  変数 ({result.variables.length})
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs tabular-nums">
              <span
                className={`font-medium ${
                  hasErrors ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {hasErrors ? 'エラーあり' : '正常終了'}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono text-slate-500">
                {result.executionMs} ms
              </span>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-auto flex flex-col gap-4">
            {outputTab === 'stdout' ? (
              <>
                {result.errors.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3.5 space-y-1.5"
                  >
                    {result.errors.map((err, i) => (
                      <div
                        key={`${err.line}-${i}`}
                        className="flex items-start gap-2 text-xs text-red-800"
                      >
                        <AlertCircle
                          className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="font-mono leading-relaxed">
                          <span className="font-semibold">{err.type}</span> (Line{' '}
                          {err.line}): {err.message}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.output.length > 0 ? (
                  <pre className="flex-1 p-4 rounded-lg bg-slate-950 text-slate-100 text-[13px] font-mono leading-relaxed whitespace-pre-wrap break-words overflow-auto">
                    {result.output}
                  </pre>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-lg bg-slate-50 border border-dashed border-slate-200">
                    <p className="text-sm font-medium text-slate-700">
                      出力はありません
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      echo や var_dump() を記述して「コードを実行」を押してください。
                    </p>
                  </div>
                )}
              </>
            ) : result.variables.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">変数名</th>
                      <th className="py-2 px-3 font-medium">型</th>
                      <th className="py-2 pl-3 font-medium">最終値</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {result.variables.map((v) => (
                      <tr key={v.name}>
                        <td className="py-2.5 pr-3 font-semibold text-indigo-700 whitespace-nowrap">
                          {v.name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {v.type}
                        </td>
                        <td className="py-2.5 pl-3 text-slate-800 break-all">
                          {v.preview}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500 p-6">
                トップレベルに定義された変数はまだありません。
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Supported PHP Features Reference */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          このサンドボックスで利用できる主なPHP機能・組み込み関数
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {SUPPORTED_FUNCTIONS_GUIDE.map((row) => (
            <div key={row.group} className="space-y-1">
              <p className="font-semibold text-slate-900">{row.group}</p>
              <p className="font-mono text-slate-600 leading-relaxed">
                {row.items}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
