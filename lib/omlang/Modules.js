// lib/omlang/Modules.js
// Built-in modules, in the spirit of Python's standard library.
//
//   use "math"
//   show math.sqrt(16)
//
// A module is a plain object, so `math.sqrt` is member access on data and the
// language itself needed no new expression syntax.

import { BUILTIN } from './Values';
import { ATOMS_MODULE } from './atoms';
import { QUANTA, TALLY } from './quanta';
import { HERITAGE } from './heritage';
import { WIRE } from './wire';
import { LATTICE } from './lattice';
import { GLYPH } from './glyph';
import { SCENE } from './stage';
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
  atan2: fn('math.atan2', (y, x) => (Math.atan2(y, x) * 180) / Math.PI),
  log: fn('math.log', (n) => Math.log(n)),
  exp: fn('math.exp', (n) => Math.exp(n)),
  pow: fn('math.pow', (a, b) => a ** b),
  min: fn('math.min', (...args) => (args.length ? Math.min(...args) : 0)),
  max: fn('math.max', (...args) => (args.length ? Math.max(...args) : 0)),
};

// A seed makes a run repeatable. The generator is the same one on every
// machine, so the same seed gives the same numbers — which is what a test or a
// simulation needs. Without a seed it falls back to Math.random.
let seedState = null;
const nextRandom = () => {
  if (seedState === null) return Math.random();
  // mulberry32: small, fast, and good enough to reproduce a run
  seedState = (seedState + 0x6d2b79f5) >>> 0;
  let t = seedState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const RANDOM = {
  seed: fn('random.seed', (value) => {
    seedState = Number(value) >>> 0;
    return value;
  }),
  random: fn('random.random', () => nextRandom()),
  int: fn('random.int', (a, b) => {
    const low = Math.ceil(a);
    const high = Math.floor(b);
    return low + Math.floor(nextRandom() * (high - low + 1));
  }),
  choice: fn('random.choice', (items) => (Array.isArray(items) && items.length ? items[Math.floor(nextRandom() * items.length)] : null)),
  shuffle: fn('random.shuffle', (items) => {
    if (!Array.isArray(items)) return items;
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(nextRandom() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }),
  // a bell curve, which is what a network's starting weights need; the
  // uniform random above is not the same thing. Box-Muller on the same
  // generator, so a seed makes it repeatable.
  normal: fn('random.normal', (mean, spread) => {
    let u = 0;
    let v = 0;
    while (u === 0) u = nextRandom();
    while (v === 0) v = nextRandom();
    return mean + spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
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
  popFront: fn('list.popFront', (items) => (Array.isArray(items) && items.length ? items.slice(1) : [])),
  fill: fn('list.fill', (value, count) => (typeof count === 'number' && count > 0 ? Array(Math.floor(count)).fill(value) : [])),
};

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);

const hexParts = (text) => {
  let raw = String(text).trim().replace('#', '');
  if (raw.length === 3) raw = raw.split('').map((ch) => ch + ch).join('');
  if (raw.length !== 6) return [0, 0, 0];
  const value = Number.parseInt(raw, 16);
  if (Number.isNaN(value)) return [0, 0, 0];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const toHex = (r, g, b) => {
  const part = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
};

const mix = (a, b, amount) => {
  const [ar, ag, ab] = hexParts(a);
  const [br, bg, bb] = hexParts(b);
  const t = clamp01(amount);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
};

const PALETTE = {
  mix: fn('palette.mix', mix),
  lighten: fn('palette.lighten', (c, amount) => mix(c, '#ffffff', amount)),
  darken: fn('palette.darken', (c, amount) => mix(c, '#000000', amount)),
  hex: fn('palette.hex', (r, g, b) => toHex(r, g, b)),
  parts: fn('palette.parts', (c) => hexParts(c)),
};

const ATLAS = {
  distance: fn('atlas.distance', (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1)),
  angle: fn('atlas.angle', (x1, y1, x2, y2) => (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI),
  point_on: fn('atlas.point_on', (x, y, angle, length) => [
    x + length * Math.cos((angle * Math.PI) / 180),
    y + length * Math.sin((angle * Math.PI) / 180),
  ]),
  midpoint: fn('atlas.midpoint', (x1, y1, x2, y2) => [(x1 + x2) / 2, (y1 + y2) / 2]),
  clamp: fn('atlas.clamp', (n, low, high) => (n < low ? low : n > high ? high : n)),
};

// chitra and lekha are OmLang's own names; chart and turtle stay as aliases
// so older programs keep running.
// The same shape as the terminal engine: the cheap modules are built when this
// file runs, the heavy ones when a program first asks for one. A getter means
// the work is not done for a module nobody uses, and it is done once.
// A big module is a work area with the small modules inside it:
//
//   bring "reckon"   reckon.sqrt(16), reckon.prime.is(17), reckon.unit.cToF(100)
//   bring "words"    words.upper("hi"), words.regex.find(text, "[0-9]+")
//   bring "mural"    mural.bar(...), mural.glyph.star(...), mural.wander.forward(50)
//
// Importing the big module brings the small ones along.
const LAZY = {
  reckon: () => ({ ...MATH, prime: PRIME, ratio: RATIO, complex: COMPLEX, vector: VECTOR,
    bits: BITS, unit: UNIT, logic: LOGIC, atlas: ATLAS, lattice: LATTICE }),
  words: () => ({ ...STRING, regex: REGEX, encode: ENCODE, cipher: CIPHER, seal: SEAL }),
  batch: () => ({ ...LIST, trail: TRAIL }),
  tally: () => ({ ...TALLY, chance: RANDOM }),
  mural: () => ({ ...CHART, palette: PALETTE, glyph: GLYPH, scene: SCENE, wander: TURTLE }),
  json: () => ({ ...JSON_MODULE, rows: ROWS }),
  atoms: () => ATOMS_MODULE,
  quanta: () => QUANTA,
  heritage: () => HERITAGE,
  wire: () => WIRE,
  date: () => DATE,
};

const JSON_MODULE = {
  parse: fn('json.parse', (text) => (typeof text === 'string' ? JSON.parse(text) : null)),
  stringify: fn('json.stringify', (value) => JSON.stringify(value)),
};

// The captured groups of every match: [["42"], ["2027"]] for "(\\d+)".
// A pattern with no group gives the whole match.
const regexGroups = (text, pattern) => {
  if (typeof text !== 'string') return [];
  const found = [];
  const re = new RegExp(pattern, 'g');
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.length > 1) found.push(match.slice(1).map((part) => (part === undefined ? '' : part)));
    else found.push([match[0]]);
    if (match.index === re.lastIndex) re.lastIndex += 1;
  }
  return found;
};

const REGEX = {
  test: fn('regex.test', (text, pattern) => (typeof text === 'string' ? new RegExp(pattern).test(text) : false)),
  find: fn('regex.find', (text, pattern) => (typeof text === 'string' ? (text.match(new RegExp(pattern, 'g')) || []) : [])),
  replace: fn('regex.replace', (text, pattern, next) => (typeof text === 'string' ? text.replace(new RegExp(pattern, 'g'), next) : text)),
  split: fn('regex.split', (text, pattern) => (typeof text === 'string' ? text.split(new RegExp(pattern)) : [text])),
  groups: fn('regex.groups', regexGroups),
};

// Everything here is UTC, so the two engines answer the same on any machine.
const DAY_MS = 86400000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n) => String(n).padStart(2, '0');

const dateParts = (ms) => {
  const m = new Date(ms);
  return {
    year: m.getUTCFullYear(),
    month: m.getUTCMonth() + 1,
    day: m.getUTCDate(),
    hour: m.getUTCHours(),
    minute: m.getUTCMinutes(),
    second: m.getUTCSeconds(),
    weekday: WEEKDAYS[m.getUTCDay()],
  };
};

const dateText = (ms) => {
  const p = dateParts(ms);
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
};

const DATE = {
  today: fn('date.today', () => dateText(Date.now()).slice(0, 10)),
  parts: fn('date.parts', (ms) => dateParts(ms)),
  make: fn('date.make', (year, month, day) => Date.UTC(year, month - 1, day)),
  text: fn('date.text', (ms) => dateText(ms)),
  add: fn('date.add', (ms, days) => ms + days * DAY_MS),
  between: fn('date.between', (a, b) => (b - a) / DAY_MS),
  weekday: fn('date.weekday', (ms) => dateParts(ms).weekday),
};

// -- bits ----------------------------------------------------------------
const BITS = {
  binary: fn('bits.binary', (n) => (isNum(n) ? Math.trunc(n).toString(2) : '0')),
  fromBinary: fn('bits.fromBinary', (text) => (typeof text === 'string' ? parseInt(text, 2) : 0)),
  hex: fn('bits.hex', (n) => (isNum(n) ? Math.trunc(n).toString(16) : '0')),
  fromHex: fn('bits.fromHex', (text) => (typeof text === 'string' ? parseInt(text, 16) : 0)),
  popcount: fn('bits.popcount', (n) => (isNum(n) ? Math.abs(Math.trunc(n)).toString(2).split('1').length - 1 : 0)),
  shiftLeft: fn('bits.shiftLeft', (n, k) => (isNum(n) ? Math.trunc(n) * 2 ** Math.trunc(k) : 0)),
  shiftRight: fn('bits.shiftRight', (n, k) => (isNum(n) ? Math.floor(Math.trunc(n) / 2 ** Math.trunc(k)) : 0)),
};

// -- seal ----------------------------------------------------------------
// FNV-1a over the UTF-8 bytes: the same 32-bit answer as the Python engine.
const sealBytes = (text) => new TextEncoder().encode(String(text));
const sealFnv1a = (text) => {
  let h = 2166136261 >>> 0;
  for (const byte of sealBytes(text)) {
    h ^= byte;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
};

const SEAL = {
  fnv1a: fn('seal.fnv1a', sealFnv1a),
  hex: fn('seal.hex', (text) => sealFnv1a(text).toString(16).padStart(8, '0')),
  sum: fn('seal.sum', (text) => { let s = 0; for (const b of sealBytes(text)) s += b; return s; }),
};

// -- ratio ---------------------------------------------------------------
// A fraction is a two-item array, [top, bottom], kept in lowest terms.
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
const ratioMake = (top, bottom) => {
  let a = Math.trunc(top), b = Math.trunc(bottom);
  if (b === 0) return [a, 0];
  if (b < 0) { a = -a; b = -b; }
  const g = gcd(a, b);
  return [a / g, b / g];
};

const RATIO = {
  make: fn('ratio.make', ratioMake),
  add: fn('ratio.add', (a, b) => ratioMake(a[0] * b[1] + b[0] * a[1], a[1] * b[1])),
  sub: fn('ratio.sub', (a, b) => ratioMake(a[0] * b[1] - b[0] * a[1], a[1] * b[1])),
  mul: fn('ratio.mul', (a, b) => ratioMake(a[0] * b[0], a[1] * b[1])),
  div: fn('ratio.div', (a, b) => ratioMake(a[0] * b[1], a[1] * b[0])),
  value: fn('ratio.value', (a) => (a[1] ? a[0] / a[1] : NaN)),
  text: fn('ratio.text', (a) => (a[1] === 1 ? String(a[0]) : `${a[0]}/${a[1]}`)),
};

// -- rows ----------------------------------------------------------------
const ROWS = {
  // A CSV table: a comma splits, "quotes" hold a comma, a newline or "".
  parse: fn('rows.parse', (text) => {
    if (typeof text !== 'string') return [];
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    let i = 0;
    const n = text.length;
    while (i < n) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (i + 1 < n && text[i + 1] === '"') {
            cell += '"';
            i += 2;
            continue;
          }
          quoted = false;
        } else {
          cell += ch;
        }
        i += 1;
        continue;
      }
      if (ch === '"' && cell === '') quoted = true;
      else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && i + 1 < n && text[i + 1] === '\n') i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else cell += ch;
      i += 1;
    }
    if (cell !== '' || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }),
  text: fn('rows.text', (rows) => rows.map((row) => row.map((cell) => String(cell)).join(',')).join('\n')),
  column: fn('rows.column', (rows, index) => {
    const i = Math.trunc(index);
    return rows.filter((row) => row.length > i).map((row) => row[i]);
  }),
  head: fn('rows.head', (rows, count) => rows.slice(0, Math.trunc(count))),
};

// -- trail ---------------------------------------------------------------
// Walks on a map of neighbours: a node is a key, its value is the list of the
// nodes it leads to. Breadth first, so the path found is the shortest one.
const trailNeighbours = (edges, node) => {
  if (!edges || typeof edges !== 'object') return [];
  let found = edges[node];
  if (found === undefined) found = edges[String(node)];
  return Array.isArray(found) ? found : [];
};

const TRAIL = {
  path: fn('trail.path', (edges, start, end) => {
    const seen = [start];
    const queue = [[start]];
    while (queue.length) {
      const path = queue.shift();
      const node = path[path.length - 1];
      if (node === end) return path;
      for (const nxt of trailNeighbours(edges, node)) {
        if (!seen.includes(nxt)) { seen.push(nxt); queue.push([...path, nxt]); }
      }
    }
    return [];
  }),
  reachable: fn('trail.reachable', (edges, start) => {
    const seen = [start];
    const queue = [start];
    while (queue.length) {
      const node = queue.shift();
      for (const nxt of trailNeighbours(edges, node)) {
        if (!seen.includes(nxt)) { seen.push(nxt); queue.push(nxt); }
      }
    }
    return seen;
  }),
};

// -- cipher --------------------------------------------------------------
const caesar = (text, shift) => {
  const step = ((Math.trunc(shift) % 26) + 26) % 26;
  let out = '';
  for (const ch of String(text)) {
    const code = ch.charCodeAt(0);
    if (code >= 97 && code <= 122) out += String.fromCharCode(((code - 97 + step) % 26) + 97);
    else if (code >= 65 && code <= 90) out += String.fromCharCode(((code - 65 + step) % 26) + 65);
    else out += ch;
  }
  return out;
};

const CIPHER = {
  caesar: fn('cipher.caesar', caesar),
  rot13: fn('cipher.rot13', (text) => caesar(text, 13)),
  toBase64: fn('cipher.toBase64', (text) => {
    let bin = '';
    for (const b of new TextEncoder().encode(String(text))) bin += String.fromCharCode(b);
    return btoa(bin);
  }),
  fromBase64: fn('cipher.fromBase64', (text) => {
    const bin = atob(String(text));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }),
};

// -- encode --------------------------------------------------------------
const SAFE_URL = /[A-Za-z0-9_.~-]/;
const ENCODE = {
  url: fn('encode.url', (text) => {
    let out = '';
    for (const b of new TextEncoder().encode(String(text))) {
      const ch = String.fromCharCode(b);
      out += SAFE_URL.test(ch) ? ch : '%' + b.toString(16).toUpperCase().padStart(2, '0');
    }
    return out;
  }),
  fromUrl: fn('encode.fromUrl', (text) => {
    const s = String(text);
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '%' && i + 2 < s.length && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 1, i + 3))) {
        bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
        i += 2;
      } else {
        for (const b of new TextEncoder().encode(s[i])) bytes.push(b);
      }
    }
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }),
  hex: fn('encode.hex', (text) => {
    let out = '';
    for (const b of new TextEncoder().encode(String(text))) out += b.toString(16).padStart(2, '0');
    return out;
  }),
  fromHex: fn('encode.fromHex', (text) => {
    const s = String(text);
    const bytes = [];
    for (let i = 0; i + 1 < s.length; i += 2) bytes.push(parseInt(s.slice(i, i + 2), 16));
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }),
};

// -- prime ---------------------------------------------------------------
const isPrime = (n) => {
  if (typeof n !== 'number' || n < 2 || !Number.isInteger(n)) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
};
const primeNext = (n) => { let c = Math.trunc(n) + 1; while (!isPrime(c)) c += 1; return c; };
const primeFactor = (n) => {
  let m = Math.trunc(n);
  const out = [];
  for (let d = 2; d * d <= m; d += d === 2 ? 1 : 2) {
    while (m % d === 0) { out.push(d); m /= d; }
  }
  if (m > 1) out.push(m);
  return out;
};

const PRIME = {
  is: fn('prime.is', isPrime),
  next: fn('prime.next', primeNext),
  factor: fn('prime.factor', primeFactor),
  gcd: fn('prime.gcd', (a, b) => gcd(a, b)),
  lcm: fn('prime.lcm', (a, b) => (Math.trunc(a) && Math.trunc(b) ? Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b) : 0)),
};

// -- vector --------------------------------------------------------------
const vecOp = (a, b, sign) => a.map((x, i) => x + sign * b[i]);
const vecLen = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0));
const VECTOR = {
  add: fn('vector.add', (a, b) => vecOp(a, b, 1)),
  sub: fn('vector.sub', (a, b) => vecOp(a, b, -1)),
  scale: fn('vector.scale', (a, k) => a.map((x) => x * k)),
  dot: fn('vector.dot', (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)),
  cross: fn('vector.cross', (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]),
  length: fn('vector.length', vecLen),
  normalize: fn('vector.normalize', (a) => { const l = vecLen(a); return l ? a.map((x) => x / l) : a.map(() => 0); }),
};

// -- complex -------------------------------------------------------------
// A complex number is a two-item array, [real, imaginary].
const complexText = (a) => {
  const fmt = (x) => (Number.isInteger(x) ? String(x) : String(x));
  const [re, im] = a;
  if (im === 0) return fmt(re);
  if (re === 0) return (im < 0 ? '-' : '') + fmt(Math.abs(im)) + 'i';
  return fmt(re) + (im >= 0 ? '+' : '-') + fmt(Math.abs(im)) + 'i';
};
const COMPLEX = {
  add: fn('complex.add', (a, b) => [a[0] + b[0], a[1] + b[1]]),
  sub: fn('complex.sub', (a, b) => [a[0] - b[0], a[1] - b[1]]),
  mul: fn('complex.mul', (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]),
  abs: fn('complex.abs', (a) => Math.hypot(a[0], a[1])),
  arg: fn('complex.arg', (a) => Math.atan2(a[1], a[0])),
  text: fn('complex.text', complexText),
};

// -- logic ---------------------------------------------------------------
const LOGIC = {
  // xor, implies and == are already in the language (xor, implies, ==), so
  // the one thing here is the truth table.
  table: fn('logic.table', (n) => {
    const count = 2 ** Math.trunc(n);
    const out = [];
    for (let bits = 0; bits < count; bits++) {
      const row = [];
      for (let shift = Math.trunc(n) - 1; shift >= 0; shift--) row.push(Boolean((bits >> shift) & 1));
      out.push(row);
    }
    return out;
  }),
};

// -- unit ----------------------------------------------------------------
const UNIT = {
  kmToMiles: fn('unit.kmToMiles', (x) => x * 0.621371),
  milesToKm: fn('unit.milesToKm', (x) => x / 0.621371),
  cToF: fn('unit.cToF', (x) => (x * 9) / 5 + 32),
  fToC: fn('unit.fToC', (x) => ((x - 32) * 5) / 9),
  kgToLb: fn('unit.kgToLb', (x) => x * 2.20462),
  lbToKg: fn('unit.lbToKg', (x) => x / 2.20462),
  litresToGallons: fn('unit.litresToGallons', (x) => x * 0.264172),
  gallonsToLitres: fn('unit.gallonsToLitres', (x) => x / 0.264172),
};

export const MODULES = {};

// A module that lives in its own chunk, so the browser fetches it only when a
// program names it. The engine stays synchronous: the program text is read
// before it runs, so the modules it asks for can be fetched first.
const CHUNKS = {
  atoms: () => import('./chunks/atoms').then((m) => m.default()),
  quanta: () => import('./chunks/quanta').then((m) => m.default()),
  heritage: () => import('./chunks/heritage').then((m) => m.default()),
  wire: () => import('./chunks/wire').then((m) => m.default()),
  tally: () => import('./chunks/tally').then((m) => m.default())
    .then((tally) => ({ ...tally, chance: RANDOM })),
  mural: () => Promise.all([import('./chunks/glyph'), import('./chunks/stage')]).then(([glyph, stage]) => ({
    ...CHART, palette: PALETTE, glyph: glyph.default(), scene: stage.default(), wander: TURTLE })),
  reckon: () => import('./chunks/lattice').then((m) => m.default()).then((lattice) => ({
    ...MATH, prime: PRIME, ratio: RATIO, complex: COMPLEX, vector: VECTOR, bits: BITS,
    unit: UNIT, logic: LOGIC, atlas: ATLAS, lattice })),
  words: () => Promise.resolve({ ...STRING, regex: REGEX, encode: ENCODE, cipher: CIPHER, seal: SEAL }),
  batch: () => Promise.resolve({ ...LIST, trail: TRAIL }),
  json: () => Promise.resolve({ ...JSON_MODULE, rows: ROWS }),
  date: () => Promise.resolve(DATE),
};

/**
 * Fetch only the modules a program names, and nothing else.
 *
 * A program that says `use "reckon"` never downloads the periodic table. One
 * that says `use "atoms"` and `use "glyph"` downloads those two. Everything
 * else stays on the server.
 */
export async function loadFor(source) {
  const names = new Set();
  const pattern = /\b(?:use|bring)\s+"([a-zA-Z_][a-zA-Z0-9_]*)"/g;
  let match = pattern.exec(String(source || ''));
  while (match) {
    if (CHUNKS[match[1]]) names.add(match[1]);
    match = pattern.exec(String(source || ''));
  }
  await Promise.all([...names].map((name) => CHUNKS[name]().then((value) => {
    Object.defineProperty(MODULES, name, {
      enumerable: true,
      configurable: true,
      value,
    });
  }).catch(() => {})));
  return [...names];
}

for (const [name, build] of Object.entries(LAZY)) {
  let made = null;
  Object.defineProperty(MODULES, name, {
    enumerable: true,
    configurable: true,
    get() {
      if (made === null) made = build();
      return made;
    },
  });
}

export function resolveModule(path) {
  const base = String(path).replace(/\\/g, '/').split('/').pop();
  const name = base.endsWith('.om') ? base.slice(0, -3) : base;
  return MODULES[name] || null;
}

export function moduleName(path) {
  const base = String(path).replace(/\\/g, '/').split('/').pop();
  return base.endsWith('.om') ? base.slice(0, -3) : base;
}
