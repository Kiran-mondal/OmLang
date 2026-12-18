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

class Checker {
  constructor() {
    this.scopes = [];
    this.arities = new Map();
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
        case 'MultiAssign':
          for (const target of node.targets) {
            if (target.type === 'Var') scope.add(target.name);
          }
          break;
        case 'FuncDecl':
          scope.add(node.name);
          this.arities.set(node.name, node.params.length);
          break;
        case 'For':
        case 'ForIn':
          scope.add(node.name);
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
    const top = new Set();
    this.scopes = [top];
    this.collect(ast.body, top);
    this.block(ast.body, false);
  }

  functionBody(node) {
    const inner = new Set(node.params);
    this.collect(node.body, inner);
    this.scopes.push(inner);
    try {
      this.block(node.body, true);
    } finally {
      this.scopes.pop();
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
        if (!this.isDefined(node.name) && !BUILTIN_NAMES.has(node.name)) {
          throw new OmlangError(`Undefined variable '${node.name}'`, node.token, 'Check');
        }
        break;
      case 'Call': {
        this.expression(node.callee);
        for (const arg of node.args) this.expression(arg);
        const callee = node.callee;
        if (callee.type === 'Var' && this.arities.has(callee.name)) {
          const expected = this.arities.get(callee.name);
          if (node.args.length !== expected) {
            throw new OmlangError(
              `${callee.name}() takes ${expected} argument${expected === 1 ? '' : 's'} but got ${node.args.length}`,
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
