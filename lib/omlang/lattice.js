import { BUILTIN, makeMatrix } from './Values';

// Each module file keeps its own small wrapper, as Charts.js and Turtle.js do.
const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

const asGrid = (value, side) => {
  if (!Array.isArray(value) || !value.length || !Array.isArray(value[0])) {
    throw new Error(`lattice needs a grid on the ${side}`);
  }
  return value;
};

export const LATTICE = {
  multiply: fn('lattice.multiply', (a, b) => {
    asGrid(a, 'left');
    asGrid(b, 'right');
    if (a[0].length !== b.length) {
      throw new Error(`Cannot multiply a ${a.length}x${a[0].length} grid by a ${b.length}x${b[0].length} one`);
    }
    return makeMatrix(a.map((row) => b[0].map((_, column) => row.reduce((total, cell, k) => total + cell * b[k][column], 0))));
  }),
  bias: fn('lattice.bias', (a, offsets) => {
    asGrid(a, 'left');
    const list = Array.isArray(offsets) ? offsets : [offsets];
    return makeMatrix(a.map((row) => row.map((cell, i) => cell + (i < list.length ? list[i] : list[list.length - 1]))));
  }),
  scale: fn('lattice.scale', (a, factor) => {
    asGrid(a, 'left');
    return makeMatrix(a.map((row) => row.map((cell) => cell * factor)));
  }),
  mapCells: fn('lattice.mapCells', (a, call) => {
    asGrid(a, 'left');
    return makeMatrix(a.map((row) => row.map((cell) => call.fn(cell))));
  }),
};
