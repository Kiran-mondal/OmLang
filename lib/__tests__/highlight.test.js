import { highlightCode } from '../highlight';

// Each kind of word gets its own colour, so a program reads at a glance.
const KEYWORD = '#ff7b72';
const BUILTIN = '#d2a8ff';
const MODULE = '#7ee787';
const OWN = '#ffa657';
const STRING = '#a5d6ff';
const NUMBER = '#79c0ff';
const COMMENT = '#8b949e';

describe('highlightCode', () => {
  test('a keyword is the keyword colour', () => {
    expect(highlightCode('say 1')).toContain(`color:${KEYWORD}'>say`);
  });

  test('a builtin is its own colour', () => {
    expect(highlightCode('len("ab")')).toContain(`color:${BUILTIN}'>len`);
  });

  test('a module is its own colour', () => {
    expect(highlightCode('say math.pi')).toContain(`color:${MODULE}'>math`);
  });

  test('a function defined in the file is the "own" colour, called or not', () => {
    const code = 'craft add a, b {\n  give a + b\n}\nsay add 2, 3\nsay add(4, 5)';
    const matches = highlightCode(code).match(new RegExp(`color:${OWN}'>add`, 'g'));
    // the definition and both calls
    expect(matches).toHaveLength(3);
  });

  test('a string, a number and a comment each have their colour', () => {
    const html = highlightCode('// note\nsay "hi" + 42');
    expect(html).toContain(`color:${COMMENT}'>// note`);
    expect(html).toContain(`color:${STRING}'>"hi"`);
    expect(html).toContain(`color:${NUMBER}'>42`);
  });

  test('a word inside a string is not treated as code', () => {
    const html = highlightCode('say "say when craft"');
    expect(html).not.toContain(`color:${KEYWORD}'>when`);
  });

  test('markup characters are escaped', () => {
    expect(highlightCode('say 1 < 2')).toContain('&lt;');
    expect(highlightCode('say 1 > 2')).toContain('&gt;');
  });

  test('empty source is empty output', () => {
    expect(highlightCode('')).toBe('');
  });
});
