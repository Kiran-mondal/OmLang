// lib/omlang/Values.js
// Shared value helpers: the matrix marker and its shape.

export const MATRIX_MARK = '__omlangMatrix__';

// A set: unique values, kept in the order they were first seen, so printing
// is the same in both engines.
export class OmSet {
  constructor(items = []) {
    const unique = [];
    for (const item of items) {
      if (!unique.includes(item)) unique.push(item);
    }
    this.items = unique;
  }
}

export const isSet = (value) => value instanceof OmSet;
export const BUILTIN = Symbol('builtin');

export const isMatrix = (value) => Array.isArray(value) && value[MATRIX_MARK] === true;

export function makeMatrix(rows) {
  Object.defineProperty(rows, MATRIX_MARK, { value: true, enumerable: false });
  return rows;
}

export function shape(matrix) {
  const rows = matrix.length;
  const cols = rows && Array.isArray(matrix[0]) ? matrix[0].length : 0;
  return [rows, cols];
}

export function sameShape(a, b) {
  const [ar, ac] = shape(a);
  const [br, bc] = shape(b);
  return ar === br && ac === bc;
}
