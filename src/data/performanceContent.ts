export type PerformanceStatus =
  | 'still_slow'
  | 'compiler_optimized'
  | 'partially_optimized'
  | 'design_antipattern';

export interface PerformanceCase {
  id: string;
  number: string;
  status: PerformanceStatus;
  title: string;
  impactArea: string;
  summary: string;
  legacyMythOrCause: string;
  compilerNoteTitle: string;
  compilerNote: string;
  resolutionSteps: string[];
  badLabel: string;
  badCode: string;
  goodLabel: string;
  goodCode: string;
  sandboxCode?: string;
}

export const PERFORMANCE_MODULES = [
  {
    id: 'perf-design-antipatterns',
    title: '言語を問わないプログラミング共通アンチパターン（6選）',
    duration: '約15分',
    level: '基礎〜実践',
  },
  {
    id: 'perf-real-bottlenecks',
    title: '現在も確実に遅くなる・重くなる悪い実装パターン（6選）',
    duration: '約15分',
    level: '実践',
  },
  {
    id: 'perf-compiler-optimizations',
    title: 'コンパイラ / OPcache 最適化により解消された旧来の定説（6選）',
    duration: '約12分',
    level: '中級',
  },
] as const;

export const PERFORMANCE_CASES: PerformanceCase[] = [
  // ============================================================================
  // A. 現在も確実に遅くなる・重くなる悪い実装（コンパイラでは救えない領域）
  // ============================================================================
  {
    id: 'perf-n-plus-1',
    number: '01',
    status: 'still_slow',
    title: 'N+1 クエリ問題（ループ内での DB クエリ発行）',
    impactArea: 'DB・ネットワークI/O',
    summary:
      '親データを1回取得した後、ループ内で子データを1件ずつ SQL 発行する実装です。件数が 100 件なら 101 回の DB 往復が発生し、レスポンス時間が秒単位で悪化します。',
    legacyMythOrCause:
      'SQL のネットワーク往復（RTT）とクエリ解析コストが件数に比例して増大します。ORM（Eloquent / Doctrine）の遅延読み込みでも無意識に発生しがちです。',
    compilerNoteTitle: 'OPcache / JIT では解消不可',
    compilerNote:
      'PHP 8 の JIT や OPcache は PHP バイトコードを高速化しますが、外部のデータベースへ飛ぶ SQL 発行回数自体は削減できません。SQL の IN 句・JOIN、または Laravel の with() による Eager Loading が必須です。',
    resolutionSteps: [
      'ループ内の SELECT を廃止し、親 ID 一覧を array_column() で抜き出して WHERE user_id IN (...) で一括取得する',
      'Laravel (Eloquent) では User::with("posts")->get() を使い、開発環境で Model::preventLazyLoading() を有効にして N+1 を自動検知する',
      'クエリログや Laravel Debugbar / Clockwork で1リクエストあたりの SQL 発行回数を定期的に計測する',
    ],
    badLabel: '悪い例: ループ内で毎回 SQL を発行 (N+1)',
    badCode: `<?php
// 1回目: ユーザー100件を取得
$users = $pdo->query("SELECT id, name FROM users LIMIT 100")->fetchAll();

// 2〜101回目: ユーザーごとに毎回クエリを発行してしまう
foreach ($users as $user) {
    $stmt = $pdo->prepare("SELECT * FROM posts WHERE user_id = ?");
    $stmt->execute([$user['id']]);
    $user['posts'] = $stmt->fetchAll();
}`,
    goodLabel: '改善例: IN句や Eager Loading で計2クエリに集約',
    goodCode: `<?php
// 生PDOなら IN 句で一括取得し、PHP側でグルーピング
$users = $pdo->query("SELECT id, name FROM users LIMIT 100")->fetchAll();
$ids   = array_column($users, 'id');
$marks = implode(',', array_fill(0, count($ids), '?'));

$stmt = $pdo->prepare("SELECT * FROM posts WHERE user_id IN ($marks)");
$stmt->execute($ids);

// Laravel (Eloquent) なら with() で自動Eager Loading
// $users = User::with('posts')->limit(100)->get();`,
  },
  {
    id: 'perf-in-array-loop',
    number: '02',
    status: 'still_slow',
    title: 'ループ内での in_array() による線形探索 (O(N²))',
    impactArea: 'CPU・計算量',
    summary:
      'in_array() は配列を先頭から1件ずつ調べる O(N) 処理です。ループの中で大きな配列へ in_array() を繰り返すと計算量が O(N²) に膨れ上がり、数千〜数万件で極端に重くなります。',
    legacyMythOrCause:
      'PHP の配列は内部的にハッシュテーブルですが、値検索 (in_array) はハッシュを使えず全走査になります。キー参照 (isset) に変えるだけで O(1) になります。',
    compilerNoteTitle: 'OPcache / JIT では計算量 O(N²) は変わらない',
    compilerNote:
      'コンパイラが in_array() を自動的にハッシュマップへ変換することはありません。事前に array_flip() で値をキーへ反転し、isset($map[$val]) で O(1) 判定するのが現代でも鉄則です。',
    resolutionSteps: [
      'ループの外側で $allowedMap = array_flip($allowedIds) または $map[$id] = true のハッシュマップを1回だけ構築する',
      'ループ内の判定を in_array($id, $allowedIds, true) から isset($allowedMap[$id]) へ置き換える（O(1)）',
      '2つの配列の共通要素・差分を求めるだけなら array_intersect() / array_diff() 等の組み込み関数も検討する',
    ],
    badLabel: '悪い例: 毎回 in_array() で全走査 (O(N²))',
    badCode: `<?php
$allowedIds = range(1, 5000);
$targets    = range(2500, 7500);
$matched    = [];

foreach ($targets as $id) {
    // 毎回最大5,000要素を先頭から走査
    if (in_array($id, $allowedIds, true)) {
        $matched[] = $id;
    }
}`,
    goodLabel: '改善例: array_flip() + isset() で O(1) 検索',
    goodCode: `<?php
$allowedIds = range(1, 5000);
$allowedMap = array_flip($allowedIds); // ハッシュテーブル化
$targets    = range(2500, 7500);
$matched    = [];

foreach ($targets as $id) {
    // キー参照なので要素数が増えても O(1) で即判定
    if (isset($allowedMap[$id])) {
        $matched[] = $id;
    }
}`,
    sandboxCode: `<?php
// ループ内 in_array() vs array_flip()+isset() の比較体験
$allowed = range(1, 200);
$targets = range(100, 250);

$t1 = microtime(true);
$hitsSlow = 0;
foreach ($targets as $id) {
    if (in_array($id, $allowed, true)) {
        $hitsSlow++;
    }
}
$slowMs = round((microtime(true) - $t1) * 1000, 3);

$t2 = microtime(true);
$map = array_flip($allowed);
$hitsFast = 0;
foreach ($targets as $id) {
    if (isset($map[$id])) {
        $hitsFast++;
    }
}
$fastMs = round((microtime(true) - $t2) * 1000, 3);

echo "一致件数: {$hitsSlow}件 (in_array) / {$hitsFast}件 (isset)\\n";
echo "in_array() 実行時間: {$slowMs} ms\\n";
echo "isset()    実行時間: {$fastMs} ms\\n";`,
  },
  {
    id: 'perf-array-merge-loop',
    number: '03',
    status: 'still_slow',
    title: 'ループ内での array_merge() の繰り返し',
    impactArea: 'CPU・メモリ再確保',
    summary:
      'foreach ループの中で $all = array_merge($all, $chunk) を繰り返すと、反復のたびに既存配列の全要素を新しい配列へコピーし直すため、O(N²) の時間とメモリを消費します。',
    legacyMythOrCause:
      'PHP の array_merge() は元の配列を破壊せず新しい配列を生成するため、ループ回数が増えるほどコピー対象が雪だるま式に大きくなります。',
    compilerNoteTitle: 'OPcache / JIT ではコピー処理を消せない',
    compilerNote:
      'ループごとの新規配列生成は言語仕様に基づく挙動のため、コンパイラは自動省略できません。小配列をリストに溜めてループ後に array_merge(...$chunks) を1回だけ呼ぶか、[] 追記を使用します。',
    resolutionSteps: [
      'ループ内では $chunks[] = $batch のように配列のリストとして溜め、ループ終了後に array_merge(...$chunks) を1回だけ呼ぶ（空配列時の注意: $chunks ? array_merge(...$chunks) : []）',
      '要素を1件ずつフラットに詰める場合は $flat[] = $item で末尾追記（O(1)）する',
      '複数の配列を順次追加したい場合は array_push($flat, ...$batch) も活用できる',
    ],
    badLabel: '悪い例: ループ毎に全要素をコピーし直す',
    badCode: `<?php
$merged = [];
foreach ($batches as $batch) {
    // 毎回 $merged 全体を作り直すため極端に遅い
    $merged = array_merge($merged, $batch);
}`,
    goodLabel: '改善例: 要素を追記するか、ループ後にスプレッドで一括結合',
    goodCode: `<?php
// パターン1: PHP 7.4+ ならループ後に1回だけ array_merge
$merged = $batches !== [] ? array_merge(...$batches) : [];

// パターン2: 1要素ずつ追加する場合は [] 演算子（末尾追記 O(1)）
$flat = [];
foreach ($batches as $batch) {
    foreach ($batch as $item) {
        $flat[] = $item;
    }
}`,
    sandboxCode: `<?php
$batches = [
    ["Laravel", "Symfony"],
    ["CakePHP", "Slim"],
    ["CodeIgniter", "Laminas"],
];

$flat = [];
foreach ($batches as $batch) {
    foreach ($batch as $item) {
        $flat[] = $item;
    }
}

echo "結合結果 (" . count($flat) . "件): " . implode(", ", $flat) . "\\n";`,
  },
  {
    id: 'perf-memory-load-all',
    number: '04',
    status: 'still_slow',
    title: '巨大ファイル・大量レコードの一括メモリ読み込み',
    impactArea: 'メモリ枯渇 (OOM)',
    summary:
      '数百万行の CSV を file() や file_get_contents() で一括読み込みしたり、DB 結果をすべて fetchAll() で配列化すると、php.ini の memory_limit を超過して Fatal Error で停止します。',
    legacyMythOrCause:
      'PHP の配列は1要素あたりのメモリオーバーヘッドが大きく、100万件の連想配列を保持するだけで数百MB〜数GBの RAM を消費します。',
    compilerNoteTitle: 'エンジン最適化では物理メモリ上限を回避できない',
    compilerNote:
      'PHP 7以降で配列のメモリ効率は改善されましたが、全件を RAM に載せる設計自体は最適化されません。Generator（yield）や fgets() / 1行ずつの fetch() でストリーミング処理するのが定石です。',
    resolutionSteps: [
      'ファイル処理は file() / file_get_contents() を避け、fopen() + fgets()（CSV なら fgetcsv()）を Generator (yield) でラップして1行ずつ処理する',
      'DB の大量データバッチは fetchAll() を使わず、PDO の while ($row = $stmt->fetch()) や Laravel の chunkById() / lazy() を使う',
      'ファイルハンドルの閉じ忘れを防ぐため、必ず try { ... } finally { fclose($fp); } をセットにする',
    ],
    badLabel: '悪い例: 全行を配列としてメモリへ一括展開',
    badCode: `<?php
// 500MBのログファイルを丸ごと配列化 → Allowed memory size exhausted
$lines = file('/var/log/access.log');
foreach ($lines as $line) {
    processLine($line);
}`,
    goodLabel: '改善例: Generator (yield) で1行ずつストリーミング処理',
    goodCode: `<?php
function readLines(string $path): Generator {
    $fp = fopen($path, 'rb');
    try {
        while (($line = fgets($fp)) !== false) {
            yield $line; // 常に1行分のメモリしか使わない
        }
    } finally {
        fclose($fp);
    }
}

foreach (readLines('/var/log/access.log') as $line) {
    processLine($line);
}`,
  },
  {
    id: 'perf-sync-api-calls',
    number: '05',
    status: 'still_slow',
    title: '外部 API の同期直列呼び出し（キャッシュ・並列化なし）',
    impactArea: 'レスポンス遅延・タイムアウト',
    summary:
      '1回のリクエスト内で複数の外部 API を curl_exec() で直列呼び出しすると、待ち時間がそのまま足し算されます。タイムアウト未設定だと相手先障害で PHP-FPM ワーカーが全滅します。',
    legacyMythOrCause:
      'PHP の標準的な実行モデルは同期ブロッキングであるため、I/O 待機中は1プロセスを丸ごと占有し続けます。',
    compilerNoteTitle: 'CPU最適化ではなくアーキテクチャ改善が必要',
    compilerNote:
      '外部通信の待機時間は CPU 処理ではないためコンパイラでは短縮できません。Guzzle の非同期並列リクエスト（Utils::unwrap / Pool）、Redis キャッシュ、またはキュー（Laravel Queue）でのバックグラウンド処理へ逃がします。',
    resolutionSteps: [
      'すべての外部 HTTP リクエストに connect_timeout と timeout（例: 3〜5秒）を必ず明示する',
      '独立した複数 API 呼び出しは Guzzle の getAsync() + Utils::unwrap() または curl_multi で並列化する',
      '即座に結果が不要な通知・連携処理はキュー（Redis / SQS + Worker）へ逃がし、頻繁に変わるわけではない取得データは TTL 付きでキャッシュする',
    ],
    badLabel: '悪い例: タイムアウト未設定で外部APIを直列実行',
    badCode: `<?php
// 1件0.8秒 × 5件 = 最低4秒間ユーザーを待たせる
$results = [];
foreach ($urls as $url) {
    $results[] = file_get_contents($url); // タイムアウト制御も不十分
}`,
    goodLabel: '改善例: Guzzle Promise で並列実行 + タイムアウト明示',
    goodCode: `<?php
use GuzzleHttp\\Client;
use GuzzleHttp\\Promise\\Utils;

$client = new Client(['timeout' => 3.0, 'connect_timeout' => 2.0]);
$promises = [];
foreach ($urls as $key => $url) {
    $promises[$key] = $client->getAsync($url);
}

// 5件を並列実行（全体で最も遅い1件分 ≒ 0.8秒で完了）
$responses = Utils::unwrap($promises);`,
  },
  {
    id: 'perf-regex-overuse',
    number: '06',
    status: 'still_slow',
    title: '単純検索への正規表現濫用と ReDoS（破滅的バックトラッキング）',
    impactArea: 'CPU高騰・DoS脆弱性',
    summary:
      '「特定の文字列を含むか」だけの判定に preg_match() を使ったり、入れ子の量指定子 `(a+)+$` のような危険な正規表現を使うと、入力次第で CPU が 100% に張り付きます。',
    legacyMythOrCause:
      'PCRE 正規表現エンジンは強力な反面、単純な部分一致よりコストが高く、バックトラッキング爆発（ReDoS）はセキュリティ脆弱性にも直結します。',
    compilerNoteTitle: 'PCRE 実行コストは専用関数で回避する',
    compilerNote:
      'PHP 8 では str_contains() / str_starts_with() / str_ends_with() が標準追加されており、正規表現不要の場面では圧倒的に高速かつ安全です。',
    resolutionSteps: [
      '部分一致・前方一致・後方一致は正規表現を使わず str_contains() / str_starts_with() / str_ends_with() に置き換える',
      '正規表現が必要な場合も `(a+)+` のような入れ子の量指定子を避け、入力文字数に上限を設ける',
      'メールアドレスや URL の検証には複雑な自作正規表現ではなく filter_var($val, FILTER_VALIDATE_EMAIL / FILTER_VALIDATE_URL) を優先する',
    ],
    badLabel: '悪い例: 単純判定に正規表現 + 危険な量指定子',
    badCode: `<?php
// 単純な部分一致なのに正規表現を起動
if (preg_match('/^https:\\/\\//', $url)) { ... }

// 危険な例: "aaaaaaaaaaaaaaaaaaaa!" でバックトラッキング爆発 (ReDoS)
preg_match('/^(a+)+$/', $userInput);`,
    goodLabel: '改善例: PHP 8 専用文字列関数を使う',
    goodCode: `<?php
// C言語実装の専用関数で高速かつ意図が明確
if (str_starts_with($url, 'https://')) {
    echo "安全なHTTPS URLです";
}
if (str_contains($email, '@example.com')) {
    echo "社内ドメインです";
}`,
    sandboxCode: `<?php
$urls = [
    "https://php.net/manual/ja/",
    "http://legacy.example.com",
    "https://laravel.com/docs",
];

foreach ($urls as $url) {
    $isHttps = str_starts_with($url, "https://");
    $isDocs  = str_contains($url, "docs") || str_contains($url, "manual");
    echo $url . " => " . ($isHttps ? "HTTPS" : "HTTP") . " / " . ($isDocs ? "ドキュメント" : "一般") . "\\n";
}`,
  },

  // ============================================================================
  // B. 昔は「遅い・悪い」とされたが、現代PHPのコンパイラ/エンジンが最適化する例
  // ============================================================================
  {
    id: 'opt-double-quotes',
    number: '07',
    status: 'compiler_optimized',
    title: 'ダブルクォートの変数展開 vs シングルクォートのドット連結',
    impactArea: '文字列生成',
    summary:
      'PHP 4 / 5 時代の教本では「ダブルクォートは変数展開の解析が走るため遅い。シングルクォートとドット (.) で連結せよ」と広く語られていました。',
    legacyMythOrCause:
      '現在では可読性を犠牲にしてまでシングルクォート連結に書き換えるメリットはありません。',
    compilerNoteTitle: 'コンパイラ最適化により解消済み (PHP 7 / 8 + OPcache)',
    compilerNote:
      '変数のないダブルクォート文字列はコンパイル時にシングルクォートと完全に同一の定数文字列になります。変数展開 `"Hello, {$name}!"` もコンパイラが専用オペコード（ROPE_INIT / ROPE_ADD / ROPE_END または FAST_CONCAT）へ変換し OPcache にキャッシュするため、実行速度は同等かむしろ変数展開の方が高速なケースすらあります。',
    resolutionSteps: [
      '速度目的でダブルクォートを無理にシングルクォート連結へ書き換える必要はない（可読性を最優先する）',
      '変数を埋め込む文字列は "{$name}さん（ID: {$id}）" のように波括弧で境界を明示すると読みやすく安全',
      'チーム内のクォート統一ルールは PHP-CS-Fixer / Laravel Pint などのフォーマッタに任せる',
    ],
    badLabel: '旧来の定説: 速度のために連結を強制していた書き方',
    badCode: `<?php
// 昔は「速い」と信じられていたが、長くなると読みにくい
$msg = 'ユーザー: ' . $name . ' (ID: ' . $id . ') がログインしました';`,
    goodLabel: '現代PHPの推奨: 可読性の高い変数展開で問題なし',
    goodCode: `<?php
// コンパイラが ROPE オペコードへ最適化するため実行速度差はほぼゼロ
$msg = "ユーザー: {$name} (ID: {$id}) がログインしました";`,
    sandboxCode: `<?php
$name = "高橋 誠";
$id = 1042;

$concat = 'ユーザー: ' . $name . ' (ID: ' . $id . ') がログインしました';
$interp = "ユーザー: {$name} (ID: {$id}) がログインしました";

echo $concat . "\\n";
echo $interp . "\\n";
echo "同一結果か: " . ($concat === $interp ? "はい" : "いいえ") . "\\n";`,
  },
  {
    id: 'opt-count-in-loop',
    number: '08',
    status: 'compiler_optimized',
    title: 'for ループ条件での count($arr) / strlen($str) 呼び出し',
    impactArea: 'ループ・組み込み関数',
    summary:
      '「for ($i = 0; $i < count($arr); $i++) は毎ループ関数が呼ばれて遅いので、必ず事前に $len = count($arr) へ退避せよ」というのは古典的な定番アドバイスでした。',
    legacyMythOrCause:
      'ユーザー定義関数や重い処理（DBクエリ等）をループ条件に書くのは今でもNGですが、count() や strlen() などの組み込み関数については事情が大きく変わっています。',
    compilerNoteTitle: 'Zend コンパイラの専用オペコード化により大幅最適化',
    compilerNote:
      'PHP 7.2 以降、グローバル空間（または \\count()）での count()・strlen()・is_array() 等は通常の関数呼び出しではなく、Zend VM の専用オペコード（COUNT / STRLEN）へ直接コンパイルされます。配列要素数は内部構造体から O(1) で即座に読み取れるため負荷は極小です。ただし配列を走査するだけなら意図が明確な foreach が最良です。',
    resolutionSteps: [
      '配列の全要素を走査するだけなら for ではなく foreach ($items as $item) を使う（境界ミスも防げる）',
      'count() / strlen() の手動退避は必須ではないが、ユーザー定義関数や重い計算を for 条件に書く場合は必ずループ外へ退避する',
    ],
    badLabel: '旧来の定説: count() 退避が絶対必須とされた書き方',
    badCode: `<?php
// 昔は毎ループの関数呼び出しコストを避けるため手動退避していた
for ($i = 0, $len = count($items); $i < $len; $i++) {
    echo $items[$i];
}`,
    goodLabel: '現代PHPの理解: 専用オペコード化済み（通常は foreach が最適）',
    goodCode: `<?php
// count() は専用オペコード化されるが、添字アクセス不要なら foreach が最も簡潔で高速
foreach ($items as $item) {
    echo $item;
}
// ※注意: ユーザー定義関数 calcLimit() のような重い処理を for 条件に書くのは今でもNG`,
  },
  {
    id: 'opt-pass-by-reference',
    number: '09',
    status: 'compiler_optimized',
    title: '大きな配列の「値渡し」を避けるための参照渡し (&$arr)',
    impactArea: 'メモリ・関数引数',
    summary:
      'C/C++ などの感覚から「数万要素の配列をそのまま関数へ渡すとメモリコピーが発生して重くなるため、function sum(array &$arr) のように参照渡しにすべき」と誤解されがちでした。',
    legacyMythOrCause:
      'PHP で読み取り専用の配列に `&` を付けると、むしろ内部の参照カウント管理が複雑になり、逆効果で遅く・メモリ消費が増えるケースがあります。',
    compilerNoteTitle: 'Zend Engine の Copy-on-Write (CoW) が自動最適化',
    compilerNote:
      'PHP の配列・文字列は Copy-on-Write（書き込み時コピー）で管理されます。値渡ししても、関数内で配列を書き換えない限りデータ本体のコピーは1バイトも発生しません。引数を破壊的に変更したい明確な意図がない限り、通常の値渡しを使うのが最速かつ安全です。',
    resolutionSteps: [
      '読み取り専用の配列・文字列引数に付いている不要な `&` を削除し、通常の値渡しに戻す',
      '加工結果を返したい場合は引数を破壊的に書き換えず、新しい配列を return する設計にする',
    ],
    badLabel: '逆効果になり得る例: 読み取り専用なのに参照渡し (&) を使用',
    badCode: `<?php
// 参照ラッパー (zend_reference) の生成とCoW分離を招き、かえって非効率
function calcTotal(array &$items): int {
    return array_sum($items);
}`,
    goodLabel: '現代PHPの最適解: 値渡しに任せて Copy-on-Write を活かす',
    goodCode: `<?php
// 変更しない限りコピーは一切発生せず、副作用もない
function calcTotal(array $items): int {
    return array_sum($items);
}`,
    sandboxCode: `<?php
function calcTotal(array $prices): int {
    return (int)array_sum($prices);
}

$prices = range(100, 1000, 100);
echo "合計金額 (値渡し / CoW適用): ¥" . number_format(calcTotal($prices)) . "\\n";`,
  },
  {
    id: 'opt-pre-post-increment',
    number: '10',
    status: 'compiler_optimized',
    title: '前置インクリメント (++$i) vs 後置インクリメント ($i++)',
    impactArea: 'ループ制御・マイクロ最適化',
    summary:
      '「$i++ は元の値を一時的に複製してから加算するため、++$i よりメモリも CPU も無駄に消費する」というマイクロ最適化テクニックが長年語り継がれてきました。',
    legacyMythOrCause:
      '式の中で戻り値を使う場合（$a = $i++）は意味が異なりますが、単独文としてのインクリメントでは現在まったく気にする必要がありません。',
    compilerNoteTitle: 'OPcache / Zend コンパイラが同一命令へ最適化済み',
    compilerNote:
      'for ($i = 0; $i < 100; $i++) や単独の $i++; のように戻り値が破棄される文脈では、Zend コンパイラが不要な一時コピーを省略し、++$i と同等の効率的なオペコードへ自動変換します。読み慣れた表記で統一して問題ありません。',
    resolutionSteps: [
      '単独文の $i++ を速度目的で ++$i へ書き換えるレビュー指摘や修正は不要',
      '代入式の中にインクリメントを混ぜる（$x = $items[$i++]）と可読性が落ちるため、加算は別行へ分ける',
    ],
    badLabel: '旧来のこだわり: 速度のためだけに ++$i を強制',
    badCode: `<?php
for ($i = 0; $i < 10; ++$i) {
    // 昔は $i++ より速いと言われていた
}`,
    goodLabel: '現代PHPの理解: 単独文なら $i++ でもコンパイラが最適化',
    goodCode: `<?php
// 戻り値を使わないため ++$i と実行コストは同一
for ($i = 0; $i < 10; $i++) {
    echo $i . " ";
}`,
  },
  {
    id: 'opt-constant-folding',
    number: '11',
    status: 'compiler_optimized',
    title: '定数式 (24 * 60 * 60) や固定計算の記述',
    impactArea: '定数・可読性',
    summary:
      '「キャッシュTTLに 24 * 60 * 60 と書くとリクエスト毎に掛け算が走って遅いので、86400 と直書きすべき」という意見が以前は見られました。',
    legacyMythOrCause:
      'マジックナンバー 86400 を直書きするより、24 * 60 * 60 や 7 * 86400 の方が意図が一目で分かります。',
    compilerNoteTitle: 'OPcache の定数畳み込み (Constant Folding) で実行コストゼロ',
    compilerNote:
      'PHP コンパイラと OPcache は、コンパイル時に値が確定する算術式（24 * 60 * 60）や固定文字列結合を事前に計算し、単一の定数（86400）へ置き換えます（Constant Folding）。そのため実行時の掛け算コストはゼロです。',
    resolutionSteps: [
      '86400 や 604800 のような直書きマジックナンバーを、const ONE_WEEK_SECONDS = 7 * 24 * 60 * 60; のように意図が分かる定数式へ置き換える',
      '本番環境で php.ini の opcache.enable = 1 が有効になっていることを確認する',
    ],
    badLabel: '旧来の定説: マジックナンバーを直書きして意図が不明瞭',
    badCode: `<?php
// 何日分の秒数なのかパッと見て分からない
$cacheTtl = 604800;`,
    goodLabel: '現代PHPの推奨: 意図が伝わる式で書いてコンパイラに任せる',
    goodCode: `<?php
// コンパイル時に 604800 へ畳み込まれるため実行時コストはゼロ
const ONE_WEEK_SECONDS = 7 * 24 * 60 * 60;
$cacheTtl = ONE_WEEK_SECONDS;`,
    sandboxCode: `<?php
const ONE_DAY = 24 * 60 * 60;
const ONE_WEEK = 7 * ONE_DAY;

echo "1日の秒数: " . number_format(ONE_DAY) . " 秒\\n";
echo "1週間の秒数: " . number_format(ONE_WEEK) . " 秒\\n";`,
  },
  {
    id: 'opt-namespace-backslash',
    number: '12',
    status: 'partially_optimized',
    title: '名前空間内での組み込み関数呼び出し (strlen vs \\strlen)',
    impactArea: '名前空間・OPcache最適化の境界',
    summary:
      '名前空間（namespace App\\Service;）内で strlen() のように先頭バックスラッシュなしで組み込み関数を呼ぶと、実行時にグローバル探索が発生して最適化が効きにくくなる問題です。',
    legacyMythOrCause:
      'これは「完全に解消された定説」ではなく、PHP 8 でも条件付きで影響が残る興味深い境界ケースです。',
    compilerNoteTitle: '条件付き最適化: 明示インポートで OPcache 専用オペコードが有効化',
    compilerNote:
      '名前空間内で未修飾の strlen() を呼ぶと、後から同名の App\\Service\\strlen() が定義される可能性を排除できないため、OPcache は専用オペコード（STRLEN）への変換を見送ります。先頭に `\\strlen()` を付けるか `use function strlen;` を宣言すると専用オペコード化が有効になります。ただし通常の業務Webアプリでは誤差レベルのため、ホットループを回すライブラリ開発時のみ意識すれば十分です。',
    resolutionSteps: [
      '通常の Web アプリでは可読性を優先し、無理に全関数へ `\\` を手書きしない',
      '数百万回ループするパーサーや共通ライブラリでは `use function strlen;` を宣言するか、PHP-CS-Fixer の `native_function_invocation` ルールで自動統一する',
    ],
    badLabel: '最適化が外れる例: 名前空間内で未修飾のまま大量呼び出し',
    badCode: `<?php
namespace App\\Parser;

// 名前空間内の未修飾呼び出し → OPcacheの専用オペコード化が効かない
function countChars(array $words): int {
    $sum = 0;
    foreach ($words as $w) {
        $sum += strlen($w);
    }
    return $sum;
}`,
    goodLabel: '最適化を有効にする例: use function または \\ でグローバル明示',
    goodCode: `<?php
namespace App\\Parser;

use function strlen; // コンパイル時にグローバル関数と確定 → STRLENオペコード化

function countChars(array $words): int {
    $sum = 0;
    foreach ($words as $w) {
        $sum += strlen($w);
    }
    return $sum;
}`,
  },

  // ============================================================================
  // C. 言語を問わないプログラミング共通のアンチパターン（可読性・保守性・バグ温床）
  // ============================================================================
  {
    id: 'design-variable-shadowing',
    number: '13',
    status: 'design_antipattern',
    title: '異なるスコープでの同名変数の重複・シャドーイングと使い回し',
    impactArea: '可読性・意図しない上書きバグ（全言語共通）',
    summary:
      '外側のスコープと内側のクロージャ・ループ・関数で同じ変数名（$data, $user, $item, $result など）を重複利用したり、同じ変数に途中で別の意味・型の値を上書きして使い回すアンチパターンです。',
    legacyMythOrCause:
      'どの言語でも「今参照している変数が外側なのか内側なのか、加工前なのか加工後なのか」を人間が誤認し、レビューや修正時に深刻なバグを生みます。さらに PHP では if / foreach がブロックスコープを作らないため、ループ変数名が外側の同名変数をそのまま破壊します。',
    compilerNoteTitle: 'コンパイラは「意図の取り違え」を検知できない',
    compilerNote:
      '文法上は正しいためコンパイラも実行エンジンもエラーを出さず静かに誤動作します（PHPStan / ESLint などの静的解析ツールで警告を出すことは可能）。変数には「役割と状態が伝わる一意な名前」（例: $rawUsers と $activeUser）を付け、1つの変数に複数の意味を持たせないのが全言語共通の鉄則です。',
    resolutionSteps: [
      '「役割 + 対象」で一意な命名にする（例: 外側は $currentUser、ループ内は $member、加工前は $rawInput、加工後は $validatedInput）',
      '処理ブロックが長くなったら独立した小関数へ抽出し、変数の生存期間（スコープ）を物理的に分離する',
      '静的解析ツール（PHPなら PHPStan / Psalm、JS/TSなら ESLint の no-shadow ルール）を CI へ導入してシャドーイングを自動検知する',
    ],
    badLabel: '悪い例: 同名変数の重複・ループによる外側変数の破壊',
    badCode: `<?php
$user = ["id" => 1, "name" => "管理者"];
$members = [
    ["id" => 2, "name" => "佐藤"],
    ["id" => 3, "name" => "鈴木"],
];

// 外側と同じ $user をループ変数に使い回してしまう
foreach ($members as $user) {
    echo "メンバー: {$user['name']}\\n";
}

// PHPのforeachはブロックスコープを作らないため、管理者の $user が上書き消失！
echo "ログイン中: {$user['name']}\\n"; // "鈴木" になってしまう`,
    goodLabel: '改善例: スコープごとに役割が明確な別名を付ける',
    goodCode: `<?php
$currentUser = ["id" => 1, "name" => "管理者"];
$members = [
    ["id" => 2, "name" => "佐藤"],
    ["id" => 3, "name" => "鈴木"],
];

foreach ($members as $member) {
    echo "メンバー: {$member['name']}\\n";
}

echo "ログイン中: {$currentUser['name']}\\n"; // 正しく "管理者" のまま`,
    sandboxCode: `<?php
// 【再現】PHPで外側の変数と同じ名前をforeachに使うとどうなるか確認
$user = ["name" => "管理者"];
$members = [["name" => "佐藤"], ["name" => "鈴木"]];

foreach ($members as $user) {
    echo "処理中: {$user['name']}\\n";
}
echo "悪い例（ループ後の \$user）: {$user['name']}  ← 管理者が上書きされた！\\n\\n";

// 【改善】役割が伝わる一意な変数名に分ける
$currentUser = ["name" => "管理者"];
foreach ($members as $member) {
    echo "処理中: {$member['name']}\\n";
}
echo "改善例（ループ後の \$currentUser）: {$currentUser['name']}  ← 安全に保持\\n";`,
  },
  {
    id: 'design-magic-numbers',
    number: '14',
    status: 'design_antipattern',
    title: 'マジックナンバーと意味不明な省略変数名 ($a, $tmp, $flg)',
    impactArea: '仕様理解・変更漏れ（全言語共通）',
    summary:
      'if ($status === 3) や if ($cnt > 15) のように意味の説明がない生のリテラル値（マジックナンバー）をコード中に散在させたり、$d / $tmp / $flag のような文脈不明な省略名を使う実装です。',
    legacyMythOrCause:
      '数ヶ月後の自分や別の開発者が「3 は発送済み？キャンセル？」「別ファイルにある 3 と同じ意味？」と判断できず、仕様変更時に検索・一括修正ができなくなります。',
    compilerNoteTitle: '定数化しても実行時オーバーヘッドはゼロ（コンパイラ最適化）',
    compilerNote:
      '名前付き定数（const）や Enum に置き換えても、PHP の OPcache などのコンパイラはコンパイル時に値を解決するため速度低下はありません。読みやすさと安全性をノーコストで手に入れられます。',
    resolutionSteps: [
      '状態・種別を表す数値や文字列は PHP 8.1+ の Backed Enum（enum OrderStatus: int）または const 定数へ切り出す',
      '真偽値変数には is / has / can / should などの接頭辞を付ける（例: $f → $hasCoupon）',
      '単位が含まれる数値は変数名に単位を明示する（例: $timeout → $timeoutSeconds、$limit → $maxBytes）',
    ],
    badLabel: '悪い例: 数字の意味や変数の役割が読み取れない',
    badCode: `<?php
function calc($a, $b, $f) {
    if ($b === 3) {
        return $f ? $a * 0.85 : $a * 0.9;
    }
    return $a;
}`,
    goodLabel: '改善例: 意味のある定数と具体的な変数名を使う',
    goodCode: `<?php
const ROLE_GOLD_MEMBER = 3;
const DISCOUNT_GOLD_COUPON = 0.85;
const DISCOUNT_GOLD_BASE   = 0.90;

function calcMemberPrice(int $basePrice, int $memberRank, bool $hasCoupon): int {
    if ($memberRank !== ROLE_GOLD_MEMBER) {
        return $basePrice;
    }
    $rate = $hasCoupon ? DISCOUNT_GOLD_COUPON : DISCOUNT_GOLD_BASE;
    return (int)round($basePrice * $rate);
}`,
    sandboxCode: `<?php
const ROLE_GOLD_MEMBER = 3;
const DISCOUNT_GOLD_COUPON = 0.85;
const DISCOUNT_GOLD_BASE   = 0.90;

function calcMemberPrice(int $basePrice, int $memberRank, bool $hasCoupon): int {
    if ($memberRank !== ROLE_GOLD_MEMBER) {
        return $basePrice;
    }
    $rate = $hasCoupon ? DISCOUNT_GOLD_COUPON : DISCOUNT_GOLD_BASE;
    return (int)round($basePrice * $rate);
}

echo "通常会員: ¥" . number_format(calcMemberPrice(10000, 1, false)) . "\\n";
echo "ゴールド会員（クーポンあり）: ¥" . number_format(calcMemberPrice(10000, ROLE_GOLD_MEMBER, true)) . "\\n";`,
  },
  {
    id: 'design-deep-nesting',
    number: '15',
    status: 'design_antipattern',
    title: '深いネスト（アローコード）と肥大化した神関数',
    impactArea: '認知負荷・テスト容易性（全言語共通）',
    summary:
      'if / else / foreach が 4〜5 段階に深く入れ子になったコードや、バリデーション・業務計算・DB更新・通知を1つの長大な関数に詰め込んだ「神関数（God Function）」です。',
    legacyMythOrCause:
      '条件分岐が深くなるほど頭の中で保持すべき前提条件が増え、エッジケースの見落としや修正によるデグレードが頻発します。',
    compilerNoteTitle: '早期リターン（ガード節）で人間にも最適化しやすい構造へ',
    compilerNote:
      '実行速度の差よりも「バグを生まない構造」が重要です。異常系・前提条件を関数の冒頭で即座に return / throw するガード節を使い、正常系のメイン処理をフラットに保つのが全言語共通のベストプラクティスです。',
    resolutionSteps: [
      '条件を反転して異常系を先頭で return / throw する「ガード節（早期リターン）」に書き換え、else を削る',
      'ネストが2階層を超え始めたら、内側の処理を意味のある名前の別関数（例: validateArticle(), notifySubscribers()）へ切り出す',
      '1関数1責務（単一責任の原則）を意識し、入力検証・業務計算・永続化を別メソッドへ分離する',
    ],
    badLabel: '悪い例: 4重ネストで条件の対応関係が追いにくい',
    badCode: `<?php
function publishArticle(?array $user, ?array $article): string {
    if ($user !== null) {
        if ($user['active']) {
            if ($article !== null) {
                if (strlen($article['title']) > 0) {
                    return "公開しました: " . $article['title'];
                } else {
                    return "エラー: タイトルが空です";
                }
            } else {
                return "エラー: 記事がありません";
            }
        } else {
            return "エラー: 無効なユーザーです";
        }
    } else {
        return "エラー: 未ログインです";
    }
}`,
    goodLabel: '改善例: ガード節（早期リターン）でネストを1階層に平坦化',
    goodCode: `<?php
function publishArticle(?array $user, ?array $article): string {
    if ($user === null) return "エラー: 未ログインです";
    if (!$user['active']) return "エラー: 無効なユーザーです";
    if ($article === null) return "エラー: 記事がありません";
    if (strlen($article['title']) === 0) return "エラー: タイトルが空です";

    return "公開しました: " . $article['title'];
}`,
    sandboxCode: `<?php
function publishArticle(?array $user, ?array $article): string {
    if ($user === null) return "エラー: 未ログインです";
    if (!$user["active"]) return "エラー: 無効なユーザーです";
    if ($article === null) return "エラー: 記事がありません";
    if (strlen($article["title"]) === 0) return "エラー: タイトルが空です";

    return "公開しました: " . $article["title"];
}

echo publishArticle(null, null) . "\\n";
echo publishArticle(["active" => true], ["title" => "ガード節で読みやすく"]) . "\\n";`,
  },
  {
    id: 'design-global-side-effects',
    number: '16',
    status: 'design_antipattern',
    title: 'グローバル変数への依存と暗黙の副作用',
    impactArea: 'テスト不能・再現困難バグ（全言語共通）',
    summary:
      '関数の内部から暗黙的にグローバル変数（global $taxRate 等）を読み書きしたり、呼び出し元が予期しないタイミングで外部状態を書き換える実装です。',
    legacyMythOrCause:
      '関数のシグネチャ（引数と戻り値）を見ても何に依存しているか分からず、呼び出し順番を変えただけで結果が壊れたり、単体テストが書けなくなります。',
    compilerNoteTitle: '設計上の結合度問題はコンパイラでは解決できない',
    compilerNote:
      '依存する設定やサービスは引数やコンストラクタから明示的に渡す（依存性注入: DI）ことで、同じ入力に対して常に同じ出力を返す予測可能でテストしやすいコードになります。',
    resolutionSteps: [
      '関数内の global キーワードや静的ミュータブル状態（static::$cache 等）を削除し、必要な値を引数またはコンストラクタ経由で渡す（DI）',
      '計算・参照を行う関数（Query）と状態を変更する関数（Command）を分離し、計算関数から外部状態を書き換えない',
      '設定値は不変オブジェクト（readonly class Config）として注入する',
    ],
    badLabel: '悪い例: グローバル変数を関数内部で暗黙に参照・変更',
    badCode: `<?php
$taxRate = 0.1;
$totalCalls = 0;

function calcTax(int $price): int {
    global $taxRate, $totalCalls;
    $totalCalls++; // 呼び出すだけで外部状態が変わる副作用
    return (int)round($price * $taxRate);
}`,
    goodLabel: '改善例: 依存値を引数で明示し、副作用のない純粋関数にする',
    goodCode: `<?php
function calcTax(int $price, float $taxRate = 0.1): int {
    return (int)round($price * $taxRate);
}

// テスト時に軽減税率 8% も安全に検証できる
$standardTax = calcTax(1000, 0.10);
$reducedTax  = calcTax(1000, 0.08);`,
  },
  {
    id: 'design-swallow-exceptions',
    number: '17',
    status: 'design_antipattern',
    title: '例外の握りつぶし（空の catch ブロック）',
    impactArea: '障害調査の遅延・データ不整合（全言語共通）',
    summary:
      'try { ... } catch (Exception $e) {} のようにエラーを何も記録せず無視して処理を続行させる実装です。',
    legacyMythOrCause:
      '一見エラーが出ずに動いているように見えますが、決済失敗・保存失敗・設定ミスが完全に隠蔽され、ずっと後段の無関係な箇所で致命的な障害として表面化します。',
    compilerNoteTitle: 'エラー処理の省略は「静かなデータ破損」を招く',
    compilerNote:
      'catch ブロックでは「原因のログ出力」「安全なフォールバック」「上位への再スロー」のいずれかを必ず行い、広すぎる Throwable / Exception ではなく想定する具体的な例外型を捕捉します。',
    resolutionSteps: [
      '空の catch ブロックを全面禁止し、最低限エラー内容と文脈（ID等）をロガー（Monolog / error_log）へ記録する',
      '広すぎる catch (Exception $e) ではなく JsonException / PDOException のように具体的な例外型だけを捕捉する',
      'その階層で安全に復旧できないエラーは握りつぶさず、上位レイヤー（グローバル例外ハンドラ等）へ再スローする',
    ],
    badLabel: '悪い例: 例外を握りつぶして原因不明のバグを生む',
    badCode: `<?php
try {
    $config = json_decode($rawJson, true, 512, JSON_THROW_ON_ERROR);
} catch (Exception $e) {
    // 何もしない → $config が未定義のまま後続処理が不可解に失敗
}`,
    goodLabel: '改善例: ログ記録と明示的なフォールバックまたは再スロー',
    goodCode: `<?php
try {
    $config = json_decode($rawJson, true, 512, JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    error_log("設定JSONの解析に失敗: " . $e->getMessage());
    throw new RuntimeException("設定ファイルが破損しています", 0, $e);
}`,
  },
  {
    id: 'design-copy-paste-and-bool-flags',
    number: '18',
    status: 'design_antipattern',
    title: 'コピペ重複ロジック（DRY違反）と意味不明なブール引数',
    impactArea: '保守コスト・引数ミス（全言語共通）',
    summary:
      '同じ計算・検証ロジックを複数ファイルへコピー＆ペーストする実装や、createReport($id, true, false, true) のように真偽値フラグを並べる関数設計です。',
    legacyMythOrCause:
      'コピペ箇所が1つでも修正漏れを起こすと画面ごとに金額や判定が食い違います。またブール引数の羅列は呼び出し側で true/false の順番を取り違えても型エラーにならず発見が困難です。',
    compilerNoteTitle: '共通ロジックの一元化と名前付き引数 / メソッド分割',
    compilerNote:
      '共通の業務ルールは1箇所の関数・クラスへ集約し、複数の bool フラグは専用メソッドへ分割するか、PHP 8 の名前付き引数（includeTax: true）や設定オブジェクトで呼び出し側の意図を明確にします。',
    resolutionSteps: [
      '同じ業務ルール（税計算・権限判定等）が2箇所以上に現れたら、共通の Service クラスや純粋関数へ1箇所に集約する',
      'bool 引数で挙動が大きく変わる場合は別メソッドへ分割する（例: exportJsonReport() / exportHtmlReport()）',
      'オプションが多い場合は専用 DTO / 設定クラス（ReportOptions）を受け取るか、PHP 8 の名前付き引数で呼び出し側を明示する',
    ],
    badLabel: '悪い例: 呼び出し側で true / false の意味が全く分からない',
    badCode: `<?php
// true, false, true が何を意味するのか定義を見に行かないと分からない
$report = generateReport(101, true, false, true);`,
    goodLabel: '改善例: PHP 8 の名前付き引数や意味のあるオプション設計',
    goodCode: `<?php
function generateReport(
    int $userId,
    bool $includeTax = true,
    bool $onlyPublished = false,
    bool $formatJson = false
): array {
    return [
        "userId" => $userId,
        "includeTax" => $includeTax,
        "onlyPublished" => $onlyPublished,
        "format" => $formatJson ? "json" : "html",
    ];
}

// 呼び出し側で意図が一目瞭然になる
$report = generateReport(101, includeTax: true, onlyPublished: false, formatJson: true);`,
  },
];
