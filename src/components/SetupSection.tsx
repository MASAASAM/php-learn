import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Sliders, Terminal } from 'lucide-react';
import {
  PHP_RELEASE_LIFECYCLE,
  SETUP_MODULES,
  SETUP_PLATFORM_GUIDES,
  type OsPlatform,
} from '../data/phpContent';
import { CodeBlock } from './CodeBlock';

interface SetupSectionProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  onOpenSandboxWithCode: (code: string) => void;
}

const PLATFORMS: OsPlatform[] = ['macos', 'windows', 'linux', 'docker'];

export function SetupSection({
  completedIds,
  onToggleComplete,
  onOpenSandboxWithCode,
}: SetupSectionProps) {
  const [platform, setPlatform] = useState<OsPlatform>('macos');
  const [envProfile, setEnvProfile] = useState<'development' | 'production'>('development');
  const [memoryLimit, setMemoryLimit] = useState('256M');
  const [uploadMax, setUploadMax] = useState('20M');
  const [timezone, setTimezone] = useState('Asia/Tokyo');
  const [opcacheEnabled, setOpcacheEnabled] = useState(false);

  const activeGuide = SETUP_PLATFORM_GUIDES[platform];

  const handleProfileSwitch = (profile: 'development' | 'production') => {
    setEnvProfile(profile);
    if (profile === 'development') {
      setMemoryLimit('256M');
      setOpcacheEnabled(false);
    } else {
      setMemoryLimit('512M');
      setOpcacheEnabled(true);
    }
  };

  const phpIniSnippet = useMemo(() => {
    const displayErrors = envProfile === 'development' ? 'On' : 'Off';
    const displayStartup = envProfile === 'development' ? 'On' : 'Off';
    const errorReporting =
      envProfile === 'development'
        ? 'E_ALL'
        : 'E_ALL & ~E_DEPRECATED';
    return `; php.ini (${envProfile === 'development' ? '開発環境向け推奨設定' : '本番環境向けセキュア設定 / PHP 8.4+準拠'})
date.timezone = "${timezone}"
default_charset = "UTF-8"
mbstring.language = Japanese

; エラー出力設定（PHP 8.4以降は E_STRICT 定数が非推奨のため指定不要）
error_reporting = ${errorReporting}
display_errors = ${displayErrors}
display_startup_errors = ${displayStartup}
log_errors = On

; リソース・ファイルアップロード上限
memory_limit = ${memoryLimit}
upload_max_filesize = ${uploadMax}
post_max_size = ${uploadMax}
max_execution_time = 30

; OPcache（バイトコードキャッシュによる高速化）
opcache.enable = ${opcacheEnabled ? '1' : '0'}
opcache.validate_timestamps = ${envProfile === 'development' ? '1' : '0'}`;
  }, [envProfile, memoryLimit, uploadMax, timezone, opcacheEnabled]);

  const completedSetupCount = SETUP_MODULES.filter((m) =>
    completedIds.includes(m.id)
  ).length;

  return (
    <div className="space-y-12">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-indigo-600">
            第1章 · インストールと環境設定
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            PHP 8.5 / 8.6 環境構築ガイド
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            公式サポートライフサイクルと最新LTSを踏まえたOS別インストール手順から、PHP 8.4+準拠の php.ini チューニング、Composer、ビルトインサーバーの起動までを体系的に確認できます。
          </p>
        </div>
        <div className="text-sm text-slate-600 tabular-nums shrink-0">
          完了状況:{' '}
          <span className="font-semibold text-slate-900">
            {completedSetupCount} / {SETUP_MODULES.length}
          </span>{' '}
          項目
        </div>
      </div>

      {/* PHP Official Release & LTS Lifecycle Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              PHP 公式サポート・ライフサイクル早見表（2027年1月時点）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              PHP は各リリース系統につき計4年間（アクティブ2年＋セキュリティ2年）サポートされます。新規環境は PHP 8.5（Ubuntu 26.04 LTS標準）または最新の PHP 8.6 を推奨します。
            </p>
          </div>
          <a
            href="https://www.php.net/supported-versions.php"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-indigo-600 hover:text-indigo-700 underline underline-offset-4 shrink-0"
          >
            一次情報: php.net/supported-versions.php
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">系統</th>
                <th className="py-3 px-4">最新パッチ</th>
                <th className="py-3 px-4">サポート状況</th>
                <th className="py-3 px-4">通常サポート期限</th>
                <th className="py-3 px-4">セキュリティ期限</th>
                <th className="py-3 px-5">主な特徴・位置づけ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {PHP_RELEASE_LIFECYCLE.map((row) => (
                <tr key={row.branch} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {row.branch}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.latestPatch}
                  </td>
                  <td
                    className={`py-3 px-4 font-medium whitespace-nowrap ${
                      row.status === 'active'
                        ? 'text-emerald-700'
                        : row.status === 'security'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {row.statusLabel}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.activeUntil}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.securityUntil}
                  </td>
                  <td className="py-3 px-5 text-slate-600 leading-relaxed">
                    {row.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part 1: OS-specific Installation Steps */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              01. OS・環境別のインストール手順
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              ご利用の環境を選択すると、そのまま実行できるコマンドが表示されます。
            </p>
          </div>
          <div
            role="tablist"
            aria-label="OS選択"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            {PLATFORMS.map((os) => (
              <button
                key={os}
                role="tab"
                type="button"
                aria-selected={platform === os}
                onClick={() => setPlatform(os)}
                className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  platform === os
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {SETUP_PLATFORM_GUIDES[os].label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                {activeGuide.label}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{activeGuide.subtitle}</p>
            </div>
            <p className="text-xs text-slate-500 shrink-0">
              推奨用途: {activeGuide.recommendedFor}
            </p>
          </div>

          <div className="space-y-8">
            {activeGuide.steps.map((step) => (
              <div key={step.title} className="space-y-3">
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-slate-900">
                    {step.title}
                  </h4>
                  <p className="text-sm text-slate-600">{step.description}</p>
                </div>
                <CodeBlock code={step.command} language="bash" title="Terminal" />
                {step.note && (
                  <p className="text-xs text-slate-500">{step.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Part 2: Interactive php.ini Configurator */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              02. php.ini 対話型コンフィギュレータ
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              開発環境と本番環境の違いを切り替えながら、重要な設定ディレクティブを確認できます。
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => handleProfileSwitch('development')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                envProfile === 'development'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              開発環境 (Local)
            </button>
            <button
              type="button"
              onClick={() => handleProfileSwitch('production')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                envProfile === 'production'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              本番環境 (Production)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
              <Sliders className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              <span>主要パラメータ設定</span>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="php-timezone"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  タイムゾーン (date.timezone)
                </label>
                <select
                  id="php-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Asia/Tokyo">Asia/Tokyo (日本標準時 JST)</option>
                  <option value="UTC">UTC (協定世界時・グローバル向け)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="php-memory"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  メモリ上限 (memory_limit)
                </label>
                <select
                  id="php-memory"
                  value={memoryLimit}
                  onChange={(e) => setMemoryLimit(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="128M">128M (軽量スクリプト)</option>
                  <option value="256M">256M (標準的なWebアプリ)</option>
                  <option value="512M">512M (Composer / バッチ処理推奨)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="php-upload"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  アップロード上限 (upload_max_filesize)
                </label>
                <select
                  id="php-upload"
                  value={uploadMax}
                  onChange={(e) => setUploadMax(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="2M">2M (PHPデフォルト)</option>
                  <option value="20M">20M (画像・PDFアップロード向け)</option>
                  <option value="100M">100M (動画・大容量ファイル向け)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    OPcache 有効化 (opcache.enable)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    コンパイル済みコードのキャッシュで実行速度を大幅向上
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={opcacheEnabled}
                  onClick={() => setOpcacheEnabled((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                    opcacheEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform mt-0.5 ${
                      opcacheEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
              <p className="font-medium text-slate-900">セキュリティ上の重要ポイント</p>
              <p>
                本番環境では必ず <code className="font-mono text-slate-800">display_errors = Off</code> とし、エラー詳細は <code className="font-mono text-slate-800">log_errors = On</code> でサーバーログへ記録してください。
              </p>
            </div>
          </div>

          {/* Live Generated php.ini */}
          <div className="lg:col-span-7 space-y-3">
            <CodeBlock code={phpIniSnippet} language="ini" title="php.ini" />
            <p className="text-xs text-slate-500">
              現在読み込まれている php.ini のパスはターミナルで{' '}
              <code className="font-mono text-slate-700">php --ini</code>{' '}
              を実行すると確認できます。
            </p>
          </div>
        </div>
      </section>

      {/* Part 3: Composer, Built-in Server & VS Code */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Terminal className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3 className="text-lg font-semibold">03. Composer とオートロード</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            モダンPHPでは <code className="font-mono text-slate-800">require</code> を手書きせず、Composer の PSR-4 オートロード機能でクラスを自動解決します。
          </p>
          <CodeBlock
            title="composer.json + 初期化コマンド"
            language="bash"
            code={`# プロジェクト初期化とHTTPクライアント導入
composer init --no-interaction
composer require guzzlehttp/guzzle

# スクリプト先頭でオートローダを読み込む
# require __DIR__ . '/vendor/autoload.php';`}
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Terminal className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3 className="text-lg font-semibold">04. ビルトインサーバーとVS Code</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            ApacheやNginxを個別に設定しなくても、PHP標準のビルトインWebサーバーで即座にブラウザ確認が可能です。エディタは VS Code + <strong>PHP Intelephense</strong> 拡張が定番です。
          </p>
          <CodeBlock
            title="ローカル起動 & 動作確認"
            language="bash"
            code={`# 公開フォルダとエントリファイルを用意してからポート8000で起動
mkdir public
# public/index.php を作成後に実行
php -S localhost:8000 -t public

# 対話シェル (REPL) で1行ずつPHPを試す
php -a`}
          />
          <div className="pt-1">
            <button
              type="button"
              onClick={() =>
                onOpenSandboxWithCode(`<?php
echo "PHP バージョン: " . PHP_VERSION . "\\n";
echo "現在時刻: " . date("Y-m-d H:i:s") . "\\n";
echo "環境チェック完了！ブラウザ上でPHPが動作しています。\\n";`)
              }
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 underline underline-offset-4 cursor-pointer"
            >
              まずはブラウザ内のサンドボックスで動作確認を試す →
            </button>
          </div>
        </div>
      </section>

      {/* Part 4: Setup Progress Checklist */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              環境構築チェックリスト
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              完了した項目にチェックを入れると、学習進捗ダッシュボードに反映されます。
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {completedSetupCount} / {SETUP_MODULES.length} 完了
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {SETUP_MODULES.map((item) => {
            const done = completedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{item.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span className={done ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      {done ? '完了済み' : '未完了'}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600">{item.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleComplete(item.id)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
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
    </div>
  );
}
