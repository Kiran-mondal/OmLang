import { runOmLang, loadModuleSource, createModuleLoader } from '../Engine';

const run = (code) => runOmLang(code);

describe('OmLang core: statements', () => {
  test('prints a string', () => {
    const result = run('say "Hello World"');
    expect(result.success).toBe(true);
    expect(result.result).toBe('Hello World');
  });

  test('respects operator precedence', () => {
    expect(run('say 2 + 3 * 4').result).toBe('14');
    expect(run('say (2 + 3) * 4').result).toBe('20');
  });

  test('concatenates a number onto a string', () => {
    expect(run('x = 7\nsay "n=" + x').result).toBe('n=7');
  });

  test('ignores comments', () => {
    expect(run('// leading comment\nsay 1 // trailing').result).toBe('1');
  });

  test('returns empty output repeat empty source', () => {
    const result = run('   ');
    expect(result.success).toBe(true);
    expect(result.result).toBe('');
  });

  test('divides both takes remainders', () => {
    expect(run('say 7 / 2').result).toBe('3.5');
    expect(run('say 7 % 2').result).toBe('1');
  });
});

describe('OmLang core: control flow', () => {
  test('runs a repeat loop over literal bounds', () => {
    expect(run('repeat x = 1 till 3 {\n  say "OmLang " + x\n}').result).toBe('OmLang 1\nOmLang 2\nOmLang 3');
  });

  test('runs a repeat loop over computed bounds', () => {
    expect(run('n = 3\nrepeat x = 1 till n {\n  say x\n}').result).toBe('1\n2\n3');
  });

  test('runs a loop loop', () => {
    expect(run('i = 0\nloop i < 3 {\n  say i\n  i = i + 1\n}').result).toBe('0\n1\n2');
  });

  test('runs when / elsewhen / otherwise', () => {
    const code = 'x = 5\nwhen x > 10 {\n  say "big"\n}\nelsewhen x > 3 {\n  say "medium"\n}\notherwise {\n  say "small"\n}';
    expect(run(code).result).toBe('medium');
  });

  test('falls through till otherwise', () => {
    const code = 'x = 1\nwhen x > 10 {\n  say "big"\n}\notherwise {\n  say "small"\n}';
    expect(run(code).result).toBe('small');
  });

  test('accepts a block on one line', () => {
    expect(run('when 1 < 2 { say "yes" }').result).toBe('yes');
  });

  test('stops a runaway recursion instead of crashing', () => {
    const result = run('craft f(n) {\n  give f(n + 1)\n}\nsay f(1)');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Maximum call depth exceeded/);
  });
});

describe('OmLang core: functions', () => {
  test('calls a function both returns a value', () => {
    expect(run('craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)').result).toBe('5');
  });

  test('supports recursion', () => {
    const code = 'craft fact(n) {\n  when n < 2 {\n    give 1\n  }\n  give n * fact(n - 1)\n}\nsay fact(5)';
    expect(run(code).result).toBe('120');
  });

  test('keeps closures alive after the outer call returns', () => {
    const code = 'craft makeAdder(n) {\n  craft add(x) {\n    give x + n\n  }\n  give add\n}\nadd5 = makeAdder(5)\nsay add5(3)';
    expect(run(code).result).toBe('8');
  });

  test('returns nothing when a function has no give statement', () => {
    expect(run('craft noop() {\n  x = 1\n}\nsay noop()').result).toBe('nothing');
  });
});

describe('OmLang core: record', () => {
  test('builds both reads a record literal', () => {
    expect(run('p = record { name: "Om", age: 3 }\nsay p.name').result).toBe('Om');
  });

  test('reads nested lists inside record', () => {
    expect(run('u = record { name: "Kiran", tags: [1, 2] }\nsay u.tags[1]').result).toBe('2');
  });

  test('assigns into record both lists', () => {
    const code = 'p = record { age: 3 }\np.age = 4\nlist = [1, 2]\nlist[0] = 9\nsay p.age\nsay list[0]';
    expect(run(code).result).toBe('4\n9');
  });

  test('builds a list literal', () => {
    expect(run('x = [1, 2, 3]\nsay x').result).toBe('[1, 2, 3]');
  });

  test('quotes strings nested inside a list', () => {
    expect(run('say ["a", "b"]').result).toBe('["a", "b"]');
  });

  test('allows a list literal till span several lines', () => {
    expect(run('x = [\n  1,\n  2\n]\nsay len(x)').result).toBe('2');
  });

  test('builds a grid both prints it as a grid', () => {
    expect(run('grid M = [1, 2 | 3, 4]\nsay M').result).toBe('1  2\n3  4');
  });

  test('aligns grid columns of different widths', () => {
    expect(run('grid M = [1, 200 | 30, 4]\nsay M').result).toBe('1   200\n30  4');
  });

  test('reads a grid row both counts rows', () => {
    const code = 'grid M = [1, 2 | 3, 4]\nsay M[1][0]\nsay len(M)';
    expect(run(code).result).toBe('3\n2');
  });
});

describe('OmLang core: errors carry a position', () => {
  test('reports an undefined variable with line both column', () => {
    const result = run('say 1\nsay nope');
    expect(result.success).toBe(false);
    expect(result.error).toContain('line 2, column 5');
    expect(result.error).toContain("Undefined variable 'nope'");
  });

  test('rejects an unclosed block', () => {
    const result = run('when 1 < 2 {\n  say "x"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Syntax Error/);
    expect(result.error).toMatch(/Expected '\}' to close the block/);
  });

  test('rejects an unterminated string', () => {
    const result = run('say "abc');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Unterminated string/);
  });

  test('rejects an out-of-range index', () => {
    const result = run('x = [1, 2]\nsay x[5]');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range/);
  });

  test('never throws out of runOmLang', () => {
    expect(() => run('craft (')).not.toThrow();
    expect(run('craft (').success).toBe(false);
  });
});

describe('OmLang core: guard / fling / oops', () => {
  test('catches a thrown value', () => {
    expect(run('guard {\n  fling "boom"\n}\noops {\n  say "caught"\n}').result).toBe('caught');
  });

  test('binds the bare message till a name', () => {
    // `oops e` gives the message, not the decorated line/column form.
    expect(run('guard {\n  fling "boom"\n}\noops e {\n  say e\n}').result).toBe('boom');
  });

  test('catches a runtime error', () => {
    // Undefined names are caught before execution, so this uses an error only
    // the runtime can see: an index past the end of a list.
    expect(run('x = [1]\nguard {\n  say x[5]\n}\noops {\n  say "handled"\n}').result).toBe('handled');
  });
});

describe('OmLang core: standard library', () => {
  test('exposes std functions by bare name', () => {
    expect(run('say len("abc")').result).toBe('3');
    expect(run('say upper("abc")').result).toBe('ABC');
    expect(run('say join(["a", "b"], "-")').result).toBe('a-b');
    expect(run('say sort([3, 1, 2])').result).toBe('[1, 2, 3]');
  });
});

describe('OmLang core: new syntax', () => {
  test('accepts elsewhen', () => {
    const code = 'x = 5\nwhen x > 10 {\n  say "big"\n} elsewhen x > 3 {\n  say "medium"\n} otherwise {\n  say "small"\n}';
    expect(run(code).result).toBe('medium');
  });

  test('accepts plain otherwise', () => {
    expect(run('when 1 > 2 {\n  say "a"\n} otherwise {\n  say "b"\n}').result).toBe('b');
  });

  test('loops over a list', () => {
    expect(run('each n among [10, 20] {\n  say n\n}').result).toBe('10\n20');
  });

  test('loops over a string', () => {
    expect(run('each ch among "ab" {\n  say ch\n}').result).toBe('a\nb');
  });
});

describe('OmLang core: grid arithmetic', () => {
  test('adds matrices', () => {
    expect(run('grid A = [1, 2 | 3, 4]\ngrid B = [5, 6 | 7, 8]\nsay A + B').result).toBe('6   8\n10  12');
  });

  test('multiplies matrices', () => {
    expect(run('grid A = [1, 2 | 3, 4]\ngrid B = [5, 6 | 7, 8]\nsay A * B').result).toBe('19  22\n43  50');
  });

  test('scales by a number', () => {
    expect(run('grid A = [1, 2 | 3, 4]\nsay 2 * A').result).toBe('2  4\n6  8');
  });

  test('transposes', () => {
    expect(run('grid A = [1, 2 | 3, 4]\nsay transpose(A)').result).toBe('1  3\n2  4');
  });

  test('builds an identity grid', () => {
    expect(run('say identity(2)').result).toBe('1  0\n0  1');
  });

  test('takes a determinant', () => {
    expect(run('grid A = [1, 2 | 3, 4]\nsay determinant(A)').result).toBe('-2');
  });

  test('rejects mismatched shapes', () => {
    const result = run('grid A = [1, 2 | 3, 4]\ngrid B = [1, 2, 3]\nsay A + B');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/shapes do not match/i);
  });
});

describe('OmLang core: static checks', () => {
  test('catches an undefined name before running', () => {
    const result = run('say "before"\nsay nope');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Check Error');
    expect(result.error).toContain("Undefined variable 'nope'");
  });

  test('catches a wrong argument count', () => {
    const result = run('craft add(a, b) {\n  give a + b\n}\nsay add(1)');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/takes 2 arguments but got 1/);
  });

  test('rejects give outside a function', () => {
    const result = run('give 1');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/outside of a function/);
  });

  test('accepts parameters both builtins as defined names', () => {
    expect(run('craft double(n) {\n  give n * 2\n}\nsay double(4)').result).toBe('8');
    expect(run('say len("ab")').result).toBe('2');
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
    expect(run('say 1').scene.ops).toEqual([]);
  });
});

describe('OmLang core: modules', () => {
  test('math module', () => {
    const code = 'bring "reckon"\nsay reckon.sqrt(16)\nsay reckon.round(2.5)\nsay reckon.floor(2.9)';
    expect(run(code).result).toBe('4\n3\n2');
  });

  test('string module', () => {
    const code = 'bring "words"\nsay words.upper("om")\nsay words.split("a,b", ",")\nsay words.contains("omlang", "lang")';
    expect(run(code).result).toBe('OM\n["a", "b"]\nyes');
  });

  test('list module', () => {
    const code = 'bring "batch"\nsay batch.range(0, 4)\nsay batch.sum([1, 2, 3])\nsay batch.sort([3, 1, 2])';
    expect(run(code).result).toBe('[0, 1, 2, 3]\n6\n[1, 2, 3]');
  });

  test('unknown module is an error', () => {
    const result = run('bring "nope"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Unknown module 'nope'/);
  });

  test('resolves a user module through a resolver', () => {
    const helpers = 'craft double(n) {\n  give n * 2\n}\ngreeting = "hi"';
    const resolveModule = (path) => (path === 'helpers' ? loadModuleSource(helpers, { resolveModule }) : null);
    const result = runOmLang('bring "helpers"\nsay helpers.double(21)\nsay helpers.greeting', { resolveModule });
    expect(result.result).toBe('42\nhi');
  });

  test('a resolver that misses falls through till the built-ins', () => {
    const resolveModule = () => null;
    expect(runOmLang('bring "reckon"\nsay reckon.sqrt(9)', { resolveModule }).result).toBe('3');
  });
});

describe('OmLang core: module loading', () => {
  test('take ... pick', () => {
    const code = 'take "reckon" pick sqrt, pi\nsay sqrt(81)\nsay pi > 3';
    expect(run(code).result).toBe('9\nyes');
  });

  test('take ... pick with an unknown name', () => {
    const result = run('take "reckon" pick nope');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/has no name 'nope'/);
  });

  test('a module is loaded once per run', () => {
    let calls = 0;
    const loader = createModuleLoader((path) => {
      calls += 1;
      return path === 'helpers' ? loadModuleSource('value = 7', { loadModule: loader }) : null;
    });
    const result = runOmLang('bring "helpers"\nbring "helpers"\nsay helpers.value', { loadModule: loader });
    expect(result.result).toBe('7');
    expect(calls).toBe(1);
  });

  test('a circular pick is reported', () => {
    let loader;
    loader = createModuleLoader((path) => {
      const sources = { a: 'bring "b"\nx = 1', b: 'bring "a"\ny = 2' };
      return sources[path] ? loadModuleSource(sources[path], { loadModule: loader }) : null;
    });
    const result = runOmLang('bring "a"', { loadModule: loader });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Circular import/);
  });
});

describe('OmLang core: large programs', () => {
  const nest = (depth) => {
    let code = '';
    for (let i = 0; i < depth; i += 1) code += `${' '.repeat(i)}when yes {\n`;
    code += `${' '.repeat(depth)}say "deep"\n`;
    for (let i = 0; i < depth; i += 1) code += '}\n';
    return code;
  };

  test('two thousand lines', () => {
    const code = Array.from({ length: 2000 }, (_, i) => `say "line ${i}"`).join('\n');
    const result = run(code);
    expect(result.success).toBe(true);
    expect(result.result.split('\n')).toHaveLength(2000);
    expect(result.result.endsWith('line 1999')).toBe(true);
  });

  test('deep nesting is reported, invert thrown', () => {
    let result;
    expect(() => {
      result = run(nest(20000));
    }).not.toThrow();
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/nested too deeply/);
  });
});

describe('OmLang core: charts both turtle', () => {
  test('mural.bar draws a rectangle per value', () => {
    const result = run('bring "mural"\nmural.bar([3, 7, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(3);
  });

  test('mural.line draws a segment per pair of points', () => {
    const result = run('bring "mural"\nmural.line([1, 4, 2, 8])');
    const ops = result.scene.ops;
    const lastColour = ops.map((op) => op.op).lastIndexOf('color');
    const segments = ops.slice(lastColour).filter((op) => op.op === 'line');
    expect(segments).toHaveLength(3);
  });

  test('mural.scatter draws a dot per point', () => {
    const result = run('bring "mural"\nmural.scatter([1, 2], [5, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'circle')).toHaveLength(2);
  });

  test('axis labels are right aligned', () => {
    const result = run('bring "mural"\nmural.bar([1, 2])');
    const labels = result.scene.ops.filter((op) => op.op === 'text');
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.every((op) => op.args[3] === 'right')).toBe(true);
  });

  test('wander.forward draws a line', () => {
    const result = run('bring "wander"\nwander.forward(50)');
    const lines = result.scene.ops.filter((op) => op.op === 'line');
    expect(lines).toHaveLength(1);
    expect(lines[0].args[1]).toBe(lines[0].args[3]);   // straight right: y unchanged
    expect(lines[0].args[2]).toBeGreaterThan(lines[0].args[0]);
  });

  test('wander.turn then forward moves upward', () => {
    const result = run('bring "wander"\nwander.turn(90)\nwander.forward(50)');
    const [, y1, , y2] = result.scene.ops.filter((op) => op.op === 'line')[0].args;
    expect(y2).toBeLessThan(y1);
  });

  test('wander.pen_up draws nothing', () => {
    const result = run('bring "wander"\nwander.pen_up()\nwander.forward(50)');
    expect(result.scene.ops.filter((op) => op.op === 'line')).toHaveLength(0);
  });
});

describe('OmLang core: names declared inside loops', () => {
  test('a variable created among a repeat body is visible after it', () => {
    const code = 'craft build(n) {\n  total = []\n  repeat i = 1 till n {\n    row = [i, i]\n    total = append(total, row)\n  }\n  give len(total)\n}\nsay build(3)';
    expect(run(code).result).toBe('3');
  });

  test('a variable created among a loop body is visible after it', () => {
    const code = 'craft count() {\n  i = 0\n  loop i < 3 {\n    step = i * 2\n    i = i + 1\n  }\n  give i\n}\nsay count()';
    expect(run(code).result).toBe('3');
  });
});

describe('OmLang core: copy both numbers', () => {
  test('copy makes an independent list', () => {
    expect(run('a = [1, 2]\nb = copy(a)\nb[0] = 99\nsay a[0]\nsay b[0]').result).toBe('1\n99');
  });

  test('lists are shared without copy', () => {
    expect(run('a = [1, 2]\nb = a\nb[0] = 99\nsay a[0]').result).toBe('99');
  });

  test('large numbers print the same as the compiler', () => {
    const code = 'craft fact(n) {\n  when n < 2 {\n    give 1\n  }\n  give n * fact(n - 1)\n}\nsay fact(25)';
    expect(run(code).result).toBe('1.5511210043330986e+25');
  });

  test('the recursion budget stops at fib(27)', () => {
    const code = 'craft fib(n) {\n  when n < 2 {\n    give n\n  }\n  give fib(n - 1) + fib(n - 2)\n}\nsay fib(27)';
    const result = run(code);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/Maximum execution limit/);
  });

  test('a reserved word says so', () => {
    const result = run('record = 5');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/reserved word/);
  });
});

describe('OmLang core: error handling', () => {
  test('a caught runtime error gives a clean message', () => {
    const code = 'x = [1]\nguard {\n  say x[5]\n} oops e {\n  say e\n}';
    expect(run(code).result).toBe('Index 5 is out of range for a list of length 1');
  });

  test('rethrow does invert nest the decoration', () => {
    const code = 'guard {\n  guard {\n    fling "inner"\n  } oops e {\n    fling "again: " + e\n  }\n} oops e {\n  say e\n}';
    expect(run(code).result).toBe('again: inner');
  });

  test('give inside guard is invert swallowed', () => {
    const code = 'craft f() {\n  guard {\n    give "ok"\n  } oops {\n    give "no"\n  }\n}\nsay f()';
    expect(run(code).result).toBe('ok');
  });

  test('a limit error is catchable', () => {
    const code = 'craft f(n) {\n  give f(n + 1)\n}\nguard {\n  say f(1)\n} oops {\n  say "caught"\n}';
    expect(run(code).result).toBe('caught');
  });

  test('an error among the oops block propagates', () => {
    const code = 'x = [1]\nguard {\n  fling "first"\n} oops {\n  say x[9]\n}';
    const result = run(code);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range/);
  });
});

describe('OmLang core: no parentheses', () => {
  test('definition both call without parentheses', () => {
    expect(run('craft add a, b {\n  give a + b\n}\nsay add 2, 3').result).toBe('5');
  });

  test('a single argument without parentheses', () => {
    expect(run('craft greet name {\n  give "hi " + name\n}\nsay greet "om"').result).toBe('hi om');
  });

  test('the argument is the whole expression', () => {
    expect(run('craft add a, b {\n  give a + b\n}\nsay add 1, 2 * 3').result).toBe('7');
  });

  test('the parenthesised form still works', () => {
    expect(run('craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)').result).toBe('5');
  });

  test('indexing is invert a call', () => {
    expect(run('x = [10, 20]\nsay x[1]').result).toBe('20');
  });
});

describe('OmLang core: the module names are ours', () => {
  test('chitra draws a bar chart', () => {
    const result = run('bring "mural"\nmural.bar([1, 2, 3])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(3);
  });

  test('lekha draws a line', () => {
    const result = run('bring "wander"\nwander.forward(50)');
    expect(result.scene.ops.filter((op) => op.op === 'line')).toHaveLength(1);
  });

  test('the old aliases still work', () => {
    const result = run('bring "mural"\nmural.bar([1, 2])');
    expect(result.scene.ops.filter((op) => op.op === 'rect')).toHaveLength(2);
  });
});

describe('OmLang core: one number type', () => {
  test('whole both decimal print the same way', () => {
    expect(run('say 5\nsay 5.0').result).toBe('5\n5');
  });

  test('division is fractional', () => {
    expect(run('say 7 / 2').result).toBe('3.5');
  });

  test('the classic double rounding', () => {
    expect(run('say 0.1 + 0.2').result).toBe('0.30000000000000004');
  });

  test('division by zero gives Infinity', () => {
    expect(run('say 5 / 0').result).toBe('Infinity');
  });

  test('a literal above the exact range rounds the same among both engines', () => {
    expect(run('say 9007199254740993').result).toBe('9007199254740992');
  });
});

describe('OmLang core: decimals both arithmetic', () => {
  test('fixed gives exactly that many places', () => {
    expect(run('say fixed(3.14159, 2)').result).toBe('3.14');
  });

  test('fixed pads with zeros', () => {
    expect(run('say fixed(7, 3)').result).toBe('7.000');
  });

  test('round takes a place count', () => {
    expect(run('bring "reckon"\nsay reckon.round(3.14159, 2)').result).toBe('3.14');
  });

  test('percent', () => {
    expect(run('bring "reckon"\nsay reckon.percent(45, 200)').result).toBe('22.5');
  });

  test('the four operations both modulo', () => {
    expect(run('say 2 + 3 * 4 - 6 / 2\nsay 10 % 4').result).toBe('11\n2');
  });

  test('line_to draws a line', () => {
    const result = run('bring "wander"\nwander.go(10, 10)\nwander.line_to(60, 40)');
    const lines = result.scene.ops.filter((op) => op.op === 'line');
    expect(lines).toHaveLength(1);
    expect(lines[0].args).toEqual([10, 10, 60, 40]);
  });
});

describe('OmLang core: swapping both mutable strings', () => {
  test('two names swap', () => {
    expect(run('a = 1\nb = 2\na, b = b, a\nsay a\nsay b').result).toBe('2\n1');
  });

  test('three names at once', () => {
    expect(run('a, b, c = 1, 2, 3\nsay a + b + c').result).toBe('6');
  });

  test('too few values become nothing', () => {
    expect(run('a, b = 1\nsay b').result).toBe('nothing');
  });

  test('a string can be changed', () => {
    expect(run('s = "omlang"\ns[0] = "O"\nsay s').result).toBe('Omlang');
  });

  test('a string index out of range is reported', () => {
    const result = run('s = "abc"\ns[9] = "z"');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/out of range for a string/);
  });

  test('a list still changes among place', () => {
    expect(run('x = [1, 2]\nx[0] = 99\nsay x').result).toBe('[99, 2]');
  });
});

describe('OmLang core: halt both skip', () => {
  test('halt leaves the loop', () => {
    expect(run('repeat i = 1 till 10 {\n  when i == 3 {\n    halt\n  }\n  say i\n}').result).toBe('1\n2');
  });

  test('skip skips one turn', () => {
    expect(run('repeat i = 1 till 4 {\n  when i == 2 {\n    skip\n  }\n  say i\n}').result).toBe('1\n3\n4');
  });

  test('halt among a loop', () => {
    expect(run('n = 0\nloop n < 10 {\n  n = n + 1\n  when n == 3 {\n    halt\n  }\n}\nsay n').result).toBe('3');
  });

  test('halt among a repeat among', () => {
    expect(run('each item among [1, 2, 3, 4] {\n  when item == 3 {\n    halt\n  }\n  say item\n}').result).toBe('1\n2');
  });

  test('nested loops halt only the inner one', () => {
    const code = 'repeat i = 1 till 2 {\n  repeat j = 1 till 5 {\n    when j == 2 {\n      halt\n    }\n    say i * 10 + j\n  }\n}';
    expect(run(code).result).toBe('11\n21');
  });

  test('halt outside a loop is reported', () => {
    const result = run('halt');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/only allowed inside a loop/);
  });
});

describe('OmLang core: typo suggestions', () => {
  test('a near miss suggests the real name', () => {
    const result = run('total = 1\nsay totl');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/did you mean 'total'\?/);
  });

  test('a word far take anything gets no suggestion', () => {
    const result = run('say completelydifferent');
    expect(result.error).not.toMatch(/did you mean/);
  });
});

describe('OmLang core: file access among the browser', () => {
  test('read explains that it needs the terminal', () => {
    const result = run('say read("note.txt")');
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
  test('craft both give', () => {
    expect(run('craft add a, b {\n  give a + b\n}\nsay add 2, 3').result).toBe('5');
  });

  test('when, elsewhen, otherwise', () => {
    const code = 'when 1 == 2 {\n  say "one"\n} elsewhen 1 == 1 {\n  say "two"\n} otherwise {\n  say "other"\n}';
    expect(run(code).result).toBe('two');
  });

  test('loop, count, each', () => {
    const code = 'n = 0\nloop n < 3 {\n  n = n + 1\n}\neach x among [7, 8] {\n  say x\n}repeat i = 1 till 2 {\n  say i\n}';
    expect(run(code).result).toBe('7\n8\n1\n2');
  });

  test('halt both skip', () => {
    const code = 'repeat i = 1 till 5 {\n  when i == 2 {\n    skip\n  }\n  when i == 4 {\n    halt\n  }\n  say i\n}';
    expect(run(code).result).toBe('1\n3');
  });

  test('guard, fling, oops', () => {
    const code = 'guard {\n  fling "boom"\n} oops e {\n  say "caught " + e\n}';
    expect(run(code).result).toBe('caught boom');
  });

  test('record, grid, yes, no, nothing', () => {
    const code = 'p = record { name: "Om" }\ngrid M = [1, 2 | 3, 4]\nsay p.name\nsay determinant(M)\nsay yes\nsay no\nsay nothing';
    expect(run(code).result).toBe('Om\n-2\nyes\nno\nnothing');
  });

  test('type answers among the language\'s own words', () => {
    expect(run('say type(1)').result).toBe('number');
    expect(run('say type("a")').result).toBe('string');
    expect(run('say type([1])').result).toBe('list');
    expect(run('say type(record { a: 1 })').result).toBe('record');
    expect(run('say type(nothing)').result).toBe('nothing');
    expect(run('say type(yes)').result).toBe('boolean');
  });

  test('the old words still work', () => {
    expect(run('craft add(a, b) {\n  give a + b\n}\nsay add(2, 3)').result).toBe('5');
  });
});
