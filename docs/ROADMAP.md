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
| 14 | 270 compiler tests, 168 engine tests, 10 conformance programs | `compiler/tests/`, `lib/omlang/__tests__/` |

### Not done

| # | What | Why it matters | Size |
| --- | --- | --- | --- |
| A | **dict / hash map** | no key-value type: `{ "a": 1 }` is a syntax error | medium |
| B | **set** | no set type | small |
| C | **list slicing** — `l[0:2]` | a syntax error today | small |
| D | **json, regex, date modules** | `bring "json"` says Unknown module | medium |
| E | **f-string, default arguments** | neither exists | small |
| F | **The speed of the interpreter** — 4th of 4 against Python, Perl and JavaScript | measured by `tools/bench-compare.py` | large |
| G | **Floats and modules in the assembly backend** | the fast path covers only part of the language | large |
| H | An integer type, or exact large integers | money and big factorials are wrong today | large, and it costs speed |
| I | **Debugger, formatter, package registry** | no tool for any of them | medium |
| J | A language server for editors other than VS Code | Neovim, JetBrains, Sublime get nothing today | large |
| K | Step-through mode in the IDE | the single best teaching feature | medium |
| L | Marketplace listing | needs the author's Microsoft account | blocked on the author |

`docs/LIMITATIONS.md` is the full list of what is known to be missing.

## The order

1. **dict / hash map** — the biggest hole: no real program can be written
   without key-value storage.
2. **set**, then **list slicing** — small, they follow dict.
3. **json and regex modules** — every program that reads data needs them.
4. **f-string, default arguments** — small, they make programs shorter.
5. **speed** — floats and modules in the assembly backend, then the
   interpreter.
6. **tooling** — debugger, formatter, package registry.

## How "done" is judged

A step is finished only when all of these hold:

1. It is described in `docs/SPEC.md`.
2. Both engines behave the same, or the difference is documented and tested.
3. It has tests that fail if the behaviour breaks.
4. `pnpm test`, the compiler tests and `pnpm build` all pass.
5. The change is committed with a message saying what it does and why.
