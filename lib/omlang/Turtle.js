// lib/omlang/Turtle.js
// A turtle that walks the scene, the way the teaching turtles do.
//
// State belongs to one run: the first call after a new scene starts puts the
// turtle at the bottom-left with the pen down and its nose pointing right.

import { BUILTIN } from './Values';
import { pushOp, currentScene } from './Scene';

const DEFAULT_INK = '#58a6ff';
const START_OFFSET = 24;

const state = {
  scene: null,
  x: 0,
  y: 0,
  heading: 0,
  pen: true,
  ink: DEFAULT_INK,
};

const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });
const round2 = (value) => Math.round(value * 100) / 100;
const isNum = (value) => typeof value === 'number' && Number.isFinite(value);

function home() {
  const scene = currentScene();
  if (state.scene === scene) return scene;
  state.scene = scene;
  state.x = START_OFFSET;
  state.y = scene.height - START_OFFSET;
  state.heading = 0;
  state.pen = true;
  state.ink = DEFAULT_INK;
  return scene;
}

export function resetTurtle() {
  state.scene = null;
}

function forward(distance) {
  home();
  if (!isNum(distance)) return null;
  const radians = (state.heading * Math.PI) / 180;
  const x0 = state.x;
  const y0 = state.y;
  const x1 = x0 + Math.cos(radians) * distance;
  const y1 = y0 - Math.sin(radians) * distance;
  if (state.pen) {
    pushOp('color', [state.ink]);
    pushOp('line', [round2(x0), round2(y0), round2(x1), round2(y1)]);
  }
  state.x = x1;
  state.y = y1;
  return null;
}

function back(distance) {
  return forward(isNum(distance) ? -distance : 0);
}

function turn(degrees) {
  home();
  if (isNum(degrees)) state.heading = (((state.heading + degrees) % 360) + 360) % 360;
  return null;
}

function right(degrees) {
  return turn(isNum(degrees) ? -degrees : 0);
}

function penUp() {
  home();
  state.pen = false;
  return null;
}

function penDown() {
  home();
  state.pen = true;
  return null;
}

function color(value) {
  home();
  if (typeof value === 'string') state.ink = value;
  return null;
}

function go(x, y) {
  home();
  if (isNum(x) && isNum(y)) {
    state.x = x;
    state.y = y;
  }
  return null;
}

function lineTo(x, y) {
  home();
  if (!isNum(x) || !isNum(y)) return null;
  const x0 = state.x;
  const y0 = state.y;
  if (state.pen) {
    pushOp('color', [state.ink]);
    pushOp('line', [round2(x0), round2(y0), round2(x), round2(y)]);
  }
  state.x = x;
  state.y = y;
  return null;
}

function position() {
  home();
  return [state.x, state.y];
}

function heading() {
  home();
  return state.heading;
}

export const TURTLE = {
  forward: fn('turtle.forward', forward),
  back: fn('turtle.back', back),
  turn: fn('turtle.turn', turn),
  right: fn('turtle.right', right),
  pen_up: fn('turtle.pen_up', penUp),
  pen_down: fn('turtle.pen_down', penDown),
  color: fn('turtle.color', color),
  go: fn('turtle.go', go),
  line_to: fn('turtle.line_to', lineTo),
  position: fn('turtle.position', position),
  heading: fn('turtle.heading', heading),
};
