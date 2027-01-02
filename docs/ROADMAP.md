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
| 7 | Releases published only when the build passes | `.github/workflows/release.yml` |
| 9 | An **`omlang repl`** for typing statements one at a time | `compiler/omlang/cli.py` |
| 10 | **Self-hosting** — an interpreter written in OmLang that runs its own source, and a bytecode machine | `selfhost/` |
| 11 | **Its own keywords** — no other language's keyword is accepted: `both`, `either`, `invert`, `till`, `among`, `pick` | `compiler/omlang/lexer.py`, `lib/omlang/Lexer.js` |
| 12 | **An assembly backend** — x86-64, numbers, text, lists, records, functions, recursion | `compiler/omlang/asm.py` |
| 13 | Packages: `omlang install`, `packages`, `remove`; and `omlang check` | `compiler/omlang/packages.py`, `cli.py` |
| 14 | **A map** written with braces — `{ "a": 1 }`, `len`, `keys`, `values`, `has`, `get`, and `each` over a map | `compiler/omlang/vm.py`, `lib/omlang/` |
| 15 | **A set** — `set([1, 2, 2])`, `add`, `union`, `intersect`, `minus` | `compiler/omlang/values.py`, `builtins.py` |
| 16 | **List slicing** — `l[1:3]`, `l[:2]`, `l[3:]`, on lists and strings | `compiler/omlang/vm.py` |
| 17 | **json, regex and date modules** | `compiler/omlang/modules.py`, `lib/omlang/Modules.js` |
| 18 | **`weave`** — an interpolated string — and default parameter values | both parsers |
| 19 | **Tail calls** — a `give f(...)` that calls the same function reuses its frame | `compiler.py`, `Interpreter.js` |
| 20 | The drawing cap stops the run with an error instead of dropping shapes silently | `scene.py`, `Scene.js` |
| 21 | **A language server** — `omlang lsp` over stdio: diagnostics, completion, hover, go-to-definition, document symbols | `compiler/omlang/lsp.py` |

### Not done

| # | What | Why it matters | Size |
| --- | --- | --- | --- |
| F | **The speed of the interpreter** — 4th of 4 against Python, Perl and JavaScript | measured by `tools/bench-compare.py` | large |
| G | **Floats and modules in the assembly backend** | the fast path covers only part of the language | large |
| H | An integer type, or exact large integers | money and big factorials are wrong today | large, and it costs speed |
| I | **Debugger, package registry** — the formatter is there: `python3 tools/format.py file.om` | no tool for the first two | medium |
| K | Step-through mode in the IDE | the single best teaching feature | medium |
| L | Marketplace listing | needs the author's Microsoft account | blocked on the author |

`docs/LIMITATIONS.md` is the full list of what is known to be missing.

## The order

1. **speed** — floats and modules in the assembly backend, then the
   interpreter.
2. **tooling** — debugger, formatter, package registry.

## How "done" is judged

A step is finished only when all of these hold:

1. It is described in `docs/SPEC.md`.
2. Both engines behave the same, or the difference is documented and tested.
3. `pnpm build` passes.
4. The change is committed with a message saying what it does and why.
