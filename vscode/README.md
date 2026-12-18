# OmLang for VS Code

Syntax highlighting and run commands for [OmLang](https://github.com/Kiran-mondal/OmLang) `.om` files.

## What you get

- Highlighting for keywords, `show`, `data`, `matrix`, `use` / `from ... import`,
  strings, numbers, the built-in functions, and the `|` that separates matrix rows.
- Comment toggling with `//`, bracket matching and auto-closing.
- **OmLang: Run File** — runs the active file through the compiler in a terminal.
- **OmLang: Render Drawing to SVG** — runs it with `render` and writes a `.svg`
  next to the file.

## Running files

The commands call the Python compiler:

```
python3 -m omlang run main.om
```

If the `omlang` package is not on your Python path, point the extension at the
folder that contains it:

```json
{
  "omlang.compilerPath": "/home/you/OmLang/compiler",
  "omlang.pythonPath": "python3"
}
```

## What this does not do

There is no autocomplete, hover, go-to-definition or inline error reporting.
Those need a language server; the compiler already reports errors with a line
and column, so a small LSP could be built on top of it.

## Development

```bash
npm install -g @vscode/vsce
vsce package                     # builds om-lang-0.1.0.vsix
code --install-extension om-lang-0.1.0.vsix
```
