import Link from 'next/link';

export const metadata = {
  title: 'OmLang documentation — keywords, modules and examples',
  description:
    'The OmLang language in one page: every keyword and what it means, the modules that come with it, and programs you can run as they are. Free and open source.',
  alternates: { canonical: '/docs' },
  openGraph: {
    type: 'article',
    url: 'https://omlang.quarry.dpdns.org/docs',
    title: 'OmLang documentation',
    description:
      'Every keyword, every module, and programs that run as they are.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'OmLang documentation' }],
  },
};

// The words that make the language itself. Every one is OmLang's own: no
// other language's keyword is accepted, so a program cannot be read two ways.
const KEYWORDS = [
  ['say', 'print a value to the terminal'],
  ['ask', 'read a line the person types'],
  ['when', 'run a block if a condition holds; also an expression'],
  ['elsewhen', 'the next condition in the same chain'],
  ['otherwise', 'the block that runs when no condition held'],
  ['loop', 'repeat while a condition holds'],
  ['repeat', 'count from one number to another'],
  ['each', 'walk a list, one item at a time'],
  ['craft', 'define a function'],
  ['give', 'return a value from a function'],
  ['halt', 'stop the program'],
  ['skip', 'jump to the next turn of a loop'],
  ['fling', 'raise an error'],
  ['guard', 'catch an error'],
  ['oops', 'the block that runs when an error was caught'],
  ['record', 'a value with named fields'],
  ['grid', 'a matrix, written with rows and | between them'],
  ['bring', 'pull a module in by name'],
  ['take', 'bind a name to a value'],
  ['yes / no', 'the two boolean values'],
  ['nothing', 'the absence of a value'],
  ['both', 'and — a condition joined to another'],
  ['either', 'or'],
  ['invert', 'not'],
  ['till', 'the last number of a counting loop'],
  ['among', 'the list an each loop walks'],
  ['pick', 'the names a take statement brings in'],
  ['weave', 'an interpolated string — weave "hi {name}"'],
];

const MODULES = [
  ['reckon', 'numbers and trigonometry — pi, sqrt, sin, cos, log, round'],
  ['chance', 'random numbers — int, choice, shuffle, normal, seed'],
  ['words', 'text — upper, lower, trim, split, join, replace'],
  ['batch', 'lists — sort, reverse, sum, index, contains'],
  ['mural', 'charts — bar, line and scatter, with axes and labels'],
  ['wander', 'turtle graphics — forward, turn, pen down, line to'],
  ['palette', 'colour — mix, lighten, darken, hex, parts'],
  ['atlas', 'geometry — distance, angle, midpoint, point on'],
  ['glyph', 'shapes — star, polygon, arc, wedge, ring, arrow, grid'],
  ['lattice', 'matrices — multiply, bias, scale, map cells'],
  ['atoms', 'the periodic table — 118 elements with shells and valence'],
  ['quanta', 'physics — kinetic, force, work, power, ohm, gravity'],
  ['tally', 'statistics — mean, median, mode, variance, stddev'],
  ['heritage', 'nineteen texts, twelve periods, fifteen contributions'],
  ['wire', 'http and https, with a ten second timeout and a size cap'],
  ['json', 'json.parse and json.stringify'],
  ['regex', 'test, find, replace and split with a pattern'],
  ['date', 'today, parts, make, text, add, between, weekday — all UTC'],
  ['scene', 'composing a picture — background, frame, divider, title, caption, legend'],
  ['bits', 'binary and hex — to text, back, and the bit moves'],
  ['seal', 'a checksum for a piece of text — fnv1a, hex, sum'],
  ['ratio', 'fractions — make, add, sub, mul, div, value, text'],
  ['rows', 'a small CSV reader and writer — parse, text, column, head'],
  ['trail', 'walks on a map of neighbours — path, reachable'],
  ['cipher', 'caesar, rot13, and base64 for text'],
  ['encode', 'url and hex encoding — to text, back'],
  ['prime', 'primes and divisors — is, next, factor, gcd, lcm'],
  ['vector', '2D and 3D vectors — add, dot, cross, length'],
  ['complex', 'complex numbers — add, mul, abs, arg, text'],
  ['order', 'sorting — a sorted copy of a list'],
  ['search', 'find a value in a list — its index, or -1'],
  ['lineup', 'a stack and a queue on a list — push, pop, dequeue, front'],
  ['logic', 'truth tables and gates — xor, implies, same, table'],
  ['unit', 'unit conversions — km, °C, kg, litres'],
];

const EXAMPLES = [
  ['A loop, and a function', `craft double n {
  give n * 2
}

i = 1
loop i <= 3 {
  say double(i)
  i = i + 1
}`],
  ['A conditional that answers a value', `a = 5
b = 3
say when a > b { "a is bigger" } otherwise { "b is bigger" }`],
  ['A matrix, and its product', `bring "lattice"

grid A = [1, 2 | 3, 4]
grid B = [5, 6 | 7, 8]

say lattice.multiply(A, B)`],
  ['A drawing, in five lines', `bring "glyph"

size(300, 300)
glyph.star(150, 150, 90, 36, 5, "#ffc46b")
glyph.ring(150, 150, 60, 6, 24, "#58a6ff")`],
  ['The periodic table, without a table', `bring "atoms"

say atoms.count()
say atoms.bySymbol("Fe").name`],
];

function Block({ children }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-[#30363d] bg-[#0d1117] p-4 text-xs leading-relaxed text-[#c9d1d9]">
      <code>{children}</code>
    </pre>
  );
}

export default function Docs() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 text-[#c9d1d9]">
      <h1 className="text-3xl font-bold text-[#e6edf3]">OmLang documentation</h1>
      <p className="mt-4 text-[#8b949e]">
        OmLang is a small programming language you can run in a browser tab or from a
        terminal. It is free and open source, with no account and no subscription. This
        page holds the whole language: every keyword, every module, and programs you can
        copy and run as they are.
      </p>

      <h2 className="mt-10 text-xl font-bold text-[#e6edf3]">Why the words are its own</h2>
      <p className="mt-3 text-[#8b949e]">
        Every keyword in OmLang is a word no other language owns. Where other languages
        say <code className="text-[#e6edf3]">print</code>, OmLang says{' '}
        <code className="text-[#e6edf3]">say</code>; a function is a{' '}
        <code className="text-[#e6edf3]">craft</code> and it returns with{' '}
        <code className="text-[#e6edf3]">give</code>. Even the logical words are its own:{' '}
        <code className="text-[#e6edf3]">both</code>,{' '}
        <code className="text-[#e6edf3]">either</code> and{' '}
        <code className="text-[#e6edf3]">invert</code>. No other language's keyword is
        accepted, so a program cannot be read two ways at once.
      </p>

      <h2 className="mt-10 text-xl font-bold text-[#e6edf3]">Keywords</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-[#30363d] bg-[#161b22] p-2 text-left text-[#e6edf3]">Word</th>
              <th className="border border-[#30363d] bg-[#161b22] p-2 text-left text-[#e6edf3]">What it does</th>
            </tr>
          </thead>
          <tbody>
            {KEYWORDS.map(([word, meaning]) => (
              <tr key={word}>
                <td className="border border-[#30363d] p-2 align-top font-mono text-[#79c0ff]">{word}</td>
                <td className="border border-[#30363d] p-2 text-[#8b949e]">{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-bold text-[#e6edf3]">Modules</h2>
      <p className="mt-3 text-[#8b949e]">
        Thirty-four modules come with the language, so a program needs no package to draw a
        chart, work with matrices, read the periodic table or parse json. A module is loaded
        the first time a program asks for it, and never before.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-[#30363d] bg-[#161b22] p-2 text-left text-[#e6edf3]">Module</th>
              <th className="border border-[#30363d] bg-[#161b22] p-2 text-left text-[#e6edf3]">What is in it</th>
            </tr>
          </thead>
          <tbody>
            {MODULES.map(([name, what]) => (
              <tr key={name}>
                <td className="border border-[#30363d] p-2 align-top font-mono text-[#79c0ff]">{name}</td>
                <td className="border border-[#30363d] p-2 text-[#8b949e]">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-bold text-[#e6edf3]">Programs you can run</h2>
      {EXAMPLES.map(([title, code]) => (
        <div key={title} className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-[#e6edf3]">{title}</h3>
          <Block>{code}</Block>
        </div>
      ))}

      <h2 className="mt-10 text-xl font-bold text-[#e6edf3]">Two engines, one answer</h2>
      <p className="mt-3 text-[#8b949e]">
        OmLang runs on two independent engines: one in the browser and one in the terminal.
        Both are checked against the same ten conformance programs on every change, so a
        program that works in the editor works on the machine, and the other way round.
      </p>
      <p className="mt-3 text-[#8b949e]">
        Part of the language is written in OmLang itself. An interpreter written in OmLang
        reads and runs OmLang programs, and it runs its own source to the end.
      </p>

      <p className="mt-10 text-[#8b949e]">
        <Link className="text-[#58a6ff] underline" href="/download">
          Download the editor extension
        </Link>
        {' · '}
        <Link className="text-[#58a6ff] underline" href="/projects">
          See what has been built with it
        </Link>
      </p>
    </main>
  );
}
