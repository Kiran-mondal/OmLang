// lib/omlang/Scene.js
// A run collects drawing commands instead of pixels, so the same program can be
// rendered by the IDE, exported as SVG, or ignored entirely.

export const DEFAULT_WIDTH = 480;
export const DEFAULT_HEIGHT = 320;

let active = null;

export function beginScene() {
  active = { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, ops: [] };
  return active;
}

export function currentScene() {
  if (!active) beginScene();
  return active;
}

export function endScene() {
  const scene = active;
  active = null;
  return scene;
}

export function pushOp(op, args) {
  const scene = currentScene();
  if (scene.ops.length >= 10000) return;   // a runaway loop must not eat the tab
  scene.ops.push({ op, args });
}

export function resetScene() {
  active = { width: active ? active.width : DEFAULT_WIDTH, height: active ? active.height : DEFAULT_HEIGHT, ops: [] };
  return active;
}
