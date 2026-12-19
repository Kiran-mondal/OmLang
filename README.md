<div align="center">
  <img src="./app/icon.svg" alt="The Matrix Om - OmLang Logo" width="200" height="200" />
  <h1>OmLang</h1>
  <p><b>A small language with matrices built in, running in your browser and your terminal</b></p>
</div>

---

OmLang is a small programming language: English-like keywords, a literal syntax for
matrices, and no build step. It runs two ways — an interpreter in the browser IDE,
and a bytecode compiler written in Python that runs anywhere.

---

![The OmLang IDE: a bar chart drawn by an OmLang program, with its output below](docs/images/ide.png)

---

## 🚀 Quick start

**In the browser** — nothing to install:

👉 **[omlang.quarry.dpdns.org](https://omlang.quarry.dpdns.org/)**

**In a terminal** — one line, straight from GitHub:

```bash
pip install "git+https://github.com/Kiran-mondal/OmLang.git#subdirectory=compiler"
omlang run main.om
```

The command line runs a program only when the official VS Code extension is
installed (`omlang-0.2.0.vsix`); without it the command stops and tells you how
to install it.

**In VS Code** — install the extension for highlighting, red squiggles,
suggestions and **OmLang: Run File**:

```
https://github.com/Kiran-mondal/OmLang/releases/latest/download/omlang.vsix
```

That link always serves the newest build, so it never goes stale. Every
published version is on the [releases page](https://github.com/Kiran-mondal/OmLang/releases),
and a release is only published after both test suites and the build pass.

---

## 👀 What it looks like

```omlang
bring "math"

grid A = [1, 2 | 3, 4]
grid B = [5, 6 | 7, 8]

say A * B              // 19  22
                        // 43  50
say determinant(A)     // -2

craft area(w, h) {
  give w * h
}

repeat side in [2, 3, 4] {
  say "square of " + side + " is " + area(side, side)
}

when math.sqrt(16) > 3 {
  say "math module works"
}
```

```
19  22
43  50
-2
square of 2 is 4
square of 3 is 9
square of 4 is 16
math module works
```

---

## 🎯 What it is, and what it is not

**It is** a language you can learn in an afternoon: `show` instead of `print`,
`maybe` / `otherwise` instead of `else if` / `else`, and `[1, 2 | 3, 4]` for a
matrix. It runs in a browser tab with nothing installed, and the same language
runs from a terminal through the Python compiler.

**It is not** a production language yet. There are no types, no modules with
separate compilation, no `break` / `continue`, no tail-call optimisation, and no
native backend. It is deliberately small; the goal is readability and matrices,
not speed.

**How it differs from the big languages**

| | OmLang | Python / JavaScript / Rust |
| :--- | :--- | :--- |
| Matrix literal | `[1, 2 \| 3, 4]`, prints as a grid | needs a library |
| Matrix maths | `A * B`, `transpose`, `determinant` built in | needs NumPy or similar |
| Printing | `show "hi"` | `print(...)`, `console.log(...)` |
| Conditionals | `if` / `maybe` / `otherwise` | `if` / `else if` / `else` |
| Install | none for the browser IDE | toolchain, runtime, packages |

---

## 📜 Language

OmLang has its own words. The familiar word still works beside each one, so old
programs keep running, but this is the language as it reads now:

```omlang
craft add a, b {          // a function
  give a + b              // return
}

say add 2, 3              // print

ask "Your name?", who     // read a line from the person
say "hello " + who

when add(1, 1) == 2 {     // if
  say "two"
} elsewhen add(1, 1) == 3 {   // else if
  say "three"
} otherwise {             // else
  say "other"
}

repeat i = 1 to 3 {       // counting loop
  say i
}

each item in [10, 20] {   // loop over a list
  say item
}

person = record { name: "Om" }
grid M = [1, 2 | 3, 4]
say yes                   // true
say no                    // false
say nothing               // null
```

| OmLang | also accepted | | OmLang | also accepted |
| --- | --- | --- | --- | --- |
| `say` | `show` | | `halt` | `break` |
| `when` | `if` | | `skip` | `continue` |
| `elsewhen` | `maybe` | | `fling` | `throw` |
| `otherwise` | `else` | | `guard` / `oops` | `try` / `except` |
| `loop` | `while` | | `record` | `data` |
| `repeat` | `for` | | `grid` | `matrix` |
| `each` | `for ... in` | | `bring` | `use` |
| `craft` | `func` | | `take` | `from` |
| `give` | `return` | | `yes` / `no` / `nothing` | `true` / `false` / `null` |

### Where these words come from

None of OmLang's words is new to programming — each one already means the same
thing in a language you know. This table is the honest comparison, so you can
see what a word does here and what it does elsewhere.

| OmLang | Python | JavaScript | What it does |
| --- | --- | --- | --- |
| `say` | `print()` | `console.log()` | print a value |
| `when` | `if` | `if` | a condition |
| `elsewhen` | `elif` | `else if` | another condition |
| `otherwise` | `else` | `else` | the fallback |
| `loop` | `while` | `while` | repeat while true |
| `repeat i = 1 to 5` | `for i in range(1, 6)` | `for (let i = 1; i <= 5; i++)` | counting loop |
| `each x in list` | `for x in list` | `for (const x of list)` | walk a list |
| `craft` | `def` | `function` | define a function |
| `give` | `return` | `return` | return a value |
| `halt` | `break` | `break` | leave the loop |
| `skip` | `continue` | `continue` | next turn |
| `fling` | `raise` | `throw` | raise an error |
| `guard` / `oops` | `try` / `except` | `try` / `catch` | handle an error |
| `record` | `dict` | object literal | a record |
| `grid` | a NumPy array | an array of arrays | a matrix |
| `bring "math"` | `import math` | `import * as math` | load a module |
| `take x from "math"` | `from math import x` | `import { x } from` | one name from a module |
| `yes` / `no` | `True` / `False` | `true` / `false` | booleans |
| `nothing` | `None` | `null` | the empty value |
| `and` `or` `not` | `and` `or` `not` | `&&`, `\|\|`, `!` | logic |

Two things worth noticing in that table:

- **`and`, `or`, `not` are the same words as Python's.** They are the only
  keywords left that read identically to another language, because no better
  short word exists for them.
- **`grid` has no direct equivalent** in either comparison language. A matrix
  with `|` between rows and built-in `determinant` is the one thing OmLang does
  that neither of them does without a library.

### Values and output

```omlang
say "hello"                 // string
say 42                      // number
say yes                    // boolean
say nothing                    // null
say [1, 2, 3]               // list
say record { name: "Om" }     // record
```

### Control flow

```omlang
// two names swap without a temporary
a = 1
b = 2
a, b = b, a

// a string can be changed in place
name = "omlang"
name[0] = "O"          // Omlang

score = 88

when score > 90 {
  say "A"
} else when score > 75 {
  say "B"
} else {
  say "C"
}

repeat i = 1 to 5 {           // counting
  say i
}

repeat item in [10, 20] {     // walking a list or a string
  say item
}

n = 3
loop n > 0 {
  say n
  n = n - 1
}
```

`maybe` and `otherwise` mean exactly the same as `else if` and `else`.

### Functions

Parentheses are optional: a definition and a call both read as plain words.
The old `add(2, 3)` form still works, so existing programs keep running.

```omlang
craft add a, b {
  give a + b
}

say add 2, 3          // 5
say add(2, 3)         // 5, the same function
```

When an argument is an expression, the whole expression is the argument, so
`add 1, 2 * 3` is `add(1, 2 * 3)` — seven, not nine.

When a program draws, the IDE hides the code and gives the picture the whole
space, with the terminal still underneath; **Back to code** brings the editor
back.

A call with no arguments keeps its parentheses — `now()` — because a bare name
is the function itself, not a call.

```omlang
craft add(a, b) {
  give a + b
}

craft makeAdder(n) {
  craft add(x) {           // closures, and functions are values
    give x + n
  }
  give add
}

say makeAdder(5)(3)      // 8
```

### Matrices

```omlang
grid M = [1, 2 | 3, 4]
say M                    // 1  2
                          // 3  4
say M[1][0]              // 3
say transpose(M)
say identity(2)
say determinant(M)       // -2
```

`+` and `-` are element-wise, `*` is the matrix product, `n * M` scales. A shape
mismatch is reported with both shapes instead of a silent wrong answer.

### Modules

```omlang
bring "math"
say math.sqrt(144)       // 12

from "string" import upper
say upper("omlang")      // OMLANG
```

| Module | Contents |
| --- | --- |
| `math` | `pi`, `e`, `sqrt`, `abs`, `floor`, `ceil`, `round`, `sin`, `cos`, `tan`, `log`, `exp`, `pow`, `min`, `max` |
| `random` | `random`, `int`, `choice`, `shuffle` |
| `string` | `upper`, `lower`, `trim`, `split`, `join`, `replace`, `contains`, `startsWith`, `endsWith`, `chars` |
| `list` | `len`, `push`, `pop`, `sort`, `reverse`, `sum`, `range`, `index`, `contains` |
| `chitra` | `bar`, `line`, `scatter` — axes, ticks and labels included |
| `lekha` | `forward`, `turn`, `pen_up`, `pen_down`, `color`, `go` |

`use "helpers"` also loads `helpers.om` next to the file, or another open tab in
the browser IDE.

### Drawing

```omlang
size(320, 200)
clear("#0d1117")
color("#58a6ff")
rect(20, 120, 40, 60)
circle(150, 60, 30)
line(10, 180, 300, 180)
text("OmLang", 20, 20)
```

Drawing calls record a scene rather than painting pixels. The browser IDE shows
it on a canvas; `omlang render file.om -o chart.svg` writes an SVG.

### Errors

```omlang
guard {
  fling "boom"
} oops e {
  say "caught: " + e
}
```

Mistakes are caught before anything runs where possible: an undefined name, a
wrong argument count or a `return` outside a function is reported with a line
and column.

---

## ⚙️ The two engines

| | Browser | Compiler |
| :--- | :--- | :--- |
| Location | `lib/omlang/` | `compiler/omlang/` |
| Written in | JavaScript | Python |
| Runs | AST walk | bytecode + stack VM |
| Used by | the web IDE | `omlang` command, VS Code |

Both must agree. A cross-engine test runs 29 programs through each and compares
the output, so a change in one that the other misses fails CI.

---

## 📁 Project layout

```
app/                 Next.js web IDE
components/          Editor, Terminal, Canvas, Header, Navbar
lib/omlang/          the JavaScript engine (lexer, parser, interpreter)
compiler/            the Python compiler: bytecode, VM, CLI, modules, drawing
vscode/              the VS Code extension source
.github/workflows/   CI, security scanning, auto-merge
```

---

## 🐕 The site uses the language

The chart on the download page is drawn by OmLang, not by a graphics program:

```
tools/omlang/glance.om   ->  omland render  ->  public/omlang-glance.svg
```

`bash tools/render-assets.sh` rebuilds it. It is a small thing, but it means the
project runs its own language for a real task rather than only for examples.

## 🧪 Development

```bash
pnpm install                 # dependencies
pnpm dev                     # http://localhost:3000
pnpm test                    # engine + cross-engine tests
pnpm build                   # production build

cd compiler
python3 -m unittest discover -s tests    # compiler tests
```

Every pull request runs both test suites, a production build, CodeQL,
dependency review and a secret scan before it can merge.

---

*Developed with 💻 by Kiran Mondal.*
