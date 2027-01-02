# Known limitations

Everything here is true today. If you hit one of these, it is not a bug — it
is a gap we know about. Anything **not** on this list that goes wrong is worth
reporting.

## Numbers

- **One number type.** Every number is a double, like JavaScript. There is no
  separate integer type, so `7 / 2` is `3.5` and `fact(25)` gives
  `1.5511210043330986e+25` rather than all 26 digits.
- **Above 2⁵³ integers are not exact.** `9007199254740993` becomes
  `9007199254740992`.
- **`0.1 + 0.2` is `0.30000000000000004`.** That is the double, not a mistake.
  Use `fixed(x, 2)` when printing money.
- **`5 / 0` is `Infinity`**, not an error. It is not caught by `try`.

## Language

- **Lists are shared.** `b = a` does not copy; `b[0] = 9` changes `a` too. Use
  `copy(a)`.
- **`record` is a reserved word**, so it cannot be a variable name.
- **No user-defined types**, no classes, no inheritance.
- **Deep recursion is bounded by the call limit** — only a `give f(...)` that calls the same function reuses its frame; any other recursion still takes a new one.

## Limits

| Limit | Value | What you see |
| --- | --- | --- |
| Statements executed | 1,000,000 | `Maximum execution limit exceeded` |
| Call depth | 500 | `Maximum call depth exceeded` |
| Printed lines | 5,000 | `Output limit of 5000 lines reached` |
| Drawing operations | 10,000 | `The drawing already has 10000 shapes; the picture stops there` |

The drawing cap stops the run with an error: past about 9,986 bars or dots,
the program ends instead of the rest of the picture quietly disappearing.

`limit("steps", n)`, `limit("depth", n)` and `limit("output", n)` raise or
lower the first three limits for the run; `limit("steps")` reads the current
value. The call depth is also bounded by the engine's own stack — about 600
in the browser engine — so a much bigger `depth` still ends in a stack error.

## The two engines differ in speed, not in answers

Both engines produce the same output for the same program, but the Python
compiler is roughly 100× slower. A program that finishes instantly in the IDE
can take a second in the terminal.

## Drawing

- **No fill, no line width, no transparency.** Every shape is a single stroke.
- **No way for a program to measure its own drawing**, so centring a picture
  means measuring it from outside.
- **Text is fixed at 14 px monospace** with left, right or centre alignment.

## The editor

- **Other editors get diagnostics, completion, hover, go-to-definition and
  the function list** through `omlang lsp` (a language server over stdio),
  but no syntax highlighting — that still needs the VS Code extension.
- **The language server does not know module contents** — a name from a
  module is offered only if it is written in the file.

## Installing

- **The `omlang` command refuses to run unless the VS Code extension is
  installed.** That is deliberate, and it means the command does not work on a
  server or in CI.
- **The extension is not on the Marketplace yet**; it is installed from a
  `.vsix` file.
