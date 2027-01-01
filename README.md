# PHP Craft — PHP 8.5 / 8.6 総合学習スタジオ

**PHP Craft** は、プログラミング言語 **PHP（PHP 8.5 / 8.6）** を環境構築から基礎文法、Web API 連携、アンチパターン対策、主要フレームワーク、ブラウザ上でのコード実行まで一貫して学べるインタラクティブな学習用 Web アプリケーションです。

ローカルに PHP をインストールする前からブラウザ内で実際にコードを動かして挙動を確かめられ、学習の進捗はダッシュボードでリアルタイムに可視化されます。

---

## 対応バージョン・最新 LTS 情報（2027年1月時点・一次情報ベース）

| 対象 | 最新 / LTS バージョン | サポート・備考 | 一次情報（公式） |
| :--- | :--- | :--- | :--- |
| **PHP** | **PHP 8.6**（`8.6.1`） / **PHP 8.5**（`8.5.14`） | 各系統4年間サポート（8.6: 2030年末 / 8.5: 2029年末まで）。PHP 8.2 以前は EOL。 | [php.net/supported-versions.php](https://www.php.net/supported-versions.php) / [ChangeLog-8](https://www.php.net/ChangeLog-8.php) |
| **Ubuntu LTS** | **Ubuntu 26.04 LTS** (*Resolute Raccoon*) | 標準リポジトリに **PHP 8.5** を同梱（2031年5月まで標準サポート）。 | [ubuntu.com/about/release-cycle](https://ubuntu.com/about/release-cycle) |
| **Laravel** | **Laravel 13** | PHP 8.3–8.6 対応（セキュリティ修正 2028年3月17日まで）。LTS なし（年次リリース）。 | [laravel.com/docs/releases](https://laravel.com/docs/releases) |
| **Symfony** | **Symfony 7.4 LTS** / **Symfony 8.2** | 7.4 LTS は PHP 8.2+（バグ修正 2028年11月 / セキュリティ 2029年11月まで）。8.x は PHP 8.4+ 必須。 | [symfony.com/releases](https://symfony.com/releases) |
| **CakePHP** | **CakePHP 5.4** | PHP 8.2–8.5 対応（次期 6.x 開発中）。 | [cakephp.org](https://book.cakephp.org/5/en/installation.html) |
| **Slim** | **Slim 4.16** | PHP 7.4–8.6 対応（4.16.0 で PHP 8.6 対応）・PSR-7 / PSR-15 準拠。 | [slimframework.com](https://www.slimframework.com/) |
| **CodeIgniter 4** | **CodeIgniter 4.7**（`4.7.7`） | PHP 8.2+ 必須（`intl` / `mbstring` 必須）。 | [github.com/codeigniter4/CodeIgniter4](https://github.com/codeigniter4/CodeIgniter4/releases) |
| **Composer / Guzzle** | **Composer 2** / **Guzzle 8.x**（`8.9.1`） | Composer 2 は PHP 7.2.5+、Guzzle 8.x は PHP 7.4–8.6 対応。 | [getcomposer.org](https://getcomposer.org/download/) / [github.com/guzzle/guzzle](https://github.com/guzzle/guzzle/releases) |
| **Homebrew / Docker / Winget** | `php` (`8.6.1`) / `php:8.5-cli`・`8.6-cli` / `PHP.PHP.8.5` | macOS・コンテナ・Windows の公式配布パッケージ。 | [formulae.brew.sh](https://formulae.brew.sh/formula/php) / [docker-library/php](https://github.com/docker-library/php) / [microsoft/winget-pkgs](https://github.com/microsoft/winget-pkgs) |
| **Node.js**（本アプリ実行環境） | **Node.js 26 Active LTS** / **24 Maintenance LTS** | 26 LTS (*Lithium*) が Active LTS、24 (*Krypton*) / 22 (*Jod*) が Maintenance LTS、20 以前は EOL。 | [nodejs.org/en/about/previous-releases](https://nodejs.org/en/about/previous-releases) |

---

## 主な機能

### 1. 学習進捗ダッシュボード (`学習進捗`)
- **進捗サマリー（4指標）**: 全22モジュールに対する総合進捗率、完了レッスン数、残りモジュール数、サンドボックス実行回数を一覧表示します。
- **カリキュラム別マスタリー**: `環境構築` / `PHP 8 基礎文法と関数` / `Web API 利用と REST 構築` / `アンチパターンとコンパイラ最適化` / `主要フレームワーク比較` の5トラックごとの達成率をプログレスバーで管理します。
- **おすすめ次ステップ**: 未完了のモジュールを優先順に表示し、ワンクリックで学習を再開できます。
- **ローカル永続化**: 進捗・実行回数は `localStorage` に自動保存され、必要に応じて画面内から安全に初期化できます。

### 2. PHP 8.5 / 8.6 環境構築ガイド (`環境構築`)
- **公式サポート・ライフサイクル早見表**: PHP 8.6 / 8.5（アクティブ）、8.4 / 8.3（セキュリティ修正のみ）、8.2 以前（EOL）のサポート期限と位置づけを確認できます。
- **OS・環境別の導入手順**: `macOS (Homebrew)`、`Windows (Winget / WSL2)`、`Linux (Ubuntu 26.04 LTS / APT)`、`Docker (推奨・実務向け)` の4環境を切り替えて、コピー可能なインストール手順を確認できます。
- **対話型 `php.ini` コンフィギュレータ**: PHP 8.4+ 準拠（非推奨となった `E_STRICT` を除外）で、「開発環境 (Local)」と「本番環境 (Production)」の切り替えや、`date.timezone`・`memory_limit`・`upload_max_filesize`・`opcache.enable` を調整すると、設定スニペットがリアルタイムに生成されます。
- **周辺ツール解説**: Composer 2 によるパッケージ管理と PSR-4 オートロード、`php -S` ビルトインサーバー起動、VS Code 推奨拡張機能（PHP Intelephense）を紹介しています。
- **環境構築チェックリスト**: 4項目の完了チェックがダッシュボードの進捗に連動します。

### 3. PHP 基礎文法 & Web API 実践 (`文法・API`)
3つの学習トラックをタブで切り替えて学べます。

#### トラック A: PHP 8 基礎文法と組み込み関数（全6レッスン）
1. 変数・データ型と文字列操作（変数展開、`.` 連結、`str_contains` 等）
2. 配列・連想配列と配列操作関数（`foreach`、`array_filter`、`array_map`、スプレッド構文）
3. 制御構文とモダン PHP 8 の式（`===` 厳密比較、`match` 式、`??` Null合体演算子、`<=>`）
4. 関数・型宣言・アロー関数（型ヒント、可変長引数、アロー関数 `fn() =>`）
5. クラス・オブジェクト指向とコンストラクタ昇格（コンストラクタプロパティ昇格、`try / catch`）
6. Web セキュリティの基礎（`htmlspecialchars` による XSS 対策、PDO プリペアドステートメント）

> 各レッスンのサンプルコードには **「サンドボックスで実行」** ボタンがあり、そのままブラウザ実行環境へ読み込んで試せます。

#### トラック B: Web API の利用方法と REST 構築（全4モジュール + シミュレータ）
- **4つの実装ガイド**:
  1. Web API・REST 設計と PHP での JSON 処理（`json_encode` / `json_decode`）
  2. `cURL` 拡張機能による外部 API 呼び出し（ヘッダー、Bearer 認証、タイムアウト、ステータス取得）
  3. `Guzzle` HTTP クライアントによる実務的な API 連携
  4. PHP による REST API サーバー構築（`header()`、`php://input`、`http_response_code()`、バリデーション）
- **対話型 PHP API リクエストシミュレータ**:
  - `GET /api/v1/users`、`POST /api/v1/tasks`、`GET /api/v1/weather` のシナリオを選択可能
  - クエリパラメータ・JSON ボディ・`Authorization: Bearer` ヘッダーの有無を編集してテスト実行すると、`200 OK` / `201 Created` / `400` / `401` / `422` のレスポンスと、`PHP cURL` / `Guzzle HTTP` / `PHPサーバー側` の実装コードを同時に確認できます。

#### トラック C: アンチパターン・性能劣化とコンパイラ最適化（全18パターン）
- **言語を問わないプログラミング共通アンチパターン（6選）**: 異なるスコープでの変数名重複・シャドーイング（PHP `foreach` の上書き事故含む）、マジックナンバーと省略変数名、深いネスト（ガード節で改善）、グローバル状態と暗黙の副作用、例外の握りつぶし（空の `catch`）、コピペ重複ロジック（DRY 違反）とブール引数フラグ。
- **現在も確実に遅くなる・重くなる悪い実装（6選）**: N+1 クエリ問題、ループ内の `in_array()`（$O(N^2)$）、ループ内の `array_merge()` 連打、巨大データの全件メモリ展開（Generator `yield` で改善）、外部 API の同期直列呼び出し、単純検索への正規表現濫用と ReDoS。
- **コンパイラ / OPcache 最適化により解消された旧来の定説（6選）**: ダブルクォート変数展開 vs シングルクォート連結（`ROPE` / `FAST_CONCAT`）、`count()` / `strlen()` の専用オペコード化、配列の値渡し（Copy-on-Write により不要な参照渡し `&$arr` は逆効果）、`++$i` vs `$i++`、定数畳み込み（Constant Folding）、名前空間内の組み込み関数呼び出し（条件付き最適化の境界）。

### 4. PHP 主要フレームワーク比較 (`フレームワーク`)
代表的な5つの PHP フレームワークを最新バージョン・LTS ポリシー・対応 PHP 要件とあわせて比較しています。
- **Laravel 13**（フルスタック・Eloquent ORM・Blade・Artisan CLI / PHP 8.3–8.6）
- **Symfony 7.4 LTS / 8.2**（エンタープライズ・Doctrine ORM・Twig・DIコンテナ / 7.4 LTS は2029年11月までサポート）
- **CakePHP 5.4**（設定より規約 CoC・Bake による高速 CRUD 生成 / PHP 8.2–8.5）
- **Slim 4.16**（マイクロフレームワーク・PSR-7 / PSR-15 準拠・軽量 REST API / PHP 7.4–8.6）
- **CodeIgniter 4.7**（軽量 MVC・学習コストが低く高速動作 / PHP 8.2+）

**用途別絞り込み**（SaaS・Webアプリ / 大規模・基幹システム / 高速 REST API / 小規模・学習向け）、**インストールコマンド & ルーティング実装コードの比較**、**比較マトリクス表** を備えています。

### 5. インタラクティブ PHP コードサンドボックス (`コード実行`)
- **ブラウザ完結型の PHP 8 インタプリタ**（`src/engine/phpInterpreter.ts`）を内蔵し、バックエンドなしで即座にコードを実行できます。
- **便利なエディタ機能**: 行番号表示、`Tab` によるインデント挿入、`Ctrl + Enter`（Mac は `Cmd + Enter`）での即時実行、5種類のプリセットテンプレート切替に対応しています。
- **デバッグ支援**: 標準出力（stdout）、行番号付きの構文・実行エラー診断、実行時間（ms）、および実行後のトップレベル変数の型と値を確認できる **変数インスペクタ** を搭載しています。

---

## サンドボックスの対応構文・仕様

| カテゴリ | 主な対応内容 |
| :--- | :--- |
| **基本構文** | `<?php ... ?>`、`<?= ... ?>`、変数展開付きダブルクォート文字列、シングルクォート、コメント（`//`, `#`, `/* */`） |
| **データ型・演算子** | `int`, `float`, `string`, `bool`, `null`, 配列・連想配列、`+ - * / % ** .`, `== === != !== <=>`, `&& \|\| !`, `\| & ^`, `??`, `? :`, `(int)` 等キャスト |
| **制御構文** | `if / elseif / else`, `switch`, PHP 8 `match` 式, `for`, `while`, `do ... while`, `foreach ($arr as $k => $v)`, `break`, `continue`, `try / catch / throw` |
| **関数・OOP** | ユーザー定義関数（型宣言・デフォルト引数・可変長引数 `...$args`）、クロージャ (`use`)、アロー関数 (`fn() =>`)、`class`、コンストラクタプロパティ昇格、`?->` Nullsafe 演算子 |
| **組み込み関数（60種以上）** | `echo`, `var_dump`, `print_r`, `sprintf`, `printf`, `strlen`, `mb_strlen`, `trim`, `str_replace`, `substr`, `str_contains`, `explode`, `implode`, `htmlspecialchars`, `number_format`, `count`, `array_map`, `array_filter`, `array_reduce`, `array_merge`, `array_sum`, `in_array`, `sort`, `range`, `json_encode`, `json_decode`, `http_build_query`, `urlencode`, `base64_encode`, `date`, `time`, `isset`, `empty` 等 |

> **安全装置と制限事項**: ブラウザのフリーズを防ぐため、1回の実行につき最大 **25,000ステップ** で無限ループを検知して停止します。また、クライアントサイド実行エンジンであるため、ローカルファイル I/O・実ネットワーク通信（実際の `curl_exec`）・DB 接続（実際の PDO 通信）は対象外です（API 通信の検証には「API シミュレータ」をご利用ください）。

---

## 技術スタック

- **フロントエンド**: React 19 + TypeScript
- **ビルドツール**: Vite 8
- **スタイリング**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **アイコン**: Lucide React
- **フォント**: Plus Jakarta Sans / DM Sans / Noto Sans JP / JetBrains Mono
- **状態永続化**: Browser `localStorage`

---

## ディレクトリ構成

```text
.
├── index.html                        # HTMLエントリポイント・メタデータ・Google Fonts設定
├── metadata.json                     # アプリメタデータ
├── package.json                      # 依存関係およびnpmスクリプト
├── vite.config.ts                    # Vite設定
└── src/
    ├── main.tsx                      # Reactマウント処理
    ├── index.css                     # Tailwind CSS読み込み・フォント定義
    ├── App.tsx                       # アプリ全体レイアウト・ナビゲーション・ルーティング
    ├── types/
    │   └── learning.ts               # 学習トラック・進捗管理の型定義
    ├── hooks/
    │   └── useLearningProgress.ts    # localStorage連携の進捗管理カスタムフック
    ├── engine/
    │   └── phpInterpreter.ts         # ブラウザ内PHP 8教育用インタプリタ（字句解析・構文解析・評価器）
    ├── data/
    │   ├── phpContent.ts             # 環境構築・ライフサイクル・文法・API・フレームワーク・サンドボックス用教材データ
    │   └── performanceContent.ts     # アンチパターン・性能劣化・コンパイラ最適化データ（全18パターン）
    ├── components/
    │   ├── DashboardSection.tsx      # 学習進捗ダッシュボード
    │   ├── SetupSection.tsx          # ライフサイクル表・OS別インストール手順・php.iniコンフィギュレータ
    │   ├── CurriculumSection.tsx     # 基礎文法レッスン・APIガイド・対話型APIシミュレータ
    │   ├── PerformanceGuideView.tsx  # アンチパターン・性能劣化・コンパイラ最適化ガイド
    │   ├── FrameworksSection.tsx     # 主要5フレームワーク比較・LTS/PHP要件・用途別フィルタ
    │   ├── SandboxSection.tsx        # 2ペイン構成のPHPコードサンドボックス
    │   ├── CodeBlock.tsx             # コピー・サンドボックス起動付きコード表示コンポーネント
    │   └── SafeImage.tsx             # フォールバック付き画像表示コンポーネント
    └── assets/
        └── images/                   # アプリ内で使用するカスタムビジュアルアセット
```

---

## ローカル開発・ビルド手順

Node.js（推奨 v24 Maintenance LTS または v26 Active LTS 以上）がインストールされた環境で以下を実行します。

```bash
# 1. 依存パッケージのインストール
npm install

# 2. 開発サーバーの起動 (デフォルト http://127.0.0.1:3000 — ローカルからのアクセスのみ許可)
npm run dev

# ポート番号を変更して起動する場合（環境変数 PORT または --port 引数に対応）
PORT=8080 npm run dev
# または
npm run dev -- --port 8080

# 3. TypeScript の型チェック
npm run lint

# 4. 本番用ビルド (dist/ へ出力)
npm run build

# 5. 本番ビルドのローカルプレビュー (デフォルト http://127.0.0.1:3000 — PORT 指定可)
npm run preview
```

> **ローカル環境のアクセス制限について**: ローカル実行時（`npm run dev` / `npm run preview`）は、Vite サーバーのバインド先が `127.0.0.1`（ループバック）に限定され、`allowedHosts`（`localhost` / `127.0.0.1` / `[::1]`）およびアクセス制御ミドルウェアにより、ローカル以外からの接続は `403 Forbidden` で拒否されます。

### 外部からアクセスさせるための設定方法

同一 LAN 内のスマートフォン・別 PC から動作確認したい場合や、独自ドメイン / リバースプロキシ経由で公開したい場合は、以下のいずれかの手順で外部アクセスを明示的に許可します。

#### 1. 環境変数で一時的に外部アクセスを許可する（推奨）

`ALLOW_EXTERNAL_ACCESS=true` を指定して起動すると、バインド先が `0.0.0.0` に切り替わり、ローカル限定ガードが解除されます。

```bash
# macOS / Linux (開発サーバー)
ALLOW_EXTERNAL_ACCESS=true npm run dev

# macOS / Linux (本番ビルドのプレビュー)
ALLOW_EXTERNAL_ACCESS=true npm run preview

# Windows (PowerShell)
$env:ALLOW_EXTERNAL_ACCESS="true"; npm run dev
```

特定のホスト名・IP アドレスのみ許可したい場合は、`ALLOWED_HOSTS` にカンマ区切りで指定してください（DNS リバインディング対策になります）。

```bash
ALLOW_EXTERNAL_ACCESS=true ALLOWED_HOSTS="192.168.1.20,dev.example.com" npm run dev
```

起動後、ホストマシンのローカル IP アドレスを確認し、外部端末のブラウザから `http://<ホストのIPアドレス>:3000` へアクセスします。

#### 2. 本番公開（静的ファイル配信・リバースプロキシ経由）

インターネットへ恒常的に公開する場合は、開発サーバー（`npm run dev`）ではなく、`npm run build` で生成された `dist/` を Nginx や Cloudflare Pages / Vercel などの静的ホスティングまたはリバースプロキシで配信してください。

```nginx
server {
    listen 80;
    server_name php-craft.example.com;
    root /var/www/php-craft/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### 3. ファイアウォール・Docker / PHP 学習環境側の設定ポイント
- **OS ファイアウォール**: 外部端末からポート `3000`（または `80` / `443`）へ到達できるよう、macOS ファイアウォール / Windows Defender ファイアウォール / Ubuntu `ufw` で対象ポートの受信を許可してください。
- **学習用 Docker (`compose.yaml`)**: アプリ内の Docker ガイドは安全のため `127.0.0.1:8000:8000` を記載しています。LAN 内からアクセスさせたい場合のみ `ports` を `"8000:8000"` に変更してください。
- **PHP ビルトインサーバー**: ローカル確認時は `php -S localhost:8000 -t public`、LAN 内共有時は `php -S 0.0.0.0:8000 -t public` を使用します（本番環境では使用しないでください）。

---

## ライセンス

Apache-2.0
