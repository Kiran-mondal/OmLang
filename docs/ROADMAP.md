# Roadmap and status

Where the language stands against "a real, independent language", what is left,
and the order it will be done in. Updated as work lands.

Version 0.10.4.

## The report

### Done

| # | What | Where |
| --- | --- | --- |
| 1 | Its own lexer, parser, AST, bytecode compiler and stack VM — it does not translate to Python or JavaScript | `compiler/omlang/` |
| 2 | A second, independent engine in JavaScript, agreeing with the first on 29 programs and every drawing | `lib/omlang/` |
| 3 | **A written specification** — grammar, values, truthiness, precedence, scope, errors, limits | `docs/SPEC.md` |
| 4 | **File input and output** — `read(path)` and `write(path, text)`, confined to the folder the program runs in | `compiler/omlang/builtins.py` |
| 5 | **A standalone binary** — one file, no Python needed on the machine | `dist/omlang`, built by CI |
| 6 | A universal download link that always serves the newest build | README, `/download` |
| 7 | Releases published only when both test suites and the build pass | `.github/workflows/release.yml` |
| 8 | A **conformance suite**: ten programs, exact expected output, both engines checked in CI | `conformance/`, `compiler/tools/conformance.py` |
| 9 | An **`omlang repl`** for typing statements one at a time | `compiler/omlang/cli.py` |
| 10 | **Self-hosting** — an interpreter written in OmLang that runs its own source, and a bytecode machine | `selfhost/` |
| 11 | **Its own keywords** — no other language's keyword is accepted: `both`, `either`, `invert`, `till`, `among`, `pick` | `compiler/omlang/lexer.py`, `lib/omlang/Lexer.js` |
| 12 | **An assembly backend** — x86-64, numbers, text, lists, records, functions, recursion | `compiler/omlang/asm.py` |
| 13 | Packages: `omlang install`, `packages`, `remove`; and `omlang check` | `compiler/omlang/packages.py`, `cli.py` |
| 14 | **A map written with braces** — `{ "a": 1 }`, `d["a"]`, `len(d)`, `keys(d)`, `values(d)`, `has(d, k)`, `each k among d` | `parser.py`, `vm.py`, `lib/omlang/` |
| 15 | 276 compiler tests, 169 engine tests, 11 conformance programs | `compiler/tests/`, `lib/omlang/__tests__/` |

### Next — five small pieces that make a program shorter

A breadth-first search is 34 lines today and 15 with the map. These five
would bring it to about 8, the size of the Python version.

| # | What | Why it matters | Size |
| --- | --- | --- | --- |
| N1 | `batch.popFront(q)` — a queue | drops the `head` index from every loop that walks a list | small |
| N2 | `batch.fill(value, n)` — a list of n copies | drops the init loop (`dist = []` … `append`) | small |
| N3 | `get(d, key, default)` — read a map with a fallback | drops `when has(d, k) { d[k] } otherwise { -1 }` | small |
| N4 | `each i, x among list` — the index with the item | drops the `i = 0 … i = i + 1` counter | medium |
| N5 | a short function form for `map`, `filter`, `reduce` | a callback is `craft (x) { give x * 2 }` — long to write | medium |

### Not done

| # | What | Why it matters | Size |
| --- | --- | --- | --- |
| A | **set** | no set type | small |
| B | **list slicing** — `l[0:2]` | a syntax error today | small |
| C | **json, regex, date modules** | `bring "json"` says Unknown module | medium |
| D | **f-string, default arguments** | neither exists | small |
| E | **The speed of the interpreter** — 4th of 4 against Python, Perl and JavaScript | measured by `tools/bench-compare.py` | large |
| F | **Floats and modules in the assembly backend** | the fast path covers only part of the language | large |
| G | An integer type, or exact large integers | money and big factorials are wrong today | large, and it costs speed |
| H | **Debugger, formatter, package registry** | no tool for any of them | medium |
| I | A language server for editors other than VS Code | Neovim, JetBrains, Sublime get nothing today | large |
| J | Step-through mode in the IDE | the single best teaching feature | medium |
| K | Marketplace listing | needs the author's Microsoft account | blocked on the author |

`docs/LIMITATIONS.md` is the full list of what is known to be missing.

## The order

1. **N1–N3** — the three library functions: small, both engines, a test each.
2. **N4, N5** — the two parser forms.
3. **set**, then **list slicing**.
4. **json and regex modules**.
5. **f-string, default arguments**.
6. **speed** — floats and modules in the assembly backend, then the
   interpreter.
7. **tooling** — debugger, formatter, package registry.

## How "done" is judged

A step is finished only when all of these hold:

1. It is described in `docs/SPEC.md`.
2. Both engines behave the same, or the difference is documented and tested.
3. It has tests that fail if the behaviour breaks.
4. `pnpm test`, the compiler tests and `pnpm build` all pass.
5. The change is committed with a message saying what it does and why.
