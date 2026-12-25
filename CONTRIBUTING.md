# Contributing to OmLang

OmLang is a small language with big gaps, and every gap on the list below is
real work someone could do. You do not need permission to start — open an
issue, or send a pull request.

## What it needs most

| Gap | What it means | Where |
| --- | --- | --- |
| **Speed** | the interpreter is 4th of 4 against Python, Perl and JavaScript; the assembly backend is 4–9× faster than Python but covers only numbers, text, lists, records, functions | `compiler/omlang/asm.py` |
| **dict / hash map** | there is no key-value type; `{ "a": 1 }` is a syntax error | `compiler/omlang/parser.py`, `vm.py` |
| **set** | no set type | same |
| **list slicing** | `l[0:2]` is a syntax error | `parser.py` |
| **json, regex, date modules** | `bring "json"` says Unknown module | `compiler/omlang/modules.py` |
| **f-string, default arguments** | neither exists | `parser.py` |
| **debugger, formatter** | no tool for either | `compiler/omlang/cli.py` |
| **package registry** | `omlang install` copies a file; there is no index | `compiler/omlang/packages.py` |

`docs/LIMITATIONS.md` is the full list of what is known to be missing.
`docs/ROADMAP.md` is the order it is being built in.

## How to run the tests

```
pnpm install
pnpm test                                   # the JavaScript engine, 168 tests
python3 -m unittest discover -s compiler/tests   # the Python compiler, 270 tests
python3 compiler/tools/conformance.py       # both engines must agree, 10 of 10
```

A change is ready when those three pass and `tools/check-no-secrets.sh` and
`tools/check-no-experiments.sh` are clean.

## Two rules that are not negotiable

1. **Every keyword is OmLang's own word.** No other language's keyword is
   accepted. `both`, `either`, `invert` — not `and`, `or`, `not`.
2. **Nothing experimental goes in the repository.** A drawing, a benchmark
   result, a scratch program: those live outside. The guard fails the build if
   one is committed.

## Using OmLang for your own work

You do not have to contribute code to help. Write a program in it — a model, a
chart, a small tool — and tell us what broke. A bug report from a real program
is worth more than a feature request.
