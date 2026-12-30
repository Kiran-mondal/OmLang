// Colours, one per kind of word, so a program reads like a sentence with
// parts of speech. Keywords are the grammar, builtins the standard library,
// modules the doors to it, and the name after `craft` is what you made.
const COLOURS = {
  keyword: '#ffc46b',   // amber - the grammar
  builtin: '#6ee7b7',   // mint - what the language gives you
  module: '#a78bfa',    // violet - the doors to it
  own: '#ff8fa3',       // rose - what you wrote
  name: '#88c0d0',      // ice blue - a variable, a name the program makes
  string: '#d9f99d',    // lime
  number: '#7dd3fc',    // sky
  comment: '#6b7280',   // slate
};

const KEYWORDS = new Set([
  'say', 'ask', 'when', 'elsewhen', 'otherwise', 'loop', 'each', 'repeat',
  'craft', 'give', 'halt', 'skip', 'fling', 'guard', 'oops', 'record',
  'grid', 'bring', 'take', 'pick', 'yes', 'no', 'nothing',
  'both', 'either', 'invert', 'till', 'among', 'weave',
]);

const MODULES = new Set([
  'reckon', 'chance', 'words', 'batch', 'mural', 'wander', 'palette', 'atlas',
  'json', 'regex', 'atoms', 'quanta', 'tally', 'heritage', 'wire', 'lattice',
  'glyph',
]);

const BUILTINS = new Set([
  'len', 'upper', 'lower', 'append', 'pop', 'sort', 'reverse', 'join', 'split',
  'replace', 'abs', 'floor', 'ceil', 'sqrt', 'max', 'min', 'pow', 'random',
  'now', 'copy', 'fixed', 'number', 'read', 'write', 'append_file', 'exists',
  'files', 'transpose', 'determinant', 'identity',
  'size', 'clear', 'color', 'rect', 'circle', 'line', 'text',
  'type', 'keys', 'values', 'has', 'get', 'set', 'add', 'union', 'intersect',
  'minus', 'map', 'filter', 'reduce', 'elapsed',
  'xor', 'nand', 'nor', 'xnor', 'buffer', 'implies', 'band', 'bor', 'bxor',
  'bnot', 'shl', 'shr',
]);

const WORD_START = /[A-Za-z_]/;
const DIGIT = /[0-9]/;

function escapeChar(ch) {
  if (ch === '&') return '&amp;';
  if (ch === '<') return '&lt;';
  if (ch === '>') return '&gt;';
  return ch;
}

function paint(text, colour) {
  return `<span style='color:${colour}'>${text}</span>`;
}

export function highlightCode(code) {
  if (!code) return '';
  let out = '';
  let i = 0;
  let afterCraft = false;

  // Names this file defines, so a paren-free call like `add 2, 3` is coloured
  // the same as `add(2, 3)`.
  const ownNames = new Set();
  const defined = /\b(?:craft|func)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
  let found = defined.exec(code);
  while (found) {
    ownNames.add(found[1]);
    found = defined.exec(code);
  }

  while (i < code.length) {
    const ch = code[i];

    if (ch === '/' && code[i + 1] === '/') {
      let stop = code.indexOf('\n', i);
      if (stop === -1) stop = code.length;
      out += paint(code.slice(i, stop).split('').map(escapeChar).join(''), COLOURS.comment);
      i = stop;
      afterCraft = false;
      continue;
    }

    if (ch === '"') {
      let stop = i + 1;
      while (stop < code.length && !(code[stop] === '"' && code[stop - 1] !== '\\')) stop += 1;
      stop = Math.min(stop + 1, code.length);
      out += paint(code.slice(i, stop).split('').map(escapeChar).join(''), COLOURS.string);
      i = stop;
      afterCraft = false;
      continue;
    }

    if (DIGIT.test(ch)) {
      let stop = i;
      while (stop < code.length && (DIGIT.test(code[stop]) || code[stop] === '.')) stop += 1;
      out += paint(code.slice(i, stop), COLOURS.number);
      i = stop;
      afterCraft = false;
      continue;
    }

    if (WORD_START.test(ch)) {
      let stop = i;
      while (stop < code.length && /[A-Za-z0-9_]/.test(code[stop])) stop += 1;
      const word = code.slice(i, stop);

      let lookahead = stop;
      while (lookahead < code.length && /\s/.test(code[lookahead])) lookahead += 1;
      const called = code[lookahead] === '(';

      let colour = null;
      if (KEYWORDS.has(word)) {
        colour = COLOURS.keyword;
      } else if (afterCraft) {
        colour = COLOURS.own;
      } else if (MODULES.has(word)) {
        colour = COLOURS.module;
      } else if (ownNames.has(word)) {
        colour = COLOURS.own;
      } else if (BUILTINS.has(word) || called) {
        colour = COLOURS.builtin;
      } else {
        // a plain name — a variable — had no colour at all and came out in
        // the page's white, which glared on a dark screen
        colour = COLOURS.name;
      }

      out += colour ? paint(word, colour) : word;
      afterCraft = word === 'craft' || word === 'func';
      i = stop;
      continue;
    }

    out += escapeChar(ch);
    if (!/\s/.test(ch)) afterCraft = false;
    i += 1;
  }

  return out;
}
