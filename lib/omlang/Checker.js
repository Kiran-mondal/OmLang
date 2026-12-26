// lib/omlang/Checker.js
// Static checks, run after parsing and before execution: undefined names,
// wrong argument counts, and `return` outside a function.
//
// Scopes follow the language: a function gets its own scope, blocks do not.

import { OmlangError } from './Errors';
import { std } from './StandardLibrary';
import { moduleName } from './Modules';

const BUILTIN_NAMES = new Set(Object.keys(std).concat(['map', 'filter', 'reduce']));

export function check(program) {
  const checker = new Checker();
  checker.program(program);
}

/** How many single-character edits turn a into b. */
function distance(a, b) {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current.push(Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      ));
    }
    previous = current;
  }
  return previous[b.length];
}

/** The nearest known name, when it is close enough to be a typo. */
function suggestion(name, known) {
  let best = null;
  let bestScore = 99;
  for (const candidate of known) {
    if (candidate.startsWith('__')) continue;
    const score = distance(name, candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  const limit = name.length <= 3 ? 1 : 2;
  return bestScore <= limit ? best : null;
}

class Checker {
  constructor() {
    this.scopes = [];
    this.arities = [new Map()];
    this.loadsModule = false;
  }

  /** The nearest definition's parameter count, or null. */
  arityOf(name) {
    for (let i = this.arities.length - 1; i >= 0; i -= 1) {
      if (this.arities[i].has(name)) return this.arities[i].get(name);
    }
    return null;
  }

  isDefined(name) {
    return this.scopes.some((scope) => scope.has(name));
  }

  collect(statements, scope) {
    for (const node of statements) {
      switch (node.type) {
        case 'Assign':
          if (node.target.type === 'Var') scope.add(node.target.name);
          break;
        case 'Ask':
          scope.add(node.name);
          break;
        case 'MultiAssign':
          for (const target of node.targets) {
            if (target.type === 'Var') scope.add(target.name);
          }
          break;
        case 'FuncDecl':
          scope.add(node.name);
          // (most arguments it takes, fewest it takes)
          this.arities[this.arities.length - 1].set(node.name, [node.params.length, node.params.length - Object.keys(node.defaults || {}).length]);
          break;
        case 'For':
        case 'ForIn':
          scope.add(node.name);
          if (node.index !== undefined) scope.add(node.index);
          this.collect(node.body, scope);
          break;
        case 'MatrixDecl':
          scope.add(node.name);
          break;
        case 'Use':
          scope.add(moduleName(node.path));
          break;
        case 'FromImport':
          for (const name of node.names) scope.add(name);
          break;
        case 'If':
          for (const branch of node.branches) this.collect(branch.body, scope);
          if (node.elseBody) this.collect(node.elseBody, scope);
          break;
        case 'While':
          this.collect(node.body, scope);
          break;
        case 'Try':
          this.collect(node.body, scope);
          if (node.errorName) scope.add(node.errorName);
          this.collect(node.handler, scope);
          break;
        default:
          break;
      }
    }
  }

  program(ast) {
    this.loadsModule = ast.body.some((node) => node.type === 'Use');
    const top = new Set();
    this.scopes = [top];
    this.collect(ast.body, top);
    this.block(ast.body, false);
  }

  functionBody(node) {
    const inner = new Set(node.params);
    this.arities.push(new Map());
    try {
      this.collect(node.body, inner);
      this.scopes.push(inner);
      try {
        this.block(node.body, true);
      } finally {
        this.scopes.pop();
      }
    } finally {
      this.arities.pop();
    }
  }

  block(statements, inFunction) {
    for (const node of statements) this.statement(node, inFunction);
  }

  statement(node, inFunction) {
    switch (node.type) {
      case 'Show':
      case 'ExprStatement':
        this.expression(node.expr);
        break;
      case 'Assign':
        this.expression(node.value);
        if (node.target.type === 'Index') {
          this.expression(node.target.object);
          this.expression(node.target.index);
        } else if (node.target.type === 'Member') {
          this.expression(node.target.object);
        }
        break;
      case 'If':
        for (const branch of node.branches) {
          this.expression(branch.condition);
          this.block(branch.body, inFunction);
        }
        if (node.elseBody) this.block(node.elseBody, inFunction);
        break;
      case 'While':
        this.expression(node.condition);
        this.block(node.body, inFunction);
        break;
      case 'For':
        this.expression(node.from);
        this.expression(node.to);
        this.block(node.body, inFunction);
        break;
      case 'ForIn':
        this.expression(node.list);
        this.block(node.body, inFunction);
        break;
      case 'FuncDecl':
        this.functionBody(node);
        break;
      case 'Return':
        if (!inFunction) throw new OmlangError("'return' outside of a function", node.token, 'Check');
        if (node.value) this.expression(node.value);
        break;
      case 'Throw':
        this.expression(node.value);
        break;
      case 'Try':
        this.block(node.body, inFunction);
        this.block(node.handler, inFunction);
        break;
      case 'MatrixDecl':
        this.expression(node.value);
        break;
      case 'Use':
      case 'FromImport':
        break;
      default:
        break;
    }
  }

  expression(node) {
    switch (node.type) {
      case 'Var':
        if (!this.isDefined(node.name) && !BUILTIN_NAMES.has(node.name) && !this.loadsModule) {
          {
            const known = new Set();
            for (const scope of this.scopes) for (const name of scope) known.add(name);
            for (const table of this.arities) for (const name of table.keys()) known.add(name);
            const hint = suggestion(node.name, known);
            const message = hint
              ? `Undefined variable '${node.name}' — did you mean '${hint}'?`
              : `Undefined variable '${node.name}'`;
            throw new OmlangError(message, node.token, 'Check');
          }
        }
        break;
      case 'Call': {
        this.expression(node.callee);
        for (const arg of node.args) this.expression(arg);
        const callee = node.callee;
        const expected = callee.type === 'Var' ? this.arityOf(callee.name) : null;
        if (expected !== null && expected !== undefined) {
          const [most, fewest] = expected;
          if (node.args.length > most || node.args.length < fewest) {
            const takes = fewest === most
              ? `${most} argument${most === 1 ? '' : 's'}`
              : `${fewest} to ${most} arguments`;
            throw new OmlangError(
              `${callee.name}() takes ${takes} but got ${node.args.length}`,
              node.token,
              'Check',
            );
          }
        }
        break;
      }
      case 'Binary':
        this.expression(node.left);
        this.expression(node.right);
        break;
      case 'Unary':
        this.expression(node.operand);
        break;
      case 'Index':
        this.expression(node.object);
        this.expression(node.index);
        break;
      case 'Member':
        this.expression(node.object);
        break;
      case 'Template':
        for (const part of node.parts) {
          if (part.expr) this.expression(part.expr);
        }
        break;
      case 'List':
        for (const item of node.items) this.expression(item);
        break;
      case 'Matrix':
        for (const row of node.rows) for (const cell of row) this.expression(cell);
        break;
      case 'Dict':
        for (const pair of node.pairs) this.expression(pair.value);
        break;
      case 'FuncExpr':
        this.functionBody(node);
        break;
      default:
        break;
    }
  }
}
