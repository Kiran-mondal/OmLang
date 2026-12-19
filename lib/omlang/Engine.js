// lib/omlang/Engine.js
// Public entry point. Source text in, execution result out.
//   tokenize -> parse -> interpret

import { tokenize } from './Lexer';
import { parse } from './Parser';
import { interpret } from './Interpreter';
import { check } from './Checker';
import { resolveModule, moduleName } from './Modules';
import { beginScene, currentScene } from './Scene';
import { OmlangError } from './Errors';

/**
 * Run OmLang source code.
 * @param {string} code
 * @returns {{success: boolean, result?: string, error?: string}}
 */

/**
 * Wrap a resolver so each module is loaded once per run, and a module that
 * ends up importing itself is reported instead of recursing.
 */
export function createModuleLoader(resolve) {
  const cache = new Map();
  const loading = [];

  return function loadModule(path) {
    const name = moduleName(path);
    if (cache.has(name)) return cache.get(name);

    if (loading.includes(name)) {
      throw new OmlangError(`Circular import: ${[...loading, name].join(' -> ')}`, null, 'Runtime');
    }

    loading.push(name);
    let namespace = null;
    try {
      namespace = (resolve ? resolve(path) : null) || resolveModule(path);
    } finally {
      loading.pop();
    }

    if (!namespace) return null;
    cache.set(name, namespace);
    return namespace;
  };
}

export function runOmLang(code, options = {}) {
  const loader = options.loadModule || createModuleLoader(options.resolveModule);
  if (!code || typeof code !== 'string' || code.trim() === '') {
    return { success: true, result: '', scene: beginScene() };
  }

  try {
    const tokens = tokenize(code);
    const ast = parse(tokens);
    check(ast);
    beginScene();
    const result = interpret(ast, { ...options, loadModule: loader });
    return { success: true, result, scene: currentScene() };
  } catch (error) {
    if (error instanceof OmlangError) {
      // The program stopped because it needs a line typed into the terminal.
      // The host answers by running it again with one more line.
      if (error.needsInput) {
        return {
          success: false,
          needsInput: true,
          prompt: error.prompt || '',
          consumed: error.consumed || 0,
          scene: currentScene(),
        };
      }
      return { success: false, error: error.message, scene: currentScene() };
    }
    if (error instanceof RangeError) {
      // The parser and the checker are recursive; very deep nesting runs out of
      // stack. Report it as a language limit rather than an internal failure.
      return {
        success: false,
        error: '[OmLang Limit Error] Program is nested too deeply to parse.',
        scene: currentScene(),
      };
    }
    console.error('[Engine Crash Report]:', error);
    return {
      success: false,
      error: error && error.message ? error.message : '[Fatal Error] Application execution stopped safely.',
      scene: currentScene(),
    };
  }
}

/**
 * Run a module's source and return its top-level names, for `use "name"`.
 * @param {string} source
 * @param {object} options
 */
/**
 * Parse and check without running anything. The editor uses this for red
 * squiggles: a program should not have to execute to be told it is wrong.
 */
export function checkSource(code) {
  try {
    check(parse(tokenize(code)));
    return { ok: true };
  } catch (error) {
    if (error instanceof OmlangError) {
      return {
        ok: false,
        error: {
          message: error.raw ?? error.message,
          line: error.line || 1,
          col: error.col || 1,
          kind: error.kind,
        },
      };
    }
    if (error instanceof RangeError) {
      return { ok: false, error: { message: 'Program is nested too deeply to parse.', line: 1, col: 1, kind: 'Limit' } };
    }
    throw error;
  }
}

export function loadModuleSource(source, options = {}) {
  const loader = options.loadModule || createModuleLoader(options.resolveModule);
  const ast = parse(tokenize(source));
  check(ast);
  return interpret(ast, { ...options, loadModule: loader, capture: true });
}
