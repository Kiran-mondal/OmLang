# OmLang for VS Code

Syntax highlighting and a Run command for [OmLang](https://github.com/Kiran-mondal/OmLang) `.om` files.

## What you get

- Highlighting for keywords, `show`, `data`, `matrix`, `use` / `from ... import`,
  strings, numbers, the built-in functions, and the `|` that separates matrix rows.
- Comment toggling with `//`, bracket matching and auto-closing.
- **OmLang: Run File** — runs the file and shows its output in an *OmLang* output panel.
- **OmLang: Render Drawing to SVG** — writes a `.svg` next to the file.

## Nothing to install

The compiler ships inside the extension (bundled from `lib/omlang` into
`engine.cjs`), so **Run works straight after installing — no Python, no pip, no
CLI**. The output appears in the *OmLang* output channel:

```
> om run hello.om

Hello World
OmLang 1
OmLang 2
OmLang 3
```

If you would rather use the Python compiler (for example to check that both
engines agree), switch the runner:

```json
{ "omlang.runner": "python" }
```

Then set `omlang.compilerPath` to the folder containing the `omlang` package,
and `omlang.pythonPath` if `python3` is not on your path.

| Setting | Default | Meaning |
| --- | --- | --- |
| `omlang.runner` | `bundled` | `bundled` runs inside the extension, `python` runs the CLI in a terminal |
| `omlang.pythonPath` | `python3` | only used when the runner is `python` |
| `omlang.compilerPath` | *(empty)* | only used when the runner is `python` |

## What this does not do

There is no autocomplete, hover, go-to-definition or inline error reporting.
Those need a language server; the compiler already reports errors with a line
and column, so a small LSP could be built on top of it.

## Development

```bash
npm run bundle-engine      # rebuild engine.cjs from ../lib/omlang
npm run package            # bundle + vsce package
code --install-extension omlang-0.2.0.vsix
```

`engine.cjs` is generated; commit it so the `.vsix` can be rebuilt anywhere.
