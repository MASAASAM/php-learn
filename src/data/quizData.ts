import type { QuizCategory, QuizDifficulty, QuizQuestion } from '../types/learning';

export const QUIZ_CATEGORY_LABELS: Record<QuizCategory | 'all', string> = {
  all: '全分野ミックス',
  syntax: '基礎文法・PHP 8',
  functions: '関数・配列操作',
  api: 'API・Webセキュリティ',
  frameworks: 'フレームワーク・Composer',
};

export const QUIZ_DIFFICULTY_LABELS: Record<QuizDifficulty | 'all', string> = {
  all: 'すべて',
  beginner: '初級',
  intermediate: '中級',
  practical: '実践',
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // ---- Syntax (6) ----
  {
    id: 'q-syn-1',
    category: 'syntax',
    difficulty: 'beginner',
    prompt: 'PHPで2つの文字列 $first と $last を連結する正しい演算子はどれですか？',
    code: `$first = "PHP";\n$last = "8.3";\n// "PHP 8.3" を作りたい`,
    options: [
      '$first + " " + $last',
      '$first . " " . $last',
      '$first & " " & $last',
      '$first :: " " :: $last',
    ],
    correctIndex: 1,
    explanation:
      'PHPでは文字列の結合にドット演算子 (.) を使います。+ 演算子は数値の加算に使われるため、文字列に使うと TypeError になります。',
  },
  {
    id: 'q-syn-2',
    category: 'syntax',
    difficulty: 'beginner',
    prompt: '次のコードの出力結果として正しいものはどれですか？',
    code: `$name = "Taro";\necho 'Hello, $name';`,
    options: [
      'Hello, Taro',
      'Hello, $name',
      '構文エラーが発生する',
      'Hello, null',
    ],
    correctIndex: 1,
    explanation:
      'シングルクォート (\'...\') 内では変数展開が行われず、$name がそのまま文字列として出力されます。変数を展開したい場合はダブルクォート ("...") を使用します。',
  },
  {
    id: 'q-syn-3',
    category: 'syntax',
    difficulty: 'beginner',
    prompt: '型も含めて値が完全に一致するか判定する厳密比較演算子はどれですか？',
    code: `$a = "10";\n$b = 10;\nvar_dump($a ??? $b); // bool(false) にしたい`,
    options: ['==', '===', '<=>', '??'],
    correctIndex: 1,
    explanation:
      '=== は値とデータ型の両方を比較します。== は暗黙の型変換を行うため "10" == 10 が true になってしまいます。実務では原則 === を使用します。',
  },
  {
    id: 'q-syn-4',
    category: 'syntax',
    difficulty: 'intermediate',
    prompt: '次のPHP 8コードの実行結果はどうなりますか？',
    code: `$code = "200";\n$result = match ($code) {\n    200 => "int OK",\n    "200" => "string OK",\n    default => "other",\n};\necho $result;`,
    options: ['int OK', 'string OK', 'other', 'UnhandledMatchError が発生する'],
    correctIndex: 1,
    explanation:
      'PHP 8の match 式は switch と異なり厳密比較 (===) を行います。$code は文字列 "200" なので "string OK" が返されます。',
  },
  {
    id: 'q-syn-5',
    category: 'syntax',
    difficulty: 'intermediate',
    prompt: '配列のキーが存在しない、または値が null の場合にデフォルト値を返す演算子はどれですか？',
    code: `$user = ["name" => "Ken"];\n$role = $user["role"] ??? "guest";`,
    options: ['?: (エルビス演算子)', '?? (Null合体演算子)', '?-> (Nullsafe演算子)', '=> (ダブルアロー)'],
    correctIndex: 1,
    explanation:
      'Null合体演算子 (??) は左辺が未定義キーまたは null の場合でも Warning を出さずに右辺のデフォルト値を返します。',
  },
  {
    id: 'q-syn-6',
    category: 'syntax',
    difficulty: 'practical',
    prompt: 'PHP 8のコンストラクタプロパティ昇格について正しい説明はどれですか？',
    code: `class User {\n    public function __construct(\n        public string $name\n    ) {}\n}`,
    options: [
      'コンストラクタ引数の宣言と同時にプロパティ定義と代入が行われる',
      'クラスのプロパティはすべて静的 (static) として扱われる',
      '継承先のクラスからのみアクセスできるようになる',
      'PHP 7.4以前でもそのまま動作する',
    ],
    correctIndex: 0,
    explanation:
      'PHP 8.0で導入されたコンストラクタプロパティ昇格を使うと、可視性修飾子 (public/protected/private) を引数に書くだけでプロパティ宣言と $this->name = $name の代入が自動生成されます。',
  },

  // ---- Functions & Arrays (6) ----
  {
    id: 'q-fn-1',
    category: 'functions',
    difficulty: 'beginner',
    prompt: '配列の要素をカンマ区切りの1つの文字列に結合するPHP組み込み関数はどれですか？',
    code: `$tags = ["php", "laravel", "api"];\n// "php, laravel, api" を得たい`,
    options: [
      'explode(", ", $tags)',
      'implode(", ", $tags)',
      'array_merge(", ", $tags)',
      'str_replace(", ", $tags)',
    ],
    correctIndex: 1,
    explanation:
      'implode($separator, $array) は配列を文字列に結合します。逆に文字列を区切り文字で分割して配列にするのが explode() です。',
  },
  {
    id: 'q-fn-2',
    category: 'functions',
    difficulty: 'beginner',
    prompt: '次のコードで出力される数値はいくつですか？',
    code: `$nums = [1, 2, 3, 4, 5];\n$evens = array_filter($nums, fn($n) => $n % 2 === 0);\necho count($evens);`,
    options: ['2', '3', '5', '0'],
    correctIndex: 0,
    explanation:
      'array_filter はコールバックが true を返す要素（2と4）のみ残します。そのため count($evens) は 2 になります。',
  },
  {
    id: 'q-fn-3',
    category: 'functions',
    difficulty: 'intermediate',
    prompt: 'PHPのアロー関数 fn($x) => $x * $rate の特徴として正しいものはどれですか？',
    options: [
      '複数行の文と波括弧 { ... } を書ける',
      '外側のスコープの変数 ($rate) を use なしで自動的に値キャプチャできる',
      '関数の戻り値は常に void になる',
      '配列関数 array_map には渡せない',
    ],
    correctIndex: 1,
    explanation:
      'アロー関数 (fn) は単一式専用ですが、親スコープの変数を自動的に値渡しでキャプチャするため、通常の無名関数の use ($rate) を省略できます。',
  },
  {
    id: 'q-fn-4',
    category: 'functions',
    difficulty: 'intermediate',
    prompt: 'array_map($callback, $array) の引数の順番として正しいものはどれですか？',
    options: [
      '第1引数が配列、第2引数がコールバック関数',
      '第1引数がコールバック関数、第2引数が配列',
      'どちらの順番で渡しても自動で判別される',
      'コールバック関数は必ず文字列で渡す必要がある',
    ],
    correctIndex: 1,
    explanation:
      'array_filter($array, $callback) と異なり、array_map($callback, $array) は第1引数にコールバック関数、第2引数に配列を取ります。PHPで特に間違いやすいポイントの1つです。',
  },
  {
    id: 'q-fn-5',
    category: 'functions',
    difficulty: 'intermediate',
    prompt: 'マルチバイト文字（日本語など）の文字数を正確に数える関数はどれですか？',
    code: `$str = "あいう"; // 3文字として数えたい`,
    options: ['strlen($str)', 'mb_strlen($str)', 'count($str)', 'sizeof($str)'],
    correctIndex: 1,
    explanation:
      'strlen() はバイト数を返すため UTF-8 の「あいう」は 9 になります。文字数を数えるには mbstring 拡張の mb_strlen() を使用します。',
  },
  {
    id: 'q-fn-6',
    category: 'functions',
    difficulty: 'practical',
    prompt: 'isset($val) と empty($val) の違いについて正しい記述はどれですか？',
    code: `$val = 0;`,
    options: [
      'isset($val) は true、empty($val) は true を返す',
      'isset($val) は false、empty($val) は false を返す',
      'isset($val) は true、empty($val) は false を返す',
      'isset($val) は false、empty($val) は true を返す',
    ],
    correctIndex: 0,
    explanation:
      'isset() は変数が存在し null でないかを判定するため 0 に対して true です。empty() は 0 や "0" や空文字 "" も空とみなすため true を返します。',
  },

  // ---- API & Security (6) ----
  {
    id: 'q-api-1',
    category: 'api',
    difficulty: 'beginner',
    prompt: 'PHPのAPIエンドポイントがクライアントから送信された JSON リクエストボディを読み取る標準的な方法はどれですか？',
    options: [
      '$_POST["json"]',
      'file_get_contents("php://input")',
      '$_GET["body"]',
      'curl_exec("php://input")',
    ],
    correctIndex: 1,
    explanation:
      'Content-Type: application/json で送信された生のリクエストボディは $_POST には格納されません。file_get_contents("php://input") で読み取り json_decode() でパースします。',
  },
  {
    id: 'q-api-2',
    category: 'api',
    difficulty: 'beginner',
    prompt: 'json_decode($json, true) の第2引数に true を指定する理由は何ですか？',
    options: [
      'JSONの構文チェックを厳格にするため',
      'JSONオブジェクトを stdClass ではなく連想配列として受け取るため',
      '日本語の文字化けを防ぐため',
      '整形インデント付きで返すため',
    ],
    correctIndex: 1,
    explanation:
      '第2引数を省略（false）すると stdClass オブジェクトで返りますが、true を渡すことでPHPで扱いやすい連想配列 (array) に変換されます。',
  },
  {
    id: 'q-api-3',
    category: 'api',
    difficulty: 'intermediate',
    prompt: 'cURLでAPIレスポンスを画面出力せず文字列変数として受け取るために必須のオプションはどれですか？',
    options: [
      'CURLOPT_FOLLOWLOCATION => true',
      'CURLOPT_RETURNTRANSFER => true',
      'CURLOPT_HEADER => true',
      'CURLOPT_POST => true',
    ],
    correctIndex: 1,
    explanation:
      'CURLOPT_RETURNTRANSFER を true に設定すると、curl_exec() の戻り値としてレスポンス本文の文字列を取得できます。設定しないと直接標準出力へ書き出されます。',
  },
  {
    id: 'q-api-4',
    category: 'api',
    difficulty: 'intermediate',
    prompt: 'REST APIで POST リクエストによる新規リソース作成が成功したときに返す最適なHTTPステータスコードはどれですか？',
    options: ['200 OK のみ', '201 Created', '302 Found', '405 Method Not Allowed'],
    correctIndex: 1,
    explanation:
      '新規リソース作成成功時は 201 Created を返すのがREST APIの標準設計です。PHPでは http_response_code(201); で指定します。',
  },
  {
    id: 'q-api-5',
    category: 'api',
    difficulty: 'practical',
    prompt: 'XSS（クロスサイトスクリプティング）を防ぐため、ユーザー入力をHTMLに埋め込む際に使う標準関数はどれですか？',
    options: [
      'urlencode($input)',
      'htmlspecialchars($input, ENT_QUOTES, "UTF-8")',
      'json_encode($input)',
      'addslashes($input)',
    ],
    correctIndex: 1,
    explanation:
      'htmlspecialchars() で <, >, ", \', & をHTML実体参照へエスケープすることで、ブラウザ上で不正なスクリプトが実行されるのを防ぎます。',
  },
  {
    id: 'q-api-6',
    category: 'api',
    difficulty: 'practical',
    prompt: 'PDOでSQLインジェクションを根本的に防ぐための正しい手法はどれですか？',
    options: [
      'SQL文に $email を直接ダブルクォートで埋め込む',
      'プリペアドステートメント (prepare) とパラメータバインド (execute) を使用する',
      'htmlspecialchars() でSQL文をエスケープする',
      'php.ini で display_errors を Off にする',
    ],
    correctIndex: 1,
    explanation:
      'prepare() と execute() によるプリペアドステートメントを使うと、SQL構文とユーザー入力値が分離して処理されるため、SQLインジェクションを防げます。',
  },

  // ---- Frameworks & Ecosystem (6) ----
  {
    id: 'q-fw-1',
    category: 'frameworks',
    difficulty: 'beginner',
    prompt: 'PHPの標準パッケージ管理ツールであり、依存ライブラリの導入とPSR-4オートロードを担うのはどれですか？',
    options: ['npm', 'Composer', 'PECL', 'Artisan'],
    correctIndex: 1,
    explanation:
      'Composer はPHPの事実上標準の依存関係管理ツールです。composer.json でパッケージやオートロード規約を定義し、vendor/autoload.php を自動生成します。',
  },
  {
    id: 'q-fw-2',
    category: 'frameworks',
    difficulty: 'beginner',
    prompt: 'Laravelに標準搭載されているORMとテンプレートエンジンの正しい組み合わせはどれですか？',
    options: [
      'Doctrine ORM / Twig',
      'Eloquent ORM / Blade',
      'ActiveRecord / Smarty',
      'Prisma / Handlebars',
    ],
    correctIndex: 1,
    explanation:
      'Laravelは Active Record パターンの「Eloquent ORM」と、軽量で表現力の高い「Blade」テンプレートエンジンを標準採用しています。',
  },
  {
    id: 'q-fw-3',
    category: 'frameworks',
    difficulty: 'intermediate',
    prompt: 'Symfonyの特徴として最も適切な説明はどれですか？',
    options: [
      'データベース操作機能が一切なく、静的サイト専用である',
      '再利用可能なコンポーネント群と堅牢なDIコンテナを備え、LaravelやDrupalの内部基盤にも使われている',
      'Composerを使用せずに手動コピーだけで導入する設計である',
      'PHP 5専用のレガシーフレームワークである',
    ],
    correctIndex: 1,
    explanation:
      'Symfonyはエンタープライズ水準のモジュラー設計を持ち、HttpFoundationやConsoleなどの高品質コンポーネントはLaravelをはじめ多数のPHPエコシステムで再利用されています。',
  },
  {
    id: 'q-fw-4',
    category: 'frameworks',
    difficulty: 'intermediate',
    prompt: '「設定より規約 (Convention over Configuration)」と Bake コード生成を特徴とするフレームワークはどれですか？',
    options: ['Slim', 'CakePHP', 'ReactPHP', 'Guzzle'],
    correctIndex: 1,
    explanation:
      'CakePHPは命名規則やディレクトリ規約に従うことで設定ファイルを最小限に抑え、Bake CLIでCRUD画面を高速生成できる点が特徴です。',
  },
  {
    id: 'q-fw-5',
    category: 'frameworks',
    difficulty: 'intermediate',
    prompt: 'PSR-7 / PSR-15 に準拠し、軽量なREST APIやマイクロサービス構築に強みを持つマイクロフレームワークはどれですか？',
    options: ['Slim', 'WordPress', 'CakePHP', 'Symfony Full-Stack'],
    correctIndex: 0,
    explanation:
      'Slimはルーティングとミドルウェアに責務を絞ったマイクロフレームワークで、オーバーヘッドが少なく小規模APIやマイクロサービスに最適です。',
  },
  {
    id: 'q-fw-6',
    category: 'frameworks',
    difficulty: 'practical',
    prompt: '本番環境の php.ini 設定としてセキュリティ上「必須」とされる組み合わせはどれですか？',
    options: [
      'display_errors = On / log_errors = Off',
      'display_errors = Off / log_errors = On',
      'error_reporting = 0 / opcache.enable = 0',
      'memory_limit = 8M / display_errors = On',
    ],
    correctIndex: 1,
    explanation:
      '本番環境で display_errors = On にするとファイルパスやDB構造が画面に露出し危険です。画面表示は Off にし、log_errors = On でサーバーログへ記録するのが基本です。',
  },
];
