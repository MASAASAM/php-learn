# PHP Craft — PHP 8.3 総合学習スタジオ

**PHP Craft** は、プログラミング言語 **PHP（PHP 8.x）** を環境構築から基礎文法、Web API 連携、主要フレームワーク、ブラウザ上でのコード実行、自動採点クイズまで一貫して学べるインタラクティブな学習用 Web アプリケーションです。

ローカルに PHP をインストールする前からブラウザ内で実際にコードを動かして挙動を確かめられ、学習の進捗やクイズの成績はダッシュボードでリアルタイムに可視化されます。

---

## 主な機能

### 1. 学習進捗ダッシュボード (`学習進捗`)
- **進捗サマリー（4指標）**: 全19モジュールに対する総合進捗率、完了レッスン数、クイズ平均正答率、サンドボックス実行回数を一覧表示します。
- **カリキュラム別マスタリー**: `環境構築` / `PHP 8 基礎文法と関数` / `Web API 利用と REST 構築` / `主要フレームワーク比較` の4トラックごとの達成率をプログレスバーで管理します。
- **おすすめ次ステップ**: 未完了のモジュールを優先順に表示し、ワンクリックで学習を再開できます。
- **クイズ受験履歴**: 実施日時・出題分野・正解数・正答率を一覧で確認できます。
- **ローカル永続化**: 進捗・受験履歴・実行回数は `localStorage` に自動保存され、必要に応じて画面内から安全に初期化できます。

### 2. PHP 8.3 環境構築ガイド (`環境構築`)
- **OS・環境別の導入手順**: `macOS (Homebrew)`、`Windows (Winget / XAMPP)`、`Linux (Ubuntu / APT)`、`Docker (推奨・実務向け)` の4環境を切り替えて、コピー可能なインストール手順を確認できます。
- **対話型 `php.ini` コンフィギュレータ**: 「開発環境 (Local)」と「本番環境 (Production)」の切り替えや、`date.timezone`・`memory_limit`・`upload_max_filesize`・`opcache.enable` を調整すると、設定スニペットがリアルタイムに生成されます。
- **周辺ツール解説**: Composer によるパッケージ管理と PSR-4 オートロード、`php -S` ビルトインサーバー起動、VS Code 推奨拡張機能（PHP Intelephense）を紹介しています。
- **環境構築チェックリスト**: 4項目の完了チェックがダッシュボードの進捗に連動します。

### 3. PHP 基礎文法 & Web API 実践 (`文法・API`)
2つの学習トラックをタブで切り替えて学べます。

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

### 4. PHP 主要フレームワーク比較 (`フレームワーク`)
代表的な5つの PHP フレームワークを詳細に比較しています。
- **Laravel**（フルスタック・Eloquent ORM・Blade・Artisan CLI）
- **Symfony**（エンタープライズ・Doctrine ORM・Twig・DIコンテナ / モジュラー設計）
- **CakePHP**（設定より規約 CoC・Bake による高速 CRUD 生成）
- **Slim**（マイクロフレームワーク・PSR-7 / PSR-15 準拠・軽量 REST API）
- **CodeIgniter 4**（軽量 MVC・学習コストが低く高速動作）

**用途別絞り込み**（SaaS・Webアプリ / 大規模・基幹システム / 高速 REST API / 小規模・学習向け）、**インストールコマンド & ルーティング実装コードの比較**、**比較マトリクス表** を備えています。

### 5. PHP 理解度クイズ (`クイズ`)
- **全24問を収録**: `基礎文法・PHP 8`、`関数・配列操作`、`API・Webセキュリティ`、`フレームワーク・Composer` の4分野 × 3難易度（初級・中級・実践）でフィルタリング可能。
- **自動採点と即時解説**: 回答直後に正誤判定と詳しい解説を表示し、終了時には正答率・分野別内訳・解答レビューを出力します。

### 6. インタラクティブ PHP コードサンドボックス (`コード実行`)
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
    │   └── learning.ts               # 学習トラック・クイズ・進捗管理の型定義
    ├── hooks/
    │   └── useLearningProgress.ts    # localStorage連携の進捗管理カスタムフック
    ├── engine/
    │   └── phpInterpreter.ts         # ブラウザ内PHP 8教育用インタプリタ（字句解析・構文解析・評価器）
    ├── data/
    │   ├── phpContent.ts             # 環境構築・文法・API・フレームワーク・サンドボックス用教材データ
    │   └── quizData.ts               # 全24問のPHPクイズ問題集
    ├── components/
    │   ├── DashboardSection.tsx      # 学習進捗ダッシュボード
    │   ├── SetupSection.tsx          # OS別インストール手順・php.iniコンフィギュレータ
    │   ├── CurriculumSection.tsx     # 基礎文法レッスン・APIガイド・対話型APIシミュレータ
    │   ├── FrameworksSection.tsx     # 主要5フレームワーク比較・用途別フィルタ
    │   ├── QuizSection.tsx           # 自動採点クイズエンジン
    │   ├── SandboxSection.tsx        # 2ペイン構成のPHPコードサンドボックス
    │   ├── CodeBlock.tsx             # コピー・サンドボックス起動付きコード表示コンポーネント
    │   └── SafeImage.tsx             # フォールバック付き画像表示コンポーネント
    └── assets/
        └── images/                   # アプリ内で使用するカスタムビジュアルアセット
```

---

## ローカル開発・ビルド手順

Node.js（推奨 v20 以上）がインストールされた環境で以下を実行します。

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
