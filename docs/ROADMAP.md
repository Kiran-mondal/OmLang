# Roadmap and status

Where the language stands against "a real, independent language", what is left,
and the order it will be done in. Updated as work lands.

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
| 10 | **The first self-hosted interpreter** — OmLang reading and running OmLang, for a subset | `selfhost/mini.om` |
| 11 | 152 compiler tests, 159 engine tests, 10 conformance programs | `compiler/tests/`, `lib/omlang/__tests__/` |

### Not done

| # | What | Why it matters | Size |
| --- | --- | --- | --- |
| A | Binaries for Windows, macOS and Android | a Linux binary helps only Linux users | small — CI matrix |
| B | `ask` — a program declares the inputs it needs | the first program anyone writes needs input | medium |
| C | Step-through mode in the IDE | the single best teaching feature | medium |
| D | `check` statements for testing your own code | teaches testing from day one | small |
| E | A language server for editors other than VS Code | Neovim, JetBrains, Sublime get nothing today | large |
| F | **Full** self-hosting — the compiler written in OmLang | the real proof of independence | large: the interpreter is a start, not the finish |
| G | An integer type, or exact large integers | money and big factorials are wrong today | large, and it costs speed |
| H | Mobile editor fixes: long lines, short pane | the site is barely usable on a phone | small |
| I | Marketplace listing | needs the author's Microsoft account | blocked on the author |

## The schedule

**Now (this release, 0.4.0)**

1. Specification, published and linked from the README. ✅
2. File input and output, with the path guard and tests. ✅
3. A standalone Linux binary, built and attached to the release. ✅
4. CI building Windows and macOS binaries alongside it. ← in progress

**Next (0.5.0)** — the things a beginner meets first

5. `ask` with fields the IDE builds from the default value.
6. `check` statements, so a program can test itself.
7. Mobile editor: wrap long lines, give the editor room.

**After that (0.6.0)** — teaching and reach

8. Step-through mode: run line by line, show every variable.
9. A graded examples path, twenty programs from hello to fractals.
10. A language server, so other editors get the squiggles and suggestions.

**Later (0.7.0 and beyond)**

11. Self-hosting, step by step. `selfhost/mini.om` now lexes, parses and runs:
    numbers, strings, variables, arithmetic with brackets, comparisons, say,
    assignment, when/otherwise, repeat, each, lists, records, indexing, member
    access, functions with parameters and give, and the builtins len, upper,
    lower, abs, floor and append. Its output matches the compiler on the test
    program, which is checked in the suite.

    Still to write in OmLang before the loop closes: closures, modules, the
    static checker, bytecode and the VM, the drawing library, and finally the
    compiler compiling itself.
12. The number model: either an integer type, or a documented decision that
    there will never be one.
13. Marketplace listing, when the author chooses to create the account.

## How "done" is judged

A step is finished only when all of these hold:

1. It is described in `docs/SPEC.md`.
2. Both engines behave the same, or the difference is documented and tested.
3. It has tests that fail if the behaviour breaks.
4. `pnpm test`, the compiler tests and `pnpm build` all pass.
5. The change is committed with a message saying what it does and why.
