import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Send,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import {
  API_LESSONS,
  API_SIMULATOR_SCENARIOS,
  ASSETS,
  SYNTAX_LESSONS,
} from '../data/phpContent';
import { PERFORMANCE_MODULES } from '../data/performanceContent';
import type { CurriculumTrack } from '../types/learning';
import { CodeBlock } from './CodeBlock';
import { PerformanceGuideView } from './PerformanceGuideView';
import { SafeImage } from './SafeImage';

interface CurriculumSectionProps {
  activeTrack: CurriculumTrack;
  onTrackChange: (track: CurriculumTrack) => void;
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  onOpenSandboxWithCode: (code: string) => void;
}

type ClientStyle = 'curl' | 'guzzle' | 'server';

interface SimulatedHttpResult {
  statusCode: number;
  statusText: string;
  durationMs: number;
  headers: Record<string, string>;
  bodyJson: string;
}

export function CurriculumSection({
  activeTrack,
  onTrackChange,
  completedIds,
  onToggleComplete,
  onOpenSandboxWithCode,
}: CurriculumSectionProps) {
  const [selectedSyntaxId, setSelectedSyntaxId] = useState(SYNTAX_LESSONS[0].id);

  // Interactive API Simulator state
  const [scenarioId, setScenarioId] = useState(API_SIMULATOR_SCENARIOS[0].id);
  const [clientStyle, setClientStyle] = useState<ClientStyle>('curl');
  const [queryValue, setQueryValue] = useState(
    API_SIMULATOR_SCENARIOS[0].defaultQuery?.value ?? ''
  );
  const [requestBody, setRequestBody] = useState(
    API_SIMULATOR_SCENARIOS[1].defaultBody ?? ''
  );
  const [includeAuth, setIncludeAuth] = useState(true);
  const [simResult, setSimResult] = useState<SimulatedHttpResult | null>(null);

  const activeSyntax =
    SYNTAX_LESSONS.find((l) => l.id === selectedSyntaxId) ?? SYNTAX_LESSONS[0];

  const activeScenario =
    API_SIMULATOR_SCENARIOS.find((s) => s.id === scenarioId) ??
    API_SIMULATOR_SCENARIOS[0];

  const handleScenarioChange = (id: string) => {
    setScenarioId(id);
    const next =
      API_SIMULATOR_SCENARIOS.find((s) => s.id === id) ??
      API_SIMULATOR_SCENARIOS[0];
    setQueryValue(next.defaultQuery?.value ?? '');
    if (next.defaultBody) setRequestBody(next.defaultBody);
    setSimResult(null);
  };

  const generatedApiPhpCode = useMemo(() => {
    const queryKey = activeScenario.defaultQuery?.key;
    const fullUrl =
      activeScenario.method === 'GET' && queryKey
        ? `${activeScenario.endpoint}?${queryKey}=${encodeURIComponent(queryValue)}`
        : activeScenario.endpoint;

    if (clientStyle === 'curl') {
      if (activeScenario.method === 'GET') {
        return `<?php
$ch = curl_init("${fullUrl}");
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
    CURLOPT_HTTPHEADER     => [
        "Accept: application/json"${includeAuth ? ',\n        "Authorization: Bearer YOUR_TOKEN"' : ''}
    ],
]);

$response = curl_exec($ch);
$status   = curl_getinfo($ch, CURLINFO_HTTP_CODE);
// PHP 8.5+ では curl_close($ch) は非推奨（GCにより自動解放）

$data = json_decode($response, true);
echo "HTTP {$status}\\n";
print_r($data);`;
      }
      return `<?php
$ch = curl_init("${activeScenario.endpoint}");
$payload = ${JSON.stringify(requestBody)};

curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
    CURLOPT_HTTPHEADER     => [
        "Content-Type: application/json"${includeAuth ? ',\n        "Authorization: Bearer YOUR_TOKEN"' : ''}
    ],
]);

$response = curl_exec($ch);
$status   = curl_getinfo($ch, CURLINFO_HTTP_CODE);
// PHP 8.5+ では curl_close($ch) は非推奨（GCにより自動解放）

echo "HTTP {$status}: " . $response;`;
    }

    if (clientStyle === 'guzzle') {
      if (activeScenario.method === 'GET') {
        return `<?php
use GuzzleHttp\\Client;

$client = new Client(['timeout' => 5.0]);
$res = $client->get('${activeScenario.endpoint}', [
    'query'   => ['${queryKey ?? 'q'}' => '${queryValue}'],
    'headers' => [
        'Accept' => 'application/json',${includeAuth ? "\n        'Authorization' => 'Bearer YOUR_TOKEN'," : ''}
    ],
]);

$data = json_decode($res->getBody()->getContents(), true);`;
      }
      return `<?php
use GuzzleHttp\\Client;

$client = new Client(['timeout' => 5.0]);
$res = $client->post('${activeScenario.endpoint}', [
    'headers' => [${includeAuth ? "\n        'Authorization' => 'Bearer YOUR_TOKEN'," : ''}
        'Accept' => 'application/json',
    ],
    'json' => json_decode(${JSON.stringify(requestBody)}, true),
]);

echo "HTTP " . $res->getStatusCode();`;
    }

    // Server-side PHP REST handler
    if (activeScenario.method === 'GET') {
      return `<?php
header('Content-Type: application/json; charset=utf-8');

$filter = $_GET['${queryKey ?? 'q'}'] ?? '';
http_response_code(200);

echo json_encode([
    'query' => $filter,
    'items' => [/* DBから取得したデータ */],
], JSON_UNESCAPED_UNICODE);`;
    }

    return `<?php
header('Content-Type: application/json; charset=utf-8');

$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (!str_starts_with($authHeader, 'Bearer ')) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized: Bearerトークンが必要です'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
http_response_code(201);
echo json_encode(['created' => true, 'data' => $input], JSON_UNESCAPED_UNICODE);`;
  }, [activeScenario, clientStyle, queryValue, requestBody, includeAuth]);

  const runApiSimulation = () => {
    const start = performance.now();

    if (activeScenario.requiresAuth && !includeAuth) {
      setSimResult({
        statusCode: 401,
        statusText: 'Unauthorized',
        durationMs: Number((performance.now() - start + 18).toFixed(1)),
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'WWW-Authenticate': 'Bearer realm="api"',
        },
        bodyJson: JSON.stringify(
          {
            error: 'Unauthorized',
            message: 'Authorization: Bearer ヘッダーが含まれていないため拒否されました。',
          },
          null,
          2
        ),
      });
      return;
    }

    if (activeScenario.id === 'post-task') {
      try {
        const parsed = JSON.parse(requestBody) as Record<string, unknown>;
        if (!parsed.title || String(parsed.title).trim() === '') {
          setSimResult({
            statusCode: 422,
            statusText: 'Unprocessable Entity',
            durationMs: Number((performance.now() - start + 22).toFixed(1)),
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            bodyJson: JSON.stringify(
              {
                error: 'Validation Failed',
                fields: { title: 'title は必須項目です' },
              },
              null,
              2
            ),
          });
          return;
        }
        setSimResult({
          statusCode: 201,
          statusText: 'Created',
          durationMs: Number((performance.now() - start + 34).toFixed(1)),
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            Location: '/api/v1/tasks/842',
          },
          bodyJson: JSON.stringify(
            {
              id: 842,
              status: 'created',
              received: parsed,
              createdAt: new Date().toISOString(),
            },
            null,
            2
          ),
        });
      } catch {
        setSimResult({
          statusCode: 400,
          statusText: 'Bad Request',
          durationMs: Number((performance.now() - start + 12).toFixed(1)),
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          bodyJson: JSON.stringify(
            {
              error: 'Invalid JSON',
              message: 'リクエストボディのJSON構文が不正です。',
            },
            null,
            2
          ),
        });
      }
      return;
    }

    if (activeScenario.id === 'get-weather') {
      const city = queryValue.trim() || 'Tokyo';
      const presets: Record<string, { tempC: number; condition: string; humidity: number }> = {
        tokyo: { tempC: 14.5, condition: '晴れ', humidity: 46 },
        osaka: { tempC: 15.8, condition: 'くもり', humidity: 54 },
        sapporo: { tempC: 2.1, condition: '雪', humidity: 72 },
        fukuoka: { tempC: 16.2, condition: '快晴', humidity: 50 },
      };
      const match = presets[city.toLowerCase()] ?? {
        tempC: 18.0,
        condition: '晴れ時々くもり',
        humidity: 52,
      };
      setSimResult({
        statusCode: 200,
        statusText: 'OK',
        durationMs: Number((performance.now() - start + 26).toFixed(1)),
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
        bodyJson: JSON.stringify(
          {
            city,
            temperature_c: match.tempC,
            condition: match.condition,
            humidity_percent: match.humidity,
            fetched_at: new Date().toISOString(),
          },
          null,
          2
        ),
      });
      return;
    }

    // Default: get-users
    const allUsers = [
      { id: 1, name: '高橋 誠', role: 'engineer', stack: 'Laravel 13 / PHP 8.5' },
      { id: 2, name: '中村 彩', role: 'engineer', stack: 'Symfony 7.4 LTS / REST API' },
      { id: 3, name: '小林 翼', role: 'designer', stack: 'UI / Design Systems' },
      { id: 4, name: '渡辺 翔', role: 'manager', stack: 'Tech Lead' },
    ];
    const filter = queryValue.trim().toLowerCase();
    const filtered = filter
      ? allUsers.filter((u) => u.role.includes(filter))
      : allUsers;

    setSimResult({
      statusCode: 200,
      statusText: 'OK',
      durationMs: Number((performance.now() - start + 24).toFixed(1)),
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Total-Count': String(filtered.length),
      },
      bodyJson: JSON.stringify(
        {
          filter: filter || 'all',
          count: filtered.length,
          data: filtered,
        },
        null,
        2
      ),
    });
  };

  const syntaxDoneCount = SYNTAX_LESSONS.filter((l) =>
    completedIds.includes(l.id)
  ).length;
  const apiDoneCount = API_LESSONS.filter((a) =>
    completedIds.includes(a.id)
  ).length;
  const perfDoneCount = PERFORMANCE_MODULES.filter((p) =>
    completedIds.includes(p.id)
  ).length;

  return (
    <div className="space-y-10">
      {/* Section Header + Track Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-indigo-600">
            第2章 · モダンPHP文法・API・パフォーマンス実践
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {activeTrack === 'syntax'
              ? 'PHP 8 基礎文法と組み込み関数'
              : activeTrack === 'api'
              ? 'Web API の利用方法と REST 構築'
              : 'アンチパターン・性能劣化とコンパイラ最適化'}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {activeTrack === 'syntax'
              ? '変数・配列・match式・アロー関数・オブジェクト指向・セキュリティまで、すべてのコード例をそのままブラウザ内サンドボックスで実行できます。'
              : activeTrack === 'api'
              ? '外部APIを呼び出すクライアント実装（cURL / Guzzle）から、PHP自身がJSONを返すREST APIサーバーの設計までを対話シミュレータ付きで学びます。'
              : '変数名重複や深いネストなど言語を問わないプログラミング共通のアンチパターン、現在も確実に処理が重くなる実装、そして現代のPHP 8コンパイラやOPcacheが自動最適化してくれる例を体系的に学びます。'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="学習トラック切替"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start lg:self-auto"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTrack === 'syntax'}
            onClick={() => onTrackChange('syntax')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTrack === 'syntax'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PHP基礎文法 ({syntaxDoneCount}/{SYNTAX_LESSONS.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTrack === 'api'}
            onClick={() => onTrackChange('api')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTrack === 'api'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            API連携・REST ({apiDoneCount}/{API_LESSONS.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTrack === 'performance'}
            onClick={() => onTrackChange('performance')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTrack === 'performance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            悪い実装・最適化 ({perfDoneCount}/{PERFORMANCE_MODULES.length})
          </button>
        </div>
      </div>

      {/* TRACK A: Core PHP Syntax */}
      {activeTrack === 'syntax' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Lesson List */}
          <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {SYNTAX_LESSONS.map((lesson) => {
              const isSelected = lesson.id === activeSyntax.id;
              const isDone = completedIds.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedSyntaxId(lesson.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-indigo-50/70 text-slate-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">{lesson.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.duration}</span>
                    </div>
                    <p
                      className={`text-sm font-semibold ${
                        isSelected ? 'text-indigo-700' : 'text-slate-900'
                      }`}
                    >
                      {lesson.title}
                    </p>
                  </div>
                  <span className="shrink-0 mt-1" aria-label={isDone ? '完了済み' : '未完了'}>
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300" />
                    )}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Focused Lesson Content */}
          <article className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">
                    レッスン {activeSyntax.number}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSyntax.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSyntax.duration}</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {activeSyntax.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onToggleComplete(activeSyntax.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  completedIds.includes(activeSyntax.id)
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {completedIds.includes(activeSyntax.id) ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>完了済み</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4 text-slate-300" aria-hidden="true" />
                    <span>完了として記録</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {activeSyntax.summary}
            </p>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900">
                押さえるべきポイント
              </h3>
              <ul className="space-y-2 text-sm text-slate-700">
                {activeSyntax.keyPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="text-indigo-600 font-mono text-xs mt-1 shrink-0">
                      —
                    </span>
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                サンプルコード（ブラウザ実行対応）
              </h3>
              <CodeBlock
                code={activeSyntax.code}
                title={`lesson_${activeSyntax.number}.php`}
                onRunInSandbox={
                  activeSyntax.runnableInSandbox ? onOpenSandboxWithCode : undefined
                }
              />
            </div>
          </article>
        </div>
      ) : activeTrack === 'performance' ? (
        <PerformanceGuideView
          completedIds={completedIds}
          onToggleComplete={onToggleComplete}
          onOpenSandboxWithCode={onOpenSandboxWithCode}
        />
      ) : (
        <div className="space-y-12">
          {/* Architecture Visual Banner */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-4">
              <p className="text-xs font-medium text-indigo-600">
                クライアント & サーバー双方向の理解
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                PHPにおけるWeb API通信の全体像
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                実務のPHPアプリケーションでは、「外部API（決済・認証・気象・AIなど）を呼び出すクライアント」としての役割と、「ReactやモバイルアプリへJSONを返すREST APIサーバー」としての役割の両方を担います。
              </p>
              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">1. リクエスト</p>
                  <p className="text-slate-500 mt-0.5">HTTPメソッド + JSON + Bearer認証</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">2. PHP処理</p>
                  <p className="text-slate-500 mt-0.5">検証・DB操作・ビジネスロジック</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">3. レスポンス</p>
                  <p className="text-slate-500 mt-0.5">ステータスコード + JSON返却</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 bg-slate-100 min-h-[240px]">
              <SafeImage
                src={ASSETS.apiArchitecture}
                alt="クライアント・PHP APIサーバー・データベース間の双方向API通信アーキテクチャ図"
                fallbackTitle="REST API 通信アーキテクチャ"
                className="w-full h-full lg:h-full object-cover"
              />
            </div>
          </div>

          {/* Interactive HTTP / PHP API Simulator */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  対話型 PHP API リクエストシミュレータ
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  エンドポイントや認証ヘッダーを変更すると、対応するPHPコードとHTTPレスポンスを即座に確認できます。
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {API_SIMULATOR_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleScenarioChange(sc.id)}
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      scenarioId === sc.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Simulator Controls */}
              <div className="lg:col-span-5 space-y-5">
                <p className="text-sm text-slate-600">{activeScenario.description}</p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                    <span>METHOD: {activeScenario.method}</span>
                    <span className="truncate max-w-[240px]">{activeScenario.endpoint}</span>
                  </div>

                  {activeScenario.method === 'GET' && activeScenario.defaultQuery && (
                    <div>
                      <label
                        htmlFor="api-query-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        クエリパラメータ ({activeScenario.defaultQuery.key})
                      </label>
                      <input
                        id="api-query-input"
                        type="text"
                        value={queryValue}
                        onChange={(e) => setQueryValue(e.target.value)}
                        placeholder={
                          activeScenario.id === 'get-weather'
                            ? 'Tokyo / Osaka / Sapporo / Fukuoka'
                            : 'engineer / designer / manager'
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  {activeScenario.method === 'POST' && (
                    <div>
                      <label
                        htmlFor="api-body-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        送信する JSON ボディ
                      </label>
                      <textarea
                        id="api-body-input"
                        rows={6}
                        value={requestBody}
                        onChange={(e) => setRequestBody(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 p-3 text-xs font-mono text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-xs font-medium text-slate-700">
                        Authorization: Bearer ヘッダーを含める
                      </p>
                      <p className="text-xs text-slate-500">
                        OFFにすると認証必須エンドポイントで 401 エラーを再現できます
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={includeAuth}
                      onClick={() => setIncludeAuth((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                        includeAuth ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
                          includeAuth ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={runApiSimulation}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer min-h-[44px]"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>リクエストをテスト実行</span>
                  </button>
                </div>

                {/* Live HTTP Response Box */}
                {simResult && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
                          simResult.statusCode < 300
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {simResult.statusCode < 300 ? (
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-4 h-4" aria-hidden="true" />
                        )}
                        HTTP {simResult.statusCode} {simResult.statusText}
                      </span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {simResult.durationMs} ms
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 space-y-0.5 border-t border-slate-200 pt-2">
                      {Object.entries(simResult.headers).map(([k, v]) => (
                        <div key={k}>
                          {k}: {v}
                        </div>
                      ))}
                    </div>
                    <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                      <code>{simResult.bodyJson}</code>
                    </pre>
                  </div>
                )}
              </div>

              {/* Dynamic PHP Code View */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs font-medium text-slate-600">
                    実装スタイルを切り替え
                  </p>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        ['curl', 'PHP cURL'],
                        ['guzzle', 'Guzzle HTTP'],
                        ['server', 'PHPサーバー側'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setClientStyle(key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          clientStyle === key
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <CodeBlock
                  code={generatedApiPhpCode}
                  title={`${clientStyle}_${activeScenario.id}.php`}
                />
              </div>
            </div>
          </section>

          {/* 4 Structured API Guides */}
          <section className="space-y-6">
            <h2 className="text-xl font-semibold text-slate-900">
              API実装リファレンス（全4モジュール）
            </h2>
            <div className="space-y-6">
              {API_LESSONS.map((lesson) => {
                const isDone = completedIds.includes(lesson.id);
                return (
                  <article
                    key={lesson.id}
                    className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            {lesson.number}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.direction}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.duration}</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">
                          {lesson.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleComplete(lesson.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isDone ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                            <span>完了済み</span>
                          </>
                        ) : (
                          <>
                            <Circle className="w-4 h-4 text-slate-300" aria-hidden="true" />
                            <span>完了として記録</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {lesson.summary}
                    </p>

                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-700">
                      {lesson.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-2">
                          <span className="text-indigo-600 font-mono text-xs mt-1 shrink-0">
                            —
                          </span>
                          <span className="leading-relaxed">{detail}</span>
                        </li>
                      ))}
                    </ul>

                    <CodeBlock
                      code={lesson.code}
                      title={`${lesson.id}.php`}
                      onRunInSandbox={
                        lesson.sandboxCode
                          ? () => onOpenSandboxWithCode(lesson.sandboxCode!)
                          : undefined
                      }
                    />
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
