import { BUILTIN } from './Values';
import { pushOp } from './Scene';

// Each module file keeps its own small wrapper, as Charts.js and Turtle.js do.
const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

const line = (x1, y1, x2, y2) => pushOp('line', [x1, y1, x2, y2]);
const circle = (x, y, r) => pushOp('circle', [x, y, r]);
const ink = (colour) => { if (colour) pushOp('color', [colour]); };

const polygonPath = (points) => {
  for (let i = 0; i < points.length - 1; i += 1) {
    line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  }
  const first = points[0];
  const last = points[points.length - 1];
  line(last[0], last[1], first[0], first[1]);
};

export const GLYPH = {
  polygon: fn('glyph.polygon', (points, colour) => {
    if (!Array.isArray(points) || points.length < 2) return null;
    ink(colour);
    polygonPath(points);
    return null;
  }),

  star: fn('glyph.star', (cx, cy, outer, inner, points = 5, colour) => {
    ink(colour);
    const count = Math.max(3, Math.trunc(points));
    const path = [];
    for (let i = 0; i < count * 2; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI * i) / count - Math.PI / 2;
      path.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
    polygonPath(path);
    return null;
  }),

  arc: fn('glyph.arc', (cx, cy, radius, start = 0, end = 360, steps = 24, colour) => {
    ink(colour);
    const count = Math.max(2, Math.trunc(steps));
    const span = (end - start) / count;
    let previous = null;
    for (let i = 0; i <= count; i += 1) {
      const angle = ((start + span * i) * Math.PI) / 180;
      const point = [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
      if (previous) line(previous[0], previous[1], point[0], point[1]);
      previous = point;
    }
    return null;
  }),

  wedge: fn('glyph.wedge', (cx, cy, radius, start = 0, end = 90, steps = 18, colour) => {
    ink(colour);
    const count = Math.max(2, Math.trunc(steps));
    const span = (end - start) / count;
    let previous = null;
    for (let i = 0; i <= count; i += 1) {
      const angle = ((start + span * i) * Math.PI) / 180;
      const point = [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
      if (previous) line(previous[0], previous[1], point[0], point[1]);
      else line(cx, cy, point[0], point[1]);
      previous = point;
    }
    line(cx, cy, previous[0], previous[1]);
    return null;
  }),

  ring: fn('glyph.ring', (cx, cy, radius, thickness = 6, steps = 36, colour) => {
    ink(colour);
    const count = Math.max(8, Math.trunc(steps));
    for (let i = 0; i < count; i += 1) {
      const angle = (2 * Math.PI * i) / count;
      circle(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, thickness / 2);
    }
    return null;
  }),

  arrow: fn('glyph.arrow', (x1, y1, x2, y2, head = 12, colour) => {
    ink(colour);
    line(x1, y1, x2, y2);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    for (const turn of [(150 * Math.PI) / 180, (-150 * Math.PI) / 180]) {
      line(x2, y2, x2 + Math.cos(angle + turn) * head, y2 + Math.sin(angle + turn) * head);
    }
    return null;
  }),

  grid: fn('glyph.grid', (cols, rows, left, top, cell, gap = 0, colour) => {
    ink(colour);
    for (let r = 0; r < Math.trunc(rows); r += 1) {
      for (let c = 0; c < Math.trunc(cols); c += 1) {
        circle(left + c * (cell + gap), top + r * (cell + gap), cell / 6);
      }
    }
    return null;
  }),
};
