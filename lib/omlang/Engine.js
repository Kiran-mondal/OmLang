// lib/omlang/Engine.js
// Public entry point. Source text in, execution result out.
//   tokenize -> parse -> interpret

import { tokenize } from './Lexer';
import { parse } from './Parser';
import { interpret } from './Interpreter';
import { check } from './Checker';
import { OmlangError } from './Errors';

/**
 * Run OmLang source code.
 * @param {string} code
 * @returns {{success: boolean, result?: string, error?: string}}
 */
export function runOmLang(code) {
  if (!code || typeof code !== 'string' || code.trim() === '') {
    return { success: true, result: '' };
  }

  try {
    const tokens = tokenize(code);
    const ast = parse(tokens);
    check(ast);
    return { success: true, result: interpret(ast) };
  } catch (error) {
    if (error instanceof OmlangError) {
      return { success: false, error: error.message };
    }
    console.error('[Engine Crash Report]:', error);
    return {
      success: false,
      error: error && error.message ? error.message : '[Fatal Error] Application execution stopped safely.',
    };
  }
}
