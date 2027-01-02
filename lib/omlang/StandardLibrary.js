import { makeMatrix, OmSet, BUILTIN } from './Values';
import { OmlangError } from './Errors';
import { pushOp, resetScene, currentScene } from './Scene';
import { MODULES } from './Modules';

const markMatrix = (rows) => makeMatrix(rows);

// now() is milliseconds since the epoch, the same as the terminal compiler;
// elapsed() turns a pair of those into seconds
const clock = () => (typeof performance !== 'undefined' ? performance.timeOrigin + performance.now() : Date.now());

const truth = (value) => !(value === null || value === undefined || value === false || value === 0 || value === '');

const kindOf = (value) => {
  if (value === null || value === undefined) return 'nothing';
  if (Array.isArray(value)) return 'list';
  if (typeof value === 'object') return 'record';
  return typeof value;
};

export const std = {
  xor: (a, b) => truth(a) !== truth(b),
  nand: (a, b) => !(truth(a) && truth(b)),
  nor: (a, b) => !(truth(a) || truth(b)),
  xnor: (a, b) => truth(a) === truth(b),
  buffer: (value) => truth(value),
  implies: (a, b) => !truth(a) || truth(b),
  band: (a, b) => a & b,
  bor: (a, b) => a | b,
  bxor: (a, b) => a ^ b,
  bnot: (a) => ~a,
  shl: (a, b) => a << b,
  shr: (a, b) => a >> b,
  elapsed: (start) => Math.round((clock() - start) * 1e3) / 1e6,
  // the kind of a value, in the language's own words
  type: (value) => {
    if (value === null || value === undefined) return 'nothing';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'string') return 'string';
    if (Array.isArray(value)) return 'list';
    if (value instanceof OmSet) return 'set';
    if (typeof value === 'function') return 'function';
    return 'record';
  },
  len: (item) => {
    if (item === undefined || item === null) return 0;
    if (item instanceof OmSet) return item.items.length;
    if (typeof item === 'object' && !Array.isArray(item)) return Object.keys(item).length;
    let count = 0;
    while(item[count] !== undefined) count++; 
    return count;
  },
  keys: (item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OmlangError('keys() needs a map, got ' + kindOf(item), null, 'Runtime');
    }
    return Object.keys(item);
  },
  values: (item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OmlangError('values() needs a map, got ' + kindOf(item), null, 'Runtime');
    }
    return Object.values(item);
  },
  has: (item, key) => {
    if (item instanceof OmSet) return item.items.includes(key);
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OmlangError('has() needs a map or a set, got ' + kindOf(item), null, 'Runtime');
    }
    return Object.prototype.hasOwnProperty.call(item, String(key));
  },
  set: (items) => {
    if (!Array.isArray(items)) {
      throw new OmlangError('set() needs a list, got ' + kindOf(items), null, 'Runtime');
    }
    return new OmSet(items);
  },
  add: (value, item) => {
    if (!(value instanceof OmSet)) {
      throw new OmlangError('add() needs a set, got ' + kindOf(value), null, 'Runtime');
    }
    return new OmSet([...value.items, item]);
  },
  union: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError('union() needs two sets', null, 'Runtime');
    }
    return new OmSet([...first.items, ...second.items]);
  },
  intersect: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError('intersect() needs two sets', null, 'Runtime');
    }
    return new OmSet(first.items.filter((item) => second.items.includes(item)));
  },
  minus: (first, second) => {
    if (!(first instanceof OmSet) || !(second instanceof OmSet)) {
      throw new OmlangError('minus() needs two sets', null, 'Runtime');
    }
    return new OmSet(first.items.filter((item) => !second.items.includes(item)));
  },
  get: (item, key, fallback) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OmlangError('get() needs a map, got ' + kindOf(item), null, 'Runtime');
    }
    return Object.prototype.hasOwnProperty.call(item, String(key)) ? item[String(key)] : (fallback === undefined ? null : fallback);
  },
  upper: (str) => {
    if (typeof str !== 'string') return str;
    let result = '';
    for (let i = 0; i < str.length; i++) {
      let charCode = str.charCodeAt(i);
      if (charCode >= 97 && charCode <= 122) result += String.fromCharCode(charCode - 32);
      else result += str[i];
    }
    return result;
  },
  lower: (str) => {
    if (typeof str !== 'string') return str;
    let result = '';
    for (let i = 0; i < str.length; i++) {
      let charCode = str.charCodeAt(i);
      if (charCode >= 65 && charCode <= 90) result += String.fromCharCode(charCode + 32);
      else result += str[i];
    }
    return result;
  },
  append: (arr, val) => {
    if (!Array.isArray(arr)) return [arr, val];
    let newArr = [...arr];
    newArr[std.len(newArr)] = val; 
    return newArr;
  },
  pop: (arr) => {
    if (!Array.isArray(arr) || std.len(arr) === 0) return arr;
    let newArr = [];
    let length = std.len(arr);
    for (let i = 0; i < length - 1; i++) newArr[i] = arr[i];
    return newArr;
  },
  reverse: (arr) => {
    if (!Array.isArray(arr)) return arr;
    let newArr = [];
    let length = std.len(arr);
    for (let i = length - 1, j = 0; i >= 0; i--, j++) newArr[j] = arr[i];
    return newArr;
  },
  abs: (num) => {
    if (typeof num !== 'number') return num;
    return num < 0 ? -num : num;
  },
  pow: (base, exp) => {
    if (typeof base !== 'number' || typeof exp !== 'number') return 0;
    if (exp === 0) return 1;
    let result = 1;
    for (let i = 0; i < std.abs(exp); i++) result = result * base;
    return exp < 0 ? 1 / result : result;
  },
  split: (str, sep) => {
    if (typeof str !== 'string') return [str];
    let result = [];
    let current = '';
    let i = 0;
    while (i < str.length) {
      let match = true;
      for (let j = 0; j < sep.length; j++) {
        if (str[i + j] !== sep[j]) { match = false; break; }
      }
      if (match && sep.length > 0) {
        result[std.len(result)] = current;
        current = '';
        i += sep.length;
      } else {
        current += str[i];
        i++;
      }
    }
    result[std.len(result)] = current;
    return result;
  },
  join: (arr, sep) => {
    if (!Array.isArray(arr)) return arr;
    let result = '';
    let len = std.len(arr);
    for (let i = 0; i < len; i++) {
      result += arr[i];
      if (i < len - 1) result += sep;
    }
    return result;
  },
  replace: (str, oldStr, newStr) => {
    if (typeof str !== 'string' || typeof oldStr !== 'string') return str;
    if (oldStr.length === 0) return str;
    let result = '';
    let i = 0;
    while (i < str.length) {
      let match = true;
      for (let j = 0; j < oldStr.length; j++) {
        if (str[i + j] !== oldStr[j]) { match = false; break; }
      }
      if (match) {
        result += newStr;
        i += oldStr.length;
      } else {
        result += str[i];
        i++;
      }
    }
    return result;
  },
  // limit("steps", n) is handled by the interpreter itself (it changes the
  // interpreter's own limits); this entry only tells the checker the name.
  limit: () => {
    throw new OmlangError('limit() is handled by the interpreter', null, 'Runtime');
  },
  // help() lists the modules; help("reckon") a module's names;
  // help("reckon.prime") one small module inside a big one.
  help: (name) => {
    const moduleNames = Object.keys(MODULES).sort();
    if (name === undefined || name === null || name === '') {
      return 'modules: ' + moduleNames.join(', ');
    }
    if (typeof name !== 'string') {
      throw new OmlangError('help() needs a name: help("reckon") or help("sort")', null, 'Runtime');
    }
    if (name.includes('.')) {
      const [head, tail] = name.split('.');
      const table = MODULES[head];
      const sub = table && typeof table === 'object' ? table[tail] : null;
      if (sub && typeof sub === 'object' && !Array.isArray(sub) && !sub[BUILTIN]) {
        return tail + ': ' + Object.keys(sub).sort().join(', ');
      }
      throw new OmlangError(`No help for '${name}'`, null, 'Runtime');
    }
    const table = MODULES[name];
    if (table && typeof table === 'object') {
      const names = [];
      const subs = [];
      for (const [key, value] of Object.entries(table)) {
        // a module function is an object too ({ [BUILTIN]: true, name, fn }),
        // so only an object that is not a builtin is a sub-module
        if (value && typeof value === 'object' && !Array.isArray(value) && !value[BUILTIN]) {
          subs.push([key, Object.keys(value).sort()]);
        } else {
          names.push(key);
        }
      }
      const lines = [name + ': ' + names.sort().join(', ')];
      for (const [subName, subNames] of subs.sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
        lines.push('  ' + name + '.' + subName + ': ' + subNames.join(', '));
      }
      return lines.join('\n');
    }
    if (Object.prototype.hasOwnProperty.call(std, name)) {
      return name + ': a global function';
    }
    throw new OmlangError(`No help for '${name}'`, null, 'Runtime');
  },
  // The engine's own sort (Timsort), the same rule the batch module uses.
  // The loop that was here was a bubble sort: O(n^2).
  sort: (arr) => {
    if (!Array.isArray(arr)) return arr;
    return [...arr].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  },
  
  // --- ADDED EXTENSIONS FOR ENGINE CAPABILITY ---
  print: (...args) => console.log(...args),
  
  ceil: (n) => Math.ceil(n),
  floor: (n) => Math.floor(n),
  max: (...args) => Math.max(...args),
  min: (...args) => Math.min(...args),
  random: () => Math.random(),
  number: (value) => {
    if (typeof value === 'number') return value;
    if (typeof value === 'boolean') return value ? 1 : 0;
    const text = String(value).trim();
    if (!text) return null;
    const parsed = Number(text);
    return Number.isNaN(parsed) ? null : parsed;
  },

  sqrt: (n) => Math.sqrt(n),
  

  // --- matrix helpers ---
  transpose: (matrix) => {
    if (!Array.isArray(matrix) || matrix.length === 0) return matrix;
    const rows = matrix.map((row) => (Array.isArray(row) ? row : [row]));
    const width = Math.max(...rows.map((row) => row.length));
    const out = [];
    for (let col = 0; col < width; col += 1) {
      const row = [];
      for (let r = 0; r < rows.length; r += 1) row.push(rows[r][col] === undefined ? 0 : rows[r][col]);
      out.push(row);
    }
    return markMatrix(out);
  },

  identity: (n) => {
    const size = Math.trunc(Number(n));
    if (!Number.isFinite(size) || size < 1) return markMatrix([]);
    const out = [];
    for (let r = 0; r < size; r += 1) {
      const row = [];
      for (let c = 0; c < size; c += 1) row.push(r === c ? 1 : 0);
      out.push(row);
    }
    return markMatrix(out);
  },

  determinant: (matrix) => {
    if (!Array.isArray(matrix) || matrix.length === 0) return 0;
    const rows = matrix.map((row) => row.slice());
    const size = rows.length;
    if (rows.some((row) => row.length !== size)) return null;
    let result = 1;
    for (let col = 0; col < size; col += 1) {
      let pivot = col;
      for (let r = col + 1; r < size; r += 1) {
        if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
      }
      if (rows[pivot][col] === 0) return 0;
      if (pivot !== col) {
        const swap = rows[col];
        rows[col] = rows[pivot];
        rows[pivot] = swap;
        result = -result;
      }
      result *= rows[col][col];
      for (let r = col + 1; r < size; r += 1) {
        const factor = rows[r][col] / rows[col][col];
        for (let k = col; k < size; k += 1) rows[r][k] -= factor * rows[col][k];
      }
    }
    return result;
  },


  // --- drawing ---
  size: (w, h) => {
    const scene = currentScene();
    if (typeof w === 'number' && typeof h === 'number') {
      scene.width = Math.max(1, Math.trunc(w));
      scene.height = Math.max(1, Math.trunc(h));
    }
    return null;
  },

  clear: (color) => {
    const scene = resetScene();
    scene.ops.push({ op: 'clear', args: [typeof color === 'string' ? color : null] });
    return null;
  },

  color: (value) => {
    pushOp('color', [typeof value === 'string' ? value : 'black']);
    return null;
  },

  rect: (x, y, w, h) => {
    pushOp('rect', [Number(x) || 0, Number(y) || 0, Number(w) || 0, Number(h) || 0]);
    return null;
  },

  circle: (x, y, r) => {
    pushOp('circle', [Number(x) || 0, Number(y) || 0, Number(r) || 0]);
    return null;
  },

  line: (x1, y1, x2, y2) => {
    pushOp('line', [Number(x1) || 0, Number(y1) || 0, Number(x2) || 0, Number(y2) || 0]);
    return null;
  },

  text: (value, x, y) => {
    pushOp('text', [String(value), Number(x) || 0, Number(y) || 0]);
    return null;
  },

  fixed: (value, places = 2) => {
    const count = Math.max(0, Math.min(20, Math.trunc(places ?? 2)));
    return Number(value).toFixed(count);
  },

  append_file: () => {
    throw new OmlangError('append_file() needs the terminal: a browser cannot save files.', null, 'Runtime');
  },

  exists: () => {
    throw new OmlangError('exists() needs the terminal: a browser cannot open files.', null, 'Runtime');
  },

  files: () => {
    throw new OmlangError('files() needs the terminal: a browser cannot list folders.', null, 'Runtime');
  },

  read: () => {
    throw new OmlangError(
      'read() needs the terminal: a browser cannot open files. Run this program with the omlang command.',
      null,
      'Runtime',
    );
  },

  write: () => {
    throw new OmlangError(
      'write() needs the terminal: a browser cannot save files. Run this program with the omlang command.',
      null,
      'Runtime',
    );
  },

  copy: (value) => {
    if (Array.isArray(value)) return value.slice();
    if (value && typeof value === 'object') return { ...value };
    return value;
  },

  now: () => Date.now(),
  sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // map, filter and reduce take a function, so the interpreter runs them
  // itself (callFunction -> callbackBuiltin); these names make them resolve.
  map: () => { throw new OmlangError('map() needs a function and a list', null, 'Runtime'); },
  filter: () => { throw new OmlangError('filter() needs a function and a list', null, 'Runtime'); },
  reduce: () => { throw new OmlangError('reduce() needs a function and a list', null, 'Runtime'); },
};
  
