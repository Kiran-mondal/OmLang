// lib/omlang/Errors.js
// Every error OmLang raises carries the line and column that caused it.

export class OmlangError extends Error {
  /**
   * @param {string} message
   * @param {{line:number,col:number}|null} token position of the offending token
   * @param {'Syntax'|'Runtime'|'Limit'} kind
   */
  constructor(message, token = null, kind = 'Runtime') {
    const where = token && token.line ? `line ${token.line}, column ${token.col}: ` : '';
    super(`[OmLang ${kind} Error] ${where}${message}`);
    this.raw = message;      // what `except e` binds
    this.name = 'OmlangError';
    this.kind = kind;
    this.line = token ? token.line : null;
    this.col = token ? token.col : null;
  }
}
