// lib/omlang/Interpreter.js
// Tree-walking interpreter. Runs an AST produced by Parser.js.

import { OmlangError } from './Errors';
import { std } from './StandardLibrary';
import { isMatrix, makeMatrix, shape, sameShape, BUILTIN, OmSet } from './Values';
import { resolveModule, moduleName } from './Modules';

const MAX_STEPS = 1000000;
// the same number the Python VM uses: 200 was too few for ordinary recursion.
// 500 is as far as this engine's own stack can go — it overflows near 600.
const MAX_CALL_DEPTH = 500;
const MAX_OUTPUT_LINES = 5000;

class ReturnSignal extends Error {
  constructor(value) {
    super('return');
    this.value = value;
  }
}

// `give f(...)` that calls the same function: the frame is kept and the body
// runs again, so a recursion that is really a loop does not hit the call limit.
class TailCallSignal extends Error {
  constructor(args) {
    super('tailcall');
    this.args = args;
  }
}

class Environment {
  constructor(parent = null) {
    this.values = new Map();
    this.parent = parent;
  }

  has(name) {
    if (this.values.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }

  get(name) {
    if (this.values.has(name)) return this.values.get(name);
    if (this.parent) return this.parent.get(name);
    return undefined;
  }

  define(name, value) {
    this.values.set(name, value);
  }

  assign(name, value) {
    if (this.values.has(name)) {
      this.values.set(name, value);
      return true;
    }
    if (this.parent) return this.parent.assign(name, value);
    return false;
  }
}

class FunctionValue {
  constructor(name, params, body, closure, defaults = {}) {
    this.name = name;
    this.params = params;
    this.body = body;
    this.closure = closure;
    this.defaults = defaults || {};
  }
}


const typeName = (value) => {
  if (value === null || value === undefined) return 'nothing';
  if (Array.isArray(value)) return isMatrix(value) ? 'matrix' : 'list';
  if (value instanceof OmSet) return 'set';
  if (typeof value === 'object') return value[BUILTIN] ? 'builtin function' : 'data';
  if (value instanceof FunctionValue) return 'function';
  if (typeof value === 'bigint') return 'number';
  return typeof value;
};

const isNumeric = (value) => typeof value === 'number' || typeof value === 'bigint';
// an index, a slice bound or a loop end: a BigInt is turned into a Number
const asCount = (value) => (typeof value === 'bigint' ? Number(value) : value);
const isWholeNumber = (value) => typeof value === 'bigint' || (typeof value === 'number' && Number.isInteger(value));

// + - * % on numbers and BigInts. A whole number is exact at any size: when a
// Number result leaves the safe range (2^53), the same sum is done again with
// BigInt. Division is always a float, as in Python: 7 / 2 -> 3.5.
const numericOp = (op, left, right) => {
  if (op === '/') return Number(left) / Number(right);
  const whole = isWholeNumber(left) && isWholeNumber(right);
  if (whole && (typeof left === 'bigint' || typeof right === 'bigint')) {
    const a = typeof left === 'bigint' ? left : BigInt(left);
    const b = typeof right === 'bigint' ? right : BigInt(right);
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    return a % b;
  }
  const a = Number(left);
  const b = Number(right);
  let result;
  if (op === '+') result = a + b;
  else if (op === '-') result = a - b;
  else if (op === '*') result = a * b;
  else result = a % b;
  if (whole && !Number.isSafeInteger(result)) {
    const A = BigInt(left);
    const B = BigInt(right);
    if (op === '+') return A + B;
    if (op === '-') return A - B;
    if (op === '*') return A * B;
    return A % B;
  }
  return result;
};

const isTruthy = (value) => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0 && !Number.isNaN(value);
  if (typeof value === 'bigint') return value !== 0n;
  if (typeof value === 'string') return value.length > 0;
  return true;
};

const formatMatrix = (rows) => {
  const cells = rows.map((row) => (Array.isArray(row) ? row : [row]).map((cell) => formatValue(cell, 1)));
  const widths = [];
  for (const row of cells) {
    row.forEach((cell, index) => {
      widths[index] = Math.max(widths[index] || 0, cell.length);
    });
  }
  return cells
    .map((row) => row.map((cell, index) => cell.padEnd(widths[index])).join('  ').trimEnd())
    .join('\n');
};

const isPlainKey = (key) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(key);

export function formatValue(value, depth = 0) {
  if (value === null || value === undefined) return 'nothing';
  if (typeof value === 'string') return depth === 0 ? value : JSON.stringify(value);
  if (typeof value === 'number') return String(value);
  if (typeof value === 'bigint') return String(value);
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'function') return '[native function]';
  if (value instanceof FunctionValue) return `func ${value.name}(${value.params.join(', ')})`;
  if (value[BUILTIN]) return `builtin ${value.name}`;

  if (Array.isArray(value)) {
    if (isMatrix(value) && depth === 0) return formatMatrix(value);
    return `[${value.map((item) => formatValue(item, depth + 1)).join(', ')}]`;
  }

  if (value instanceof OmSet) {
    if (!value.items.length) return '{}';
    return `{ ${value.items.map((item) => formatValue(item, depth + 1)).join(', ')} }`;
  }

  if (typeof value === 'object') {
    const entries = Object.keys(value).map((key) => {
      const renderedKey = isPlainKey(key) ? key : JSON.stringify(key);
      return `${renderedKey}: ${formatValue(value[key], depth + 1)}`;
    });
    return entries.length ? `{ ${entries.join(', ')} }` : '{}';
  }

  return String(value);
}

export function interpret(program, options = {}) {
  const output = [];
  const interpreter = new Interpreter(output, options);
  interpreter.run(program);
  if (options.capture) return Object.fromEntries(interpreter.globals.values);
  return output.join('\n');
}

class Interpreter {
  constructor(output, options = {}) {
    this.output = output;
    this.steps = 0;
    this.depth = 0;
    this.globals = new Environment(null);
    this.options = options;
    // Lines the terminal has already handed over, and how many were used.
    this.stdin = Array.isArray(options.stdin) ? options.stdin : [];
    this.stdinAt = 0;
    this.fnStack = [];
    // the limits start at the defaults; limit("steps", n) changes one
    this.maxSteps = MAX_STEPS;
    this.maxDepth = MAX_CALL_DEPTH;
    this.maxOutput = MAX_OUTPUT_LINES;
    // a module brought inside a block belongs to that block: this stack
    // records what each open block brought, so the name is dropped at the end
    this.moduleScopes = [];
  }

  loadModule(path) {
    const name = moduleName(path);
    const namespace = this.options.loadModule
      ? this.options.loadModule(path)
      : (this.options.resolveModule ? this.options.resolveModule(path) : null) || resolveModule(path);
    if (!namespace) throw new OmlangError(`Unknown module '${name}'`, null, 'Runtime');
    return namespace;
  }

  run(program) {
    try {
      this.execBlock(program.body, this.globals);
    } catch (error) {
      if (error instanceof ReturnSignal) return;
      throw error;
    }
  }

  tick(token) {
    this.steps += 1;
    if (this.steps > this.maxSteps) {
      throw new OmlangError('Maximum execution limit exceeded (possible infinite loop).', token, 'Limit');
    }
  }

  execBlock(body, env) {
    this.moduleScopes.push(new Set());
    try {
      for (const statement of body) {
        this.tick(statement.token);
        this.execStatement(statement, env);
      }
    } finally {
      const brought = this.moduleScopes.pop();
      const outer = new Set();
      for (const scope of this.moduleScopes) for (const name of scope) outer.add(name);
      for (const name of brought) {
        if (!outer.has(name)) env.values.delete(name);
      }
    }
  }

  execStatement(node, env) {
    switch (node.type) {
      case 'Ask': {
        // Input comes from the terminal, like every other language: the host
        // hands over the lines already typed. When there are none left, this
        // stops and tells the host which prompt is waiting, so the terminal
        // can ask and the program can be resumed with the answer.
        // node.prompt is already the text typed after ask, not an expression.
        const promptText = node.prompt ? String(node.prompt) : '';
        const lines = this.stdin || [];
        if (this.stdinAt >= lines.length) {
          const needed = new OmlangError(
            promptText || 'input',
            node.token,
            'Input',
          );
          needed.needsInput = true;
          needed.prompt = promptText;
          needed.consumed = this.stdinAt;
          throw needed;
        }
        env.define(node.name, lines[this.stdinAt]);
        this.stdinAt += 1;
        return;
      }

      case 'Show': {
        const value = this.evalExpr(node.expr, env);
        if (this.output.length >= this.maxOutput) {
          throw new OmlangError(`Output limit of ${this.maxOutput} lines reached.`, node.token, 'Limit');
        }
        this.output.push(formatValue(value, 0));
        return;
      }

      case 'Trace': {
        // the value and the line it came from: `trace x` -> [trace] line 4: 42
        const value = this.evalExpr(node.expr, env);
        if (this.output.length >= this.maxOutput) {
          throw new OmlangError(`Output limit of ${this.maxOutput} lines reached.`, node.token, 'Limit');
        }
        this.output.push(`[trace] line ${node.token ? node.token.line : 0}: ${formatValue(value, 0)}`);
        return;
      }

      case 'Assign': {
        const value = this.evalExpr(node.value, env);
        this.assignTo(node.target, value, env);
        return;
      }

      case 'MultiAssign': {
        const values = node.values.map((value) => this.evalExpr(value, env));
        while (values.length < node.targets.length) values.push(null);
        for (let i = node.targets.length - 1; i >= 0; i -= 1) {
          this.assignTo(node.targets[i], values[i], env);
        }
        return;
      }

      case 'ExprStatement': {
        this.evalExpr(node.expr, env);
        return;
      }

      case 'If': {
        for (const branch of node.branches) {
          if (isTruthy(this.evalExpr(branch.condition, env))) {
            this.execBlock(branch.body, env);
            return;
          }
        }
        if (node.elseBody) this.execBlock(node.elseBody, env);
        return;
      }

      case 'Break': {
        if (!this.loopDepth) {
          throw new OmlangError("'break' is only allowed inside a loop", node.token, 'Syntax');
        }
        throw { __loop: 'break' };
      }

      case 'Continue': {
        if (!this.loopDepth) {
          throw new OmlangError("'continue' is only allowed inside a loop", node.token, 'Syntax');
        }
        throw { __loop: 'continue' };
      }

      case 'While': {
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          while (isTruthy(this.evalExpr(node.condition, env))) {
            this.tick(node.token);
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === 'break') break;
              if (!(signal && signal.__loop === 'continue')) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }

      case 'For': {
        const from = asCount(this.evalExpr(node.from, env));
        const to = asCount(this.evalExpr(node.to, env));
        if (typeof from !== 'number' || typeof to !== 'number') {
          throw new OmlangError('The for loop needs a start and an end number', node.token, 'Runtime');
        }
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          for (let i = from; i <= to; i += 1) {
            this.tick(node.token);
            if (!env.assign(node.name, i)) env.define(node.name, i);
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === 'break') break;
              if (!(signal && signal.__loop === 'continue')) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }

      case 'FuncDecl': {
        env.define(node.name, new FunctionValue(node.name, node.params, node.body, env, node.defaults));
        return;
      }

      case 'Return': {
        if (node.value && node.value.type === 'Call') {
          const called = node.value.callee;
          const current = this.fnStack[this.fnStack.length - 1];
          if (current && called.type === 'Var' && called.name === current.name
              && node.value.args.length === current.params.length
              && !current.params.includes(called.name)) {
            const args = node.value.args.map((arg) => this.evalExpr(arg, env));
            throw new TailCallSignal(args);
          }
        }
        throw new ReturnSignal(node.value ? this.evalExpr(node.value, env) : null);
      }

      case 'Throw': {
        const value = this.evalExpr(node.value, env);
        throw new OmlangError(formatValue(value, 0), node.token, 'Runtime');
      }

      case 'Try': {
        try {
          this.execBlock(node.body, env);
        } catch (error) {
          if (error instanceof ReturnSignal) throw error;
          if (!(error instanceof OmlangError)) throw error;
          // a caught limit error gets a fresh step budget: otherwise the next
          // step raises again at once and the guard could never recover
          if (error.kind === 'Limit') this.steps = 0;
          if (node.errorName) env.define(node.errorName, error.raw ?? error.message);
          this.execBlock(node.handler, env);
        }
        return;
      }

      case 'ForIn': {
        let source = this.evalExpr(node.list, env);
        if (source instanceof OmSet) {
          source = source.items;             // a set walks its values
        } else if (source && typeof source === 'object' && !Array.isArray(source)) {
          source = Object.keys(source);      // a map walks its keys
        }
        if (!Array.isArray(source) && typeof source !== 'string') {
          throw new OmlangError(
            `Cannot loop over ${typeName(source)}; each needs a list, a string or a map`,
            node.token,
            'Runtime',
          );
        }
        this.loopDepth = (this.loopDepth || 0) + 1;
        try {
          let position = 0;
          for (const item of source) {
            this.tick(node.token);
            if (!env.assign(node.name, item)) env.define(node.name, item);
            if (node.index !== undefined) {
              if (!env.assign(node.index, position)) env.define(node.index, position);
            }
            position += 1;
            try {
              this.execBlock(node.body, env);
            } catch (signal) {
              if (signal && signal.__loop === 'break') break;
              if (!(signal && signal.__loop === 'continue')) throw signal;
            }
          }
        } finally {
          this.loopDepth -= 1;
        }
        return;
      }

      case 'Use': {
        env.define(moduleName(node.path), this.loadModule(node.path));
        if (this.moduleScopes.length) this.moduleScopes[this.moduleScopes.length - 1].add(moduleName(node.path));
        return;
      }

      case 'FromImport': {
        const namespace = this.loadModule(node.path);
        for (const name of node.names) {
          if (!(name in namespace)) {
            throw new OmlangError(
              `Module '${moduleName(node.path)}' has no name '${name}'`,
              node.token,
              'Runtime',
            );
          }
          env.define(name, namespace[name]);
        }
        return;
      }

      case 'MatrixDecl': {
        const value = this.toMatrix(this.evalExpr(node.value, env), node.token);
        env.define(node.name, value);
        return;
      }

      default:
        throw new OmlangError(`Unknown statement '${node.type}'`, node.token, 'Runtime');
    }
  }

  assignTo(target, value, env) {
    if (target.type === 'Var') {
      if (!env.assign(target.name, value)) env.define(target.name, value);
      return;
    }

    if (target.type === 'Index') {
      const container = this.evalExpr(target.object, env);
      const index = asCount(this.evalExpr(target.index, env));

      // A string in a named variable can be rebuilt and stored back, which is
      // what makes s[0] = "O" work.
      if (typeof container === 'string' && target.object.type === 'Var') {
        if (typeof index !== 'number' || !Number.isInteger(index)) {
          throw new OmlangError('String index must be a whole number', target.token, 'Runtime');
        }
        if (index < 0 || index >= container.length) {
          throw new OmlangError(`Index ${index} is out of range for a string of length ${container.length}`, target.token, 'Runtime');
        }
        const updated = container.slice(0, index) + String(value) + container.slice(index + 1);
        const name = target.object.name;
        if (!env.assign(name, updated)) env.define(name, updated);
        return;
      }

      if (Array.isArray(container)) {
        if (typeof index !== 'number' || !Number.isInteger(index)) {
          throw new OmlangError('List index must be a whole number', target.token, 'Runtime');
        }
        if (index < 0 || index > container.length) {
          throw new OmlangError(`Index ${index} is out of range for a list of length ${container.length}`, target.token, 'Runtime');
        }
        container[index] = value;
        return;
      }
      if (container && typeof container === 'object') {
        container[String(index)] = value;
        return;
      }
      throw new OmlangError(`Cannot set an index on ${typeName(container)}`, target.token, 'Runtime');
    }

    if (target.type === 'Member') {
      const container = this.evalExpr(target.object, env);
      if (container && typeof container === 'object') {
        container[target.name] = value;
        return;
      }
      throw new OmlangError(`Cannot set '${target.name}' on ${typeName(container)}`, target.token, 'Runtime');
    }

    throw new OmlangError('Invalid assignment target', target.token, 'Runtime');
  }

  evalExpr(node, env) {
    switch (node.type) {
      case 'Number':
      case 'String':
      case 'Boolean':
        return node.value;

      case 'Null':
        return null;

      case 'Var': {
        if (env.has(node.name)) return env.get(node.name);
        if (Object.prototype.hasOwnProperty.call(std, node.name)) {
          return { [BUILTIN]: true, name: node.name, fn: std[node.name] };
        }
        throw new OmlangError(`Undefined variable '${node.name}'`, node.token, 'Runtime');
      }

      case 'FuncExpr':
        return new FunctionValue('<lambda>', node.params, node.body, env, node.defaults);

      case 'Template': {
        // weave "a {x} b" -> the text with each value written as say prints it
        let out = '';
        for (const part of node.parts) {
          if (part.text !== undefined) out += part.text;
          else out += formatValue(this.evalExpr(part.expr, env), 0);
        }
        return out;
      }

      case 'List':
        return node.items.map((item) => this.evalExpr(item, env));

      case 'Matrix':
        return makeMatrix(node.rows.map((row) => row.map((cell) => this.evalExpr(cell, env))));

      case 'Dict': {
        const result = {};
        for (const pair of node.pairs) {
          result[pair.key] = this.evalExpr(pair.value, env);
        }
        return result;
      }

      case 'Unary': {
        const operand = this.evalExpr(node.operand, env);
        if (node.op === '!') return !isTruthy(operand);
        if (typeof operand !== 'number') {
          throw new OmlangError(`Cannot negate ${typeName(operand)}`, node.token, 'Runtime');
        }
        return -operand;
      }

      case 'Binary':
        return this.evalBinary(node, env);

      case 'Slice': {
        // l[1:3] — the items from start up to, not including, end
        const container = this.evalExpr(node.object, env);
        if (!Array.isArray(container) && typeof container !== 'string') {
          throw new OmlangError(`Cannot slice ${typeName(container)}`, node.token, 'Runtime');
        }
        const length = container.length;
        const begin = node.start === null ? 0 : asCount(this.evalExpr(node.start, env));
        const finish = node.end === null ? length : asCount(this.evalExpr(node.end, env));
        if (typeof begin !== 'number' || !Number.isInteger(begin) || typeof finish !== 'number' || !Number.isInteger(finish)) {
          throw new OmlangError('Slice bounds must be whole numbers', node.token, 'Runtime');
        }
        if (begin < 0 || finish < 0) {
          throw new OmlangError('Slice bounds cannot be negative', node.token, 'Runtime');
        }
        const from = Math.min(begin, length);
        const to = Math.max(from, Math.min(finish, length));
        return typeof container === 'string' ? container.slice(from, to) : container.slice(from, to);
      }

      case 'Index': {
        const container = this.evalExpr(node.object, env);
        const index = asCount(this.evalExpr(node.index, env));

        if (Array.isArray(container)) {
          if (typeof index !== 'number' || !Number.isInteger(index)) {
            throw new OmlangError('List index must be a whole number', node.token, 'Runtime');
          }
          if (index < 0 || index >= container.length) {
            throw new OmlangError(`Index ${index} is out of range for a list of length ${container.length}`, node.token, 'Runtime');
          }
          return container[index];
        }

        if (typeof container === 'string') {
          if (typeof index !== 'number' || !Number.isInteger(index)) {
            throw new OmlangError('String index must be a whole number', node.token, 'Runtime');
          }
          if (index < 0 || index >= container.length) {
            throw new OmlangError(`Index ${index} is out of range for a string of length ${container.length}`, node.token, 'Runtime');
          }
          return container[index];
        }

        if (container && typeof container === 'object') {
          const key = String(index);
          return Object.prototype.hasOwnProperty.call(container, key) ? container[key] : null;
        }

        throw new OmlangError(`Cannot read an index from ${typeName(container)}`, node.token, 'Runtime');
      }

      case 'Member': {
        const container = this.evalExpr(node.object, env);
        if (container === null || container === undefined) {
          throw new OmlangError(`Cannot read '${node.name}' from null`, node.token, 'Runtime');
        }
        if (typeof container === 'object' || typeof container === 'string') {
          if (node.name === 'length' && Array.isArray(container)) return container.length;
          if (typeof container === 'string' && node.name === 'length') return container.length;
          const value = container[node.name];
          return value === undefined ? null : value;
        }
        throw new OmlangError(`Cannot read '${node.name}' from ${typeName(container)}`, node.token, 'Runtime');
      }

      case 'IfExpr': {
        // an inline conditional: the condition picks which value comes back
        const answer = this.evalExpr(node.condition, env);
        return isTruthy(answer)
          ? this.evalExpr(node.then, env)
          : this.evalExpr(node.else, env);
      }

      case 'Call': {
        const callee = this.evalExpr(node.callee, env);
        const args = node.args.map((arg) => this.evalExpr(arg, env));
        return this.callFunction(callee, args, node.token);
      }

      default:
        throw new OmlangError(`Unknown expression '${node.type}'`, node.token, 'Runtime');
    }
  }

  callbackBuiltin(name, args, token) {
    if (name === 'sort') {
      // sort(list) sorts by itself; sort(list, f) asks f(a, b) which of two
      // comes first: a negative number (or yes) means a first.
      if (!Array.isArray(args[0])) {
        throw new OmlangError('sort() needs a list', token, 'Runtime');
      }
      const items = args[0].slice();
      if (args.length < 2) return items.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      // one parameter is a key function: f(x) returns the value to sort by
      const params = args[1] && args[1].params ? args[1].params.length : 2;
      if (params === 1) {
        const keyed = items.map((item) => ({ item, key: this.callFunction(args[1], [item], token) }));
        for (const entry of keyed) {
          if (typeof entry.key !== typeof keyed[0].key) {
            throw new OmlangError(
              'sort() cannot compare mixed types — the key must give values of one kind',
              token, 'Runtime',
            );
          }
        }
        keyed.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
        return keyed.map((entry) => entry.item);
      }
      const compare = (a, b) => {
        if (a === b) return 0;
        const answer = this.callFunction(args[1], [a, b], token);
        if (typeof answer === 'boolean') return answer ? -1 : 1;
        if (typeof answer === 'number') return answer < 0 ? -1 : answer > 0 ? 1 : 0;
        return 0;
      };
      return items.sort(compare);
    }
    // map(fn, list), filter(fn, list), reduce(fn, list, start)
    const fn = args[0];
    const list = args[1];
    if (!fn || !Array.isArray(list)) {
      throw new OmlangError(`${name}() needs a function and a list`, token, 'Runtime');
    }
    const call = (value, item) => this.callFunction(fn, value, token);
    if (name === 'map') return list.map((item) => call([item], item));
    if (name === 'filter') return list.filter((item) => isTruthy(call([item], item)));
    let accumulator = args.length > 2 ? args[2] : null;
    for (const item of list) accumulator = call([accumulator, item], item);
    return accumulator;
  }

  // limit("steps", 5000000) raises or lowers one execution limit; limit("steps")
  // reads it. A program that must read a big file asks for a bigger budget.
  limitBuiltin(args, token) {
    const fields = { steps: 'maxSteps', depth: 'maxDepth', output: 'maxOutput' };
    const field = args.length ? fields[args[0]] : null;
    if (!field) {
      throw new OmlangError('limit() needs a name: limit("steps", 5000000) — steps, depth or output', token, 'Runtime');
    }
    if (args.length < 2) return this[field];
    const value = args[1];
    if (typeof value !== 'number' || value < 1) {
      throw new OmlangError('limit() needs a number of at least 1', token, 'Runtime');
    }
    this[field] = Math.trunc(value);
    return this[field];
  }

  callFunction(callee, args, token) {
    if (callee && callee[BUILTIN]) {
      if (callee.name === 'limit') return this.limitBuiltin(args, token);
      if (callee.name === 'map' || callee.name === 'filter' || callee.name === 'reduce' || callee.name === 'sort') {
        return this.callbackBuiltin(callee.name, args, token);
      }
      return callee.fn(...args);
    }

    if (callee instanceof FunctionValue) {
      this.depth += 1;
      if (this.depth > this.maxDepth) {
        this.depth -= 1;
        throw new OmlangError('Maximum call depth exceeded (possible runaway recursion).', token, 'Limit');
      }
      try {
        let passed = args;
        for (;;) {
          const local = new Environment(callee.closure);
          callee.params.forEach((param, index) => {
            if (index < passed.length) {
              local.define(param, passed[index]);
            } else if (callee.defaults && callee.defaults[index] !== undefined) {
              // the default sees the parameters already bound, the way the
              // Python engine's prelude does
              local.define(param, this.evalExpr(callee.defaults[index], local));
            } else {
              local.define(param, null);
            }
          });
          this.fnStack.push(callee);
          try {
            this.execBlock(callee.body, local);
            return null;
          } catch (error) {
            if (error instanceof TailCallSignal) {
              passed = error.args;      // same frame, new arguments
              continue;
            }
            if (error instanceof ReturnSignal) return error.value;
            throw error;
          } finally {
            this.fnStack.pop();
          }
        }
      } finally {
        this.depth -= 1;
      }
    }

    throw new OmlangError(`${typeName(callee)} is not callable`, token, 'Runtime');
  }

  evalBinary(node, env) {
    if (node.op === '&&') {
      const left = this.evalExpr(node.left, env);
      if (!isTruthy(left)) return false;
      return isTruthy(this.evalExpr(node.right, env));
    }

    if (node.op === '||') {
      const left = this.evalExpr(node.left, env);
      if (isTruthy(left)) return true;
      return isTruthy(this.evalExpr(node.right, env));
    }

    const left = this.evalExpr(node.left, env);
    const right = this.evalExpr(node.right, env);

    if (isMatrix(left) || isMatrix(right)) {
      return this.matrixArithmetic(node.op, left, right, node);
    }

    switch (node.op) {
      case '+':
        if (typeof left === 'string' || typeof right === 'string') {
          return formatValue(left, 0) + formatValue(right, 0);
        }
        if (isNumeric(left) && isNumeric(right)) return numericOp('+', left, right);
        throw new OmlangError(`Cannot add ${typeName(left)} and ${typeName(right)}`, node.token, 'Runtime');

      case '-':
        this.requireNumbers(left, right, node);
        return numericOp('-', left, right);

      case '*':
        this.requireNumbers(left, right, node);
        return numericOp('*', left, right);

      case '/':
        this.requireNumbers(left, right, node);
        return numericOp('/', left, right);

      case '%':
        this.requireNumbers(left, right, node);
        return numericOp('%', left, right);

      case '==':
        return this.equals(left, right);

      case '!=':
        return !this.equals(left, right);

      case '<':
      case '>':
      case '<=':
      case '>=': {
        const comparable =
          (isNumeric(left) && isNumeric(right)) ||
          (typeof left === 'string' && typeof right === 'string');
        if (!comparable) {
          throw new OmlangError(`Cannot compare ${typeName(left)} with ${typeName(right)}`, node.token, 'Runtime');
        }
        if (node.op === '<') return left < right;
        if (node.op === '>') return left > right;
        if (node.op === '<=') return left <= right;
        return left >= right;
      }

      default:
        throw new OmlangError(`Unknown operator '${node.op}'`, node.token, 'Runtime');
    }
  }

  toMatrix(value, token) {
    if (isMatrix(value)) return value;
    if (Array.isArray(value)) return makeMatrix([value.slice()]);
    throw new OmlangError(`Cannot make a matrix from ${typeName(value)}`, token, 'Runtime');
  }

  matrixArithmetic(op, left, right, node) {
    if (op === '+' || op === '-') {
      if (!isMatrix(left) || !isMatrix(right)) {
        throw new OmlangError(
          `Operator '${op}' needs two matrices, got ${typeName(left)} and ${typeName(right)}`,
          node.token,
          'Runtime',
        );
      }
      if (!sameShape(left, right)) {
        throw new OmlangError(
          `Matrix shapes do not match: ${shape(left).join('x')} and ${shape(right).join('x')}`,
          node.token,
          'Runtime',
        );
      }
      const sign = op === '+' ? 1 : -1;
      return makeMatrix(left.map((row, r) => row.map((cell, c) => cell + sign * right[r][c])));
    }

    if (op === '*') {
      if (typeof left === 'number' && isMatrix(right)) {
        return makeMatrix(right.map((row) => row.map((cell) => left * cell)));
      }
      if (isMatrix(left) && typeof right === 'number') {
        return makeMatrix(left.map((row) => row.map((cell) => cell * right)));
      }
      if (isMatrix(left) && isMatrix(right)) {
        const [rows, cols] = shape(left);
        const [rightRows, rightCols] = shape(right);
        if (cols !== rightRows) {
          throw new OmlangError(
            `Cannot multiply a ${rows}x${cols} matrix by a ${rightRows}x${rightCols} matrix`,
            node.token,
            'Runtime',
          );
        }
        const product = [];
        for (let r = 0; r < rows; r += 1) {
          const outRow = [];
          for (let c = 0; c < rightCols; c += 1) {
            let total = 0;
            for (let k = 0; k < cols; k += 1) total += left[r][k] * right[k][c];
            outRow.push(total);
          }
          product.push(outRow);
        }
        return makeMatrix(product);
      }
      throw new OmlangError(
        `Operator '*' needs numbers or matrices, got ${typeName(left)} and ${typeName(right)}`,
        node.token,
        'Runtime',
      );
    }

    throw new OmlangError(
      `Operator '${op}' is not defined for ${typeName(left)} and ${typeName(right)}`,
      node.token,
      'Runtime',
    );
  }

  requireNumbers(left, right, node) {
    if (!isNumeric(left) || !isNumeric(right)) {
      throw new OmlangError(
        `Operator '${node.op}' needs numbers, got ${typeName(left)} and ${typeName(right)}`,
        node.token,
        'Runtime',
      );
    }
  }

  equals(left, right) {
    if (left === right) return true;
    if (left === null || right === null) return false;
    // a BigInt and a Number are the same number when their values match
    if ((typeof left === 'bigint' || typeof right === 'bigint') &&
        (typeof left === 'bigint' || typeof left === 'number') &&
        (typeof right === 'bigint' || typeof right === 'number')) {
      return left == right;   // eslint-disable-line eqeqeq
    }
    if (typeof left !== typeof right) return false;
    if (typeof left === 'number' || typeof left === 'string' || typeof left === 'boolean') return left === right;
    return false;
  }
}
