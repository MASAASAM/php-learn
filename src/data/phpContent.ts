import type { LearningModuleItem } from '../types/learning';
import { PERFORMANCE_MODULES } from './performanceContent';

export const ASSETS = {
  heroStudio: '/src/assets/images/hero_php_studio_1798493619466.jpg',
  apiArchitecture: '/src/assets/images/diagram_api_architecture_1798493620038.jpg',
  frameworkEcosystem: '/src/assets/images/diagram_framework_ecosystem_1798493619418.jpg',
};

// ============================================================================
// Setup & Installation Guides
// ============================================================================

export type OsPlatform = 'macos' | 'windows' | 'linux' | 'docker';

export interface SetupStep {
  title: string;
  description: string;
  command: string;
  note?: string;
}

export const SETUP_PLATFORM_GUIDES: Record<
  OsPlatform,
  {
    label: string;
    subtitle: string;
    recommendedFor: string;
    steps: SetupStep[];
  }
> = {
  macos: {
    label: 'macOS (Homebrew)',
    subtitle: 'Homebrewを利用して最新のPHP 8.3とComposerを最短で導入します。',
    recommendedFor: 'Macユーザー・個人学習・Laravel開発に最適',
    steps: [
      {
        title: '1. Homebrewの更新とPHP 8.3のインストール',
        description: 'パッケージマネージャHomebrew経由で最新の安定版PHPを導入します。',
        command: `brew update\nbrew install php@8.3`,
        note: 'Apple Silicon (M1/M2/M3/M4) 環境では /opt/homebrew/bin に配置されます。',
      },
      {
        title: '2. パス (PATH) の設定と反映',
        description: 'ターミナルで常に最新のPHPが参照されるようにシェル設定ファイルへ追記します。',
        command: `echo 'export PATH="/opt/homebrew/opt/php@8.3/bin:$PATH"' >> ~/.zshrc\necho 'export PATH="/opt/homebrew/opt/php@8.3/sbin:$PATH"' >> ~/.zshrc\nsource ~/.zshrc`,
      },
      {
        title: '3. インストール確認とComposerの導入',
        description: 'PHPのバージョンと、PHP標準のパッケージ管理ツールComposerをインストールします。',
        command: `php -v\nbrew install composer\ncomposer -V`,
        note: 'PHP 8.3.x および Composer 2.x が表示されれば準備完了です。',
      },
    ],
  },
  windows: {
    label: 'Windows (Winget / XAMPP)',
    subtitle: 'Windows標準のwingetまたはオールインワン環境のXAMPPでPHP環境を構築します。',
    recommendedFor: 'Windows環境・MySQLやApacheをまとめて動かしたい初心者向け',
    steps: [
      {
        title: '1. XAMPP または Winget でPHPをインストール',
        description: 'PowerShellからWingetを使うか、XAMPP公式サイトからPHP 8.2+対応インストーラを実行します。',
        command: `# WingetでPHP本体とComposerを導入する場合\nwinget install PHP.PHP.8.3\nwinget install Composer.Composer\n\n# または XAMPP を導入する場合\nwinget install ApacheFriends.Xampp.8.2`,
        note: 'XAMPPを選んだ場合は C:\\xampp\\php に実行ファイルが配置されます。',
      },
      {
        title: '2. 環境変数 PATH への追加（XAMPP使用時）',
        description: 'どのディレクトリからでも php コマンドを実行できるように環境変数を登録します。',
        command: `# PowerShell（管理者）でユーザー環境変数PATHへ追加\n[Environment]::SetEnvironmentVariable(\n  "Path",\n  $env:Path + ";C:\\xampp\\php",\n  "User"\n)`,
        note: '設定後はPowerShellやVS Codeを再起動してください。',
      },
      {
        title: '3. 動作確認とphp.iniの配置確認',
        description: '実行バージョンと、現在読み込まれている設定ファイル php.ini の場所を確認します。',
        command: `php -v\nphp --ini`,
      },
    ],
  },
  linux: {
    label: 'Linux (Ubuntu / APT)',
    subtitle: 'Ondrej PPAリポジトリを使用してUbuntu/Debianへ最新PHPと主要拡張機能を導入します。',
    recommendedFor: 'WSL2 (Windows Subsystem for Linux) や本番Linuxサーバー構築向け',
    steps: [
      {
        title: '1. PHP公式PPAリポジトリの追加',
        description: 'Ubuntu標準リポジトリより新しいPHP 8.3をインストールするためPPAを追加します。',
        command: `sudo apt update\nsudo apt install -y software-properties-common\nsudo add-apt-repository ppa:ondrej/php -y\nsudo apt update`,
      },
      {
        title: '2. PHP 8.3と実務必須の拡張モジュールを導入',
        description: 'API通信(curl)、日本語処理(mbstring)、DB接続(mysql/sqlite3)、XML処理を一括導入します。',
        command: `sudo apt install -y php8.3 php8.3-cli php8.3-mbstring php8.3-curl \\\n  php8.3-xml php8.3-zip php8.3-mysql php8.3-sqlite3`,
      },
      {
        title: '3. Composerのグローバルインストール',
        description: '公式インストーラでComposerを導入し、/usr/local/bin に配置します。',
        command: `curl -sS https://getcomposer.org/installer | php\nsudo mv composer.phar /usr/local/bin/composer\nphp -v && composer -V`,
      },
    ],
  },
  docker: {
    label: 'Docker (推奨・実務向け)',
    subtitle: 'OSを汚さずにPHP 8.3・Nginx・MySQLの再現性の高い開発環境を立ち上げます。',
    recommendedFor: 'チーム開発・本番と同じLinux環境で学習したい方に最適',
    steps: [
      {
        title: '1. compose.yaml の作成',
        description: 'プロジェクト直下に compose.yaml を作成し、PHP-FPMとNginxコンテナを定義します。',
        command: `services:\n  app:\n    image: php:8.3-cli\n    working_dir: /var/www/html\n    volumes:\n      - ./:/var/www/html\n    ports:\n      - "127.0.0.1:8000:8000"\n    command: php -S 0.0.0.0:8000 -t public`,
        note: '127.0.0.1:8000:8000 と指定することで、ホストOSのローカルからのアクセスのみを許可します。',
      },
      {
        title: '2. コンテナの起動とアクセス確認',
        description: 'Docker Desktop起動後、1コマンドでPHPローカルサーバーが立ち上がります。',
        command: `docker compose up -d\n# ブラウザで http://localhost:8000 にアクセス`,
      },
      {
        title: '3. コンテナ内でのComposer実行',
        description: 'ホスト側にPHPを入れなくても、公式Composerイメージで依存パッケージを管理できます。',
        command: `docker run --rm -v "$(pwd):/app" composer:2 require guzzlehttp/guzzle`,
      },
    ],
  },
};

export interface SetupChecklistModule {
  id: string;
  title: string;
  summary: string;
  duration: string;
  level: string;
}

export const SETUP_MODULES: SetupChecklistModule[] = [
  {
    id: 'setup-install',
    title: 'PHP 8.3 本体のインストールとPATH設定',
    summary: 'お使いのOSまたはDocker環境で php -v が応答する状態にします。',
    duration: '約10分',
    level: '初級',
  },
  {
    id: 'setup-phpini',
    title: 'php.ini のタイムゾーン・エラー出力設定',
    summary: 'Asia/Tokyo、UTF-8、開発時のエラー表示と本番時の非表示を切り替えます。',
    duration: '約5分',
    level: '初級',
  },
  {
    id: 'setup-composer',
    title: 'Composer と PSR-4 オートロード設定',
    summary: 'composer.json を初期化し、外部ライブラリと自作クラスを自動読み込みします。',
    duration: '約8分',
    level: '初級',
  },
  {
    id: 'setup-server',
    title: 'ビルトインサーバー起動とVS Code拡張導入',
    summary: 'php -S localhost:8000 での即時確認と Intelephense による補完を整えます。',
    duration: '約5分',
    level: '初級',
  },
];

// ============================================================================
// Core PHP Syntax & Functions Lessons
// ============================================================================

export interface SyntaxLesson {
  id: string;
  number: string;
  title: string;
  level: string;
  duration: string;
  summary: string;
  keyPoints: string[];
  code: string;
  runnableInSandbox: boolean;
}

export const SYNTAX_LESSONS: SyntaxLesson[] = [
  {
    id: 'syntax-basics',
    number: '01',
    title: '変数・データ型と文字列操作',
    level: '初級',
    duration: '約10分',
    summary:
      'PHPの変数はすべて $ から始まり、動的型付けでありながらPHP 8では厳格な型宣言も活用できます。ダブルクォート内では変数が展開され、結合にはドット演算子 (.) を使います。',
    keyPoints: [
      '変数は $userName のようにドル記号を先頭に付ける（大文字・小文字を区別）',
      'ダブルクォート "..." は変数展開・\\n 解釈あり、シングルクォート \'...\' はそのまま出力',
      '文字列の連結は + ではなくドット演算子 (.) を使用',
      'str_contains / str_starts_with / mb_strlen など豊富な文字列関数を標準搭載',
    ],
    code: `<?php
$language = "PHP";
$version = 8.3;
$isModern = true;

// ダブルクォート内での変数展開とドット連結
echo "言語: {$language} " . $version . "\\n";

$greeting = "  hello, modern php world!  ";
$cleaned = ucfirst(trim($greeting));

echo "整形後: $cleaned\\n";
echo "文字数: " . strlen($cleaned) . "\\n";
echo "phpを含むか: " . (str_contains($cleaned, "php") ? "はい" : "いいえ") . "\\n";`,
    runnableInSandbox: true,
  },
  {
    id: 'syntax-arrays',
    number: '02',
    title: '配列・連想配列と配列操作関数',
    level: '初級',
    duration: '約12分',
    summary:
      'PHPの配列は「順序付きマップ」として設計されており、数値添字のリストとキー・バリュー形式の連想配列を統一的に扱えます。実務では foreach と array_map / array_filter の組み合わせが頻出します。',
    keyPoints: [
      '[] 短縮構文で配列・連想配列を作成（キー => 値）',
      'foreach ($list as $key => $value) で安全に反復処理',
      'array_filter / array_map / array_reduce で宣言的なデータ加工が可能',
      'スプレッド演算子 [...$a, ...$b] による配列マージ',
    ],
    code: `<?php
$courses = [
    ["title" => "PHP基礎", "price" => 2400, "published" => true],
    ["title" => "Laravel実践", "price" => 3800, "published" => true],
    ["title" => "下書き講座", "price" => 1500, "published" => false],
];

// 公開済みの講座だけ抽出し、税込価格を計算
$published = array_filter($courses, fn($c) => $c["published"]);
$withTax = array_map(fn($c) => [
    "title" => $c["title"],
    "total" => (int)($c["price"] * 1.1),
], $published);

foreach ($withTax as $item) {
    echo "{$item['title']}: ¥" . number_format($item["total"]) . "\\n";
}`,
    runnableInSandbox: true,
  },
  {
    id: 'syntax-control',
    number: '03',
    title: '制御構文とモダンPHP 8の式 (match / ??)',
    level: '初級',
    duration: '約10分',
    summary:
      '条件分岐では暗黙の型変換によるバグを防ぐ厳密比較 (===) が鉄則です。PHP 8の match 式は switch と異なり厳密比較を行い、値を直接返せるため非常に簡潔に書けます。',
    keyPoints: [
      '比較は原則 === / !== を使用（== は "0" == false が true になる罠がある）',
      'match 式は break 不要・厳密比較 (===)・戻り値をそのまま代入可能',
      'Null合体演算子 (??) で未定義や null 時のデフォルト値を安全に設定',
      '宇宙船演算子 (<=>) はソート時の大小比較 (-1, 0, 1) に便利',
    ],
    code: `<?php
$statusCodes = [200, 201, 404, 500];

foreach ($statusCodes as $code) {
    $label = match ($code) {
        200, 201 => "成功 (OK / Created)",
        400, 404 => "クライアントエラー",
        500 => "サーバー内部エラー",
        default => "その他のステータス",
    };
    echo "HTTP {$code}: {$label}\\n";
}

// Null合体演算子 (??) の活用
$config = ["timeout" => 30];
$retries = $config["retries"] ?? 3;
echo "リトライ上限: {$retries}回\\n";`,
    runnableInSandbox: true,
  },
  {
    id: 'syntax-functions',
    number: '04',
    title: '関数・型宣言・アロー関数',
    level: '中級',
    duration: '約12分',
    summary:
      '引数と戻り値に型を明示することでバグを早期発見できます。PHP 7.4以降のアロー関数 (fn) は外側の変数を自動キャプチャし、コールバック処理を1行で記述できます。',
    keyPoints: [
      '引数型・デフォルト引数・戻り値型 (int, string, array など) を明示',
      '可変長引数 (...$numbers) で任意の個数の引数を受け取る',
      '無名関数は use ($var) で外部変数をキャプチャ、アロー関数 fn() => は自動キャプチャ',
      '名前付き引数 (PHP 8.0+) で引数の意味を明確化',
    ],
    code: `<?php
function calcSummary(string $label, float ...$scores): string {
    $count = count($scores);
    $avg = $count > 0 ? array_sum($scores) / $count : 0;
    return sprintf("%s: %d件 / 平均 %.1f点", $label, $count, $avg);
}

echo calcSummary("PHPテスト", 82, 95, 78, 91) . "\\n";

// アロー関数で外部変数 ($taxRate) を自動キャプチャ
$taxRate = 1.1;
$prices = [1000, 2500, 4000];
$taxed = array_map(fn($p) => (int)round($p * $taxRate), $prices);

echo "税込価格一覧: " . implode(", ", $taxed) . "\\n";`,
    runnableInSandbox: true,
  },
  {
    id: 'syntax-oop',
    number: '05',
    title: 'クラス・オブジェクト指向とコンストラクタ昇格',
    level: '中級',
    duration: '約15分',
    summary:
      'LaravelやSymfonyなどモダンなPHP開発はオブジェクト指向が基盤です。PHP 8のコンストラクタプロパティ昇格を使うと、クラス定義のボイラープレートを大幅に削減できます。',
    keyPoints: [
      'コンストラクタ引数に public/private を付けるだけでプロパティ宣言と代入を同時実行',
      '$this->property でインスタンス自身のプロパティやメソッドへアクセス',
      'try / catch と throw new Exception() による構造化された例外処理',
      '実務では1ファイル1クラス・PSR-4準拠の名前空間 (namespace) で整理',
    ],
    code: `<?php
class Developer {
    public function __construct(
        public string $name,
        public string $framework = "Laravel",
        public int $years = 1
    ) {}

    public function introduce(): string {
        return "{$this->name}（{$this->framework}歴 {$this->years}年）";
    }
}

$dev = new Developer("佐藤 健太", "Laravel", 3);
echo $dev->introduce() . "\\n";

try {
    if ($dev->years < 5) {
        throw new Exception("シニア枠には実務5年以上が必要です");
    }
} catch (Exception $e) {
    echo "補足した例外: " . $e->getMessage() . "\\n";
}`,
    runnableInSandbox: true,
  },
  {
    id: 'syntax-security',
    number: '06',
    title: 'Webセキュリティの基礎 (XSS対策・PDO)',
    level: '実践',
    duration: '約12分',
    summary:
      'Webアプリケーションではユーザー入力を絶対に信頼してはいけません。HTML出力時のエスケープ (XSS対策) と、SQL実行時のプリペアドステートメント (SQLインジェクション対策) は必須の知識です。',
    keyPoints: [
      'HTML出力には必ず htmlspecialchars($str, ENT_QUOTES, "UTF-8") を適用',
      'データベース操作は文字列連結せず PDO のプリペアドステートメント (:email など) を使用',
      'パスワード保存には md5/sha1 ではなく password_hash() / password_verify() を使用',
      'フォーム送信にはCSRFトークン検証を組み込む',
    ],
    code: `<?php
// 1. XSS対策: 悪意あるスクリプト文字列を安全にエスケープ
$userInput = '<script>alert("XSS")</script>こんにちは';
$safeOutput = htmlspecialchars($userInput, ENT_QUOTES);

echo "エスケープ前: " . $userInput . "\\n";
echo "エスケープ後: " . $safeOutput . "\\n";

// 2. PDOプリペアドステートメントの安全な記法イメージ
$sql = "SELECT id, name FROM users WHERE email = :email";
$params = ["email" => "taro@example.com"];
echo "実行クエリ: {$sql}\\n";
echo "バインド値: " . json_encode($params, JSON_UNESCAPED_UNICODE) . "\\n";`,
    runnableInSandbox: true,
  },
];

// ============================================================================
// API Usage & Server Construction Guides
// ============================================================================

export interface ApiLesson {
  id: string;
  number: string;
  title: string;
  direction: '基礎概念' | 'クライアント実装' | 'サーバー実装';
  duration: string;
  summary: string;
  details: string[];
  code: string;
  sandboxCode?: string;
}

export const API_LESSONS: ApiLesson[] = [
  {
    id: 'api-rest-json',
    number: '01',
    title: 'Web API・REST設計とPHPでのJSON処理',
    direction: '基礎概念',
    duration: '約8分',
    summary:
      'Web APIはHTTPメソッド (GET / POST / PUT / DELETE) とJSONデータを用いて、フロントエンドや外部サービスとデータをやり取りする仕組みです。PHPでは json_encode / json_decode が標準搭載されています。',
    details: [
      'GET: リソース取得 / POST: 新規作成 / PUT・PATCH: 更新 / DELETE: 削除',
      'json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) で日本語をそのまま整形出力',
      'json_decode($json, true) の第2引数に true を渡すと連想配列として扱える',
      'ステータスコード (200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 404 Not Found) を適切に返す',
    ],
    code: `<?php
// PHP配列 → JSON文字列（APIレスポンス生成）
$payload = [
    "status" => "ok",
    "user" => [
        "id" => 101,
        "name" => "山田 花子",
        "roles" => ["editor", "reviewer"],
    ],
];

$json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
echo "--- 生成したJSON ---\\n" . $json . "\\n\\n";

// JSON文字列 → PHP連想配列（APIレスポンス解析）
$decoded = json_decode($json, true);
echo "取得したユーザー名: " . $decoded["user"]["name"] . "\\n";
echo "ロール一覧: " . implode(" / ", $decoded["user"]["roles"]) . "\\n";`,
    sandboxCode: `<?php
$payload = [
    "status" => "ok",
    "user" => [
        "id" => 101,
        "name" => "山田 花子",
        "roles" => ["editor", "reviewer"],
    ],
];

$json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
echo "--- 生成したJSON ---\\n" . $json . "\\n\\n";

$decoded = json_decode($json, true);
echo "取得したユーザー名: " . $decoded["user"]["name"] . "\\n";
echo "ロール一覧: " . implode(" / ", $decoded["user"]["roles"]) . "\\n";`,
  },
  {
    id: 'api-curl',
    number: '02',
    title: 'cURL拡張機能による外部API呼び出し',
    direction: 'クライアント実装',
    duration: '約10分',
    summary:
      '追加ライブラリなしで外部APIへHTTPリクエストを送信できるのがPHP標準の cURL 拡張です。タイムアウト設定・認証ヘッダー・HTTPステータス検証まで細かく制御できます。',
    details: [
      'CURLOPT_RETURNTRANSFER => true を指定しないとレスポンスが標準出力にそのまま出力される',
      'CURLOPT_TIMEOUT で必ずタイムアウト秒数を設定し、外部障害によるハングを防ぐ',
      'Authorization: Bearer <TOKEN> と Content-Type: application/json を CURLOPT_HTTPHEADER で指定',
      'curl_getinfo($ch, CURLINFO_HTTP_CODE) でHTTPステータスコードを確認',
    ],
    code: `<?php
$ch = curl_init("https://api.example.com/v1/articles");

$body = json_encode([
    "title" => "PHP 8.3 API入門",
    "tags"  => ["php", "rest"],
], JSON_UNESCAPED_UNICODE);

curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => $body,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
    CURLOPT_HTTPHEADER     => [
        "Content-Type: application/json",
        "Authorization: Bearer YOUR_API_TOKEN",
    ],
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($response === false) {
    throw new RuntimeException("通信エラー: " . curl_error($ch));
}
curl_close($ch);

$data = json_decode($response, true);
echo "HTTP {$httpCode}: 記事ID " . ($data["id"] ?? "不明");`,
    sandboxCode: `<?php
// ブラウザサンドボックス用: APIリクエストボディとレスポンス解析のシミュレーション
$requestBody = json_encode([
    "title" => "PHP 8.3 API入門",
    "tags"  => ["php", "rest"],
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

echo "送信するJSONボディ:\\n{$requestBody}\\n\\n";

// 外部APIから返ってきた想定のJSON
$mockResponse = '{"id": 42, "status": "created", "title": "PHP 8.3 API入門"}';
$data = json_decode($mockResponse, true);
echo "HTTP 201: 作成された記事ID = {$data['id']} ({$data['title']})\\n";`,
  },
  {
    id: 'api-guzzle',
    number: '03',
    title: 'Guzzle HTTPクライアントによる実務的なAPI連携',
    direction: 'クライアント実装',
    duration: '約10分',
    summary:
      '実務のPHP開発（およびLaravelのHttpファサード内部）で事実上の標準となっているのが Guzzle です。Composerで導入でき、オブジェクト指向で直感的な非同期・リトライ・例外処理が書けます。',
    details: [
      'composer require guzzlehttp/guzzle で即座に導入可能',
      'base_uri や共通ヘッダーを Client インスタンスに集約できる',
      'json オプションに配列を渡すだけで自動的に JSON エンコード＆Content-Type 付与',
      '4xx / 5xx レスポンスを ClientException / ServerException として明確に捕捉できる',
    ],
    code: `<?php
require __DIR__ . '/vendor/autoload.php';

use GuzzleHttp\\Client;
use GuzzleHttp\\Exception\\RequestException;

$client = new Client([
    'base_uri' => 'https://api.example.com/v1/',
    'timeout'  => 5.0,
    'headers'  => [
        'Accept'        => 'application/json',
        'Authorization' => 'Bearer ' . getenv('SERVICE_API_TOKEN'),
    ],
]);

try {
    $res = $client->request('GET', 'users', [
        'query' => ['role' => 'admin', 'limit' => 20],
    ]);
    $users = json_decode($res->getBody()->getContents(), true);
    echo "取得件数: " . count($users['data']);
} catch (RequestException $e) {
    error_log("API呼び出し失敗: " . $e->getMessage());
}`,
    sandboxCode: `<?php
// クエリパラメータ生成 (http_build_query) の動作を確認
$baseUri = "https://api.example.com/v1/users";
$query = ["role" => "admin", "limit" => 20, "sort" => "desc"];
$url = $baseUri . "?" . http_build_query($query);

echo "組み立てたリクエストURL:\\n{$url}\\n";`,
  },
  {
    id: 'api-server',
    number: '04',
    title: 'PHPでREST APIエンドポイントを構築する',
    direction: 'サーバー実装',
    duration: '約12分',
    summary:
      'PHP自身がAPIサーバーとしてJSONを返す側の実装パターンです。リクエストメソッドの振り分け、php://input からのJSONボディ読み取り、適切なヘッダーとHTTPステータスコードの返却を行います。',
    details: [
      'header("Content-Type: application/json; charset=utf-8") を必ず出力前に送信',
      'JSONのPOSTボディは $_POST ではなく file_get_contents("php://input") で読み取る',
      'http_response_code(201) や http_response_code(422) で処理結果を明示',
      'SPA等からの別オリジンアクセスには CORS ヘッダー (Access-Control-Allow-Origin) を適切に設計',
    ],
    code: `<?php
header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true);

    if (empty($input['name']) || empty($input['email'])) {
        http_response_code(422);
        echo json_encode([
            'error' => 'name と email は必須項目です',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // DB保存処理（実務ではPDOやEloquentを使用）
    http_response_code(201);
    echo json_encode([
        'id'    => 105,
        'name'  => $input['name'],
        'email' => $input['email'],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method Not Allowed']);`,
    sandboxCode: `<?php
// APIサーバーのバリデーションとJSONレスポンス生成ロジックを試す
function handleCreateUser(array $input): array {
    if (empty($input["name"]) || empty($input["email"])) {
        return [
            "httpCode" => 422,
            "body" => ["error" => "name と email は必須項目です"],
        ];
    }
    return [
        "httpCode" => 201,
        "body" => [
            "id" => 105,
            "name" => $input["name"],
            "email" => $input["email"],
        ],
    ];
}

$res1 = handleCreateUser(["name" => "鈴木 一郎", "email" => "suzuki@example.com"]);
echo "成功時 (HTTP {$res1['httpCode']}):\\n";
echo json_encode($res1["body"], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\\n\\n";

$res2 = handleCreateUser(["name" => ""]);
echo "エラー時 (HTTP {$res2['httpCode']}):\\n";
echo json_encode($res2["body"], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\\n";`,
  },
];

// ============================================================================
// Interactive API Simulator Scenarios
// ============================================================================

export interface ApiScenario {
  id: string;
  label: string;
  method: 'GET' | 'POST';
  endpoint: string;
  requiresAuth: boolean;
  defaultQuery?: { key: string; value: string };
  defaultBody?: string;
  description: string;
}

export const API_SIMULATOR_SCENARIOS: ApiScenario[] = [
  {
    id: 'get-users',
    label: 'GET /api/v1/users',
    method: 'GET',
    endpoint: 'https://api.phpcraft.dev/v1/users',
    requiresAuth: false,
    defaultQuery: { key: 'role', value: 'engineer' },
    description: 'クエリパラメータで絞り込んだユーザー一覧をJSON配列で取得します。',
  },
  {
    id: 'post-task',
    label: 'POST /api/v1/tasks',
    method: 'POST',
    endpoint: 'https://api.phpcraft.dev/v1/tasks',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        title: 'LaravelでREST APIを実装する',
        priority: 'high',
        estimatedHours: 4,
      },
      null,
      2
    ),
    description: 'Bearer認証付きでJSONペイロードを送信し、新規タスクを作成します（201 Created）。',
  },
  {
    id: 'get-weather',
    label: 'GET /api/v1/weather',
    method: 'GET',
    endpoint: 'https://api.phpcraft.dev/v1/weather',
    requiresAuth: false,
    defaultQuery: { key: 'city', value: 'Tokyo' },
    description: '外部天気APIに都市名を渡して現在の気象データJSONを取得する典型例です。',
  },
];

// ============================================================================
// Famous PHP Frameworks
// ============================================================================

export interface FrameworkInfo {
  id: string;
  name: string;
  category: string;
  tagline: string;
  learningCurve: string;
  orm: string;
  templateEngine: string;
  architecture: string;
  bestFor: string;
  goalMatch: ('saas' | 'enterprise' | 'api' | 'lightweight')[];
  strengths: string[];
  installCmd: string;
  routeExampleTitle: string;
  routeExampleCode: string;
}

export const PHP_FRAMEWORKS: FrameworkInfo[] = [
  {
    id: 'fw-laravel',
    name: 'Laravel',
    category: 'フルスタック・業界標準',
    tagline: '圧倒的な開発生産性とエコシステムを誇る、現代PHPのデファクトスタンダード。',
    learningCurve: 'やさしい〜標準',
    orm: 'Eloquent ORM',
    templateEngine: 'Blade',
    architecture: 'MVC + サービスコンテナ',
    bestFor: 'SaaS・業務Webアプリ・スタートアップから中大規模開発全般',
    goalMatch: ['saas', 'api'],
    strengths: [
      '直感的な Eloquent ORM とマイグレーション機能でDB操作が極めて簡潔',
      'Artisan CLI によるコード生成・キュー・スケジューラ・認証 (Sanctum / Breeze) を公式提供',
      '日本語ドキュメント・求人・学習リソースがPHP界で最も豊富',
    ],
    installCmd: 'composer create-project laravel/laravel my-app\ncd my-app && php artisan serve',
    routeExampleTitle: 'Laravel 11 — routes/api.php & コントローラ例',
    routeExampleCode: `<?php
use Illuminate\\Support\\Facades\\Route;
use Illuminate\\Http\\Request;
use App\\Models\\Article;

Route::get('/articles', function () {
    return response()->json([
        'data' => Article::latest()->take(10)->get(),
    ]);
});

Route::post('/articles', function (Request $request) {
    $validated = $request->validate([
        'title' => ['required', 'string', 'max:120'],
        'body'  => ['required', 'string'],
    ]);
    $article = Article::create($validated);
    return response()->json($article, 201);
});`,
  },
  {
    id: 'fw-symfony',
    name: 'Symfony',
    category: 'エンタープライズ・モジュラー',
    tagline: '堅牢な設計と再利用可能なコンポーネント群。LaravelやDrupalの基盤技術にも採用。',
    learningCurve: 'やや高め',
    orm: 'Doctrine ORM',
    templateEngine: 'Twig',
    architecture: 'DIコンテナ + コンポーネント指向',
    bestFor: '大規模エンタープライズ・長期運用システム・厳格な設計が求められる案件',
    goalMatch: ['enterprise', 'saas'],
    strengths: [
      'PSR標準への厳密な準拠と強力な依存性注入 (DI) による高い保守性・テスト容易性',
      'HttpFoundation / Console / Mailer など独立コンポーネント単位での導入が可能',
      'LTS (長期サポート版) が明確に保証されており、金融・基幹系で強い信頼性',
    ],
    installCmd: 'composer create-project symfony/skeleton:"7.1.*" my-project\ncd my-project && symfony server:start',
    routeExampleTitle: 'Symfony 7 — PHP 8属性 (Attribute) ルーティング例',
    routeExampleCode: `<?php
namespace App\\Controller;

use Symfony\\Bundle\\FrameworkBundle\\Controller\\AbstractController;
use Symfony\\Component\\HttpFoundation\\JsonResponse;
use Symfony\\Component\\Routing\\Attribute\\Route;

class ArticleController extends AbstractController
{
    #[Route('/api/articles/{id}', name: 'api_article_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        return $this->json([
            'id' => $id,
            'title' => 'Symfonyによる堅牢なAPI設計',
            'status' => 'published',
        ]);
    }
}`,
  },
  {
    id: 'fw-cakephp',
    name: 'CakePHP',
    category: '設定より規約 (CoC)・高速開発',
    tagline: '規約に沿うだけで素早くCRUDを構築。国内の業務システムや受託開発で根強い実績。',
    learningCurve: 'やさしい',
    orm: 'CakePHP ORM',
    templateEngine: 'PHP標準テンプレート',
    architecture: '厳格なMVC (CoC)',
    bestFor: '日本の既存業務システム保守・管理画面やCRUD中心のWebアプリ',
    goalMatch: ['enterprise', 'saas'],
    strengths: [
      '「設定より規約 (Convention over Configuration)」によりディレクトリ構造が統一されやすい',
      'Bake コマンドでDBテーブルからモデル・コントローラ・ビューを一瞬で自動生成',
      '国内のSIerやWeb制作会社で長期運用されている案件が多く、実務ニーズが安定',
    ],
    installCmd: 'composer create-project --prefer-dist cakephp/app:~5.0 my-cake-app\nbin/cake server',
    routeExampleTitle: 'CakePHP 5 — コントローラでのJSONレスポンス例',
    routeExampleCode: `<?php
namespace App\\Controller;

class ArticlesController extends AppController
{
    public function index()
    {
        $articles = $this->Articles->find()
            ->orderBy(['created' => 'DESC'])
            ->limit(10)
            ->all();

        return $this->response
            ->withType('application/json')
            ->withStringBody(json_encode(['data' => $articles]));
    }
}`,
  },
  {
    id: 'fw-slim',
    name: 'Slim',
    category: 'マイクロフレームワーク・API特化',
    tagline: 'ルーティングとミドルウェアに機能を絞った超軽量フレームワーク。マイクロサービスに最適。',
    learningCurve: 'やさしい',
    orm: '任意選択 (PDO / Eloquent等)',
    templateEngine: '任意選択 (Twig / JSON)',
    architecture: 'PSR-7 / PSR-15 パイプライン',
    bestFor: '高速なREST API・マイクロサービス・小規模プロトタイプ',
    goalMatch: ['api', 'lightweight'],
    strengths: [
      '最小構成でオーバーヘッドが極めて少なく、APIレスポンスが高速',
      'PSR-7 (HTTPメッセージ) と PSR-15 (ミドルウェア) に完全準拠',
      '必要なライブラリだけをComposerで自由に組み合わせられる柔軟性',
    ],
    installCmd: 'composer require slim/slim:"4.*" slim/psr7\nphp -S localhost:8080 -t public',
    routeExampleTitle: 'Slim 4 — PSR-7ベースの軽量JSON API例',
    routeExampleCode: `<?php
use Psr\\Http\\Message\\ResponseInterface as Response;
use Psr\\Http\\Message\\ServerRequestInterface as Request;
use Slim\\Factory\\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

$app = AppFactory::create();

$app->get('/api/health', function (Request $req, Response $res) {
    $payload = json_encode(['status' => 'ok', 'framework' => 'Slim 4']);
    $res->getBody()->write($payload);
    return $res->withHeader('Content-Type', 'application/json');
});

$app->run();`,
  },
  {
    id: 'fw-codeigniter',
    name: 'CodeIgniter 4',
    category: '軽量フルスタック・高速動作',
    tagline: '学習コストの低さと軽快な動作スピードを両立した、シンプル志向のフレームワーク。',
    learningCurve: 'とてもやさしい',
    orm: '内蔵 Query Builder / Model',
    templateEngine: 'PHP View / View Parser',
    architecture: '軽量MVC',
    bestFor: '小〜中規模サイト・レンタルサーバー環境・PHP学習のステップアップ',
    goalMatch: ['lightweight', 'api'],
    strengths: [
      'フットプリントが小さく、共用レンタルサーバーでも高速に動作',
      '公式ユーザーガイドが明快で、フレームワーク初心者でも全体像を掴みやすい',
      'Version 4でPHP 8・名前空間・RESTful ResourceControllerに完全対応',
    ],
    installCmd: 'composer create-project codeigniter4/appstarter ci4-app\ncd ci4-app && php spark serve',
    routeExampleTitle: 'CodeIgniter 4 — ResourceControllerでのAPI実装例',
    routeExampleCode: `<?php
namespace App\\Controllers;

use CodeIgniter\\RESTful\\ResourceController;

class Articles extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        $items = [
            ['id' => 1, 'title' => 'CodeIgniter 4の軽量設計'],
            ['id' => 2, 'title' => 'Spark CLIによる開発効率化'],
        ];
        return $this->respond(['data' => $items]);
    }
}`,
  },
];

// ============================================================================
// Interactive PHP Sandbox Presets
// ============================================================================

export interface SandboxPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  code: string;
}

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: 'hello-basics',
    title: '基本文法と変数展開',
    category: '入門',
    description: '変数・配列・ループ・文字列補間を試す最初のプログラムです。',
    code: `<?php
$name = "PHP 8.3";
$features = ["型宣言", "match式", "アロー関数", "高速JIT"];

echo "ようこそ、{$name} サンドボックスへ！\\n";
echo "主な特徴 (" . count($features) . "件):\\n";

foreach ($features as $index => $feature) {
    $no = $index + 1;
    echo "  {$no}. {$feature}\\n";
}`,
  },
  {
    id: 'array-pipeline',
    title: '配列フィルタ・集計処理',
    category: '配列・関数',
    description: 'array_filter / array_map / array_reduce を組み合わせた実務データ処理。',
    code: `<?php
$orders = [
    ["item" => "技術書", "price" => 3200, "paid" => true],
    ["item" => "キーボード", "price" => 14800, "paid" => true],
    ["item" => "キャンセル品", "price" => 5000, "paid" => false],
    ["item" => "USB-Cケーブル", "price" => 1800, "paid" => true],
];

$paidOrders = array_filter($orders, fn($o) => $o["paid"]);
$prices = array_map(fn($o) => $o["price"], $paidOrders);
$total = array_sum($prices);

echo "決済済み注文数: " . count($paidOrders) . "件\\n";
echo "合計金額: ¥" . number_format($total) . "\\n";
echo "平均単価: ¥" . number_format(round($total / count($paidOrders))) . "\\n";`,
  },
  {
    id: 'json-api-builder',
    title: 'JSON APIレスポンス構築',
    category: 'API連携',
    description: '連想配列を整形JSONに変換し、デコードして値を検証するサンプル。',
    code: `<?php
$response = [
    "status" => 200,
    "timestamp" => date("Y-m-d H:i:s"),
    "data" => [
        ["id" => 1, "framework" => "Laravel", "type" => "Full-Stack"],
        ["id" => 2, "framework" => "Symfony", "type" => "Enterprise"],
        ["id" => 3, "framework" => "Slim", "type" => "Micro API"],
    ],
];

$json = json_encode($response, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
echo $json . "\\n\\n";

// デコードして件数と先頭要素を確認
$parsed = json_decode($json, true);
echo "取得件数: " . count($parsed["data"]) . "件\\n";
echo "最上位フレームワーク: " . $parsed["data"][0]["framework"] . "\\n";`,
  },
  {
    id: 'oop-class',
    title: 'クラス設計と例外処理',
    category: 'OOP',
    description: 'PHP 8のコンストラクタプロパティ昇格と try/catch を体験します。',
    code: `<?php
class ApiClient {
    public function __construct(
        public string $baseUrl,
        public int $timeout = 10
    ) {}

    public function buildEndpoint(string $path, array $query = []): string {
        if ($path === "") {
            throw new Exception("パスを空にすることはできません");
        }
        $qs = count($query) > 0 ? "?" . http_build_query($query) : "";
        return rtrim($this->baseUrl, "/") . "/" . ltrim($path, "/") . $qs;
    }
}

$client = new ApiClient("https://api.example.com/v1");
echo $client->buildEndpoint("articles", ["page" => 2, "limit" => 15]) . "\\n";

try {
    echo $client->buildEndpoint("");
} catch (Exception $e) {
    echo "エラー検知: " . $e->getMessage() . "\\n";
}`,
  },
  {
    id: 'fizzbuzz-match',
    title: 'match式で書くFizzBuzz',
    category: 'PHP 8',
    description: 'PHP 8の match 式を使って1〜20のFizzBuzzをクリーンに記述します。',
    code: `<?php
$results = [];

for ($i = 1; $i <= 20; $i++) {
    $results[] = match (true) {
        $i % 15 === 0 => "FizzBuzz",
        $i % 3 === 0  => "Fizz",
        $i % 5 === 0  => "Buzz",
        default       => (string)$i,
    };
}

echo implode(", ", $results) . "\\n";`,
  },
];

// ============================================================================
// Unified Learning Module Catalog (used by Progress Dashboard)
// ============================================================================

export const ALL_LEARNING_MODULES: LearningModuleItem[] = [
  ...SETUP_MODULES.map((m) => ({
    id: m.id,
    track: 'setup' as const,
    title: m.title,
    duration: m.duration,
    level: m.level,
    targetSection: 'setup' as const,
  })),
  ...SYNTAX_LESSONS.map((l) => ({
    id: l.id,
    track: 'syntax' as const,
    title: `${l.number}. ${l.title}`,
    duration: l.duration,
    level: l.level,
    targetSection: 'curriculum' as const,
    subTrack: 'syntax' as const,
  })),
  ...API_LESSONS.map((a) => ({
    id: a.id,
    track: 'api' as const,
    title: `${a.number}. ${a.title}`,
    duration: a.duration,
    level: a.direction,
    targetSection: 'curriculum' as const,
    subTrack: 'api' as const,
  })),
  ...PERFORMANCE_MODULES.map((p) => ({
    id: p.id,
    track: 'performance' as const,
    title: p.title,
    duration: p.duration,
    level: p.level,
    targetSection: 'curriculum' as const,
    subTrack: 'performance' as const,
  })),
  ...PHP_FRAMEWORKS.map((fw) => ({
    id: fw.id,
    track: 'frameworks' as const,
    title: `${fw.name} (${fw.category})`,
    duration: '約8分',
    level: fw.learningCurve,
    targetSection: 'frameworks' as const,
  })),
];
