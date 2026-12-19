// lib/omlang/Modules.js
// Built-in modules, in the spirit of Python's standard library.
//
//   use "math"
//   show math.sqrt(16)
//
// A module is a plain object, so `math.sqrt` is member access on data and the
// language itself needed no new expression syntax.

import { BUILTIN } from './Values';
import { CHART } from './Charts';
import { TURTLE } from './Turtle';

const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

const isNum = (value) => typeof value === 'number' && Number.isFinite(value);

// Half away from zero, the same rule the Python compiler uses.
const roundHalfUp = (value, places = null) => {
  if (places === null || places === undefined) {
    return value >= 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
  }
  const factor = 10 ** Math.max(0, Math.min(20, Math.trunc(places)));
  return Math.round(value * factor) / factor;
};

const percentOf = (part, whole) => (whole ? (part / whole) * 100 : 0);

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const MATH = {
  pi: Math.PI,
  e: Math.E,
  sqrt: fn('math.sqrt', (n) => Math.sqrt(n)),
  abs: fn('math.abs', (n) => (isNum(n) ? Math.abs(n) : n)),
  floor: fn('math.floor', (n) => Math.floor(n)),
  ceil: fn('math.ceil', (n) => Math.ceil(n)),
  round: fn('math.round', roundHalfUp),
  percent: fn('math.percent', percentOf),
  sin: fn('math.sin', (n) => Math.sin(n)),
  cos: fn('math.cos', (n) => Math.cos(n)),
  tan: fn('math.tan', (n) => Math.tan(n)),
  log: fn('math.log', (n) => Math.log(n)),
  exp: fn('math.exp', (n) => Math.exp(n)),
  pow: fn('math.pow', (a, b) => a ** b),
  min: fn('math.min', (...args) => (args.length ? Math.min(...args) : 0)),
  max: fn('math.max', (...args) => (args.length ? Math.max(...args) : 0)),
};

const RANDOM = {
  random: fn('random.random', () => Math.random()),
  int: fn('random.int', (a, b) => {
    const low = Math.ceil(a);
    const high = Math.floor(b);
    return low + Math.floor(Math.random() * (high - low + 1));
  }),
  choice: fn('random.choice', (items) => (Array.isArray(items) && items.length ? items[Math.floor(Math.random() * items.length)] : null)),
  shuffle: fn('random.shuffle', (items) => {
    if (!Array.isArray(items)) return items;
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }),
};

const STRING = {
  upper: fn('string.upper', (text) => (typeof text === 'string' ? text.toUpperCase() : text)),
  lower: fn('string.lower', (text) => (typeof text === 'string' ? text.toLowerCase() : text)),
  trim: fn('string.trim', (text) => (typeof text === 'string' ? text.trim() : text)),
  split: fn('string.split', (text, sep = ' ') => (typeof text === 'string' ? text.split(sep) : [text])),
  join: fn('string.join', (items, sep = '') => (Array.isArray(items) ? items.map(String).join(sep) : items)),
  replace: fn('string.replace', (text, old, next) => (typeof text === 'string' && old ? text.split(old).join(String(next)) : text)),
  contains: fn('string.contains', (text, part) => (typeof text === 'string' ? text.includes(part) : false)),
  startsWith: fn('string.startsWith', (text, part) => (typeof text === 'string' ? text.startsWith(part) : false)),
  endsWith: fn('string.endsWith', (text, part) => (typeof text === 'string' ? text.endsWith(part) : false)),
  chars: fn('string.chars', (text) => (typeof text === 'string' ? [...text] : [])),
};

const range = (...args) => {
  let start = 0;
  let stop = 0;
  let step = 1;
  if (args.length === 1) {
    [stop] = args;
  } else if (args.length >= 2) {
    [start, stop] = args;
    if (args.length > 2) step = args[2];
  } else {
    return [];
  }
  if (step === 0) return [];
  const out = [];
  if (step > 0) {
    for (let value = start; value < stop; value += step) out.push(value);
  } else {
    for (let value = start; value > stop; value += step) out.push(value);
  }
  return out;
};

const LIST = {
  len: fn('list.len', (items) => (Array.isArray(items) || typeof items === 'string' ? items.length : 0)),
  push: fn('list.push', (items, value) => (Array.isArray(items) ? [...items, value] : [value])),
  pop: fn('list.pop', (items) => (Array.isArray(items) && items.length ? items.slice(0, -1) : items)),
  sort: fn('list.sort', (items) => (Array.isArray(items) ? items.slice().sort(compare) : items)),
  reverse: fn('list.reverse', (items) => (Array.isArray(items) ? items.slice().reverse() : items)),
  sum: fn('list.sum', (items) => {
    if (!Array.isArray(items)) return 0;
    return items.every(isNum) ? items.reduce((total, n) => total + n, 0) : 0;
  }),
  range: fn('list.range', range),
  index: fn('list.index', (items, value) => (Array.isArray(items) ? items.indexOf(value) : -1)),
  contains: fn('list.contains', (items, value) => (Array.isArray(items) ? items.includes(value) : false)),
};

// chitra and lekha are OmLang's own names; chart and turtle stay as aliases
// so older programs keep running.
export const MODULES = {
  // OmLang's own names, none of them borrowed from another language.
  reckon: MATH,
  chance: RANDOM,
  words: STRING,
  batch: LIST,
  mural: CHART,
  wander: TURTLE,
};

export function resolveModule(path) {
  const base = String(path).replace(/\\/g, '/').split('/').pop();
  const name = base.endsWith('.om') ? base.slice(0, -3) : base;
  return MODULES[name] || null;
}

export function moduleName(path) {
  const base = String(path).replace(/\\/g, '/').split('/').pop();
  return base.endsWith('.om') ? base.slice(0, -3) : base;
}
