# The OmLang Language Specification

Version 0.10.4. This document is the definition of the language. Where the two
implementations disagree with it, the implementations are wrong.

## 1. Design rules

1. **Whole numbers are exact.** A whole literal is a whole number, exact at any
   size (`9007199254740993` is that, and `25!` has all its digits); a literal
   with a dot or an exponent is a double. Division is always a float, so
   `7 / 2` is `3.5`.
2. **Two engines, one behaviour.** A program produces the same output in the
   browser engine and in the compiler. A difference is a bug in one of them.
3. **Parentheses are optional.** Calls and definitions read without them; the
   parenthesised form is also accepted.
4. **Nothing is silent.** A mistake is reported with a line and a column, except
   the drawing cap (section 8), which drops extra shapes without complaint.

## 2. Lexical structure

- **Comments** run from `//` to the end of the line.
- **Numbers** are decimal: `12`, `3.5`. A leading `-` is an operator, not part
  of the literal. A whole literal stays exact at any size; one with a dot or an
  exponent is a double.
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
| number | `42`, `3.5` | whole numbers are exact; a float prints without `.0` when whole |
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
trace expr                      // prints the value with its line: [trace] line 4: 42
try { } except e { }            // e is the message without the line and column
bring "module"                  // reckon words batch tally mural json atoms quanta heritage date wire
from "module" import name
```

A `bring` inside a block belongs to that block: it is gone when the block
ends. A module brought outside stays for the rest of the program.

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

`limit("steps", 5000000)` changes one of the first three limits for this run;
`limit("steps")` reads it. The names are `steps`, `depth` and `output`:

```omlang
limit("steps", 5000000)     // a big file needs a bigger budget
say limit("steps")          // 5000000
```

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
transpose identity determinant help`

`help()` lists the modules, `help("reckon")` a module's names (its own and each
small module inside it), `help("reckon.prime")` one small module, and
`help("sort")` says a name is a global function:

```omlang
say help("reckon.prime")   // prime: factor, gcd, is, lcm, next
```

`sort(list)` sorts the list itself. `sort(list, f)` looks at how many parameters
`f` takes: `f(a, b)` is a comparison (a negative number or `yes` means `a`
first), and `f(x)` is a key — the value to sort by:

```omlang
people = [["asha", 90], ["ravi", 75]]
byScore = sort(people, craft (p) { give p[1] })       // key
sorted = sort(people, craft (a, b) { give a[1] - b[1] })  // comparison
```

A key that gives values of two kinds (a number and text) is an error: there is
no order between them.

Modules are work areas. A big module holds the small ones inside it, so one
`bring` is enough:

```omlang
bring "reckon"
say reckon.sqrt(16)            // 4
say reckon.prime.is(17)        // yes
say reckon.unit.cToF(100)      // 212
```

| Module | Own functions | Inside it |
| --- | --- | --- |
| `reckon` | `pi e sqrt abs floor ceil round sin cos tan atan2 log exp pow min max percent` | `prime` `ratio` `complex` `vector` `bits` `unit` `logic` `atlas` `lattice` |
| `words` | `upper lower trim split join replace contains startsWith endsWith chars` | `regex` `encode` `cipher` `seal` |
| `batch` | `len push pop popFront sort reverse sum range index contains fill` | `trail` |
| `tally` | `mean median variance stddev percentile correlation spread commonest buckets` | `chance` |
| `mural` | `bar line scatter` — a chart with axes, ticks and labels | `palette` `glyph` `scene` `wander` |
| `json` | `parse stringify` — `json.parse("{\"a\": 1}")` gives a map | `rows` |
| `atoms` | the periodic table: `count all byNumber bySymbol byName inFamily inGroup inPeriod nobles configuration shells valence tendency details` | — |
| `quanta` | physics: `kinetic potential force weight work power density pressure ohm voltage wave photon gravity escape` | — |
| `heritage` | texts, periods and contributions, with dates kept as text | — |
| `date` | `today parts make text add between weekday` — all UTC | — |
| `wire` | `get` — http and https only, a ten second timeout, a one megabyte cap, refused in the browser | — |

The small modules inside, each reached through the big one:

| Inside | Functions |
| --- | --- |
| `reckon.prime` | `is next factor gcd lcm` |
| `reckon.ratio` | `make add sub mul div value text` — a fraction is `[top, bottom]`, lowest terms |
| `reckon.complex` | `add sub mul abs arg text` — `[real, imaginary]` |
| `reckon.vector` | `add sub scale dot cross length normalize` |
| `reckon.bits` | `binary fromBinary hex fromHex popcount shiftLeft shiftRight` |
| `reckon.unit` | `kmToMiles milesToKm cToF fToC kgToLb lbToKg litresToGallons gallonsToLitres` |
| `reckon.logic` | `table` — a truth table for n names |
| `reckon.atlas` | `distance angle point_on midpoint clamp` — geometry |
| `reckon.lattice` | `multiply bias scale mapCells` — matrices |
| `words.regex` | `test find replace split groups` — `groups` gives the captured groups of every match |
| `words.encode` | `url fromUrl hex fromHex` |
| `words.cipher` | `caesar rot13 toBase64 fromBase64` |
| `words.seal` | `fnv1a hex sum` — FNV-1a over the UTF-8 bytes |
| `batch.trail` | `path reachable` — breadth-first walks on a map of neighbours |
| `tally.chance` | `random int choice shuffle normal seed` |
| `mural.palette` | `mix lighten darken hex parts` |
| `mural.glyph` | `polygon star arc wedge ring arrow grid` |
| `mural.scene` | `background frame divider title caption legend` |
| `mural.wander` | `forward back turn right pen_up pen_down color go line_to position heading` |
| `json.rows` | `parse text column head` — a small CSV reader and writer; a "quoted" cell may hold a comma, a newline or an escaped `""` |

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
