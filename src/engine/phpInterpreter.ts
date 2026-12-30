/**
 * Client-side PHP 8.x educational interpreter written in TypeScript.
 * Supports variables, strings (with interpolation), indexed & associative arrays,
 * operators, control flow (if/elseif/else, switch, match, for, while, do-while, foreach),
 * functions, closures, arrow functions, classes/objects (including constructor property promotion),
 * try/catch/throw, and 60+ core PHP standard library functions.
 */

export interface PhpExecutionError {
  type: 'Parse error' | 'Fatal error' | 'Warning';
  message: string;
  line: number;
}

export interface PhpVariableSnapshot {
  name: string;
  type: string;
  preview: string;
}

export interface PhpExecutionResult {
  output: string;
  errors: PhpExecutionError[];
  variables: PhpVariableSnapshot[];
  executionMs: number;
}

// ============================================================================
// Runtime Value Representations
// ============================================================================

export class PhpArray {
  entries: Map<string | number, PhpValue>;
  nextIntKey: number;

  constructor(initial?: Array<[string | number | null, PhpValue]>) {
    this.entries = new Map();
    this.nextIntKey = 0;
    if (initial) {
      for (const [k, v] of initial) {
        if (k === null) {
          this.push(v);
        } else {
          this.set(k, v);
        }
      }
    }
  }

  push(val: PhpValue): void {
    this.entries.set(this.nextIntKey, val);
    this.nextIntKey++;
  }

  set(key: string | number, val: PhpValue): void {
    const normalized = this.normalizeKey(key);
    this.entries.set(normalized, val);
    if (typeof normalized === 'number' && normalized >= this.nextIntKey) {
      this.nextIntKey = normalized + 1;
    }
  }

  get(key: string | number): PhpValue {
    const normalized = this.normalizeKey(key);
    return this.entries.has(normalized) ? this.entries.get(normalized)! : null;
  }

  has(key: string | number): boolean {
    return this.entries.has(this.normalizeKey(key));
  }

  delete(key: string | number): void {
    this.entries.delete(this.normalizeKey(key));
  }

  isSequentialList(): boolean {
    let idx = 0;
    for (const k of this.entries.keys()) {
      if (k !== idx) return false;
      idx++;
    }
    return true;
  }

  clone(): PhpArray {
    const copy = new PhpArray();
    for (const [k, v] of this.entries.entries()) {
      copy.set(k, v instanceof PhpArray ? v.clone() : v);
    }
    return copy;
  }

  private normalizeKey(key: string | number): string | number {
    if (typeof key === 'number') return Math.trunc(key);
    if (/^(0|-?[1-9]\d*)$/.test(key)) return Number(key);
    return key;
  }
}

export class PhpClassDef {
  constructor(
    public name: string,
    public properties: Array<{ name: string; defaultExpr: Expr | null }>,
    public methods: Map<string, { params: ParamDef[]; body: Stmt[]; isStatic: boolean }>,
    public constants: Map<string, PhpValue>,
    public parentName: string | null = null
  ) {}
}

export class PhpObject {
  props: Map<string, PhpValue> = new Map();
  constructor(public classDef: PhpClassDef) {}
}

export class PhpClosure {
  constructor(
    public params: ParamDef[],
    public body: Stmt[],
    public capturedEnv: Map<string, PhpValue>,
    public isArrow: boolean = false
  ) {}
}

export type PhpValue =
  | null
  | boolean
  | number
  | string
  | PhpArray
  | PhpObject
  | PhpClosure;

// ============================================================================
// Control Flow Signals
// ============================================================================

class ReturnSignal {
  constructor(public value: PhpValue) {}
}
class BreakSignal {}
class ContinueSignal {}
class PhpThrownException {
  constructor(public value: PhpValue, public line: number) {}
}
class InterpreterError extends Error {
  constructor(
    public errType: 'Parse error' | 'Fatal error' | 'Warning',
    message: string,
    public line: number
  ) {
    super(message);
  }
}

// ============================================================================
// Tokenizer
// ============================================================================

type TokenType =
  | 'TEXT'
  | 'NUMBER'
  | 'STRING'
  | 'INTERP_STRING'
  | 'VAR'
  | 'IDENT'
  | 'OP'
  | 'PUNC'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

const MULTI_OPS = [
  '===', '!==', '<=>', '??=', '.=', '+=', '-=', '*=', '/=', '%=',
  '**', '==', '!=', '<>', '<=', '>=', '&&', '||', '??', '=>', '->', '?->', '::', '++', '--', '...',
];

const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '.', '=', '<', '>', '!', '?', ':', '|', '&', '^']);
const PUNCS = new Set(['(', ')', '{', '}', '[', ']', ';', ',']);

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  const len = source.length;
  let inPhp = false;

  // If the user didn't include <?php anywhere, treat the whole snippet as PHP for convenience
  const hasPhpTag = /<\?(?:php|=)/i.test(source);
  if (!hasPhpTag) {
    inPhp = true;
  }

  while (i < len) {
    if (!inPhp) {
      const openIdx = source.indexOf('<?', i);
      if (openIdx === -1) {
        const text = source.slice(i);
        if (text.length > 0) {
          tokens.push({ type: 'TEXT', value: text, line });
        }
        break;
      }
      if (openIdx > i) {
        const text = source.slice(i, openIdx);
        tokens.push({ type: 'TEXT', value: text, line });
        line += (text.match(/\n/g) ?? []).length;
      }
      if (source.slice(openIdx, openIdx + 3) === '<?=') {
        tokens.push({ type: 'IDENT', value: 'echo', line });
        i = openIdx + 3;
        inPhp = true;
        continue;
      }
      if (source.slice(openIdx, openIdx + 5).toLowerCase() === '<?php') {
        i = openIdx + 5;
        inPhp = true;
        continue;
      }
      i = openIdx + 2;
      inPhp = true;
      continue;
    }

    // Check closing ?> tag
    if (source[i] === '?' && source[i + 1] === '>') {
      tokens.push({ type: 'PUNC', value: ';', line });
      i += 2;
      if (source[i] === '\n') {
        i++;
        line++;
      }
      inPhp = false;
      continue;
    }

    const ch = source[i];

    // Whitespace
    if (/\s/.test(ch)) {
      if (ch === '\n') line++;
      i++;
      continue;
    }

    // Single-line comments // or #
    if ((ch === '/' && source[i + 1] === '/') || ch === '#') {
      while (i < len && source[i] !== '\n') {
        if (source[i] === '?' && source[i + 1] === '>') break;
        i++;
      }
      continue;
    }

    // Multi-line comments /* ... */
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }

    // Single-quoted string
    if (ch === "'") {
      const startLine = line;
      i++;
      let val = '';
      while (i < len && source[i] !== "'") {
        if (source[i] === '\\' && (source[i + 1] === "'" || source[i + 1] === '\\')) {
          val += source[i + 1];
          i += 2;
        } else {
          if (source[i] === '\n') line++;
          val += source[i];
          i++;
        }
      }
      if (i >= len) {
        throw new InterpreterError('Parse error', '文字列リテラルが閉じられていません', startLine);
      }
      i++;
      tokens.push({ type: 'STRING', value: val, line: startLine });
      continue;
    }

    // Double-quoted string (supports variable interpolation)
    if (ch === '"') {
      const startLine = line;
      i++;
      let raw = '';
      while (i < len && source[i] !== '"') {
        if (source[i] === '\\' && i + 1 < len) {
          raw += '\\' + source[i + 1];
          if (source[i + 1] === '\n') line++;
          i += 2;
        } else {
          if (source[i] === '\n') line++;
          raw += source[i];
          i++;
        }
      }
      if (i >= len) {
        throw new InterpreterError('Parse error', '文字列リテラルが閉じられていません', startLine);
      }
      i++;
      tokens.push({ type: 'INTERP_STRING', value: raw, line: startLine });
      continue;
    }

    // Variable $name
    if (ch === '$' && /[a-zA-Z_]/.test(source[i + 1] ?? '')) {
      const start = i;
      i++;
      while (i < len && /[a-zA-Z0-9_]/.test(source[i])) i++;
      tokens.push({ type: 'VAR', value: source.slice(start + 1, i), line });
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      const start = i;
      while (i < len && /[0-9_]/.test(source[i])) i++;
      if (source[i] === '.' && /[0-9]/.test(source[i + 1] ?? '')) {
        i++;
        while (i < len && /[0-9_]/.test(source[i])) i++;
      }
      tokens.push({ type: 'NUMBER', value: source.slice(start, i).replace(/_/g, ''), line });
      continue;
    }

    // Identifier / Keyword
    if (/[a-zA-Z_\\]/.test(ch)) {
      const start = i;
      while (i < len && /[a-zA-Z0-9_\\]/.test(source[i])) i++;
      tokens.push({ type: 'IDENT', value: source.slice(start, i), line });
      continue;
    }

    // Multi-char operators
    let matchedOp: string | null = null;
    for (const op of MULTI_OPS) {
      if (source.startsWith(op, i)) {
        matchedOp = op;
        break;
      }
    }
    if (matchedOp) {
      tokens.push({ type: 'OP', value: matchedOp, line });
      i += matchedOp.length;
      continue;
    }

    if (SINGLE_OPS.has(ch)) {
      tokens.push({ type: 'OP', value: ch, line });
      i++;
      continue;
    }

    if (PUNCS.has(ch)) {
      tokens.push({ type: 'PUNC', value: ch, line });
      i++;
      continue;
    }

    throw new InterpreterError('Parse error', `予期しない文字 '${ch}' が見つかりました`, line);
  }

  tokens.push({ type: 'EOF', value: '', line });
  return tokens;
}

// ============================================================================
// AST Nodes
// ============================================================================

interface ParamDef {
  name: string;
  defaultExpr: Expr | null;
  isVariadic?: boolean;
  promoted?: boolean;
}

type Stmt =
  | { kind: 'Text'; text: string; line: number }
  | { kind: 'Echo'; exprs: Expr[]; line: number }
  | { kind: 'ExprStmt'; expr: Expr; line: number }
  | { kind: 'Block'; stmts: Stmt[]; line: number }
  | { kind: 'If'; branches: Array<{ cond: Expr; body: Stmt }>; elseBody: Stmt | null; line: number }
  | { kind: 'While'; cond: Expr; body: Stmt; line: number }
  | { kind: 'DoWhile'; body: Stmt; cond: Expr; line: number }
  | { kind: 'For'; init: Expr[]; cond: Expr[]; update: Expr[]; body: Stmt; line: number }
  | { kind: 'Foreach'; iterable: Expr; keyVar: string | null; valVar: string; body: Stmt; line: number }
  | { kind: 'Switch'; disc: Expr; cases: Array<{ test: Expr | null; stmts: Stmt[] }>; line: number }
  | { kind: 'Return'; expr: Expr | null; line: number }
  | { kind: 'Break'; line: number }
  | { kind: 'Continue'; line: number }
  | { kind: 'FuncDecl'; name: string; params: ParamDef[]; body: Stmt[]; line: number }
  | { kind: 'ConstDecl'; name: string; expr: Expr; line: number }
  | { kind: 'ClassDecl'; name: string; parent: string | null; props: Array<{ name: string; defaultExpr: Expr | null }>; methods: Array<{ name: string; params: ParamDef[]; body: Stmt[]; isStatic: boolean }>; constants: Array<{ name: string; expr: Expr }>; line: number }
  | { kind: 'TryCatch'; tryStmts: Stmt[]; catchVar: string; catchStmts: Stmt[]; line: number }
  | { kind: 'Throw'; expr: Expr; line: number }
  | { kind: 'Noop'; line: number };

type Expr =
  | { kind: 'Literal'; value: PhpValue; line: number }
  | { kind: 'InterpString'; raw: string; line: number }
  | { kind: 'Var'; name: string; line: number }
  | { kind: 'ConstRef'; name: string; line: number }
  | { kind: 'ArrayLit'; items: Array<{ key: Expr | null; value: Expr; spread?: boolean }>; line: number }
  | { kind: 'Unary'; op: string; expr: Expr; line: number }
  | { kind: 'Cast'; target: string; expr: Expr; line: number }
  | { kind: 'Update'; op: '++' | '--'; prefix: boolean; target: Expr; line: number }
  | { kind: 'Binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'Ternary'; cond: Expr; consequent: Expr | null; alternate: Expr; line: number }
  | { kind: 'Assign'; op: string; target: Expr; value: Expr; line: number }
  | { kind: 'Index'; target: Expr; index: Expr | null; line: number }
  | { kind: 'PropAccess'; target: Expr; prop: string; nullsafe?: boolean; line: number }
  | { kind: 'MethodCall'; target: Expr; method: string; args: Expr[]; nullsafe?: boolean; line: number }
  | { kind: 'StaticAccess'; className: string; member: string; args: Expr[] | null; line: number }
  | { kind: 'Call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'New'; className: string; args: Expr[]; line: number }
  | { kind: 'Closure'; params: ParamDef[]; uses: string[]; body: Stmt[]; isArrow: boolean; line: number }
  | { kind: 'Match'; disc: Expr; arms: Array<{ conds: Expr[] | null; result: Expr }>; line: number };

// ============================================================================
// Recursive Descent Parser
// ============================================================================

const VISIBILITY_KEYWORDS = new Set(['public', 'protected', 'private', 'readonly', 'static', 'final', 'abstract']);
const TYPE_KEYWORDS = new Set(['int', 'float', 'string', 'bool', 'array', 'object', 'mixed', 'void', 'callable', 'iterable', 'null', 'self', 'static', 'never']);

class Parser {
  private pos = 0;

  constructor(private tokens: Token[]) {}

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    while (!this.isAtEnd()) {
      const stmt = this.parseStmt();
      if (stmt.kind !== 'Noop') stmts.push(stmt);
    }
    return stmts;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const t = this.peek();
    if (!this.isAtEnd()) this.pos++;
    return t;
  }

  private isAtEnd(): boolean {
    return this.peek().type === 'EOF';
  }

  private check(type: TokenType, value?: string): boolean {
    const t = this.peek();
    if (t.type !== type) return false;
    if (value !== undefined) {
      return type === 'IDENT' ? t.value.toLowerCase() === value.toLowerCase() : t.value === value;
    }
    return true;
  }

  private match(type: TokenType, value?: string): boolean {
    if (this.check(type, value)) {
      this.advance();
      return true;
    }
    return false;
  }

  private expect(type: TokenType, value?: string, msg?: string): Token {
    if (this.check(type, value)) return this.advance();
    const t = this.peek();
    throw new InterpreterError(
      'Parse error',
      msg ?? `'${value ?? type}' が必要ですが '${t.value || 'EOF'}' が見つかりました`,
      t.line
    );
  }

  private skipOptionalSemicolon(): void {
    this.match('PUNC', ';');
  }

  private parseStmt(): Stmt {
    const t = this.peek();

    if (t.type === 'TEXT') {
      this.advance();
      return { kind: 'Text', text: t.value, line: t.line };
    }

    if (this.match('PUNC', ';')) {
      return { kind: 'Noop', line: t.line };
    }

    if (this.check('PUNC', '{')) {
      return { kind: 'Block', stmts: this.parseBlock(), line: t.line };
    }

    if (t.type === 'IDENT') {
      const kw = t.value.toLowerCase();
      if (kw === 'declare' || kw === 'namespace' || kw === 'use') {
        // Skip directive cleanly
        while (!this.isAtEnd() && !this.match('PUNC', ';')) {
          this.advance();
        }
        return { kind: 'Noop', line: t.line };
      }
      if (kw === 'echo') return this.parseEcho();
      if (kw === 'print') {
        this.advance();
        const expr = this.parseExpr();
        this.skipOptionalSemicolon();
        return { kind: 'Echo', exprs: [expr], line: t.line };
      }
      if (kw === 'if') return this.parseIf();
      if (kw === 'while') return this.parseWhile();
      if (kw === 'do') return this.parseDoWhile();
      if (kw === 'for') return this.parseFor();
      if (kw === 'foreach') return this.parseForeach();
      if (kw === 'switch') return this.parseSwitch();
      if (kw === 'return') {
        this.advance();
        const expr = this.check('PUNC', ';') || this.check('PUNC', '}') ? null : this.parseExpr();
        this.skipOptionalSemicolon();
        return { kind: 'Return', expr, line: t.line };
      }
      if (kw === 'break') {
        this.advance();
        if (this.check('NUMBER')) this.advance();
        this.skipOptionalSemicolon();
        return { kind: 'Break', line: t.line };
      }
      if (kw === 'continue') {
        this.advance();
        if (this.check('NUMBER')) this.advance();
        this.skipOptionalSemicolon();
        return { kind: 'Continue', line: t.line };
      }
      if (kw === 'function' && this.peek(1).type === 'IDENT') {
        return this.parseFuncDecl();
      }
      if (kw === 'const') {
        this.advance();
        const name = this.expect('IDENT').value;
        this.expect('OP', '=');
        const expr = this.parseExpr();
        this.skipOptionalSemicolon();
        return { kind: 'ConstDecl', name, expr, line: t.line };
      }
      if (kw === 'class' || ((kw === 'final' || kw === 'abstract' || kw === 'readonly') && this.peek(1).value.toLowerCase() === 'class')) {
        return this.parseClassDecl();
      }
      if (kw === 'try') return this.parseTryCatch();
      if (kw === 'throw') {
        this.advance();
        const expr = this.parseExpr();
        this.skipOptionalSemicolon();
        return { kind: 'Throw', expr, line: t.line };
      }
    }

    const expr = this.parseExpr();
    this.skipOptionalSemicolon();
    return { kind: 'ExprStmt', expr, line: t.line };
  }

  private parseBlock(): Stmt[] {
    this.expect('PUNC', '{');
    const stmts: Stmt[] = [];
    while (!this.isAtEnd() && !this.check('PUNC', '}')) {
      const s = this.parseStmt();
      if (s.kind !== 'Noop') stmts.push(s);
    }
    this.expect('PUNC', '}', 'ブロックの閉じ括弧 "}" が不足しています');
    return stmts;
  }

  private parseEcho(): Stmt {
    const line = this.advance().line;
    const exprs: Expr[] = [this.parseExpr()];
    while (this.match('PUNC', ',')) {
      exprs.push(this.parseExpr());
    }
    this.skipOptionalSemicolon();
    return { kind: 'Echo', exprs, line };
  }

  private parseIf(): Stmt {
    const line = this.advance().line;
    const branches: Array<{ cond: Expr; body: Stmt }> = [];
    this.expect('PUNC', '(');
    const cond = this.parseExpr();
    this.expect('PUNC', ')');
    const body = this.parseStmt();
    branches.push({ cond, body });

    while (this.check('IDENT', 'elseif') || (this.check('IDENT', 'else') && this.peek(1).type === 'IDENT' && this.peek(1).value.toLowerCase() === 'if')) {
      if (this.match('IDENT', 'elseif')) {
        // matched
      } else {
        this.advance(); // else
        this.advance(); // if
      }
      this.expect('PUNC', '(');
      const c = this.parseExpr();
      this.expect('PUNC', ')');
      const b = this.parseStmt();
      branches.push({ cond: c, body: b });
    }

    let elseBody: Stmt | null = null;
    if (this.match('IDENT', 'else')) {
      elseBody = this.parseStmt();
    }

    return { kind: 'If', branches, elseBody, line };
  }

  private parseWhile(): Stmt {
    const line = this.advance().line;
    this.expect('PUNC', '(');
    const cond = this.parseExpr();
    this.expect('PUNC', ')');
    const body = this.parseStmt();
    return { kind: 'While', cond, body, line };
  }

  private parseDoWhile(): Stmt {
    const line = this.advance().line;
    const body = this.parseStmt();
    this.expect('IDENT', 'while');
    this.expect('PUNC', '(');
    const cond = this.parseExpr();
    this.expect('PUNC', ')');
    this.skipOptionalSemicolon();
    return { kind: 'DoWhile', body, cond, line };
  }

  private parseFor(): Stmt {
    const line = this.advance().line;
    this.expect('PUNC', '(');
    const init: Expr[] = [];
    if (!this.check('PUNC', ';')) {
      init.push(this.parseExpr());
      while (this.match('PUNC', ',')) init.push(this.parseExpr());
    }
    this.expect('PUNC', ';');
    const cond: Expr[] = [];
    if (!this.check('PUNC', ';')) {
      cond.push(this.parseExpr());
      while (this.match('PUNC', ',')) cond.push(this.parseExpr());
    }
    this.expect('PUNC', ';');
    const update: Expr[] = [];
    if (!this.check('PUNC', ')')) {
      update.push(this.parseExpr());
      while (this.match('PUNC', ',')) update.push(this.parseExpr());
    }
    this.expect('PUNC', ')');
    const body = this.parseStmt();
    return { kind: 'For', init, cond, update, body, line };
  }

  private parseForeach(): Stmt {
    const line = this.advance().line;
    this.expect('PUNC', '(');
    const iterable = this.parseExpr();
    this.expect('IDENT', 'as', 'foreach構文には "as" キーワードが必要です');
    const firstVar = this.expect('VAR', undefined, 'foreachには変数 ($item など) が必要です').value;
    let keyVar: string | null = null;
    let valVar = firstVar;
    if (this.match('OP', '=>')) {
      keyVar = firstVar;
      valVar = this.expect('VAR').value;
    }
    this.expect('PUNC', ')');
    const body = this.parseStmt();
    return { kind: 'Foreach', iterable, keyVar, valVar, body, line };
  }

  private parseSwitch(): Stmt {
    const line = this.advance().line;
    this.expect('PUNC', '(');
    const disc = this.parseExpr();
    this.expect('PUNC', ')');
    this.expect('PUNC', '{');
    const cases: Array<{ test: Expr | null; stmts: Stmt[] }> = [];
    while (!this.isAtEnd() && !this.check('PUNC', '}')) {
      let test: Expr | null = null;
      if (this.match('IDENT', 'case')) {
        test = this.parseExpr();
        this.expect('OP', ':');
      } else if (this.match('IDENT', 'default')) {
        this.expect('OP', ':');
      } else {
        throw new InterpreterError('Parse error', 'switch内では case または default が必要です', this.peek().line);
      }
      const stmts: Stmt[] = [];
      while (!this.isAtEnd() && !this.check('PUNC', '}') && !this.check('IDENT', 'case') && !this.check('IDENT', 'default')) {
        const s = this.parseStmt();
        if (s.kind !== 'Noop') stmts.push(s);
      }
      cases.push({ test, stmts });
    }
    this.expect('PUNC', '}');
    return { kind: 'Switch', disc, cases, line };
  }

  private skipTypeHint(): void {
    // Handle nullable ?Type and union Type1|Type2
    this.match('OP', '?');
    if (this.check('IDENT') && (TYPE_KEYWORDS.has(this.peek().value.toLowerCase()) || this.peek(1).type === 'VAR' || this.peek(1).value === '...' || this.peek(1).value === '|')) {
      this.advance();
      while (this.check('OP', '|')) {
        this.advance();
        if (this.check('IDENT')) this.advance();
      }
    }
  }

  private skipReturnType(): void {
    if (this.match('OP', ':')) {
      this.match('OP', '?');
      if (this.check('IDENT')) {
        this.advance();
        while (this.match('OP', '|')) {
          if (this.check('IDENT')) this.advance();
        }
      }
    }
  }

  private parseParamList(allowPromotion = false): ParamDef[] {
    this.expect('PUNC', '(');
    const params: ParamDef[] = [];
    while (!this.isAtEnd() && !this.check('PUNC', ')')) {
      let promoted = false;
      while (allowPromotion && this.check('IDENT') && VISIBILITY_KEYWORDS.has(this.peek().value.toLowerCase())) {
        this.advance();
        promoted = true;
      }
      // Skip type hint if present before $var or ...$var
      if (!this.check('VAR') && !this.check('OP', '...')) {
        this.skipTypeHint();
      }
      const isVariadic = this.match('OP', '...');
      const name = this.expect('VAR', undefined, '仮引数は $ で始まる変数名が必要です').value;
      let defaultExpr: Expr | null = null;
      if (this.match('OP', '=')) {
        defaultExpr = this.parseExpr();
      }
      params.push({ name, defaultExpr, isVariadic, promoted });
      if (!this.match('PUNC', ',')) break;
    }
    this.expect('PUNC', ')');
    return params;
  }

  private parseFuncDecl(): Stmt {
    const line = this.advance().line;
    const name = this.expect('IDENT').value;
    const params = this.parseParamList(false);
    this.skipReturnType();
    const body = this.parseBlock();
    return { kind: 'FuncDecl', name, params, body, line };
  }

  private parseClassDecl(): Stmt {
    const line = this.peek().line;
    while (this.check('IDENT') && ['final', 'abstract', 'readonly'].includes(this.peek().value.toLowerCase())) {
      this.advance();
    }
    this.expect('IDENT', 'class');
    const name = this.expect('IDENT').value;
    let parent: string | null = null;
    if (this.match('IDENT', 'extends')) {
      parent = this.expect('IDENT').value;
    }
    if (this.match('IDENT', 'implements')) {
      this.expect('IDENT');
      while (this.match('PUNC', ',')) this.expect('IDENT');
    }
    this.expect('PUNC', '{');

    const props: Array<{ name: string; defaultExpr: Expr | null }> = [];
    const methods: Array<{ name: string; params: ParamDef[]; body: Stmt[]; isStatic: boolean }> = [];
    const constants: Array<{ name: string; expr: Expr }> = [];

    while (!this.isAtEnd() && !this.check('PUNC', '}')) {
      let isStatic = false;
      while (this.check('IDENT') && VISIBILITY_KEYWORDS.has(this.peek().value.toLowerCase())) {
        if (this.peek().value.toLowerCase() === 'static') isStatic = true;
        this.advance();
      }

      if (this.match('IDENT', 'const')) {
        const cName = this.expect('IDENT').value;
        this.expect('OP', '=');
        const expr = this.parseExpr();
        this.skipOptionalSemicolon();
        constants.push({ name: cName, expr });
        continue;
      }

      if (this.match('IDENT', 'function')) {
        const mName = this.expect('IDENT').value;
        const isConstructor = mName === '__construct';
        const params = this.parseParamList(isConstructor);
        this.skipReturnType();
        const body = this.parseBlock();
        if (isConstructor) {
          for (const p of params) {
            if (p.promoted) {
              props.push({ name: p.name, defaultExpr: null });
            }
          }
        }
        methods.push({ name: mName, params, body, isStatic });
        continue;
      }

      // Property declaration
      if (!this.check('VAR')) {
        this.skipTypeHint();
      }
      const pName = this.expect('VAR', undefined, 'クラスメンバーの定義が不正です').value;
      let defaultExpr: Expr | null = null;
      if (this.match('OP', '=')) {
        defaultExpr = this.parseExpr();
      }
      this.skipOptionalSemicolon();
      props.push({ name: pName, defaultExpr });
    }

    this.expect('PUNC', '}');
    return { kind: 'ClassDecl', name, parent, props, methods, constants, line };
  }

  private parseTryCatch(): Stmt {
    const line = this.advance().line;
    const tryStmts = this.parseBlock();
    this.expect('IDENT', 'catch');
    this.expect('PUNC', '(');
    // Exception type(s)
    if (!this.check('VAR')) {
      this.advance();
      while (this.match('OP', '|')) this.advance();
    }
    const catchVar = this.check('VAR') ? this.advance().value : 'e';
    this.expect('PUNC', ')');
    const catchStmts = this.parseBlock();
    return { kind: 'TryCatch', tryStmts, catchVar, catchStmts, line };
  }

  // Expressions (precedence climbing)

  private parseExpr(): Expr {
    return this.parseAssign();
  }

  private parseAssign(): Expr {
    const left = this.parseTernary();
    const t = this.peek();
    if (t.type === 'OP' && ['=', '+=', '-=', '*=', '/=', '%=', '.=', '??='].includes(t.value)) {
      this.advance();
      const right = this.parseAssign();
      return { kind: 'Assign', op: t.value, target: left, value: right, line: t.line };
    }
    return left;
  }

  private parseTernary(): Expr {
    let expr = this.parseNullCoalesce();
    if (this.match('OP', '?')) {
      const line = this.peek().line;
      if (this.match('OP', ':')) {
        const alternate = this.parseTernary();
        return { kind: 'Ternary', cond: expr, consequent: null, alternate, line };
      }
      const consequent = this.parseExpr();
      this.expect('OP', ':');
      const alternate = this.parseTernary();
      expr = { kind: 'Ternary', cond: expr, consequent, alternate, line };
    }
    return expr;
  }

  private parseNullCoalesce(): Expr {
    let left = this.parseOr();
    while (this.match('OP', '??')) {
      const right = this.parseNullCoalesce();
      left = { kind: 'Binary', op: '??', left, right, line: left.line };
    }
    return left;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('OP', '||') || this.match('IDENT', 'or')) {
      const right = this.parseAnd();
      left = { kind: 'Binary', op: '||', left, right, line: left.line };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseBitwise();
    while (this.match('OP', '&&') || this.match('IDENT', 'and')) {
      const right = this.parseBitwise();
      left = { kind: 'Binary', op: '&&', left, right, line: left.line };
    }
    return left;
  }

  private parseBitwise(): Expr {
    let left = this.parseEquality();
    while (this.check('OP') && ['|', '&', '^'].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parseEquality();
      left = { kind: 'Binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseComparison();
    while (this.check('OP') && ['==', '===', '!=', '<>', '!==', '<=>'].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parseComparison();
      left = { kind: 'Binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseComparison(): Expr {
    let left = this.parseAdditive();
    while (this.check('OP') && ['<', '<=', '>', '>='].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parseAdditive();
      left = { kind: 'Binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.check('OP') && ['+', '-', '.'].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parseMultiplicative();
      left = { kind: 'Binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parsePower();
    while (this.check('OP') && ['*', '/', '%'].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parsePower();
      left = { kind: 'Binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parsePower(): Expr {
    const left = this.parseUnary();
    if (this.match('OP', '**')) {
      const right = this.parsePower();
      return { kind: 'Binary', op: '**', left, right, line: left.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    const t = this.peek();

    // Type casts like (int)$x, (string)$x
    if (
      t.type === 'PUNC' &&
      t.value === '(' &&
      this.peek(1).type === 'IDENT' &&
      ['int', 'integer', 'float', 'double', 'string', 'bool', 'boolean', 'array'].includes(
        this.peek(1).value.toLowerCase()
      ) &&
      this.peek(2).type === 'PUNC' &&
      this.peek(2).value === ')'
    ) {
      this.advance();
      const target = this.advance().value.toLowerCase();
      this.advance();
      return { kind: 'Cast', target, expr: this.parseUnary(), line: t.line };
    }

    if (t.type === 'OP' && (t.value === '++' || t.value === '--')) {
      this.advance();
      return { kind: 'Update', op: t.value, prefix: true, target: this.parsePostfix(), line: t.line };
    }

    if (t.type === 'OP' && (t.value === '!' || t.value === '-' || t.value === '+')) {
      this.advance();
      return { kind: 'Unary', op: t.value, expr: this.parseUnary(), line: t.line };
    }

    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();

    while (true) {
      if (this.match('PUNC', '[')) {
        const line = this.peek().line;
        if (this.match('PUNC', ']')) {
          expr = { kind: 'Index', target: expr, index: null, line };
        } else {
          const index = this.parseExpr();
          this.expect('PUNC', ']');
          expr = { kind: 'Index', target: expr, index, line };
        }
        continue;
      }

      if (this.match('PUNC', '(')) {
        const args = this.parseArgList();
        expr = { kind: 'Call', callee: expr, args, line: expr.line };
        continue;
      }

      if (this.check('OP', '->') || this.check('OP', '?->')) {
        const nullsafe = this.advance().value === '?->';
        const member = this.expect('IDENT').value;
        if (this.match('PUNC', '(')) {
          const args = this.parseArgList();
          expr = { kind: 'MethodCall', target: expr, method: member, args, nullsafe, line: expr.line };
        } else {
          expr = { kind: 'PropAccess', target: expr, prop: member, nullsafe, line: expr.line };
        }
        continue;
      }

      if (this.match('OP', '::')) {
        if (expr.kind !== 'ConstRef') {
          throw new InterpreterError('Parse error', ':: 演算子の左辺はクラス名である必要があります', expr.line);
        }
        const member = this.expect('IDENT').value;
        if (this.match('PUNC', '(')) {
          const args = this.parseArgList();
          expr = { kind: 'StaticAccess', className: expr.name, member, args, line: expr.line };
        } else {
          expr = { kind: 'StaticAccess', className: expr.name, member, args: null, line: expr.line };
        }
        continue;
      }

      if (this.check('OP', '++') || this.check('OP', '--')) {
        const op = this.advance().value as '++' | '--';
        expr = { kind: 'Update', op, prefix: false, target: expr, line: expr.line };
        continue;
      }

      break;
    }

    return expr;
  }

  private parseArgList(): Expr[] {
    const args: Expr[] = [];
    while (!this.isAtEnd() && !this.check('PUNC', ')')) {
      // Skip optional named argument prefix `name: expr` gracefully
      if (this.peek().type === 'IDENT' && this.peek(1).type === 'OP' && this.peek(1).value === ':') {
        this.advance();
        this.advance();
      }
      args.push(this.parseExpr());
      if (!this.match('PUNC', ',')) break;
    }
    this.expect('PUNC', ')');
    return args;
  }

  private parsePrimary(): Expr {
    const t = this.peek();

    if (t.type === 'NUMBER') {
      this.advance();
      return { kind: 'Literal', value: Number(t.value), line: t.line };
    }

    if (t.type === 'STRING') {
      this.advance();
      return { kind: 'Literal', value: t.value, line: t.line };
    }

    if (t.type === 'INTERP_STRING') {
      this.advance();
      return { kind: 'InterpString', raw: t.value, line: t.line };
    }

    if (t.type === 'VAR') {
      this.advance();
      return { kind: 'Var', name: t.value, line: t.line };
    }

    if (this.match('PUNC', '(')) {
      const expr = this.parseExpr();
      this.expect('PUNC', ')');
      return expr;
    }

    if (this.match('PUNC', '[')) {
      return this.parseArrayLiteral(t.line, ']');
    }

    if (t.type === 'IDENT') {
      const lower = t.value.toLowerCase();
      if (lower === 'true') {
        this.advance();
        return { kind: 'Literal', value: true, line: t.line };
      }
      if (lower === 'false') {
        this.advance();
        return { kind: 'Literal', value: false, line: t.line };
      }
      if (lower === 'null') {
        this.advance();
        return { kind: 'Literal', value: null, line: t.line };
      }
      if (lower === 'array' && this.peek(1).type === 'PUNC' && this.peek(1).value === '(') {
        this.advance();
        this.advance();
        return this.parseArrayLiteral(t.line, ')');
      }
      if (lower === 'new') {
        this.advance();
        const className = this.expect('IDENT').value;
        let args: Expr[] = [];
        if (this.match('PUNC', '(')) {
          args = this.parseArgList();
        }
        return { kind: 'New', className, args, line: t.line };
      }
      if (lower === 'fn') {
        this.advance();
        const params = this.parseParamList(false);
        this.skipReturnType();
        this.expect('OP', '=>', 'アロー関数には "=>" が必要です');
        const bodyExpr = this.parseExpr();
        return {
          kind: 'Closure',
          params,
          uses: [],
          body: [{ kind: 'Return', expr: bodyExpr, line: t.line }],
          isArrow: true,
          line: t.line,
        };
      }
      if (lower === 'function') {
        this.advance();
        const params = this.parseParamList(false);
        const uses: string[] = [];
        if (this.match('IDENT', 'use')) {
          this.expect('PUNC', '(');
          while (!this.isAtEnd() && !this.check('PUNC', ')')) {
            uses.push(this.expect('VAR').value);
            if (!this.match('PUNC', ',')) break;
          }
          this.expect('PUNC', ')');
        }
        this.skipReturnType();
        const body = this.parseBlock();
        return { kind: 'Closure', params, uses, body, isArrow: false, line: t.line };
      }
      if (lower === 'match') {
        return this.parseMatch();
      }
      this.advance();
      return { kind: 'ConstRef', name: t.value, line: t.line };
    }

    throw new InterpreterError(
      'Parse error',
      `式の構文エラー: 予期しないトークン '${t.value || 'EOF'}'`,
      t.line
    );
  }

  private parseArrayLiteral(line: number, closing: ']' | ')'): Expr {
    const items: Array<{ key: Expr | null; value: Expr; spread?: boolean }> = [];
    while (!this.isAtEnd() && !this.check('PUNC', closing)) {
      if (this.match('OP', '...')) {
        items.push({ key: null, value: this.parseExpr(), spread: true });
      } else {
        const first = this.parseExpr();
        if (this.match('OP', '=>')) {
          const val = this.parseExpr();
          items.push({ key: first, value: val });
        } else {
          items.push({ key: null, value: first });
        }
      }
      if (!this.match('PUNC', ',')) break;
    }
    this.expect('PUNC', closing);
    return { kind: 'ArrayLit', items, line };
  }

  private parseMatch(): Expr {
    const line = this.advance().line;
    this.expect('PUNC', '(');
    const disc = this.parseExpr();
    this.expect('PUNC', ')');
    this.expect('PUNC', '{');
    const arms: Array<{ conds: Expr[] | null; result: Expr }> = [];
    while (!this.isAtEnd() && !this.check('PUNC', '}')) {
      let conds: Expr[] | null = null;
      if (this.match('IDENT', 'default')) {
        conds = null;
      } else {
        conds = [this.parseExpr()];
        while (this.match('PUNC', ',')) {
          if (this.check('OP', '=>')) break;
          conds.push(this.parseExpr());
        }
      }
      this.expect('OP', '=>');
      const result = this.parseExpr();
      arms.push({ conds, result });
      if (!this.match('PUNC', ',')) break;
    }
    this.expect('PUNC', '}');
    return { kind: 'Match', disc, arms, line };
  }
}

// ============================================================================
// Evaluator
// ============================================================================

const MAX_STEPS = 25000;

function toBool(v: PhpValue): boolean {
  if (v === null || v === false || v === 0 || v === '' || v === '0') return false;
  if (v instanceof PhpArray) return v.entries.size > 0;
  return true;
}

function toNumber(v: PhpValue): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string') {
    const n = Number(v.trim());
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

function toStringVal(v: PhpValue): string {
  if (v === null || v === false) return '';
  if (v === true) return '1';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof PhpArray) return 'Array';
  if (v instanceof PhpObject) return `Object(${v.classDef.name})`;
  return 'Closure';
}

function looseEqual(a: PhpValue, b: PhpValue): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'string') return a === Number(b);
  if (typeof a === 'string' && typeof b === 'number') return Number(a) === b;
  if (typeof a === 'boolean' || typeof b === 'boolean') return toBool(a) === toBool(b);
  if (a === null && (b === '' || b === 0)) return true;
  if (b === null && (a === '' || a === 0)) return true;
  return false;
}

function phpValueToJs(v: PhpValue): unknown {
  if (v instanceof PhpArray) {
    if (v.isSequentialList()) {
      return Array.from(v.entries.values()).map(phpValueToJs);
    }
    const obj: Record<string, unknown> = {};
    for (const [k, val] of v.entries.entries()) {
      obj[String(k)] = phpValueToJs(val);
    }
    return obj;
  }
  if (v instanceof PhpObject) {
    const obj: Record<string, unknown> = {};
    for (const [k, val] of v.props.entries()) {
      obj[k] = phpValueToJs(val);
    }
    return obj;
  }
  if (v instanceof PhpClosure) return '[Closure]';
  return v;
}

function jsToPhpValue(v: unknown): PhpValue {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') return v;
  if (Array.isArray(v)) {
    const arr = new PhpArray();
    for (const item of v) arr.push(jsToPhpValue(item));
    return arr;
  }
  if (typeof v === 'object') {
    const arr = new PhpArray();
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      arr.set(k, jsToPhpValue(val));
    }
    return arr;
  }
  return String(v);
}

function formatVarDump(v: PhpValue, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (v === null) return `${pad}NULL\n`;
  if (typeof v === 'boolean') return `${pad}bool(${v ? 'true' : 'false'})\n`;
  if (typeof v === 'number') {
    return Number.isInteger(v) ? `${pad}int(${v})\n` : `${pad}float(${v})\n`;
  }
  if (typeof v === 'string') return `${pad}string(${v.length}) "${v}"\n`;
  if (v instanceof PhpArray) {
    let out = `${pad}array(${v.entries.size}) {\n`;
    for (const [k, val] of v.entries.entries()) {
      const keyFmt = typeof k === 'number' ? `[${k}]` : `["${k}"]`;
      out += `${pad}  ${keyFmt}=>\n${formatVarDump(val, indent + 1)}`;
    }
    out += `${pad}}\n`;
    return out;
  }
  if (v instanceof PhpObject) {
    let out = `${pad}object(${v.classDef.name}) (${v.props.size}) {\n`;
    for (const [k, val] of v.props.entries()) {
      out += `${pad}  ["${k}"]=>\n${formatVarDump(val, indent + 1)}`;
    }
    out += `${pad}}\n`;
    return out;
  }
  return `${pad}object(Closure)\n`;
}

function formatPrintR(v: PhpValue, indent = 0): string {
  const pad = '    '.repeat(indent);
  if (v === null || v === false) return '';
  if (v === true) return '1';
  if (typeof v === 'number' || typeof v === 'string') return String(v);
  if (v instanceof PhpArray) {
    let out = `Array\n${pad}(\n`;
    for (const [k, val] of v.entries.entries()) {
      out += `${pad}    [${k}] => ${formatPrintR(val, indent + 1)}\n`;
    }
    out += `${pad})`;
    return out;
  }
  if (v instanceof PhpObject) {
    let out = `${v.classDef.name} Object\n${pad}(\n`;
    for (const [k, val] of v.props.entries()) {
      out += `${pad}    [${k}] => ${formatPrintR(val, indent + 1)}\n`;
    }
    out += `${pad})`;
    return out;
  }
  return 'Closure Object ()';
}

function phpTypeName(v: PhpValue): string {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'string';
  if (v instanceof PhpArray) return `array(${v.entries.size})`;
  if (v instanceof PhpObject) return v.classDef.name;
  return 'Closure';
}

function previewPhpValue(v: PhpValue): string {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v.length > 42 ? `"${v.slice(0, 42)}..."` : `"${v}"`;
  if (v instanceof PhpArray) {
    const json = JSON.stringify(phpValueToJs(v));
    return json.length > 48 ? `${json.slice(0, 48)}...` : json;
  }
  if (v instanceof PhpObject) {
    const entries = Array.from(v.props.entries())
      .slice(0, 3)
      .map(([k, val]) => `${k}: ${previewPhpValue(val)}`)
      .join(', ');
    return `${v.classDef.name} { ${entries} }`;
  }
  return 'Closure';
}

function formatPrintf(fmt: string, args: PhpValue[]): string {
  let idx = 0;
  return fmt.replace(/%(?:\.(\d+))?([sdfbx%])/g, (_, prec, spec) => {
    if (spec === '%') return '%';
    const val = args[idx++] ?? null;
    if (spec === 's') return toStringVal(val);
    if (spec === 'd') return String(Math.trunc(toNumber(val)));
    if (spec === 'f') {
      const decimals = prec !== undefined ? Number(prec) : 6;
      return toNumber(val).toFixed(decimals);
    }
    if (spec === 'b') return Math.trunc(toNumber(val)).toString(2);
    if (spec === 'x') return Math.trunc(toNumber(val)).toString(16);
    return '';
  });
}

class Evaluator {
  output = '';
  errors: PhpExecutionError[] = [];
  steps = 0;
  globals: Map<string, PhpValue> = new Map();
  constants: Map<string, PhpValue> = new Map<string, PhpValue>([
    ['PHP_EOL', '\n'],
    ['PHP_VERSION', '8.3.12'],
    ['JSON_PRETTY_PRINT', 128],
    ['JSON_UNESCAPED_UNICODE', 256],
    ['JSON_UNESCAPED_SLASHES', 64],
    ['ENT_QUOTES', 3],
    ['M_PI', Math.PI],
  ]);
  functions: Map<string, { params: ParamDef[]; body: Stmt[] }> = new Map();
  classes: Map<string, PhpClassDef> = new Map();

  constructor() {
    // Pre-register built-in Exception class
    const excClass = new PhpClassDef('Exception', [], new Map(), new Map());
    this.classes.set('exception', excClass);
  }

  private tick(line: number): void {
    this.steps++;
    if (this.steps > MAX_STEPS) {
      throw new InterpreterError(
        'Fatal error',
        '実行ステップの上限を超えました（無限ループの可能性があります）',
        line
      );
    }
  }

  execProgram(stmts: Stmt[]): void {
    // Hoist function and class declarations
    for (const s of stmts) {
      if (s.kind === 'FuncDecl') {
        this.functions.set(s.name.toLowerCase(), { params: s.params, body: s.body });
      } else if (s.kind === 'ClassDecl') {
        this.registerClass(s);
      }
    }
    this.execStmts(stmts, this.globals);
  }

  private registerClass(decl: Extract<Stmt, { kind: 'ClassDecl' }>): void {
    const methods = new Map<string, { params: ParamDef[]; body: Stmt[]; isStatic: boolean }>();
    for (const m of decl.methods) {
      methods.set(m.name.toLowerCase(), { params: m.params, body: m.body, isStatic: m.isStatic });
    }
    const constants = new Map<string, PhpValue>();
    for (const c of decl.constants) {
      constants.set(c.name, this.evalExpr(c.expr, this.globals));
    }
    const def = new PhpClassDef(decl.name, decl.props, methods, constants, decl.parent);
    this.classes.set(decl.name.toLowerCase(), def);
  }

  private execStmts(stmts: Stmt[], env: Map<string, PhpValue>): void {
    for (const s of stmts) {
      this.execStmt(s, env);
    }
  }

  private execStmt(stmt: Stmt, env: Map<string, PhpValue>): void {
    this.tick(stmt.line);

    switch (stmt.kind) {
      case 'Noop':
      case 'FuncDecl':
      case 'ClassDecl':
        return;

      case 'Text':
        this.output += stmt.text;
        return;

      case 'Echo':
        for (const e of stmt.exprs) {
          this.output += toStringVal(this.evalExpr(e, env));
        }
        return;

      case 'ExprStmt':
        this.evalExpr(stmt.expr, env);
        return;

      case 'Block':
        this.execStmts(stmt.stmts, env);
        return;

      case 'ConstDecl':
        this.constants.set(stmt.name, this.evalExpr(stmt.expr, env));
        return;

      case 'If':
        for (const br of stmt.branches) {
          if (toBool(this.evalExpr(br.cond, env))) {
            this.execStmt(br.body, env);
            return;
          }
        }
        if (stmt.elseBody) this.execStmt(stmt.elseBody, env);
        return;

      case 'While':
        while (toBool(this.evalExpr(stmt.cond, env))) {
          this.tick(stmt.line);
          try {
            this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;

      case 'DoWhile':
        do {
          this.tick(stmt.line);
          try {
            this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        } while (toBool(this.evalExpr(stmt.cond, env)));
        return;

      case 'For':
        for (const init of stmt.init) this.evalExpr(init, env);
        while (stmt.cond.length === 0 || toBool(stmt.cond.map((c) => this.evalExpr(c, env)).at(-1) ?? true)) {
          this.tick(stmt.line);
          try {
            this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              for (const u of stmt.update) this.evalExpr(u, env);
              continue;
            }
            throw sig;
          }
          for (const u of stmt.update) this.evalExpr(u, env);
        }
        return;

      case 'Foreach': {
        const iterable = this.evalExpr(stmt.iterable, env);
        if (!(iterable instanceof PhpArray)) {
          this.errors.push({
            type: 'Warning',
            message: 'foreach() には配列を指定する必要があります',
            line: stmt.line,
          });
          return;
        }
        for (const [k, v] of iterable.entries.entries()) {
          this.tick(stmt.line);
          if (stmt.keyVar) env.set(stmt.keyVar, k);
          env.set(stmt.valVar, v);
          try {
            this.execStmt(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'Switch': {
        const disc = this.evalExpr(stmt.disc, env);
        let matched = false;
        let defaultIdx = -1;
        for (let idx = 0; idx < stmt.cases.length; idx++) {
          const c = stmt.cases[idx];
          if (c.test === null) {
            defaultIdx = idx;
            continue;
          }
          if (looseEqual(disc, this.evalExpr(c.test, env))) {
            matched = true;
            try {
              for (let j = idx; j < stmt.cases.length; j++) {
                this.execStmts(stmt.cases[j].stmts, env);
              }
            } catch (sig) {
              if (!(sig instanceof BreakSignal)) throw sig;
            }
            break;
          }
        }
        if (!matched && defaultIdx !== -1) {
          try {
            for (let j = defaultIdx; j < stmt.cases.length; j++) {
              this.execStmts(stmt.cases[j].stmts, env);
            }
          } catch (sig) {
            if (!(sig instanceof BreakSignal)) throw sig;
          }
        }
        return;
      }

      case 'Return':
        throw new ReturnSignal(stmt.expr ? this.evalExpr(stmt.expr, env) : null);

      case 'Break':
        throw new BreakSignal();

      case 'Continue':
        throw new ContinueSignal();

      case 'Throw':
        throw new PhpThrownException(this.evalExpr(stmt.expr, env), stmt.line);

      case 'TryCatch':
        try {
          this.execStmts(stmt.tryStmts, env);
        } catch (err) {
          if (err instanceof PhpThrownException) {
            env.set(stmt.catchVar, err.value);
            this.execStmts(stmt.catchStmts, env);
          } else {
            throw err;
          }
        }
        return;
    }
  }

  private evalExpr(expr: Expr, env: Map<string, PhpValue>): PhpValue {
    this.tick(expr.line);

    switch (expr.kind) {
      case 'Literal':
        return expr.value;

      case 'InterpString':
        return this.evalInterpString(expr.raw, env);

      case 'Var':
        return env.has(expr.name) ? env.get(expr.name)! : null;

      case 'ConstRef':
        if (this.constants.has(expr.name)) return this.constants.get(expr.name)!;
        return expr.name;

      case 'ArrayLit': {
        const arr = new PhpArray();
        for (const item of expr.items) {
          const val = this.evalExpr(item.value, env);
          if (item.spread && val instanceof PhpArray) {
            for (const [k, v] of val.entries.entries()) {
              if (typeof k === 'number') arr.push(v);
              else arr.set(k, v);
            }
          } else if (item.key !== null) {
            const k = this.evalExpr(item.key, env);
            arr.set(typeof k === 'number' ? k : toStringVal(k), val);
          } else {
            arr.push(val);
          }
        }
        return arr;
      }

      case 'Cast': {
        const v = this.evalExpr(expr.expr, env);
        switch (expr.target) {
          case 'int':
          case 'integer':
            return Math.trunc(toNumber(v));
          case 'float':
          case 'double':
            return toNumber(v);
          case 'string':
            return toStringVal(v);
          case 'bool':
          case 'boolean':
            return toBool(v);
          case 'array':
            return v instanceof PhpArray ? v : new PhpArray([[null, v]]);
          default:
            return v;
        }
      }

      case 'Unary': {
        const v = this.evalExpr(expr.expr, env);
        if (expr.op === '!') return !toBool(v);
        if (expr.op === '-') return -toNumber(v);
        if (expr.op === '+') return +toNumber(v);
        return v;
      }

      case 'Update': {
        const current = toNumber(this.evalExpr(expr.target, env));
        const next = expr.op === '++' ? current + 1 : current - 1;
        this.assignTarget(expr.target, next, env);
        return expr.prefix ? next : current;
      }

      case 'Binary': {
        if (expr.op === '&&') {
          return toBool(this.evalExpr(expr.left, env)) && toBool(this.evalExpr(expr.right, env));
        }
        if (expr.op === '||') {
          return toBool(this.evalExpr(expr.left, env)) || toBool(this.evalExpr(expr.right, env));
        }
        if (expr.op === '??') {
          const left = this.evalExpr(expr.left, env);
          return left !== null ? left : this.evalExpr(expr.right, env);
        }
        const l = this.evalExpr(expr.left, env);
        const r = this.evalExpr(expr.right, env);
        switch (expr.op) {
          case '+': return toNumber(l) + toNumber(r);
          case '-': return toNumber(l) - toNumber(r);
          case '*': return toNumber(l) * toNumber(r);
          case '/': {
            const denom = toNumber(r);
            if (denom === 0) {
              throw new InterpreterError('Fatal error', 'DivisionByZeroError: 0で割ることはできません', expr.line);
            }
            return toNumber(l) / denom;
          }
          case '%': return toNumber(l) % toNumber(r);
          case '**': return toNumber(l) ** toNumber(r);
          case '.': return toStringVal(l) + toStringVal(r);
          case '===': return l === r;
          case '!==': return l !== r;
          case '==': return looseEqual(l, r);
          case '!=':
          case '<>': return !looseEqual(l, r);
          case '<': return toNumber(l) < toNumber(r);
          case '<=': return toNumber(l) <= toNumber(r);
          case '>': return toNumber(l) > toNumber(r);
          case '>=': return toNumber(l) >= toNumber(r);
          case '<=>': {
            const ln = toNumber(l);
            const rn = toNumber(r);
            return ln < rn ? -1 : ln > rn ? 1 : 0;
          }
          case '|': return Math.trunc(toNumber(l)) | Math.trunc(toNumber(r));
          case '&': return Math.trunc(toNumber(l)) & Math.trunc(toNumber(r));
          case '^': return Math.trunc(toNumber(l)) ^ Math.trunc(toNumber(r));
          default: return null;
        }
      }

      case 'Ternary': {
        const c = this.evalExpr(expr.cond, env);
        if (expr.consequent === null) {
          return toBool(c) ? c : this.evalExpr(expr.alternate, env);
        }
        return toBool(c) ? this.evalExpr(expr.consequent, env) : this.evalExpr(expr.alternate, env);
      }

      case 'Assign': {
        const rhs = this.evalExpr(expr.value, env);
        if (expr.op === '=') {
          this.assignTarget(expr.target, rhs, env);
          return rhs;
        }
        const curr = this.evalExpr(expr.target, env);
        let next: PhpValue = rhs;
        if (expr.op === '+=') next = toNumber(curr) + toNumber(rhs);
        else if (expr.op === '-=') next = toNumber(curr) - toNumber(rhs);
        else if (expr.op === '*=') next = toNumber(curr) * toNumber(rhs);
        else if (expr.op === '/=') next = toNumber(curr) / toNumber(rhs);
        else if (expr.op === '%=') next = toNumber(curr) % toNumber(rhs);
        else if (expr.op === '.=') next = toStringVal(curr) + toStringVal(rhs);
        else if (expr.op === '??=') next = curr !== null ? curr : rhs;
        this.assignTarget(expr.target, next, env);
        return next;
      }

      case 'Index': {
        const target = this.evalExpr(expr.target, env);
        const idx = expr.index ? this.evalExpr(expr.index, env) : null;
        if (target instanceof PhpArray && idx !== null) {
          return target.get(typeof idx === 'number' ? idx : toStringVal(idx));
        }
        if (typeof target === 'string' && typeof idx === 'number') {
          return target[idx] ?? '';
        }
        return null;
      }

      case 'PropAccess': {
        const obj = this.evalExpr(expr.target, env);
        if (obj === null && expr.nullsafe) return null;
        if (!(obj instanceof PhpObject)) {
          throw new InterpreterError('Fatal error', `オブジェクトではない値のプロパティ '${expr.prop}' にアクセスしました`, expr.line);
        }
        return obj.props.has(expr.prop) ? obj.props.get(expr.prop)! : null;
      }

      case 'MethodCall': {
        const obj = this.evalExpr(expr.target, env);
        if (obj === null && expr.nullsafe) return null;
        if (!(obj instanceof PhpObject)) {
          throw new InterpreterError('Fatal error', `オブジェクトではない値のメソッド '${expr.method}()' を呼び出しました`, expr.line);
        }
        const args = expr.args.map((a) => this.evalExpr(a, env));
        // Built-in Exception::getMessage()
        if (obj.classDef.name.toLowerCase() === 'exception' && expr.method.toLowerCase() === 'getmessage') {
          return obj.props.get('message') ?? '';
        }
        const method = this.findMethod(obj.classDef, expr.method);
        if (!method) {
          throw new InterpreterError('Fatal error', `未定義のメソッド ${obj.classDef.name}::${expr.method}()`, expr.line);
        }
        return this.invokeCallable(method.params, method.body, args, new Map([['this', obj]]));
      }

      case 'StaticAccess': {
        const cls = this.classes.get(expr.className.toLowerCase());
        if (!cls) {
          throw new InterpreterError('Fatal error', `未定義のクラス '${expr.className}'`, expr.line);
        }
        if (expr.args === null) {
          return cls.constants.get(expr.member) ?? null;
        }
        const m = this.findMethod(cls, expr.member);
        if (!m) {
          throw new InterpreterError('Fatal error', `未定義の静的メソッド ${cls.name}::${expr.member}()`, expr.line);
        }
        const args = expr.args.map((a) => this.evalExpr(a, env));
        return this.invokeCallable(m.params, m.body, args, new Map());
      }

      case 'New': {
        const cls = this.classes.get(expr.className.toLowerCase());
        if (!cls) {
          throw new InterpreterError('Fatal error', `クラス '${expr.className}' が見つかりません`, expr.line);
        }
        const obj = new PhpObject(cls);
        // Initialize default properties
        for (const prop of cls.properties) {
          obj.props.set(prop.name, prop.defaultExpr ? this.evalExpr(prop.defaultExpr, env) : null);
        }
        const args = expr.args.map((a) => this.evalExpr(a, env));
        if (cls.name.toLowerCase() === 'exception') {
          obj.props.set('message', toStringVal(args[0] ?? ''));
          return obj;
        }
        const ctor = this.findMethod(cls, '__construct');
        if (ctor) {
          const ctorEnv = new Map<string, PhpValue>([['this', obj]]);
          // Assign promoted properties automatically
          ctor.params.forEach((p, idx) => {
            if (p.promoted) {
              const v = idx < args.length ? args[idx] : p.defaultExpr ? this.evalExpr(p.defaultExpr, env) : null;
              obj.props.set(p.name, v);
            }
          });
          this.invokeCallable(ctor.params, ctor.body, args, ctorEnv);
        }
        return obj;
      }

      case 'Closure': {
        const captured = new Map<string, PhpValue>();
        if (expr.isArrow) {
          for (const [k, v] of env.entries()) captured.set(k, v);
        } else {
          for (const u of expr.uses) {
            captured.set(u, env.has(u) ? env.get(u)! : null);
          }
        }
        return new PhpClosure(expr.params, expr.body, captured, expr.isArrow);
      }

      case 'Match': {
        const disc = this.evalExpr(expr.disc, env);
        let defaultArm: Expr | null = null;
        for (const arm of expr.arms) {
          if (arm.conds === null) {
            defaultArm = arm.result;
            continue;
          }
          for (const c of arm.conds) {
            if (disc === this.evalExpr(c, env)) {
              return this.evalExpr(arm.result, env);
            }
          }
        }
        if (defaultArm) return this.evalExpr(defaultArm, env);
        throw new InterpreterError('Fatal error', `UnhandledMatchError: match式に一致する分岐がありません (${toStringVal(disc)})`, expr.line);
      }

      case 'Call':
        return this.evalCall(expr.callee, expr.args, env, expr.line);
    }
  }

  private findMethod(cls: PhpClassDef, name: string) {
    const key = name.toLowerCase();
    let cur: PhpClassDef | undefined = cls;
    while (cur) {
      const m = cur.methods.get(key);
      if (m) return m;
      cur = cur.parentName ? this.classes.get(cur.parentName.toLowerCase()) : undefined;
    }
    return null;
  }

  private assignTarget(target: Expr, val: PhpValue, env: Map<string, PhpValue>): void {
    if (target.kind === 'Var') {
      env.set(target.name, val);
      return;
    }
    if (target.kind === 'Index') {
      let arr = this.evalExpr(target.target, env);
      if (!(arr instanceof PhpArray)) {
        arr = new PhpArray();
        this.assignTarget(target.target, arr, env);
      }
      if (target.index === null) {
        arr.push(val);
      } else {
        const key = this.evalExpr(target.index, env);
        arr.set(typeof key === 'number' ? key : toStringVal(key), val);
      }
      return;
    }
    if (target.kind === 'PropAccess') {
      const obj = this.evalExpr(target.target, env);
      if (!(obj instanceof PhpObject)) {
        throw new InterpreterError('Fatal error', 'オブジェクトではない値にプロパティを設定できません', target.line);
      }
      obj.props.set(target.prop, val);
      return;
    }
    throw new InterpreterError('Parse error', '代入先が不正です', target.line);
  }

  private evalInterpString(raw: string, env: Map<string, PhpValue>): string {
    let out = '';
    let i = 0;
    while (i < raw.length) {
      if (raw[i] === '\\' && i + 1 < raw.length) {
        const next = raw[i + 1];
        if (next === 'n') out += '\n';
        else if (next === 't') out += '\t';
        else if (next === 'r') out += '\r';
        else if (next === '"') out += '"';
        else if (next === '\\') out += '\\';
        else if (next === '$') out += '$';
        else out += '\\' + next;
        i += 2;
        continue;
      }
      // {$var} or {$arr['k']} or {$obj->prop}
      if (raw[i] === '{' && raw[i + 1] === '$') {
        const end = raw.indexOf('}', i + 1);
        if (end !== -1) {
          const innerCode = raw.slice(i + 1, end);
          try {
            const subTokens = tokenize(`<?php ${innerCode};`);
            const subStmts = new Parser(subTokens).parseProgram();
            if (subStmts[0]?.kind === 'ExprStmt') {
              out += toStringVal(this.evalExpr(subStmts[0].expr, env));
              i = end + 1;
              continue;
            }
          } catch {
            // fallback to literal
          }
        }
      }
      // Simple $var
      if (raw[i] === '$' && /[a-zA-Z_]/.test(raw[i + 1] ?? '')) {
        let j = i + 1;
        while (j < raw.length && /[a-zA-Z0-9_]/.test(raw[j])) j++;
        const varName = raw.slice(i + 1, j);
        out += toStringVal(env.has(varName) ? env.get(varName)! : null);
        i = j;
        continue;
      }
      out += raw[i];
      i++;
    }
    return out;
  }

  private invokeCallable(
    params: ParamDef[],
    body: Stmt[],
    args: PhpValue[],
    baseEnv: Map<string, PhpValue>
  ): PhpValue {
    const localEnv = new Map<string, PhpValue>(baseEnv);
    for (let idx = 0; idx < params.length; idx++) {
      const p = params[idx];
      if (p.isVariadic) {
        const rest = new PhpArray();
        for (let j = idx; j < args.length; j++) rest.push(args[j]);
        localEnv.set(p.name, rest);
        break;
      }
      if (idx < args.length) {
        localEnv.set(p.name, args[idx]);
      } else if (p.defaultExpr) {
        localEnv.set(p.name, this.evalExpr(p.defaultExpr, localEnv));
      } else {
        localEnv.set(p.name, null);
      }
    }

    try {
      this.execStmts(body, localEnv);
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
    return null;
  }

  private callUserOrClosure(fn: PhpValue, args: PhpValue[], line: number): PhpValue {
    if (fn instanceof PhpClosure) {
      return this.invokeCallable(fn.params, fn.body, args, fn.capturedEnv);
    }
    if (typeof fn === 'string') {
      const userFn = this.functions.get(fn.toLowerCase());
      if (userFn) return this.invokeCallable(userFn.params, userFn.body, args, new Map());
      return this.callBuiltin(fn.toLowerCase(), args, line);
    }
    throw new InterpreterError('Fatal error', '呼び出し可能な関数ではありません', line);
  }

  private evalCall(callee: Expr, argExprs: Expr[], env: Map<string, PhpValue>, line: number): PhpValue {
    // Special language constructs: isset / empty
    if (callee.kind === 'ConstRef') {
      const fname = callee.name.toLowerCase();
      if (fname === 'isset') {
        return argExprs.every((a) => this.evalExpr(a, env) !== null);
      }
      if (fname === 'empty') {
        const val = argExprs[0] ? this.evalExpr(argExprs[0], env) : null;
        return !toBool(val);
      }
      if (fname === 'compact') {
        const arr = new PhpArray();
        for (const a of argExprs) {
          const name = toStringVal(this.evalExpr(a, env));
          if (env.has(name)) arr.set(name, env.get(name)!);
        }
        return arr;
      }
      const args = argExprs.map((a) => this.evalExpr(a, env));
      const userFn = this.functions.get(fname);
      if (userFn) {
        return this.invokeCallable(userFn.params, userFn.body, args, new Map());
      }
      return this.callBuiltin(fname, args, line);
    }

    const fnVal = this.evalExpr(callee, env);
    const args = argExprs.map((a) => this.evalExpr(a, env));
    return this.callUserOrClosure(fnVal, args, line);
  }

  private callBuiltin(name: string, args: PhpValue[], line: number): PhpValue {
    const a0 = args[0] ?? null;
    const a1 = args[1] ?? null;
    const a2 = args[2] ?? null;

    switch (name) {
      // Output & Debug
      case 'var_dump':
        for (const v of args) this.output += formatVarDump(v);
        return null;
      case 'print_r': {
        const str = formatPrintR(a0);
        if (toBool(a1)) return str;
        this.output += str;
        return true;
      }
      case 'sprintf':
        return formatPrintf(toStringVal(a0), args.slice(1));
      case 'printf': {
        const out = formatPrintf(toStringVal(a0), args.slice(1));
        this.output += out;
        return out.length;
      }
      case 'define':
        this.constants.set(toStringVal(a0), a1);
        return true;

      // Strings
      case 'strlen':
      case 'mb_strlen':
        return toStringVal(a0).length;
      case 'strtoupper':
      case 'mb_strtoupper':
        return toStringVal(a0).toUpperCase();
      case 'strtolower':
      case 'mb_strtolower':
        return toStringVal(a0).toLowerCase();
      case 'ucfirst': {
        const s = toStringVal(a0);
        return s.length > 0 ? s[0].toUpperCase() + s.slice(1) : '';
      }
      case 'trim':
        return toStringVal(a0).trim();
      case 'ltrim':
        return toStringVal(a0).trimStart();
      case 'rtrim':
        return toStringVal(a0).trimEnd();
      case 'str_replace': {
        const search = toStringVal(a0);
        const rep = toStringVal(a1);
        const subj = toStringVal(a2);
        return search === '' ? subj : subj.split(search).join(rep);
      }
      case 'substr':
      case 'mb_substr': {
        const s = toStringVal(a0);
        const start = Math.trunc(toNumber(a1));
        if (a2 === null) return s.slice(start);
        const length = Math.trunc(toNumber(a2));
        return length >= 0 ? s.slice(start, start + length) : s.slice(start, length);
      }
      case 'strpos':
      case 'mb_strpos': {
        const idx = toStringVal(a0).indexOf(toStringVal(a1));
        return idx === -1 ? false : idx;
      }
      case 'str_contains':
        return toStringVal(a0).includes(toStringVal(a1));
      case 'str_starts_with':
        return toStringVal(a0).startsWith(toStringVal(a1));
      case 'str_ends_with':
        return toStringVal(a0).endsWith(toStringVal(a1));
      case 'str_repeat':
        return toStringVal(a0).repeat(Math.max(0, Math.trunc(toNumber(a1))));
      case 'explode': {
        const delim = toStringVal(a0);
        const str = toStringVal(a1);
        const arr = new PhpArray();
        for (const part of str.split(delim)) arr.push(part);
        return arr;
      }
      case 'implode':
      case 'join': {
        const glue = a1 !== null ? toStringVal(a0) : '';
        const target = a1 !== null ? a1 : a0;
        if (!(target instanceof PhpArray)) return '';
        return Array.from(target.entries.values()).map(toStringVal).join(glue);
      }
      case 'htmlspecialchars':
        return toStringVal(a0)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      case 'nl2br':
        return toStringVal(a0).replace(/\n/g, '<br />\n');
      case 'number_format': {
        const n = toNumber(a0);
        const dec = a1 !== null ? Math.trunc(toNumber(a1)) : 0;
        return n.toLocaleString('en-US', {
          minimumFractionDigits: dec,
          maximumFractionDigits: dec,
        });
      }

      // Arrays
      case 'count':
      case 'sizeof':
        return a0 instanceof PhpArray ? a0.entries.size : 0;
      case 'array_push': {
        if (!(a0 instanceof PhpArray)) return 0;
        for (let i = 1; i < args.length; i++) a0.push(args[i]);
        return a0.entries.size;
      }
      case 'array_pop': {
        if (!(a0 instanceof PhpArray) || a0.entries.size === 0) return null;
        const lastKey = Array.from(a0.entries.keys()).at(-1)!;
        const val = a0.entries.get(lastKey)!;
        a0.entries.delete(lastKey);
        return val;
      }
      case 'array_shift': {
        if (!(a0 instanceof PhpArray) || a0.entries.size === 0) return null;
        const firstKey = Array.from(a0.entries.keys())[0];
        const val = a0.entries.get(firstKey)!;
        a0.entries.delete(firstKey);
        return val;
      }
      case 'array_merge': {
        const res = new PhpArray();
        for (const item of args) {
          if (item instanceof PhpArray) {
            for (const [k, v] of item.entries.entries()) {
              if (typeof k === 'number') res.push(v);
              else res.set(k, v);
            }
          }
        }
        return res;
      }
      case 'array_keys': {
        const res = new PhpArray();
        if (a0 instanceof PhpArray) {
          for (const k of a0.entries.keys()) res.push(k);
        }
        return res;
      }
      case 'array_values': {
        const res = new PhpArray();
        if (a0 instanceof PhpArray) {
          for (const v of a0.entries.values()) res.push(v);
        }
        return res;
      }
      case 'in_array': {
        if (!(a1 instanceof PhpArray)) return false;
        const strict = toBool(a2);
        for (const v of a1.entries.values()) {
          if (strict ? v === a0 : looseEqual(v, a0)) return true;
        }
        return false;
      }
      case 'array_key_exists': {
        if (!(a1 instanceof PhpArray)) return false;
        return a1.has(typeof a0 === 'number' ? a0 : toStringVal(a0));
      }
      case 'array_search': {
        if (!(a1 instanceof PhpArray)) return false;
        const strict = toBool(a2);
        for (const [k, v] of a1.entries.entries()) {
          if (strict ? v === a0 : looseEqual(v, a0)) return k;
        }
        return false;
      }
      case 'array_map': {
        if (!(a1 instanceof PhpArray)) return new PhpArray();
        const res = new PhpArray();
        for (const [k, v] of a1.entries.entries()) {
          const mapped = this.callUserOrClosure(a0, [v], line);
          res.set(k, mapped);
        }
        return res;
      }
      case 'array_filter': {
        if (!(a0 instanceof PhpArray)) return new PhpArray();
        const res = new PhpArray();
        for (const [k, v] of a0.entries.entries()) {
          const keep = a1 !== null ? toBool(this.callUserOrClosure(a1, [v], line)) : toBool(v);
          if (keep) res.set(k, v);
        }
        return res;
      }
      case 'array_reduce': {
        if (!(a0 instanceof PhpArray)) return a2;
        let carry: PhpValue = a2;
        for (const v of a0.entries.values()) {
          carry = this.callUserOrClosure(a1, [carry, v], line);
        }
        return carry;
      }
      case 'array_sum': {
        if (!(a0 instanceof PhpArray)) return 0;
        let sum = 0;
        for (const v of a0.entries.values()) sum += toNumber(v);
        return sum;
      }
      case 'array_reverse': {
        if (!(a0 instanceof PhpArray)) return new PhpArray();
        const res = new PhpArray();
        const items = Array.from(a0.entries.entries()).reverse();
        for (const [k, v] of items) {
          if (typeof k === 'number') res.push(v);
          else res.set(k, v);
        }
        return res;
      }
      case 'array_slice': {
        if (!(a0 instanceof PhpArray)) return new PhpArray();
        const vals = Array.from(a0.entries.values());
        const offset = Math.trunc(toNumber(a1));
        const sliced = a2 !== null ? vals.slice(offset, offset + Math.trunc(toNumber(a2))) : vals.slice(offset);
        const res = new PhpArray();
        for (const v of sliced) res.push(v);
        return res;
      }
      case 'array_unique': {
        if (!(a0 instanceof PhpArray)) return new PhpArray();
        const seen = new Set<string>();
        const res = new PhpArray();
        for (const [k, v] of a0.entries.entries()) {
          const key = toStringVal(v);
          if (!seen.has(key)) {
            seen.add(key);
            res.set(k, v);
          }
        }
        return res;
      }
      case 'sort':
      case 'rsort': {
        if (!(a0 instanceof PhpArray)) return false;
        const vals = Array.from(a0.entries.values()).sort((x, y) => {
          if (typeof x === 'number' && typeof y === 'number') return x - y;
          return toStringVal(x).localeCompare(toStringVal(y));
        });
        if (name === 'rsort') vals.reverse();
        a0.entries.clear();
        a0.nextIntKey = 0;
        for (const v of vals) a0.push(v);
        return true;
      }
      case 'ksort': {
        if (!(a0 instanceof PhpArray)) return false;
        const sorted = Array.from(a0.entries.entries()).sort(([k1], [k2]) =>
          String(k1).localeCompare(String(k2))
        );
        a0.entries = new Map(sorted);
        return true;
      }
      case 'asort': {
        if (!(a0 instanceof PhpArray)) return false;
        const sorted = Array.from(a0.entries.entries()).sort(([, v1], [, v2]) =>
          typeof v1 === 'number' && typeof v2 === 'number'
            ? v1 - v2
            : toStringVal(v1).localeCompare(toStringVal(v2))
        );
        a0.entries = new Map(sorted);
        return true;
      }
      case 'range': {
        const start = Math.trunc(toNumber(a0));
        const end = Math.trunc(toNumber(a1));
        const step = Math.max(1, Math.abs(Math.trunc(a2 !== null ? toNumber(a2) : 1)));
        const res = new PhpArray();
        if (start <= end) {
          for (let n = start; n <= end; n += step) res.push(n);
        } else {
          for (let n = start; n >= end; n -= step) res.push(n);
        }
        return res;
      }

      // JSON & Web / API
      case 'json_encode': {
        const flags = Math.trunc(toNumber(a1));
        const pretty = (flags & 128) !== 0;
        return JSON.stringify(phpValueToJs(a0), null, pretty ? 2 : undefined);
      }
      case 'json_decode': {
        try {
          const parsed = JSON.parse(toStringVal(a0));
          return jsToPhpValue(parsed);
        } catch {
          return null;
        }
      }
      case 'http_build_query': {
        if (!(a0 instanceof PhpArray)) return '';
        const params = new URLSearchParams();
        for (const [k, v] of a0.entries.entries()) {
          params.append(String(k), toStringVal(v));
        }
        return params.toString();
      }
      case 'urlencode':
        return encodeURIComponent(toStringVal(a0));
      case 'urldecode':
        return decodeURIComponent(toStringVal(a0));
      case 'base64_encode':
        try {
          return btoa(unescape(encodeURIComponent(toStringVal(a0))));
        } catch {
          return '';
        }
      case 'base64_decode':
        try {
          return decodeURIComponent(escape(atob(toStringVal(a0))));
        } catch {
          return '';
        }

      // Math
      case 'abs': return Math.abs(toNumber(a0));
      case 'round': {
        const p = Math.pow(10, Math.trunc(toNumber(a1)));
        return Math.round(toNumber(a0) * p) / p;
      }
      case 'ceil': return Math.ceil(toNumber(a0));
      case 'floor': return Math.floor(toNumber(a0));
      case 'sqrt': return Math.sqrt(toNumber(a0));
      case 'pow': return Math.pow(toNumber(a0), toNumber(a1));
      case 'intdiv': return Math.trunc(toNumber(a0) / toNumber(a1));
      case 'min': {
        const vals = a0 instanceof PhpArray ? Array.from(a0.entries.values()) : args;
        return Math.min(...vals.map(toNumber));
      }
      case 'max': {
        const vals = a0 instanceof PhpArray ? Array.from(a0.entries.values()) : args;
        return Math.max(...vals.map(toNumber));
      }
      case 'rand':
      case 'mt_rand': {
        const min = a0 !== null ? Math.trunc(toNumber(a0)) : 0;
        const max = a1 !== null ? Math.trunc(toNumber(a1)) : 100;
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }

      // Types
      case 'is_array': return a0 instanceof PhpArray;
      case 'is_string': return typeof a0 === 'string';
      case 'is_int': return typeof a0 === 'number' && Number.isInteger(a0);
      case 'is_float': return typeof a0 === 'number' && !Number.isInteger(a0);
      case 'is_bool': return typeof a0 === 'boolean';
      case 'is_null': return a0 === null;
      case 'is_numeric': return typeof a0 === 'number' || (typeof a0 === 'string' && a0.trim() !== '' && !Number.isNaN(Number(a0)));
      case 'gettype': return phpTypeName(a0);
      case 'intval': return Math.trunc(toNumber(a0));
      case 'floatval': return toNumber(a0);
      case 'strval': return toStringVal(a0);

      case 'array_flip': {
        const res = new PhpArray();
        if (a0 instanceof PhpArray) {
          for (const [k, v] of a0.entries.entries()) {
            const nextKey = typeof v === 'number' ? v : toStringVal(v);
            res.set(nextKey, k);
          }
        }
        return res;
      }

      // Date / Time
      case 'time': return Math.floor(Date.now() / 1000);
      case 'microtime': {
        const asFloat = toBool(a0);
        const nowSec = performance.now() / 1000;
        if (asFloat) return nowSec;
        const sec = Math.floor(nowSec);
        const frac = (nowSec - sec).toFixed(8);
        return `${frac} ${sec}`;
      }
      case 'date': {
        const fmt = toStringVal(a0);
        const ts = a1 !== null ? toNumber(a1) * 1000 : Date.now();
        const d = new Date(ts);
        const pad2 = (n: number) => String(n).padStart(2, '0');
        return fmt
          .replace(/Y/g, String(d.getFullYear()))
          .replace(/m/g, pad2(d.getMonth() + 1))
          .replace(/d/g, pad2(d.getDate()))
          .replace(/H/g, pad2(d.getHours()))
          .replace(/i/g, pad2(d.getMinutes()))
          .replace(/s/g, pad2(d.getSeconds()));
      }

      default:
        throw new InterpreterError(
          'Fatal error',
          `未定義の関数 ${name}() が呼び出されました`,
          line
        );
    }
  }
}

export function executePhpCode(code: string): PhpExecutionResult {
  const start = performance.now();
  const evaluator = new Evaluator();

  try {
    const tokens = tokenize(code);
    const parser = new Parser(tokens);
    const ast = parser.parseProgram();
    evaluator.execProgram(ast);
  } catch (err) {
    if (err instanceof InterpreterError) {
      evaluator.errors.push({
        type: err.errType,
        message: err.message,
        line: err.line,
      });
    } else if (err instanceof PhpThrownException) {
      const msg =
        err.value instanceof PhpObject
          ? toStringVal(err.value.props.get('message') ?? 'Exception')
          : toStringVal(err.value);
      evaluator.errors.push({
        type: 'Fatal error',
        message: `Uncaught Exception: ${msg}`,
        line: err.line,
      });
    } else {
      evaluator.errors.push({
        type: 'Fatal error',
        message: err instanceof Error ? err.message : '不明な実行エラーが発生しました',
        line: 1,
      });
    }
  }

  const variables: PhpVariableSnapshot[] = [];
  for (const [name, val] of evaluator.globals.entries()) {
    variables.push({
      name: `$${name}`,
      type: phpTypeName(val),
      preview: previewPhpValue(val),
    });
  }

  return {
    output: evaluator.output,
    errors: evaluator.errors,
    variables,
    executionMs: Number((performance.now() - start).toFixed(2)),
  };
}
