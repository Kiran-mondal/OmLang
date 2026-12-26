// lib/omlang/stage.js
// Composing a picture: a background, a frame, a title, a caption, a legend.
// Every shape here is a line, a circle or a text, so it needs no new SVG
// support and the terminal engine records the same ops.

import { BUILTIN } from './Values';
import { pushOp, currentScene, resetScene } from './Scene';

const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

const canvas = () => {
  const scene = currentScene();
  return [scene.width, scene.height];
};

const ink = (colour) => {
  if (typeof colour === 'string' && colour) pushOp('color', [colour]);
};

export const SCENE = {
  background: fn('scene.background', (colour) => {
    const scene = resetScene();
    scene.ops.push({ op: 'clear', args: [typeof colour === 'string' ? colour : null] });
    return null;
  }),

  frame: fn('scene.frame', (x, y, w, h, colour) => {
    ink(colour);
    pushOp('line', [x, y, x + w, y]);
    pushOp('line', [x + w, y, x + w, y + h]);
    pushOp('line', [x + w, y + h, x, y + h]);
    pushOp('line', [x, y + h, x, y]);
    return null;
  }),

  divider: fn('scene.divider', (y, colour) => {
    const [width] = canvas();
    ink(colour);
    pushOp('line', [0, y, width, y]);
    return null;
  }),

  title: fn('scene.title', (words, colour) => {
    const [width] = canvas();
    ink(colour);
    pushOp('text', [String(words), width / 2, 28, 'center', 20]);
    return null;
  }),

  caption: fn('scene.caption', (words, colour) => {
    const [width, height] = canvas();
    ink(colour);
    pushOp('text', [String(words), width / 2, height - 12, 'center', 12]);
    return null;
  }),

  legend: fn('scene.legend', (names, inks) => {
    if (!Array.isArray(names)) return null;
    names.forEach((name, index) => {
      const colour = Array.isArray(inks) && index < inks.length ? inks[index] : null;
      ink(colour);
      pushOp('circle', [16 + index * 96, 18, 5]);
      pushOp('text', [String(name), 26 + index * 96, 22, 'left', 12]);
    });
    return null;
  }),
};
