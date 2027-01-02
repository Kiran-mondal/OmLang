// lib/omlang/Lexer.js
// Turns OmLang source text into tokens. Every token carries its line and column.

import { OmlangError } from './Errors';

// Every keyword is OmLang's own word; none is a keyword in another language.
export const KEYWORDS = new Set([
  'say', 'ask', 'when', 'elsewhen', 'otherwise', 'loop', 'each', 'repeat',
  'craft', 'give', 'halt', 'skip', 'fling', 'guard', 'oops', 'record',
  'grid', 'bring', 'take', 'yes', 'no', 'nothing',
  'both', 'either', 'invert', 'till', 'among', 'pick', 'weave', 'trace']);

const TWO_CHAR_OPS = new Set(['==', '!=', '<=', '>=', '&&', '||']);
const ONE_CHAR_OPS = new Set(['+', '-', '*', '/', '%', '<', '>', '=', '!']);
const PUNCTUATION = new Set(['(', ')', '[', ']', '{', '}', ',', '.', ':', '|']);

const ESCAPES = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'" };

const isDigit = (ch) => ch >= '0' && ch <= '9';
const isIdentStart = (ch) => /[A-Za-z_]/.test(ch);
const isIdentPart = (ch) => /[A-Za-z0-9_]/.test(ch);

/**
 * @param {string} source
 * @returns {Array<{type:string, value:any, line:number, col:number}>}
 */
export function tokenize(source) {
  const tokens = [];
  const length = source.length;
  let i = 0;
  let line = 1;
  let col = 1;
  // Newlines inside ( ) and [ ] do not end a statement, so they are not emitted.
  let bracketDepth = 0;

  const push = (type, value, l, c) => tokens.push({ type, value, line: l, col: c });

  while (i < length) {
    const ch = source[i];

    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i += 1;
      col += 1;
      continue;
    }

    if (ch === '\n') {
      const last = tokens[tokens.length - 1];
      if (bracketDepth === 0 && last && last.type !== 'NEWLINE') push('NEWLINE', '\n', line, col);
      line += 1;
      col = 1;
      i += 1;
      continue;
    }

    if (ch === '/' && source[i + 1] === '/') {
      while (i < length && source[i] !== '\n') {
        i += 1;
        col += 1;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      const startLine = line;
      const startCol = col;
      const quote = ch;
      let value = '';
      let closed = false;
      i += 1;
      col += 1;

      while (i < length) {
        const c = source[i];
        if (c === '\\') {
          const escaped = source[i + 1];
          if (escaped === undefined) break;
          value += Object.prototype.hasOwnProperty.call(ESCAPES, escaped) ? ESCAPES[escaped] : escaped;
          i += 2;
          col += 2;
          continue;
        }
        if (c === quote) {
          i += 1;
          col += 1;
          closed = true;
          break;
        }
        if (c === '\n') break;
        value += c;
        i += 1;
        col += 1;
      }

      if (!closed) {
        throw new OmlangError('Unterminated string literal', { line: startLine, col: startCol }, 'Syntax');
      }
      push('STRING', value, startLine, startCol);
      continue;
    }

    if (isDigit(ch)) {
      const startLine = line;
      const startCol = col;
      let raw = '';
      while (i < length && isDigit(source[i])) {
        raw += source[i];
        i += 1;
        col += 1;
      }
      if (source[i] === '.' && isDigit(source[i + 1] || '')) {
        raw += '.';
        i += 1;
        col += 1;
        while (i < length && isDigit(source[i])) {
          raw += source[i];
          i += 1;
          col += 1;
        }
      }
      // Exponent form, matching the terminal engine: 6.626e-34
      if (source[i] === 'e' || source[i] === 'E') {
        let j = i + 1;
        let exponent = 'e';
        if (source[j] === '+' || source[j] === '-') {
          exponent += source[j];
          j += 1;
        }
        if (isDigit(source[j] || '')) {
          while (j < length && isDigit(source[j])) {
            exponent += source[j];
            j += 1;
          }
          col += j - i;
          i = j;
          raw += exponent;
        }
      }
      // A whole literal is a whole number: exact at any size. Beyond the
      // safe range a Number would round (9007199254740993 -> ...992), so a
      // big whole literal is a BigInt instead.
      const plain = /^[0-9]+$/.test(raw);
      const value = plain && !Number.isSafeInteger(Number(raw)) ? BigInt(raw) : Number(raw);
      push('NUMBER', value, startLine, startCol);
      continue;
    }

    if (isIdentStart(ch)) {
      const startLine = line;
      const startCol = col;
      let word = '';
      while (i < length && isIdentPart(source[i])) {
        word += source[i];
        i += 1;
        col += 1;
      }
      push(KEYWORDS.has(word) ? 'KEYWORD' : 'IDENT', word, startLine, startCol);
      continue;
    }

    const two = source.substr(i, 2);
    if (TWO_CHAR_OPS.has(two)) {
      push('OP', two, line, col);
      i += 2;
      col += 2;
      continue;
    }

    if (ONE_CHAR_OPS.has(ch)) {
      push('OP', ch, line, col);
      i += 1;
      col += 1;
      continue;
    }

    if (PUNCTUATION.has(ch)) {
      if (ch === '(' || ch === '[') bracketDepth += 1;
      if ((ch === ')' || ch === ']') && bracketDepth > 0) bracketDepth -= 1;
      push('PUNCT', ch, line, col);
      i += 1;
      col += 1;
      continue;
    }

    throw new OmlangError(`Unexpected character '${ch}'`, { line, col }, 'Syntax');
  }

  push('EOF', '', line, col);
  return tokens;
}
