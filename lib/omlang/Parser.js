// lib/omlang/Parser.js
// Recursive-descent parser. Produces an AST; keeps the syntax the OmLang docs promise.

import { OmlangError } from './Errors';
import { tokenize } from './Lexer';

export function parse(tokens) {
  return new Parser(tokens).parseProgram();
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    const index = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[index];
  }

  next() {
    const token = this.tokens[this.pos];
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return token;
  }

  is(type, value) {
    const token = this.peek();
    return token.type === type && (value === undefined || token.value === value);
  }

  isKeyword(word) {
    return this.is('KEYWORD', word);
  }

  isPunct(value) {
    return this.is('PUNCT', value);
  }

  isOp(value) {
    return this.is('OP', value);
  }

  eat(type, value) {
    if (this.is(type, value)) return this.next();
    return null;
  }

  expect(type, value, message) {
    if (this.is(type, value)) return this.next();
    throw new OmlangError(message, this.peek(), 'Syntax');
  }

  skipNewlines() {
    while (this.is('NEWLINE')) this.next();
  }

  parseProgram() {
    const body = [];
    this.skipNewlines();
    while (!this.is('EOF')) {
      const statement = this.parseStatement();
      if (statement) body.push(statement);
      this.skipNewlines();
    }
    return { type: 'Program', body };
  }

  parseStatement() {
    const token = this.peek();
    if (token.type === 'NEWLINE') {
      this.next();
      return null;
    }

    // OmLang has no classes. `class Counter { ... }` would otherwise be read
    // as a name followed by a map, and the error would land on the next line
    // ("Expected ':' after the key") instead of naming the cause.
    if (token.type === 'IDENT' && token.value === 'class') {
      const after = this.peek(1);
      if (after && (after.type === 'IDENT' || after.type === 'KEYWORD')) {
        throw new OmlangError(
          'OmLang has no classes — write a `record` for the fields and `craft` functions for the steps (no methods, no inheritance)',
          token, 'Syntax',
        );
      }
    }

    if (token.type === 'KEYWORD') {
      switch (token.value) {
        case 'say': return this.parseShow();
        case 'ask': return this.parseAsk();
        case 'when': return this.parseIf();
        case 'loop': return this.parseWhile();
        case 'each': return this.parseFor();
        case 'repeat': return this.parseFor();
        case 'craft': return this.parseFunc();
        case 'give': return this.parseReturn();
        case 'halt': return { type: 'Break', token: this.next() };
        case 'skip': return { type: 'Continue', token: this.next() };
        case 'fling': return this.parseThrow();
        case 'guard': return this.parseTry();
        case 'grid': return this.parseMatrix();
        case 'trace': return this.parseTrace();
        case 'bring': return this.parseUse();
        case 'take': return this.parseFromImport();
        default: break;
      }
    }

    return this.parseAssignmentOrExpression();
  }

  parseAsk() {
    const token = this.next();
    let prompt = null;
    if (this.peek().type === 'STRING') {
      prompt = this.next().value;
      this.eat('PUNCT', ',');
    }
    const nameToken = this.expect('IDENT', undefined, "Expected a name after 'ask'");
    return { type: 'Ask', name: nameToken.value, prompt, token };
  }

  parseTrace() {
    // `trace x` prints the value with the line it came from
    const token = this.next();
    const expr = this.parseExpression();
    return { type: 'Trace', expr, token };
  }

  parseShow() {
    const token = this.next();
    const expr = this.parseExpression();
    return { type: 'Show', expr, token };
  }

  parseBlock() {
    this.expect('PUNCT', '{', "Expected '{' to open a block");
    const body = [];
    this.skipNewlines();
    while (!this.isPunct('}') && !this.is('EOF')) {
      const statement = this.parseStatement();
      if (statement) body.push(statement);
      this.skipNewlines();
    }
    this.expect('PUNCT', '}', "Expected '}' to close the block");
    return body;
  }

  parseIf() {
    const token = this.next();
    const branches = [];

    const firstCondition = this.parseExpression();
    branches.push({ condition: firstCondition, body: this.parseBlock() });

    // `maybe` is the documented word; `else <condition>` and `else if` are
    for (;;) {
      this.skipNewlines();
      if (this.isKeyword('elsewhen')) {
        this.next();
      } else {
        break;
      }
      const condition = this.parseExpression();
      branches.push({ condition, body: this.parseBlock() });
    }

    this.skipNewlines();
    let elseBody = null;
    if (this.isKeyword('otherwise')) {
      this.next();
      elseBody = this.parseBlock();
    }

    return { type: 'If', branches, elseBody, token };
  }

  nextIsBrace() {
    const next = this.peek(1);
    return next.type === 'PUNCT' && next.value === '{';
  }

  parseWhile() {
    const token = this.next();
    const condition = this.parseExpression();
    const body = this.parseBlock();
    return { type: 'While', condition, body, token };
  }

  parseFor() {
    const token = this.next();
    let nameToken = this.expect('IDENT', undefined, "Expected a variable name after 'each'");

    // `each i, item among list` gives the index with the item
    let indexName;
    if (this.isPunct(',')) {
      this.next();
      indexName = nameToken.value;
      nameToken = this.expect('IDENT', undefined, "Expected a variable name after ','");
    }

    // for item in list { ... }
    if (this.isKeyword('among')) {
      this.next();
      const list = this.parseExpression();
      const body = this.parseBlock();
      const node = { type: 'ForIn', name: nameToken.value, list, body, token };
      if (indexName !== undefined) node.index = indexName;
      return node;
    }
    if (indexName !== undefined) {
      throw new OmlangError("each i, x needs 'among' and a list", token, 'Syntax');
    }

    this.expect('OP', '=', "Expected '=' or 'among' after the loop variable");
    const from = this.parseExpression();
    this.expect('KEYWORD', 'till', "Expected 'till' in the counting loop");
    const to = this.parseExpression();
    const body = this.parseBlock();
    return { type: 'For', name: nameToken.value, from, to, body, token };
  }

  parseTemplate() {
    // An interpolated string: weave "hello {name}, {age + 1} years".
    // {{ and }} write a literal brace.
    const token = this.next(); // weave
    const piece = this.peek();
    if (piece.type !== 'STRING') {
      throw new OmlangError('weave needs a string after it', piece, 'Syntax');
    }
    this.next();

    const text = piece.value;
    const parts = [];
    let literal = '';
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '{' && text.slice(i, i + 2) === '{{') { literal += '{'; i += 2; continue; }
      if (ch === '}' && text.slice(i, i + 2) === '}}') { literal += '}'; i += 2; continue; }
      if (ch === '{') {
        let depth = 1;
        let j = i + 1;
        while (j < text.length && depth > 0) {
          if (text[j] === '{') depth += 1;
          else if (text[j] === '}') depth -= 1;
          j += 1;
        }
        if (depth !== 0) {
          throw new OmlangError('A { in the weave string is never closed', piece, 'Syntax');
        }
        const source = text.slice(i + 1, j - 1).trim();
        if (!source) {
          throw new OmlangError('A {} in the weave string has no expression', piece, 'Syntax');
        }
        const inner = new Parser(tokenize(source));
        inner.skipNewlines();
        const expr = inner.parseExpression();
        inner.skipNewlines();
        if (inner.peek().type !== 'EOF') {
          throw new OmlangError('Something is left over in the weave expression', piece, 'Syntax');
        }
        if (literal) { parts.push({ text: literal }); literal = ''; }
        parts.push({ expr });
        i = j;
        continue;
      }
      literal += ch;
      i += 1;
    }
    if (literal) parts.push({ text: literal });
    return { type: 'Template', parts, token };
  }

  parseLambda() {
    // An unnamed function used as a value: `craft (n) { give n * 2 }`, or the
    // short form `craft n { give n * 2 }` — the same paren-free parameters a
    // named function takes.
    const token = this.next(); // craft
    let params;
    let defaults = {};
    if (this.isPunct('(')) {
      ({ params, defaults } = this.parenthesisedParams());
    } else if (this.isPunct('{')) {
      params = [];
    } else {
      ({ params, defaults } = this.bareParams());
    }
    const body = this.parseBlock();
    return { type: 'FuncExpr', params, defaults, body, token };
  }

  parseFunc() {
    const token = this.next();
    const nameToken = this.expect('IDENT', undefined, "Expected a function name after 'craft'");
    // `func add a, b { ... }` is the paren-free form; `func add(a, b)` still works.
    const { params, defaults } = this.isPunct('(') ? this.parenthesisedParams() : this.bareParams();
    const body = this.parseBlock();
    return { type: 'FuncDecl', name: nameToken.value, params, defaults, body, token };
  }

  /** A parameter name, and its default value when it has one: `n = 0`. */
  oneParam() {
    const param = this.expect('IDENT', undefined, 'Expected a parameter name');
    if (this.eat('OP', '=')) return { name: param.value, default: this.parseExpression() };
    return { name: param.value, default: null };
  }

  parenthesisedParams() {
    this.expect('PUNCT', '(', "Expected '(' after the function name");
    const params = [];
    const defaults = {};
    if (!this.isPunct(')')) {
      do {
        const { name, default: value } = this.oneParam();
        if (value !== null) defaults[params.length] = value;
        params.push(name);
      } while (this.eat('PUNCT', ','));
    }
    this.expect('PUNCT', ')', "Expected ')' after the parameters");
    return { params, defaults };
  }

  bareParams() {
    const params = [];
    const defaults = {};
    if (this.isPunct('{')) return { params, defaults };
    do {
      const { name, default: value } = this.oneParam();
      if (value !== null) defaults[params.length] = value;
      params.push(name);
    } while (this.eat('PUNCT', ','));
    if (!this.isPunct('{')) {
      throw new OmlangError(
        "Expected ',' between parameter names, or '{' to open the body",
        this.peek(),
        'Syntax',
      );
    }
    return { params, defaults };
  }

  /** Can the next token begin a bare argument list? */
  startsArgument() {
    const token = this.peek();
    if (token.type === 'NUMBER' || token.type === 'STRING' || token.type === 'IDENT') return true;
    if (token.type === 'KEYWORD' && ['yes', 'no', 'nothing', 'record'].includes(token.value)) return true;
    return false;
  }

  bareArguments() {
    const args = [this.parseExpression()];
    while (this.eat('PUNCT', ',')) args.push(this.parseExpression());
    return args;
  }

  parseReturn() {
    const token = this.next();
    if (this.is('NEWLINE') || this.isPunct('}') || this.is('EOF')) {
      return { type: 'Return', value: null, token };
    }
    const value = this.parseExpression();
    return { type: 'Return', value, token };
  }

  parseThrow() {
    const token = this.next();
    const value = this.parseExpression();
    return { type: 'Throw', value, token };
  }

  parseTry() {
    const token = this.next();
    const body = this.parseBlock();
    this.skipNewlines();
    if (this.isKeyword('oops')) this.next();
    else this.expect('KEYWORD', 'except', "Expected 'except' or 'oops' after the try block");
    let errorName = null;
    if (this.is('IDENT')) errorName = this.next().value;
    const handler = this.parseBlock();
    return { type: 'Try', body, errorName, handler, token };
  }

  parseUse() {
    const token = this.next();
    const pathToken = this.expect('STRING', undefined, "Expected a module name in quotes after 'bring'");
    return { type: 'Use', path: pathToken.value, token };
  }

  parseFromImport() {
    const token = this.next();
    const pathToken = this.expect('STRING', undefined, "Expected a module name in quotes after 'take'");
    this.expect('KEYWORD', 'pick', "Expected 'pick' after the module name");
    const names = [this.expect('IDENT', undefined, 'Expected a name to import').value];
    while (this.eat('PUNCT', ',')) {
      names.push(this.expect('IDENT', undefined, 'Expected a name to import').value);
    }
    return { type: 'FromImport', path: pathToken.value, names, token };
  }

  parseMatrix() {
    const token = this.next();
    const nameToken = this.expect('IDENT', undefined, "Expected a name after 'grid'");
    this.expect('OP', '=', "Expected '=' after the matrix name");
    const value = this.parseExpression();
    return { type: 'MatrixDecl', name: nameToken.value, value, token };
  }

  parseAssignmentOrExpression() {
    const start = this.peek();
    const expr = this.parseExpression();

    // a, b = b, a
    if (this.isPunct(',') && expr.type === 'Var') {
      const targets = [expr];
      while (this.eat('PUNCT', ',')) targets.push(this.parseExpression());
      const eq = this.expect('OP', '=', "Expected '=' after the names");
      const values = [this.parseExpression()];
      while (this.eat('PUNCT', ',')) values.push(this.parseExpression());
      return { type: 'MultiAssign', targets, values, token: eq };
    }

    if (this.isOp('=')) {
      const eq = this.next();
      if (expr.type !== 'Var' && expr.type !== 'Index' && expr.type !== 'Member') {
        throw new OmlangError('Invalid assignment target', eq, 'Syntax');
      }
      const value = this.parseExpression();
      return { type: 'Assign', target: expr, value, token: eq };
    }

    return { type: 'ExprStatement', expr, token: start };
  }

  // ---- expressions, lowest precedence first ----

  parseExpression() {
    return this.parseOr();
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.isOp('||') || this.isKeyword('either')) {
      const token = this.next();
      const right = this.parseAnd();
      left = { type: 'Binary', op: token.value === 'either' ? '||' : token.value, left, right, token };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseEquality();
    while (this.isOp('&&') || this.isKeyword('both')) {
      const token = this.next();
      const right = this.parseEquality();
      left = { type: 'Binary', op: token.value === 'both' ? '&&' : token.value, left, right, token };
    }
    return left;
  }

  parseEquality() {
    let left = this.parseComparison();
    while (this.isOp('==') || this.isOp('!=')) {
      const token = this.next();
      const right = this.parseComparison();
      left = { type: 'Binary', op: token.value, left, right, token };
    }
    return left;
  }

  parseComparison() {
    let left = this.parseAdditive();
    while (this.isOp('<') || this.isOp('>') || this.isOp('<=') || this.isOp('>=')) {
      const token = this.next();
      const right = this.parseAdditive();
      left = { type: 'Binary', op: token.value, left, right, token };
    }
    return left;
  }

  parseAdditive() {
    let left = this.parseMultiplicative();
    while (this.isOp('+') || this.isOp('-')) {
      const token = this.next();
      const right = this.parseMultiplicative();
      left = { type: 'Binary', op: token.value, left, right, token };
    }
    return left;
  }

  parseMultiplicative() {
    let left = this.parseUnary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const token = this.next();
      const right = this.parseUnary();
      left = { type: 'Binary', op: token.value, left, right, token };
    }
    return left;
  }

  parseUnary() {
    if (this.isOp('!') || this.isOp('-') || this.isKeyword('invert')) {
      const token = this.next();
      const operand = this.parseUnary();
      const op = token.value === 'invert' ? '!' : token.value;
      return { type: 'Unary', op, operand, token };
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let expr = this.parsePrimary();

    if (expr.type === 'Var' && this.startsArgument()) {
      expr = { type: 'Call', callee: expr, args: this.bareArguments(), token: expr.token };
    }

    for (;;) {
      if (this.isPunct('(')) {
        const token = this.next();
        const args = [];
        if (!this.isPunct(')')) {
          do {
            args.push(this.parseExpression());
          } while (this.eat('PUNCT', ','));
        }
        this.expect('PUNCT', ')', "Expected ')' after the arguments");
        expr = { type: 'Call', callee: expr, args, token };
        continue;
      }

      if (this.isPunct('[')) {
        const token = this.next();
        // a slice: l[1:3], l[:2], l[1:]
        let start = null;
        if (!this.isPunct(':')) start = this.parseExpression();
        if (this.eat('PUNCT', ':')) {
          let end = null;
          if (!this.isPunct(']')) end = this.parseExpression();
          this.expect('PUNCT', ']', "Expected ']' after the slice");
          expr = { type: 'Slice', object: expr, start, end, token };
          continue;
        }
        this.expect('PUNCT', ']', "Expected ']' after the index");
        expr = { type: 'Index', object: expr, index: start, token };
        continue;
      }

      if (this.isPunct('.')) {
        this.next();
        const nameToken = this.peek();
        if (nameToken.type !== 'IDENT' && nameToken.type !== 'KEYWORD') {
          throw new OmlangError("Expected a property name after '.'", nameToken, 'Syntax');
        }
        this.next();
        expr = { type: 'Member', object: expr, name: String(nameToken.value), token: nameToken };
        continue;
      }

      break;
    }

    return expr;
  }

  parsePrimary() {
    const token = this.peek();

    // An inline conditional: `biggest = when a > b { a } otherwise { b }`.
    // A statement `when` opens a block; this one answers a value.
    if (token.type === 'KEYWORD' && token.value === 'when') {
      this.next();
      const condition = this.parseExpression();
      this.expect('PUNCT', '{', 'expected { after the condition');
      this.skipNewlines();
      const thenValue = this.parseExpression();
      this.skipNewlines();
      this.expect('PUNCT', '}', 'expected } to close the branch');
      this.skipNewlines();
      const after = this.peek();
      if (!(after.type === 'KEYWORD' && (after.value === 'otherwise' || after.value === 'else'))) {
        throw new OmlangError('an inline when needs otherwise { }', after, 'Syntax');
      }
      this.next();
      this.expect('PUNCT', '{', 'expected { after otherwise');
      this.skipNewlines();
      const elseValue = this.parseExpression();
      this.skipNewlines();
      this.expect('PUNCT', '}', 'expected } to close otherwise');
      return { type: 'IfExpr', condition, then: thenValue, else: elseValue, token };
    }

    if (token.type === 'NUMBER') {
      this.next();
      return { type: 'Number', value: token.value, token };
    }

    if (token.type === 'STRING') {
      this.next();
      return { type: 'String', value: token.value, token };
    }

    if (token.type === 'IDENT') {
      this.next();
      return { type: 'Var', name: token.value, token };
    }

    if (token.type === 'KEYWORD') {
      if (['yes', 'no'].includes(token.value)) {
        this.next();
        return { type: 'Boolean', value: token.value === 'yes', token };
      }
      if (token.value === 'nothing') {
        this.next();
        return { type: 'Null', token };
      }
      if (token.value === 'record') {
        return this.parseDict();
      }
      if (token.value === 'craft') {
        return this.parseLambda();
      }
      if (token.value === 'weave') {
        return this.parseTemplate();
      }
    }

    if (this.isPunct('(')) {
      this.next();
      const inner = this.parseExpression();
      this.expect('PUNCT', ')', "Expected ')' after the expression");
      return inner;
    }

    if (this.isPunct('[')) {
      return this.parseList();
    }

    if (this.isPunct('{')) {
      return this.parseMap();
    }

    if (token.type === 'KEYWORD') {
      throw new OmlangError(
        `'${token.value}' is a reserved word and cannot be used as a name here`,
        token,
        'Syntax',
      );
    }
    const shown = token.type === 'NEWLINE' ? 'end of line' : token.value === '' ? 'end of file' : token.value;
    throw new OmlangError(`Unexpected token '${shown}'`, token, 'Syntax');
  }

  parseList() {
    const token = this.expect('PUNCT', '[');
    const rows = [[]];

    while (!this.isPunct(']') && !this.is('EOF')) {
      if (this.isPunct('|')) {
        this.next();
        rows.push([]);
        continue;
      }

      rows[rows.length - 1].push(this.parseExpression());

      if (this.eat('PUNCT', ',')) continue;
      if (this.isPunct('|') || this.isPunct(']')) continue;
      throw new OmlangError("Expected ',' or ']' in the list", this.peek(), 'Syntax');
    }

    this.expect('PUNCT', ']', "Expected ']' to close the list");

    if (rows.length > 1) {
      const emptyRow = rows.findIndex((row) => row.length === 0);
      if (emptyRow !== -1) {
        throw new OmlangError('Empty matrix row', token, 'Syntax');
      }
      return { type: 'Matrix', rows, token };
    }

    return { type: 'List', items: rows[0], token };
  }

  parseMap() {
    const token = this.peek();
    this.expect('PUNCT', '{', "Expected '{' to open a map");
    const pairs = [];
    this.skipNewlines();

    if (!this.isPunct('}')) {
      for (;;) {
        this.skipNewlines();
        const keyToken = this.peek();
        if (!['IDENT', 'STRING', 'KEYWORD', 'NUMBER'].includes(keyToken.type)) {
          throw new OmlangError('Expected a key in the map literal', keyToken, 'Syntax');
        }
        this.next();
        this.expect('PUNCT', ':', "Expected ':' after the key");
        const value = this.parseExpression();
        pairs.push({ key: String(keyToken.value), value });
        this.skipNewlines();
        if (this.eat('PUNCT', ',')) {
          this.skipNewlines();
          if (this.isPunct('}')) break;
          continue;
        }
        break;
      }
    }

    this.skipNewlines();
    this.expect('PUNCT', '}', "Expected '}' to close the map literal");
    return { type: 'Dict', pairs, token };
  }

  parseDict() {
    const token = this.next(); // 'data'
    if (!this.isPunct('{')) {
      throw new OmlangError(
        `'${token.value}' is a reserved word and cannot be used as a variable name`,
        token,
        'Syntax',
      );
    }
    this.expect('PUNCT', '{', "Expected '{' after 'record'");
    const pairs = [];
    this.skipNewlines();

    if (!this.isPunct('}')) {
      for (;;) {
        this.skipNewlines();
        const keyToken = this.peek();
        if (keyToken.type !== 'IDENT' && keyToken.type !== 'STRING' && keyToken.type !== 'KEYWORD') {
          throw new OmlangError('Expected a key name in the data literal', keyToken, 'Syntax');
        }
        this.next();
        this.expect('PUNCT', ':', "Expected ':' after the key");
        const value = this.parseExpression();
        pairs.push({ key: String(keyToken.value), value });
        this.skipNewlines();
        if (this.eat('PUNCT', ',')) {
          // a trailing comma before the brace is allowed
          this.skipNewlines();
          if (this.isPunct('}')) break;
          continue;
        }
        break;
      }
    }

    this.skipNewlines();
    this.expect('PUNCT', '}', "Expected '}' to close the data literal");
    return { type: 'Dict', pairs, token };
  }
}
