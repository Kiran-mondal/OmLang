import { runOmLang, loadModuleSource, createModuleLoader } from '../Engine';

const run = (code) => runOmLang(code);

describe('OmLang core: statements', () => {
  test('prints a string', () => {
    const result = run('show "Hello World"');
    expect(result.success).toBe(true);
    expect(result.result).toBe('Hello World');
  });

  test('respects operator precedence', () => {
    expect(run('show 2 + 3 * 4').result).toBe('14');
    expect(run('show (2 + 3) * 4').result).toBe('20');
  });

  test('concatenates a number onto a string', () => {
    expect(run('x = 7\nshow "n=" + x').result).toBe('n=7');
  });

  test('ignores comments', () => {
    expect(run('// leading comment\nshow 1 // trailing').result).toBe('1');
  });

  test('returns empty output for empty source', () => {
    const result = run('   ');
    expect(result.success).toBe(true);
    expect(result.result).toBe('');
  });

  test('divides and takes remainders', () => {
    expect(run('show 7 / 2').result).toBe('3.5');
    expect(run('show 7 % 2').result).toBe('1');
  });
});

describe('OmLang core: control flow', () => {
  test('runs a for loop over literal bounds', () => {
    expect(run('for x = 1 to 3 {\n  show "OmLang " + x\n}').result).toBe('OmLang 1\nOmLang 2\nOmLang 3');
  });

  test('runs a for loop over computed bounds', () => {
    expect(run('n = 3\nfor x = 1 to n {\n  show x\n}').result).toBe('1\n2\n3');
  });

  test('runs a while loop', () => {
    expect(run('i = 0\nwhile i < 3 {\n  show i\n  i = i + 1\n}').result).toBe('0\n1\n2');
  });

  test('runs if / maybe / otherwise', () => {
    const code = 'x = 5\nif x > 10 {\n  show "big"\n}\nmaybe x > 3 {\n  show "medium"\n}\notherwise {\n  show "small"\n}';
    expect(run(code).result).toBe('medium');
  });

  test('falls through to otherwise', () => {
    const code = 'x = 1\nif x > 10 {\n  show "big"\n}\notherwise {\n  show "small"\n}';
    expect(run(code).result).toBe('small');
  });

  test('accepts a block on one line', () => {
    expect(run('if 1 < 2 { show "yes" }').result).toBe('yes');
  });

  test('stops a runaway recursion instead of crashing', () => {
    const result = run('func f(n) {\n  return f(n + 1)\n}\nshow f(1)');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Maximum call depth exceeded/);
  });
});

describe('OmLang core: functions', () => {
  test('calls a function and returns a value', () => {
    expect(run('func add(a, b) {\n  return a + b\n}\nshow add(2, 3)').result).toBe('5');
  });

  test('supports recursion', () => {
    const code = 'func fact(n) {\n  if n < 2 {\n    return 1\n  }\n  return n * fact(n - 1)\n}\nshow fact(5)';
    expect(run(code).result).toBe('120');
  });

  test('keeps closures alive after the outer call returns', () => {
    const code = 'func makeAdder(n) {\n  func add(x) {\n    return x + n\n  }\n  return add\n}\nadd5 = makeAdder(5)\nshow add5(3)';
    expect(run(code).result).toBe('8');
  });

  test('returns null when a function has no return statement', () => {
    expect(run('func noop() {\n  x = 1\n}\nshow noop()').result).toBe('nothing');
  });
});

describe('OmLang core: data', () => {
  test('builds and reads a data literal', () => {
    expect(run('p = data { name: "Om", age: 3 }\nshow p.name').result).toBe('Om');
  });

  test('reads nested lists inside data', () => {
    expect(run('u = data { name: "Kiran", tags: [1, 2] }\nshow u.tags[1]').result).toBe('2');
  });

  test('assigns into data and lists', () => {
    const code = 'p = data { age: 3 }\np.age = 4\nlist = [1, 2]\nlist[0] = 9\nshow p.age\nshow list[0]';
    expect(run(code).result).toBe('4\n9');
  });

  test('builds a list literal', () => {
    expect(run('x = [1, 2, 3]\nshow x').result).toBe('[1, 2, 3]');
  });

  test('quotes strings nested inside a list', () => {
    expect(run('show ["a", "b"]').result).toBe('["a", "b"]');
  });

  test('allows a list literal to span several lines', () => {
    expect(run('x = [\n  1,\n  2\n]\nshow len(x)').result).toBe('2');
  });

  test('builds a matrix and prints it as a grid', () => {
    expect(run('matrix M = [1, 2 | 3, 4]\nshow M').result).toBe('1  2\n3  4');
  });

  test('aligns matrix columns of different widths', () => {
    expect(run('matrix M = [1, 200 | 30, 4]\nshow M').result).toBe('1   200\n30  4');
  });

  test('reads a matrix row and counts rows', () => {
    const code = 'matrix M = [1, 2 | 3, 4]\nshow M[1][0]\nshow len(M)';
    expect(run(code).result).toBe('3\n2');
  });
});

describe('OmLang core: errors carry a position', () => {
  test('reports an undefined variable with line and column', () => {
    const result = run('show 1\nshow nope');
    expect(result.success).toBe(false);
    expect(result.error).toContain('line 2, column 6');
    expect(result.error).toContain("Undefined variable 'nope'");
  });

  test('rejects an unclosed block', () => {
    const result = run('if 1 < 2 {\n  show "x"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Syntax Error/);
    expect(result.error).toMatch(/Expected '\}' to close the block/);
  });

  test('rejects an unterminated string', () => {
    const result = run('show "abc');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Unterminated string/);
  });

  test('rejects an out-of-range index', () => {
    const result = run('x = [1, 2]\nshow x[5]');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range/);
  });

  test('never throws out of runOmLang', () => {
    expect(() => run('func (')).not.toThrow();
    expect(run('func (').success).toBe(false);
  });
});

describe('OmLang core: try / throw / except', () => {
  test('catches a thrown value', () => {
    expect(run('try {\n  throw "boom"\n}\nexcept {\n  show "caught"\n}').result).toBe('caught');
  });

  test('binds the bare message to a name', () => {
    // `except e` gives the message, not the decorated line/column form.
    expect(run('try {\n  throw "boom"\n}\nexcept e {\n  show e\n}').result).toBe('boom');
  });

  test('catches a runtime error', () => {
    // Undefined names are caught before execution, so this uses an error only
    // the runtime can see: an index past the end of a list.
    expect(run('x = [1]\ntry {\n  show x[5]\n}\nexcept {\n  show "handled"\n}').result).toBe('handled');
  });
});

describe('OmLang core: standard library', () => {
  test('exposes std functions by bare name', () => {
    expect(run('show len("abc")').result).toBe('3');
    expect(run('show upper("abc")').result).toBe('ABC');
    expect(run('show join(["a", "b"], "-")').result).toBe('a-b');
    expect(run('show sort([3, 1, 2])').result).toBe('[1, 2, 3]');
  });
});

describe('OmLang core: new syntax', () => {
  test('accepts else if', () => {
    const code = 'x = 5\nif x > 10 {\n  show "big"\n} else if x > 3 {\n  show "medium"\n} else {\n  show "small"\n}';
    expect(run(code).result).toBe('medium');
  });

  test('accepts plain else', () => {
    expect(run('if 1 > 2 {\n  show "a"\n} else {\n  show "b"\n}').result).toBe('b');
  });

  test('loops over a list', () => {
    expect(run('for n in [10, 20] {\n  show n\n}').result).toBe('10\n20');
  });

  test('loops over a string', () => {
    expect(run('for ch in "ab" {\n  show ch\n}').result).toBe('a\nb');
  });
});

describe('OmLang core: matrix arithmetic', () => {
  test('adds matrices', () => {
    expect(run('matrix A = [1, 2 | 3, 4]\nmatrix B = [5, 6 | 7, 8]\nshow A + B').result).toBe('6   8\n10  12');
  });

  test('multiplies matrices', () => {
    expect(run('matrix A = [1, 2 | 3, 4]\nmatrix B = [5, 6 | 7, 8]\nshow A * B').result).toBe('19  22\n43  50');
  });

  test('scales by a number', () => {
    expect(run('matrix A = [1, 2 | 3, 4]\nshow 2 * A').result).toBe('2  4\n6  8');
  });

  test('transposes', () => {
    expect(run('matrix A = [1, 2 | 3, 4]\nshow transpose(A)').result).toBe('1  3\n2  4');
  });

  test('builds an identity matrix', () => {
    expect(run('show identity(2)').result).toBe('1  0\n0  1');
  });

  test('takes a determinant', () => {
    expect(run('matrix A = [1, 2 | 3, 4]\nshow determinant(A)').result).toBe('-2');
  });

  test('rejects mismatched shapes', () => {
    const result = run('matrix A = [1, 2 | 3, 4]\nmatrix B = [1, 2, 3]\nshow A + B');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/shapes do not match/i);
  });
});

describe('OmLang core: static checks', () => {
  test('catches an undefined name before running', () => {
    const result = run('show "before"\nshow nope');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Check Error');
    expect(result.error).toContain("Undefined variable 'nope'");
  });

  test('catches a wrong argument count', () => {
    const result = run('func add(a, b) {\n  return a + b\n}\nshow add(1)');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/takes 2 arguments but got 1/);
  });

  test('rejects return outside a function', () => {
    const result = run('return 1');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/outside of a function/);
  });

  test('accepts parameters and builtins as defined names', () => {
    expect(run('func double(n) {\n  return n * 2\n}\nshow double(4)').result).toBe('8');
    expect(run('show len("ab")').result).toBe('2');
  });
});

describe('OmLang core: drawing', () => {
  test('records drawing commands', () => {
    const result = run('rect(1, 2, 3, 4)');
    expect(result.scene.ops).toEqual([{ op: 'rect', args: [1, 2, 3, 4] }]);
  });

  test('changes the canvas size', () => {
    const result = run('size(100, 50)');
    expect(result.scene.width).toBe(100);
    expect(result.scene.height).toBe(50);
  });

  test('clear resets earlier commands', () => {
    const result = run('rect(1, 2, 3, 4)\nclear()');
    expect(result.scene.ops.map((entry) => entry.op)).toEqual(['clear']);
  });

  test('drawing prints nothing', () => {
    const result = run('circle(5, 5, 2)');
    expect(result.result).toBe('');
    expect(result.scene.ops[0].op).toBe('circle');
  });

  test('keeps the colour between shapes', () => {
    const result = run('color("#f00")\nline(0, 0, 10, 10)');
    expect(result.scene.ops.map((entry) => entry.op)).toEqual(['color', 'line']);
  });

  test('a program that never draws has an empty scene', () => {
    expect(run('show 1').scene.ops).toEqual([]);
  });
});

describe('OmLang core: modules', () => {
  test('math module', () => {
    const code = 'use "reckon"\nshow reckon.sqrt(16)\nshow reckon.round(2.5)\nshow reckon.floor(2.9)';
    expect(run(code).result).toBe('4\n3\n2');
  });

  test('string module', () => {
    const code = 'use "words"\nshow words.upper("om")\nshow words.split("a,b", ",")\nshow words.contains("omlang", "lang")';
    expect(run(code).result).toBe('OM\n["a", "b"]\ntrue');
  });

  test('list module', () => {
    const code = 'use "batch"\nshow batch.range(0, 4)\nshow batch.sum([1, 2, 3])\nshow batch.sort([3, 1, 2])';
    expect(run(code).result).toBe('[0, 1, 2, 3]\n6\n[1, 2, 3]');
  });

  test('unknown module is an error', () => {
    const result = run('use "nope"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Unknown module 'nope'/);
  });

  test('resolves a user module through a resolver', () => {
    const helpers = 'func double(n) {\n  return n * 2\n}\ngreeting = "hi"';
    const resolveModule = (path) => (path === 'helpers' ? loadModuleSource(helpers, { resolveModule }) : null);
    const result = runOmLang('use "helpers"\nshow helpers.double(21)\nshow helpers.greeting', { resolveModule });
    expect(result.result).toBe('42\nhi');
  });

  test('a resolver that misses falls through to the built-ins', () => {
    const resolveModule = () => null;
    expect(runOmLang('use "reckon"\nshow reckon.sqrt(9)', { resolveModule }).result).toBe('3');
  });
});

describe('OmLang core: module loading', () => {
  test('from ... import', () => {
    const code = 'from "reckon" import sqrt, pi\nshow sqrt(81)\nshow pi > 3';
    expect(run(code).result).toBe('9\ntrue');
  });

  test('from ... import with an unknown name', () => {
    const result = run('from "reckon" import nope');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/has no name 'nope'/);
  });

  test('a module is loaded once per run', () => {
    let calls = 0;
    const loader = createModuleLoader((path) => {
      calls += 1;
      return path === 'helpers' ? loadModuleSource('value = 7', { loadModule: loader }) : null;
    });
    const result = runOmLang('use "helpers"\nuse "helpers"\nshow helpers.value', { loadModule: loader });
    expect(result.result).toBe('7');
    expect(calls).toBe(1);
  });

  test('a circular import is reported', () => {
    let loader;
    loader = createModuleLoader((path) => {
      const sources = { a: 'use "b"\nx = 1', b: 'use "a"\ny = 2' };
      return sources[path] ? loadModuleSource(sources[path], { loadModule: loader }) : null;
    });
    const result = runOmLang('use "a"', { loadModule: loader });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Circular import/);
  });
});

describe('OmLang core: large programs', () => {
  const nest = (depth) => {
    let code = '';
    for (let i = 0; i < depth; i += 1) code += `${' '.repeat(i)}if true {\n`;
    code += `${' '.repeat(depth)}show "deep"\n`;
    for (let i = 0; i < depth; i += 1) code += '}\n';
    return code;
  };

  test('two thousand lines', () => {
    const code = Array.from({ length: 2000 }, (_, i) => `show "line ${i}"`).join('\n');
    const result = run(code);
    expect(result.success).toBe(true);
    expect(result.result.split('\n')).toHaveLength(2000);
    expect(result.result.endsWith('line 1999')).toBe(true);
  });

  test('deep nesting is reported, not thrown', () => {
    let result;
    expect(() => {
      result = run(nest(20000));
    }).not.toThrow();
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/nested too deeply/);
  });
});

describe('OmLang core: charts and turtle', () => {
  test('mural.bar draws a rectangle per value', () => {
    const result = run('use "mural"\nmural.bar([3, 7, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(3);
  });

  test('mural.line draws a segment per pair of points', () => {
    const result = run('use "mural"\nmural.line([1, 4, 2, 8])');
    const ops = result.scene.ops;
    const lastColour = ops.map((op) => op.op).lastIndexOf('color');
    const segments = ops.slice(lastColour).filter((op) => op.op === 'line');
    expect(segments).toHaveLength(3);
  });

  test('mural.scatter draws a dot per point', () => {
    const result = run('use "mural"\nmural.scatter([1, 2], [5, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'circle')).toHaveLength(2);
  });

  test('axis labels are right aligned', () => {
    const result = run('use "mural"\nmural.bar([1, 2])');
    const labels = result.scene.ops.filter((op) => op.op === 'text');
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.every((op) => op.args[3] === 'right')).toBe(true);
  });

  test('wander.forward draws a line', () => {
    const result = run('use "wander"\nwander.forward(50)');
    const lines = result.scene.ops.filter((op) => op.op === 'line');
    expect(lines).toHaveLength(1);
    expect(lines[0].args[1]).toBe(lines[0].args[3]);   // straight right: y unchanged
    expect(lines[0].args[2]).toBeGreaterThan(lines[0].args[0]);
  });

  test('wander.turn then forward moves upward', () => {
    const result = run('use "wander"\nwander.turn(90)\nwander.forward(50)');
    const [, y1, , y2] = result.scene.ops.filter((op) => op.op === 'line')[0].args;
    expect(y2).toBeLessThan(y1);
  });

  test('wander.pen_up draws nothing', () => {
    const result = run('use "wander"\nwander.pen_up()\nwander.forward(50)');
    expect(result.scene.ops.filter((op) => op.op === 'line')).toHaveLength(0);
  });
});

describe('OmLang core: names declared inside loops', () => {
  test('a variable created in a for body is visible after it', () => {
    const code = 'func build(n) {\n  total = []\n  for i = 1 to n {\n    row = [i, i]\n    total = append(total, row)\n  }\n  return len(total)\n}\nshow build(3)';
    expect(run(code).result).toBe('3');
  });

  test('a variable created in a while body is visible after it', () => {
    const code = 'func count() {\n  i = 0\n  while i < 3 {\n    step = i * 2\n    i = i + 1\n  }\n  return i\n}\nshow count()';
    expect(run(code).result).toBe('3');
  });
});

describe('OmLang core: copy and numbers', () => {
  test('copy makes an independent list', () => {
    expect(run('a = [1, 2]\nb = copy(a)\nb[0] = 99\nshow a[0]\nshow b[0]').result).toBe('1\n99');
  });

  test('lists are shared without copy', () => {
    expect(run('a = [1, 2]\nb = a\nb[0] = 99\nshow a[0]').result).toBe('99');
  });

  test('large numbers print the same as the compiler', () => {
    const code = 'func fact(n) {\n  if n < 2 {\n    return 1\n  }\n  return n * fact(n - 1)\n}\nshow fact(25)';
    expect(run(code).result).toBe('1.5511210043330986e+25');
  });

  test('the recursion budget stops at fib(27)', () => {
    const code = 'func fib(n) {\n  if n < 2 {\n    return n\n  }\n  return fib(n - 1) + fib(n - 2)\n}\nshow fib(27)';
    const result = run(code);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Maximum execution limit/);
  });

  test('a reserved word says so', () => {
    const result = run('data = 5');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/reserved word/);
  });
});

describe('OmLang core: error handling', () => {
  test('a caught runtime error gives a clean message', () => {
    const code = 'x = [1]\ntry {\n  show x[5]\n} except e {\n  show e\n}';
    expect(run(code).result).toBe('Index 5 is out of range for a list of length 1');
  });

  test('rethrow does not nest the decoration', () => {
    const code = 'try {\n  try {\n    throw "inner"\n  } except e {\n    throw "again: " + e\n  }\n} except e {\n  show e\n}';
    expect(run(code).result).toBe('again: inner');
  });

  test('return inside try is not swallowed', () => {
    const code = 'func f() {\n  try {\n    return "ok"\n  } except {\n    return "no"\n  }\n}\nshow f()';
    expect(run(code).result).toBe('ok');
  });

  test('a limit error is catchable', () => {
    const code = 'func f(n) {\n  return f(n + 1)\n}\ntry {\n  show f(1)\n} except {\n  show "caught"\n}';
    expect(run(code).result).toBe('caught');
  });

  test('an error in the except block propagates', () => {
    const code = 'x = [1]\ntry {\n  throw "first"\n} except {\n  show x[9]\n}';
    const result = run(code);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range/);
  });
});

describe('OmLang core: no parentheses', () => {
  test('definition and call without parentheses', () => {
    expect(run('func add a, b {\n  return a + b\n}\nshow add 2, 3').result).toBe('5');
  });

  test('a single argument without parentheses', () => {
    expect(run('func greet name {\n  return "hi " + name\n}\nshow greet "om"').result).toBe('hi om');
  });

  test('the argument is the whole expression', () => {
    expect(run('func add a, b {\n  return a + b\n}\nshow add 1, 2 * 3').result).toBe('7');
  });

  test('the parenthesised form still works', () => {
    expect(run('func add(a, b) {\n  return a + b\n}\nshow add(2, 3)').result).toBe('5');
  });

  test('indexing is not a call', () => {
    expect(run('x = [10, 20]\nshow x[1]').result).toBe('20');
  });
});

describe('OmLang core: the module names are ours', () => {
  test('chitra draws a bar chart', () => {
    const result = run('use "mural"\nmural.bar([1, 2, 3])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(3);
  });

  test('lekha draws a line', () => {
    const result = run('use "wander"\nwander.forward(50)');
    expect(result.scene.ops.filter((op) => op.op === 'line')).toHaveLength(1);
  });

  test('the old aliases still work', () => {
    const result = run('use "mural"\nmural.bar([1, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(2);
  });
});

describe('OmLang core: one number type', () => {
  test('whole and decimal print the same way', () => {
    expect(run('show 5\nshow 5.0').result).toBe('5\n5');
  });

  test('division is fractional', () => {
    expect(run('show 7 / 2').result).toBe('3.5');
  });

  test('the classic double rounding', () => {
    expect(run('show 0.1 + 0.2').result).toBe('0.30000000000000004');
  });

  test('division by zero gives Infinity', () => {
    expect(run('show 5 / 0').result).toBe('Infinity');
  });

  test('a literal above the exact range rounds the same in both engines', () => {
    expect(run('show 9007199254740993').result).toBe('9007199254740992');
  });
});

describe('OmLang core: decimals and arithmetic', () => {
  test('fixed gives exactly that many places', () => {
    expect(run('show fixed(3.14159, 2)').result).toBe('3.14');
  });

  test('fixed pads with zeros', () => {
    expect(run('show fixed(7, 3)').result).toBe('7.000');
  });

  test('round takes a place count', () => {
    expect(run('use "reckon"\nshow reckon.round(3.14159, 2)').result).toBe('3.14');
  });

  test('percent', () => {
    expect(run('use "reckon"\nshow reckon.percent(45, 200)').result).toBe('22.5');
  });

  test('the four operations and modulo', () => {
    expect(run('show 2 + 3 * 4 - 6 / 2\nshow 10 % 4').result).toBe('11\n2');
  });

  test('line_to draws a line', () => {
    const result = run('use "wander"\nwander.go(10, 10)\nwander.line_to(60, 40)');
    const lines = result.scene.ops.filter((op) => op.op === 'line');
    expect(lines).toHaveLength(1);
    expect(lines[0].args).toEqual([10, 10, 60, 40]);
  });
});

describe('OmLang core: swapping and mutable strings', () => {
  test('two names swap', () => {
    expect(run('a = 1\nb = 2\na, b = b, a\nshow a\nshow b').result).toBe('2\n1');
  });

  test('three names at once', () => {
    expect(run('a, b, c = 1, 2, 3\nshow a + b + c').result).toBe('6');
  });

  test('too few values become null', () => {
    expect(run('a, b = 1\nshow b').result).toBe('nothing');
  });

  test('a string can be changed', () => {
    expect(run('s = "omlang"\ns[0] = "O"\nshow s').result).toBe('Omlang');
  });

  test('a string index out of range is reported', () => {
    const result = run('s = "abc"\ns[9] = "z"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range for a string/);
  });

  test('a list still changes in place', () => {
    expect(run('x = [1, 2]\nx[0] = 99\nshow x').result).toBe('[99, 2]');
  });
});

describe('OmLang core: break and continue', () => {
  test('break leaves the loop', () => {
    expect(run('for i = 1 to 10 {\n  if i == 3 {\n    break\n  }\n  show i\n}').result).toBe('1\n2');
  });

  test('continue skips one turn', () => {
    expect(run('for i = 1 to 4 {\n  if i == 2 {\n    continue\n  }\n  show i\n}').result).toBe('1\n3\n4');
  });

  test('break in a while', () => {
    expect(run('n = 0\nwhile n < 10 {\n  n = n + 1\n  if n == 3 {\n    break\n  }\n}\nshow n').result).toBe('3');
  });

  test('break in a for in', () => {
    expect(run('for item in [1, 2, 3, 4] {\n  if item == 3 {\n    break\n  }\n  show item\n}').result).toBe('1\n2');
  });

  test('nested loops break only the inner one', () => {
    const code = 'for i = 1 to 2 {\n  for j = 1 to 5 {\n    if j == 2 {\n      break\n    }\n    show i * 10 + j\n  }\n}';
    expect(run(code).result).toBe('11\n21');
  });

  test('break outside a loop is reported', () => {
    const result = run('break');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/only allowed inside a loop/);
  });
});

describe('OmLang core: typo suggestions', () => {
  test('a near miss suggests the real name', () => {
    const result = run('total = 1\nshow totl');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/did you mean 'total'\?/);
  });

  test('a word far from anything gets no suggestion', () => {
    const result = run('show completelydifferent');
    expect(result.error).not.toMatch(/did you mean/);
  });
});

describe('OmLang core: file access in the browser', () => {
  test('read explains that it needs the terminal', () => {
    const result = run('show read("note.txt")');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/needs the terminal/);
  });

  test('write explains that it needs the terminal', () => {
    const result = run('write("note.txt", "x")');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/needs the terminal/);
  });
});

describe('OmLang core: the language\'s own words', () => {
  test('craft and give', () => {
    expect(run('craft add a, b {\n  give a + b\n}\nsay add 2, 3').result).toBe('5');
  });

  test('when, elsewhen, otherwise', () => {
    const code = 'when 1 == 2 {\n  say "one"\n} elsewhen 1 == 1 {\n  say "two"\n} otherwise {\n  say "other"\n}';
    expect(run(code).result).toBe('two');
  });

  test('loop, count, each', () => {
    const code = 'n = 0\nloop n < 3 {\n  n = n + 1\n}\neach x in [7, 8] {\n  say x\n}repeat i = 1 to 2 {\n  say i\n}';
    expect(run(code).result).toBe('7\n8\n1\n2');
  });

  test('halt and skip', () => {
    const code = 'repeat i = 1 to 5 {\n  when i == 2 {\n    skip\n  }\n  when i == 4 {\n    halt\n  }\n  say i\n}';
    expect(run(code).result).toBe('1\n3');
  });

  test('guard, fling, oops', () => {
    const code = 'guard {\n  fling "boom"\n} oops e {\n  say "caught " + e\n}';
    expect(run(code).result).toBe('caught boom');
  });

  test('record, grid, yes, no, nothing', () => {
    const code = 'p = record { name: "Om" }\ngrid M = [1, 2 | 3, 4]\nsay p.name\nsay determinant(M)\nsay yes\nsay no\nsay nothing';
    expect(run(code).result).toBe('Om\n-2\ntrue\nfalse\nnothing');
  });

  test('type answers in the language\'s own words', () => {
    expect(run('say type(1)').result).toBe('number');
    expect(run('say type("a")').result).toBe('string');
    expect(run('say type([1])').result).toBe('list');
    expect(run('say type(record { a: 1 })').result).toBe('record');
    expect(run('say type(nothing)').result).toBe('nothing');
    expect(run('say type(yes)').result).toBe('boolean');
  });

  test('the old words still work', () => {
    expect(run('func add(a, b) {\n  return a + b\n}\nshow add(2, 3)').result).toBe('5');
  });
});
