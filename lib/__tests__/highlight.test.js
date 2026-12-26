import { highlightCode } from '../highlight';

// Each kind of word gets its own colour, so a program reads at a glance.
const KEYWORD = '#ffc46b';
const BUILTIN = '#6ee7b7';
const MODULE = '#a78bfa';
const OWN = '#ff8fa3';
const STRING = '#d9f99d';
const NUMBER = '#7dd3fc';
const COMMENT = '#6b7280';
const NAME = '#88c0d0';

describe('highlightCode', () => {
  test('a keyword is the keyword colour', () => {
    expect(highlightCode('say 1')).toContain(`color:${KEYWORD}'>say`);
  });

  test('a builtin is its own colour', () => {
    expect(highlightCode('len("ab")')).toContain(`color:${BUILTIN}'>len`);
  });

  test('a module is its own colour', () => {
    expect(highlightCode('say reckon.pi')).toContain(`color:${MODULE}'>reckon`);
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

  test('a variable has its own colour, not the page white', () => {
    const html = highlightCode('dist = append(dist, -1)');
    expect(html).toContain(`color:${NAME}'>dist`);
    // the builtin next to it keeps its colour
    expect(html).toContain(`color:${BUILTIN}'>append`);
  });

  test('the newest keywords and modules are known', () => {
    expect(highlightCode('say weave "hi"')).toContain(`color:${KEYWORD}'>weave`);
    expect(highlightCode('each i, x among list { }')).toContain(`color:${KEYWORD}'>among`);
    expect(highlightCode('say json.parse(t)')).toContain(`color:${MODULE}'>json`);
    expect(highlightCode('say keys(d)')).toContain(`color:${BUILTIN}'>keys`);
    // a word another language owns is not a keyword any more
    expect(highlightCode('say show')).not.toContain(`color:${KEYWORD}'>show`);
  });

  test('markup characters are escaped', () => {
    expect(highlightCode('say 1 < 2')).toContain('&lt;');
    expect(highlightCode('say 1 > 2')).toContain('&gt;');
  });

  test('empty source is empty output', () => {
    expect(highlightCode('')).toBe('');
  });
});
