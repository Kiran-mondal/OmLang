# The OmLang Language Specification

Version 0.10.4. This document is the definition of the language. Where the two
implementations disagree with it, the implementations are wrong.

## 1. Design rules

1. **One number type.** Every number is a double. There is no separate integer
   type, so `7 / 2` is always `3.5`.
2. **Two engines, one behaviour.** A program produces the same output in the
   browser engine and in the compiler. A difference is a bug in one of them.
3. **Parentheses are optional.** Calls and definitions read without them; the
   parenthesised form is also accepted.
4. **Nothing is silent.** A mistake is reported with a line and a column, except
   the drawing cap (section 8), which drops extra shapes without complaint.

## 2. Lexical structure

- **Comments** run from `//` to the end of the line.
- **Numbers** are decimal: `12`, `3.5`. A leading `-` is an operator, not part
  of the literal. A literal is read as a double, so `9007199254740993` becomes
  `9007199254740992`.
- **Strings** are double-quoted, with `\"`, `\\`, `\n` and `\t` escapes.
- **Names** start with a letter or `_` and continue with letters, digits or `_`.
- **Keywords** (reserved, cannot be names). Every one is OmLang's own word: no
  other language's keyword is accepted here, so a program cannot be read two
  ways at once.

  | OmLang | meaning |
  | --- | --- |
  | `say` | print |
  | `ask` | read a line of text |
  | `when` / `elsewhen` / `otherwise` | condition, else if, else |
  | `loop` | loop while a condition holds |
  | `repeat` | counting loop |
  | `each` | loop over a list; `each i, x among list` also gives the index |
  | `craft` / `give` | define a function / return |
  | `halt` / `skip` | leave the loop / next turn |
  | `fling` / `guard` / `oops` | raise, catch, handle an error |
  | `record` / `grid` | a record / a matrix |
  | `bring` / `take` / `pick` | load a module / named import |
  | `yes` / `no` / `nothing` | the values |
  | `both` / `either` / `invert` | and / or / not |
  | `till` / `among` | the end of a count / the list being walked |
- **Operators:** `+ - * / %` `== != < <= > >=` `both either invert` `=` `[ ] ( ) { } , .`

## 3. Values

| Kind | Written as | Notes |
| --- | --- | --- |
| number | `42`, `3.5` | a double; prints without `.0` when whole |
| string | `"text"` | immutable, except `s[i] = "x"` on a named variable. `weave "hi {name}"` writes a value into the text; `{{` and `}}` are literal braces |
| boolean | `yes`, `no` | |
| nothing | `nothing` | |
| list | `[1, 2, 3]` | shared on assignment; `copy(x)` makes an independent one; `l[1:3]` is a slice (start to end, end excluded, out-of-range bounds clamp) |
| matrix | `grid M = [1, 2 | 3, 4]` | rows separated by `|` |
| record | `record { name: "Om" }` | keys are names, values any value |
| set | `set([1, 2, 2])` → `{ 1, 2 }` | unique values in first-seen order: `len(s)`, `has(s, x)`, `add(s, x)`, `union(a, b)`, `intersect(a, b)`, `minus(a, b)`, and `each x among s` walks the values |
| map | `{ "a": 1, "b": 2 }` | the same value as a record: `d["a"]`, `len(d)`, `keys(d)`, `values(d)`, `has(d, "a")`, `get(d, "a", 0)` with a fallback, and `each k among d` walks its keys |
| function | `craft ... { }` | a value; can be passed and returned. An unnamed one is `craft (x) { give x * 2 }` or the short `craft x { give x * 2 }`. A parameter may carry a default: `craft greet name, greeting = "Hello" { }` |

**Equality.** Numbers compare by value (`1 == 1.0` is `yes`). Strings compare by
content. Lists, matrices, records and maps compare by identity, so `[1, 2] == [1, 2]`
is `no`. `nothing == nothing` is `yes`.

**Truthiness.** `no`, `nothing`, `0` and `""` are false. **Every other value is
yes, including `[]` and an empty record.**

**Ordering.** Numbers compare numerically. Strings compare by character code,
so `"a" < "b"` is `true`. Mixed types are not ordered.

## 4. Variables and scope

- `name = value` assigns. A name that does not exist yet is created.
  Assignment reaches the **nearest existing binding**, so a function that
  assigns to a name also used by its caller changes the caller's variable.
  There is no `let`: a function cannot declare a private copy by assigning.
  This has bitten the interpreter in `selfhost/` three times — reuse a name
  such as `i` or `items` and the outer loop breaks. Treat it as the sharpest
  edge in the language.
- There is **no block scope**: a name created inside an `if`, `for` or `while`
  body is visible after it.
- A function body has its own scope, which can read the enclosing names and can
  assign to them.
- Assigning a list does not copy it: `b = a` makes both names point at one list.
  Use `copy(a)` for an independent one.
- Multiple assignment evaluates every right-hand side first, then stores from
  right to left: `a, b = b, a` swaps. Fewer values than names fills with `null`.

## 5. Expressions

Precedence, tightest first:

```
unary -  not
*  /  %
+  -
<  <=  >  >=
==  !=
and
or
```

- `and` and `or` short-circuit: the right side is not evaluated when the left
  decides the answer.
- `+` adds numbers, joins strings, and adds matrices element-wise. Mixing a
  number with a string is an error; use `fixed` or `+` on two strings.
- `number(text)` turns text into a number: `"42"` becomes 42, `"3.5"` becomes
  3.5, and text that is not a number becomes `nothing`. This is how a program
  says it meant a number; `+` alone will always join.
- `ask` reads one line from the terminal and stores it as **text**. A program
  that wants a number back has to call `number()` on it. In the browser the
  line comes from a prompt box; with no one to ask, `ask` fails with a clear
  message instead of hanging.
- `*` multiplies numbers; on matrices it is the matrix product; a number times a
  matrix scales it.
- `/` is always fractional. Division by zero gives `Infinity`, not an error.
- Indexing `x[i]` is zero-based and works on lists, strings and matrices.
  Out of range is an error, never `null`.
- Member access `r.key` reads a record field.

## 6. Statements

```
show expr                       // print one value
ask name                        // read a line of text into name
ask "prompt", name              // show a prompt first
name = expr
a, b = expr1, expr2
matrix M = [...]                // a grid, not a list
if cond { } else if cond { } else { }     // "maybe" = else if, "otherwise" = else
while cond { }
for i = from to last { }        // inclusive of both ends
for item in list_or_string { }
break                           // only inside a loop
continue                        // only inside a loop
func name a, b { return expr }  // parens optional; also func name(a, b)
return expr
throw expr
try { } except e { }            // e is the message without the line and column
bring "module"                  // math random string list charts turtle
from "module" import name
```

A `return` outside a function, a `break` outside a loop, or an `except` without
a `try` is a syntax error.

## 7. Functions

- A function is a value: it can be stored, passed and returned.
- Closures capture the scope where they were defined.
- Recursion is limited by the call-depth cap (section 8).
- A `give f(...)` that calls the function it is written in is a tail call: it reuses the frame and jumps back to the top, so a recursion that is really a loop does not hit the call-depth cap. Only an exact argument count is treated this way — a shorter call still runs the defaults.
- Calling with the wrong number of arguments is a check error, reported before
  the program runs.

## 8. Limits

| Limit | Value | Behaviour when reached |
| --- | --- | --- |
| Statements executed | 1,000,000 | `[OmLang Limit Error] ... Maximum execution limit exceeded` |
| Call depth | 200 | `Maximum call depth exceeded` |
| Printed lines | 5,000 | `Output limit of 5000 lines reached` |
| Drawing operations | 10,000 | **extra shapes are dropped silently** |

## 9. Errors

Four kinds, each with a line and a column:

| Kind | When |
| --- | --- |
| `[OmLang Syntax Error]` | the text does not parse |
| `[OmLang Check Error]` | it parses but cannot work: undefined name, wrong argument count |
| `[OmLang Runtime Error]` | it failed while running: index out of range, wrong type |
| `[OmLang Limit Error]` | a cap in section 8 was reached |

Check errors happen **before** anything runs, so `try` cannot catch them. The
message for an undefined name suggests the nearest known name when it is close.

## 10. Standard library

Global functions:
`len append pop sort reverse join split upper lower replace sqrt floor ceil abs
number
max min pow random now copy fixed size clear color rect circle line text
transpose identity determinant`

Modules:

| Module | Contents |
| --- | --- |
| `reckon` | `pi e sqrt abs floor ceil round sin cos tan log exp pow min max percent` |
| `chance` | `random int choice shuffle` |
| `words` | `upper lower trim split join replace contains startsWith endsWith chars` |
| `batch` | `len push pop popFront sort reverse sum range index contains fill` |
| `json` | `parse stringify` — `json.parse("{\"a\": 1}")` gives a map |
| `regex` | `test find replace split` — a pattern is a string, in the regex syntax of the engine |
| `date` | `today parts make text add between weekday` — all UTC; `date.make(2026, 12, 26)` gives milliseconds, `date.parts(ms)` a map with year, month, day, hour, minute, second, weekday |
| `mural` | `bar line scatter` — a chart with axes, ticks and labels |
| `wander` | `forward back turn right pen_up pen_down color go line_to position heading` |
| `palette` | `mix lighten darken hex parts` — shades of a colour |
| `atlas` | `distance angle point_on midpoint clamp` — geometry |
| `atoms` | the periodic table: `count all byNumber bySymbol byName inFamily inGroup inPeriod nobles configuration shells valence tendency details` |
| `quanta` | physics: `kinetic potential force weight work power density pressure ohm voltage wave photon gravity escape` |
| `tally` | statistics: `mean median variance stddev percentile correlation spread commonest buckets` |
| `heritage` | texts, periods and contributions, with dates kept as text |
| `wire` | `get` — http and https only, a ten second timeout, a one megabyte cap, refused in the browser |
| `lattice` | matrices: `multiply bias scale mapCells` — the product, a bias row, a scale, a function per cell |
| `glyph` | shapes: `polygon star arc wedge ring arrow grid`, built from line and circle |
| `scene` | composing a picture: `background frame divider title caption legend`, built from line, circle and text |
| `bits` | `binary fromBinary hex fromHex popcount shiftLeft shiftRight` — whole numbers in binary and hex |
| `seal` | `fnv1a hex sum` — a checksum for a piece of text, FNV-1a over its UTF-8 bytes |
| `ratio` | `make add sub mul div value text` — a fraction is a two-item list `[top, bottom]`, kept in lowest terms |
| `rows` | `parse text column head` — a small CSV reader and writer, one line per row, commas between cells |
| `trail` | `path reachable` — breadth-first walks on a map of neighbours: a node is a key, its value is the list of the nodes it leads to |
| `cipher` | `caesar rot13 toBase64 fromBase64` — the old letter ciphers, and base64 for text |
| `encode` | `url fromUrl hex fromHex` — percent-encoding for a URL, and text as hex bytes |
| `prime` | `is next factor gcd lcm` — primes and the two common divisors |
| `vector` | `add sub scale dot cross length normalize` — 2D and 3D vectors as lists |
| `complex` | `add sub mul abs arg text` — a complex number is `[real, imaginary]` |
| `order` | `bubble insertion merge` — three sorting algorithms, each returns a new list |
| `search` | `linear binary` — the index of a value, or -1 |
| `lineup` | `push pop top enqueue dequeue front` — a stack and a queue on a list, each call returns the new list |
| `logic` | `and or not xor implies same table` — truth tables and gates |
| `unit` | `kmToMiles milesToKm cToF fToC kgToLb lbToKg litresToGallons gallonsToLitres` — the everyday conversions |

Every module name is a word no other language's standard library owns. The older names
`chitra` and `lekha` are gone, not aliased.

## 11. Drawing

Drawing calls record operations rather than painting pixels. A scene has a
width and a height set by `size(w, h)`, a background set by `clear(colour)`, and
a list of operations: `rect`, `circle`, `line`, `text` (with an optional
alignment of `left`, `right` or `center`) and `color`.

The same scene is painted on a canvas in the browser and written as SVG by
`omlang render`. Both engines produce identical operation lists.

## 12. The command line

```
omlang run file.om            run a program
omlang render file.om -o x.svg   write its drawing as SVG
omlang compile file.om        print the bytecode
omlang version
```

The command refuses to run unless the official VS Code extension is installed.
That is a product decision, not a technical limit.

## 13. What this specification does not yet cover

Honest gaps, tracked in `ROADMAP.md`:

- no file input or output in the language itself
- no standard way for a program to declare the input it needs
- no separate integer type, and therefore no exact large integers
- no `break` out of nested loops, no labels
- no user-defined types
- no written grammar in machine-readable form (the parser is the reference)
