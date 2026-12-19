import { BUILTIN } from './Values';
import { OmlangError } from './Errors';

// Each module file keeps its own small wrapper, as Charts.js and Turtle.js do.
const fn = (name, call) => ({ [BUILTIN]: true, name, fn: call });

// The browser engine runs a program in one synchronous pass, so it cannot
// wait for a network reply. Rather than block the tab or silently return an
// empty string, every call here says plainly where the module does work.
const explain = (name) => fn(`wire.${name}`, () => {
  throw new OmlangError(
    'wire works in the terminal compiler, not in the browser: a tab cannot wait for a reply',
    null,
    'Runtime',
  );
});

export const WIRE = {
  get: explain('get'),
  post: explain('post'),
  status: explain('status'),
  timeout: 10,
  maxBytes: 1000000,
};
