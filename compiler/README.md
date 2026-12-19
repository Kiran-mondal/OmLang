# OmLang compiler

A real compiler for OmLang: source text is lexed, parsed, compiled to bytecode,
and executed by a stack virtual machine. Nothing walks the AST at run time and
nothing is handed to `eval`.

The browser IDE in this repository still uses the JavaScript engine in
`lib/omlang/`. This implementation is the compiler the language was supposed to
have, and the two are kept honest by a cross-engine test: the same programs must
print the same text in both.

## Usage

The command line refuses to run a program unless the official VS Code
extension is installed — that is the product decision, not an accident. Install
`omlang-0.2.0.vsix`, then the CLI and the editor both work.

```bash
pip install ./compiler          # gives you an `omlang` command anywhere
omlang run examples/hello.om

# or without installing:
cd compiler
python3 -m omlang run examples/hello.om
python3 -m omlang compile examples/hello.om     # print the bytecode
python3 -m omlang render examples/drawing.om -o mural.svg
python3 -m omlang version
```

From Python:

```python
from omlang import run_source

print(run_source('show "Hello World"'))
```

## Pipeline

```
source text
   -> lexer.py     tokens with line and column
   -> parser.py    AST (recursive descent, precedence climbing)
   -> compiler.py  bytecode: one Code object per function
   -> vm.py        stack VM, closures, try/except
```

`bytecode.py` holds the instruction set and the disassembler. `builtins.py`
holds the standard library.

## Instruction set

Stack machine. Values: numbers, strings, booleans, `null`, lists, matrices,
`data` records, functions, builtins.

| Group | Instructions |
| --- | --- |
| Stack | `CONST`, `LOAD`, `STORE`, `POP`, `TRUTHY` |
| Arithmetic | `ADD`, `SUB`, `MUL`, `DIV`, `MOD`, `NEG`, `NOT` |
| Comparison | `EQ`, `NE`, `LT`, `GT`, `LE`, `GE` |
| Control | `JUMP`, `JUMP_IF_FALSE`, `JUMP_IF_TRUE`, `HALT` |
| Calls | `MAKE_FUNC`, `CALL`, `RET` |
| Data | `BUILD_LIST`, `BUILD_MATRIX`, `BUILD_DICT`, `INDEX`, `SET_INDEX`, `GET_MEMBER`, `SET_MEMBER` |
| Errors | `PUSH_HANDLER`, `POP_HANDLER`, `THROW` |
| Values | `LEN`, `TO_MATRIX` |
| Output | `SHOW` |

`&&` and `||` compile to jumps, so the right-hand side is only evaluated when it
has to be.

## Language

Everything the browser IDE accepts, plus:

- **`else` and `else if`** — accepted as synonyms for `otherwise` and `maybe`.
- **`for item in list`** — walks a list or a string.
- **Matrix arithmetic** — `A + B`, `A - B` element-wise, `A * B` as the matrix
  product, `n * A` to scale, plus `transpose(A)`, `identity(n)` and
  `determinant(A)`.
- **A static check pass** — undefined names, wrong argument counts and
  `return` outside a function are reported before anything executes.
- **Anonymous functions** — `func (n) { return n * 2 }`, usable as a value.
- **`map`, `filter`, `reduce`** — take a function and a list.

```omlang
matrix A = [1, 2 | 3, 4]
matrix B = [5, 6 | 7, 8]
show A * B              // 19  22
                        // 43  50
show determinant(A)     // -2

for n in [10, 20, 30] {
  show n * 2
}
```

```omlang
nums = [1, 2, 3, 4]
doubled = map(func (n) { return n * 2 }, nums)
evens = filter(func (n) { return n % 2 == 0 }, nums)
total = reduce(func (a, b) { return a + b }, nums, 0)
```

## Modules

```omlang
use "reckon"
show reckon.sqrt(16)      // 4
show reckon.pi

use "words"
show words.upper("omlang")
show words.split("a,b", ",")

use "batch"
show batch.range(0, 4)   // [0, 1, 2, 3]
show batch.sum([1, 2, 3])
```

A module is a plain record of values, so `reckon.sqrt` is ordinary member access
and the language needed no new expression syntax.

```omlang
from "math" import sqrt, pi     // bring names into scope directly
show sqrt(81)                   // 9
```

`use "name"` looks for a built-in module first, then for `name.om` next to the
file being run:

Two files in the same folder. `helpers.om`:

```omlang
func double(n) {
  return n * 2
}
greeting = "hello"
```

`main.om`:

```omlang
use "helpers"
show helpers.double(21)   // 42
show helpers.greeting     // hello
```

| Module | Contents |
| --- | --- |
| `reckon` | `pi`, `e`, `sqrt`, `abs`, `floor`, `ceil`, `round`, `sin`, `cos`, `tan`, `log`, `exp`, `pow`, `min`, `max` |
| `chance` | `random`, `int`, `choice`, `shuffle` |
| `words` | `upper`, `lower`, `trim`, `split`, `join`, `replace`, `contains`, `startsWith`, `endsWith`, `chars` |
| `batch` | `len`, `push`, `pop`, `sort`, `reverse`, `sum`, `range`, `index`, `contains` |
| `mural` | `bar`, `line`, `scatter` — draw axes, ticks and labels, then the data |
| `wander` | `forward`, `back`, `turn`, `right`, `pen_up`, `pen_down`, `color`, `go`, `position`, `heading` |

In the browser IDE, `use "name"` resolves to another open tab with that name,
so a program and its modules can live side by side in the editor.

Each module is loaded once per run, so using it twice does not re-execute it,
and a module that ends up importing itself is reported as
`Circular import: a -> b -> a` instead of recursing until the stack gives out.
A module runs in its own environment: its `show` output is discarded and only
its top-level names are exposed.

## Charts and turtle

Both are built from the scene primitives, not wrapped around a plotting library. They are
called **charts** and **turtle**; the older names `chitra` and `lekha` still resolve to them.
A chart measures the data, maps it onto a plot area with a linear scale, picks ticks at round
values and draws rectangles, lines or dots; the turtle keeps a position and a heading and draws
a line per step.

```omlang
use "mural"
size(360, 240)
clear("#0d1117")
mural.bar([3, 7, 2, 9])
```

```omlang
use "wander"
size(300, 300)
wander.forward(120)
wander.turn(90)
wander.forward(80)
```

The JavaScript engine implements the same arithmetic, and a test compares the
two scenes op by op, so a chart drawn in the browser is identical to one
exported here.

## Parentheses are optional

```omlang
func add a, b {
  return a + b
}

show add 2, 3
```

The parenthesised form (`func add(a, b)` and `add(2, 3)`) is still accepted, so
older programs run unchanged. One rule to remember: in a bare call the argument
is the whole expression, so `add 1, 2 * 3` passes `2 * 3`.

A call with no arguments keeps its parentheses — `now()` — because a bare name
is the function itself, not a call.

## Drawing

Drawing calls record commands instead of pixels, so the same program renders in
the browser IDE's canvas and exports as SVG here. Nothing draws on its own; the
scene is a list of operations the host can replay.

| Call | Meaning |
| --- | --- |
| `size(w, h)` | Canvas size, 480 x 320 by default |
| `clear(color)` | Fill the canvas and drop everything drawn so far |
| `color(c)` | Ink for the shapes that follow (`"#58a6ff"`, `"red"`) |
| `rect(x, y, w, h)` | Filled rectangle |
| `circle(x, y, r)` | Filled circle |
| `line(x1, y1, x2, y2)` | Stroked line, 2px |
| `text(value, x, y)` | Text, 14px monospace |

```omlang
size(320, 200)
clear("#0d1117")
color("#58a6ff")
rect(20, 120, 40, 60)
rect(80, 80, 40, 100)
color("#3fb950")
line(10, 180, 300, 180)
```

```bash
python3 -m omlang render examples/drawing.om -o mural.svg
```

From Python, `run_with_scene(source)` returns `(printed output, scene)`.

## Limits

Deliberate, and enforced by the VM:

| Limit | Value | Behaviour |
| --- | --- | --- |
| Executed instructions | 1,000,000 | `[OmLang Limit Error]` |
| Call depth | 200 | `[OmLang Limit Error]` |
| Printed lines | 5,000 | `[OmLang Limit Error]` |

## Not implemented yet

- Types. Everything is dynamic; there is no checker.
- Tail-call optimisation, so deep recursion hits the depth limit.
- `break` and `continue`.
- Modules or imports.
- String interpolation.
- A native or WebAssembly backend. The VM is the only target.

## Tests

```bash
cd compiler
python3 -m unittest discover -s tests      # 87 tests
python3 tests/generate_expected.py         # refresh the cross-engine fixture
```

The cross-engine test lives in `lib/omlang/__parity__/`: it runs the same 29
programs through the JavaScript engine and compares the output with
`tests/expected_output.json`, which this VM produced.
