<div align="center">
  <img src="./app/icon.svg" alt="The Matrix Om - OmLang Logo" width="160" height="160" />
  <h1>OmLang</h1>
  <p><b>A small language with matrices built in, running in your browser and your terminal</b></p>

  <p>
    <a href="https://github.com/Kiran-mondal/OmLang/releases/latest"><img src="https://img.shields.io/github/v/release/Kiran-mondal/OmLang?color=ffc46b&label=release" alt="Latest release" /></a>
    <a href="https://github.com/Kiran-mondal/OmLang/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Kiran-mondal/OmLang/ci.yml?label=tests&color=6ee7b7" alt="Tests" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-a78bfa" alt="Licence: MIT" /></a>
    <a href="https://omlang.quarry.dpdns.org"><img src="https://img.shields.io/badge/runs%20in-a%20browser%20tab-ff8fa3" alt="Runs in a browser tab" /></a>
  </p>
</div>

---

![The OmLang IDE: a bar chart drawn by an OmLang program, with its output below](docs/images/ide.png)

---

A small, free programming language that runs in a browser tab and in a terminal. English-like
keywords of its own, matrices with determinant and transpose built in, charts and turtle graphics
with no library to install.

**[Try it in the browser](https://omlang.quarry.dpdns.org)** — nothing to install.

**Learning it with an AI assistant:** paste this one link into ChatGPT, Claude, Gemini or
Perplexity and it can read what the language is, its keywords, its limits and where the
specification lives:

```
https://omlang.quarry.dpdns.org/llms.txt
```

It is a plain text file written for machines to read and for you to check — nothing in it is
hidden.

```omlang
craft add a, b {
  give a + b
}

say add 2, 3

repeat i = 1 to 3 {
  say "OmLang " + i
}
```

## Install

| Where | How |
| --- | --- |
| Browser | open the [site](https://omlang.quarry.dpdns.org) and press **Run** |
| VS Code | [download the extension](https://github.com/Kiran-mondal/OmLang-Extension/releases/latest/download/omlang.vsix), then `code --install-extension omlang.vsix` |
| Terminal | `pip install "git+https://github.com/Kiran-mondal/OmLang.git#subdirectory=compiler"` |
| Any editor | point the run command at `omlang run $FILE` |

The `omlang` command refuses to run unless the VS Code extension is installed. That is
deliberate: the extension is the official way to use the language.

### Commands

| Command | What it does |
| --- | --- |
| `omlang run file.om` | compile and run a program |
| `omlang check file.om` | report mistakes without running it |
| `omlang compile file.om` | print the bytecode |
| `omlang render file.om -o out.svg` | run a program and write its drawing |
| `omlang asm file.om -o out.s` | compile to x86-64 assembly |
| `omlang install file.om` | copy a file in as a package |
| `omlang packages` | what is installed |
| `omlang remove name` | take a package out |
| `omlang repl` | type statements and see them run |
| `omlang lsp` | language server over stdio for other editors |

## The language in one table

| OmLang | meaning |
| --- | --- |
| `say` / `ask` | print / read a line of text |
| `craft` / `give` | define a function / return |
| `when` / `elsewhen` / `otherwise` | conditions |
| `loop` / `repeat` / `each` | loops |
| `halt` / `skip` | leave / next |
| `fling` / `guard` / `oops` | errors |
| `record` / `grid` | a record / a matrix |
| `bring` / `take` / `pick` | load a module / named import |
| `yes` / `no` / `nothing` | values |
| `both` / `either` / `invert` | and / or / not |
| `till` / `among` | the end of a count / the list being walked |

**No keyword is shared with another language.** Not even `and`, `or` and
`not`: OmLang says `both`, `either` and `invert`, so a program cannot be read
two ways at once.

**Modules**, each named so no other language's standard library owns the word:
`reckon` (numbers, trigonometry), `chance` (random), `words` (text), `batch` (lists),
`mural` (charts), `wander` (the turtle), `palette` (colour), `atlas` (geometry),
`glyph` (stars, rings, wedges, arrows), `lattice` (matrix maths),
`atoms` (the periodic table — 118 elements with electron configuration),
`quanta` (physics), `tally` (statistics), `heritage` (texts and periods).

```omlang
bring "reckon"

grid M = [1, 2 | 3, 4]
say determinant(M)          // -2

person = record { name: "Om", age: 3 }
say person.name

ask "How old?", age
say "next year: " + (number(age) + 1)

when 3 > 2 {
  say reckon.sqrt(16)
}
```

## What it is not

Not a fast systems language, not a replacement for Python, and not finished. There is no package
registry, no concurrency, no integer type and no debugger. Numbers are doubles. A program is
limited to one million steps per run. `read` and `write` exist in the terminal compiler only — a
browser cannot open files.

A different project called **OM Lang** ([om-lang.com](https://om-lang.com)) is unrelated: a
statically typed, multilingual language. They share a name and the `.om` extension and nothing
else.

## Learn more

- [Language specification](docs/SPEC.md) — the definition: grammar, values, scope, errors, limits.
- [Roadmap](docs/ROADMAP.md) — what is done, what is missing, in what order.
- [llms.txt](https://omlang.quarry.dpdns.org/llms.txt) — one link to paste into any AI assistant.
- [Releases](https://github.com/Kiran-mondal/OmLang/releases) — every version, with binaries.
- [The website](https://github.com/Kiran-mondal/OmLang-Website) — the browser IDE and its pages.
- [The VS Code extension](https://github.com/Kiran-mondal/OmLang-Extension) — highlighting, squiggles and Run.

## Working on it

The website and the VS Code extension live in their own repositories now
(`OmLang-Website`, `OmLang-Extension`); this repository holds the language.

`compiler/` is the bytecode compiler and VM in Python. `lib/omlang/` is the second engine in
JavaScript, used by the browser IDE. `selfhost/` is the compiler written in OmLang itself: an
interpreter that runs its own source, and a bytecode machine. Both engines run the same
programs and answer the same way.

`compiler/omlang/asm.py` is a small x86-64 backend. It compiles whole numbers, text, lists,
records, functions and control flow to assembly, assembled with `as` and `ld` — no C library.
It handles no floats and no modules yet, and it is x86-64 only.

Two measurements, both with the interpreter's number beside them:

| Workload | Interpreter | Compiled | Python |
| --- | --- | --- | --- |
| 100,000-iteration loop | 434 ms | 0.6 ms | 2.6 ms |
| recursive `fib(25)` | 1,140 ms | 0.7 ms | 6.1 ms |

The loop shows the ceiling; `fib` is the fairer test, since it pays for a call and a frame
about 240,000 times.

## Licence

MIT.
