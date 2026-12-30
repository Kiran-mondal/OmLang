// vscode/intelligence.js
// What the editor knows about a program without running it: red squiggles for
// mistakes, suggestions while typing, and a line of help when you hover a name.

const KEYWORDS = [
  'say', 'ask', 'when', 'elsewhen', 'otherwise', 'loop', 'repeat', 'each',
  'till', 'among', 'craft', 'give', 'fling', 'guard', 'oops', 'halt', 'skip',
  'record', 'grid', 'bring', 'take', 'pick', 'yes', 'no', 'nothing',
  'both', 'either', 'invert',
];

const BUILTIN_DOCS = {
  len: 'len(x) — the number of items in a list, or characters in a string.',
  append: 'append(list, value) — a new list with the value added at the end.',
  pop: 'pop(list) — a new list without its last item.',
  sort: 'sort(list) — a new list, smallest first.',
  reverse: 'reverse(list) — a new list, back to front.',
  join: 'join(list, separator) — the items joined into one string.',
  split: 'split(text, separator) — a list of the pieces.',
  upper: 'upper(text) — the text in capitals.',
  lower: 'lower(text) — the text in small letters.',
  replace: 'replace(text, find, with) — every match swapped out.',
  sqrt: 'sqrt(n) — the square root.',
  floor: 'floor(n) — the largest whole number below n.',
  ceil: 'ceil(n) — the smallest whole number above n.',
  abs: 'abs(n) — the distance from zero, never negative.',
  max: 'max(a, b) — the larger of the two.',
  min: 'min(a, b) — the smaller of the two.',
  pow: 'pow(a, b) — a raised to the power b.',
  random: 'random() — a number between 0 and 1.',
  now: 'now() — the current time in milliseconds.',
  copy: 'copy(value) — an independent copy, so changing one does not change the other.',
  fixed: 'fixed(n, places) — the number written with exactly that many decimal places.',
  size: 'size(width, height) — the size of the drawing canvas.',
  clear: 'clear(colour) — fill the canvas.',
  color: 'color(ink) — the colour for the next shapes.',
  rect: 'rect(x, y, width, height) — a filled rectangle.',
  circle: 'circle(x, y, radius) — a filled circle.',
  line: 'line(x1, y1, x2, y2) — a straight line.',
  text: 'text(value, x, y) — words drawn on the canvas.',
  transpose: 'transpose(matrix) — rows become columns.',
  identity: 'identity(n) — the n by n identity matrix.',
  determinant: 'determinant(matrix) — the determinant of a square matrix.',
};

const MODULES = {
  math: 'math — pi, e, sqrt, abs, floor, ceil, round, sin, cos, tan, log, exp, pow, min, max, percent',
  random: 'random — random, int, choice, shuffle',
  string: 'string — upper, lower, trim, split, join, replace, contains, startsWith, endsWith, chars',
  list: 'list — len, push, pop, sort, reverse, sum, range, index, contains',
  chitra: 'chitra — bar, line, scatter: a chart with axes and labels',
  lekha: 'lekha — forward, turn, pen_up, pen_down, color, go, line_to: a pen that walks the canvas',
};

/** Identifiers that appear in the document, for suggestions. */
function namesIn(text) {
  const found = new Set();
  const pattern = /\b([A-Za-z_][A-Za-z0-9_]*)\b/g;
  let match = pattern.exec(text);
  while (match) {
    found.add(match[1]);
    match = pattern.exec(text);
  }
  return found;
}

/** Red squiggles: parse and check, never run. */
function diagnostics(engine, text) {
  const result = engine.checkSource(text);
  if (result.ok) return [];
  const { message, line, col } = result.error;
  const lineIndex = Math.max(0, (line || 1) - 1);
  return [
    {
      message,
      line: lineIndex,
      startChar: Math.max(0, (col || 1) - 1),
      endChar: Math.max(0, (col || 1) - 1) + 1,
      severity: result.error.kind === 'Limit' ? 'warning' : 'error',
    },
  ];
}

/** Suggestions for the word being typed. */
function completions(text, word) {
  const items = [];
  for (const [name, doc] of Object.entries(BUILTIN_DOCS)) {
    items.push({ label: name, kind: 'function', detail: doc });
  }
  for (const [name, doc] of Object.entries(MODULES)) {
    items.push({ label: name, kind: 'module', detail: doc });
  }
  for (const keyword of KEYWORDS) {
    items.push({ label: keyword, kind: 'keyword', detail: `the ${keyword} keyword` });
  }
  for (const name of namesIn(text)) {
    if (!items.some((item) => item.label === name)) {
      items.push({ label: name, kind: 'variable', detail: 'a name used in this file' });
    }
  }
  const prefix = (word || '').toLowerCase();
  return prefix ? items.filter((item) => item.label.toLowerCase().startsWith(prefix)) : items;
}

/** One line of help for the word under the cursor. */
function hover(word) {
  if (!word) return null;
  if (BUILTIN_DOCS[word]) return BUILTIN_DOCS[word];
  if (MODULES[word]) return MODULES[word];
  if (KEYWORDS.includes(word)) return `\`${word}\` — a keyword of OmLang.`;
  return null;
}

module.exports = { diagnostics, completions, hover, BUILTIN_DOCS, MODULES, KEYWORDS };
