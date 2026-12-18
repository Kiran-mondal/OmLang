// lib/omlang/Charts.js
// Charts drawn from the language's own primitives.
//
// There is no plotting library behind this: a list of numbers is measured,
// mapped onto a plot area with a linear scale, given ticks at round values, and
// then drawn as rectangles, lines or dots through the same scene the `rect`,
// `line` and `text` built-ins write to. The Python compiler implements the same
// arithmetic, so both engines produce identical scenes.

import { BUILTIN } from './Values';
import { pushOp, currentScene } from './Scene';

const DEFAULT_INK = '#58a6ff';
const AXIS_INK = '#8b949e';
const MARGIN_LEFT = 44;
const MARGIN_BOTTOM = 30;
const MARGIN_TOP = 18;
const MARGIN_RIGHT = 16;

const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });
const round2 = (value) => Math.round(value * 100) / 100;

const numbers = (values) =>
  Array.isArray(values) ? values.filter((v) => typeof v === 'number' && Number.isFinite(v)) : [];

function plotBox(scene) {
  return [
    MARGIN_LEFT,
    MARGIN_TOP,
    Math.max(1, scene.width - MARGIN_LEFT - MARGIN_RIGHT),
    Math.max(1, scene.height - MARGIN_TOP - MARGIN_BOTTOM),
  ];
}

function scale(value, lo, hi, start, length) {
  if (hi === lo) return start;
  return start + ((value - lo) / (hi - lo)) * length;
}

/** A round tick step (1, 2 or 5 times a power of ten) for this span. */
function niceStep(span, targetTicks = 4) {
  if (span <= 0) return 1;
  const rough = span / Math.max(1, targetTicks);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  for (const factor of [1, 2, 5, 10]) {
    if (factor * magnitude >= rough) return factor * magnitude;
  }
  return 10 * magnitude;
}

function ticks(lo, hi, target = 4) {
  const step = niceStep(hi - lo, target);
  if (step <= 0) return [lo];
  let start = step * Math.trunc(lo / step);
  if (start > lo) start -= step;
  const out = [];
  let value = start;
  let guard = 0;
  while (value <= hi + step * 0.5 && guard < 200) {
    if (value >= lo - step * 0.5) out.push(Number(value.toFixed(10)));
    value += step;
    guard += 1;
  }
  return out;
}

const trim = (value) => (Number.isInteger(value) ? String(value) : String(value));

/** Axes, ticks and labels. Returns the drawing box and the data range. */
function frame(values, ink) {
  const scene = currentScene();
  const [left, top, width, height] = plotBox(scene);
  const lo = values.length ? Math.min(...values) : 0;
  let hi = values.length ? Math.max(...values) : 1;
  if (hi === lo) hi = lo + 1;

  pushOp('color', [AXIS_INK]);
  pushOp('line', [left, top, left, top + height]);
  pushOp('line', [left, top + height, left + width, top + height]);

  for (const tick of ticks(lo, hi)) {
    const y = scale(tick, lo, hi, top + height, -height);
    pushOp('line', [left - 4, y, left, y]);
    pushOp('text', [trim(tick), left - 8, y - 7, 'right']);
  }

  pushOp('color', [ink]);
  return { left, top, width, height, lo, hi };
}

function bar(values, ink = DEFAULT_INK) {
  const data = numbers(values);
  if (!data.length) return null;
  const { left, top, width, height, lo, hi } = frame(data, ink);
  const slot = width / data.length;
  const barWidth = Math.max(1, slot * 0.7);
  const baseline = top + height;
  data.forEach((value, index) => {
    const x = left + slot * index + (slot - barWidth) / 2;
    const y = scale(value, lo, hi, baseline, -height);
    pushOp('rect', [round2(x), round2(y), round2(barWidth), round2(baseline - y)]);
  });
  return null;
}

function line(values, ink = DEFAULT_INK) {
  const data = numbers(values);
  if (data.length < 2) return null;
  const { left, top, width, height, lo, hi } = frame(data, ink);
  const step = width / (data.length - 1);
  const points = data.map((value, index) => [
    left + step * index,
    scale(value, lo, hi, top + height, -height),
  ]);
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    pushOp('line', [round2(x1), round2(y1), round2(x2), round2(y2)]);
  }
  return null;
}

function scatter(xs, ys, ink = DEFAULT_INK, radius = 4) {
  let dataX = numbers(xs);
  let dataY = numbers(ys);
  const count = Math.min(dataX.length, dataY.length);
  if (!count) return null;
  dataX = dataX.slice(0, count);
  dataY = dataY.slice(0, count);

  const { left, top, width, height, lo, hi } = frame(dataY, ink);
  const lowX = Math.min(...dataX);
  let highX = Math.max(...dataX);
  if (lowX === highX) highX = lowX + 1;

  for (let i = 0; i < count; i += 1) {
    const x = scale(dataX[i], lowX, highX, left, width);
    const y = scale(dataY[i], lo, hi, top + height, -height);
    pushOp('circle', [round2(x), round2(y), radius]);
  }
  return null;
}

export const CHART = {
  bar: fn('chart.bar', bar),
  line: fn('chart.line', line),
  scatter: fn('chart.scatter', scatter),
};
