# Self-hosting: what works, and what does not

OmLang is partly written in OmLang. This folder holds that part.

## The two interpreters

| File | What it is | Runs under the Python compiler | Runs under itself |
| --- | --- | --- | --- |
| `mini.om` | a tree-walking interpreter | yes | parses and executes its own source, does not finish |
| `bytecode.om` | a compiler and machine | yes | **no** — one construct in `executeFrom` fails to parse |

Both are tested on every change, so neither is allowed to rot. The table above
records what each one can do *when interpreted by the other*, which is a
different and much harder question.

## The parts that do run under the interpreter

These are real compiler files, and each one is run by `mini.om` in the test
harness:

| File | Lines | What |
| --- | --- | --- |
| `parser.om` | 609 | the lexer and parser, the only copy |
| `sums.om` | 190 | maths: gcd, primes, mean, median, standard deviation |
| `shades.om` | 78 | colour: hex, mix, lighten, darken |
| `physics.om` | 76 | constants and formulas |
| `geometry.om` | 22 | distance, angle, midpoint |
| `tokenizer.om` | 57 | a standalone tokenizer |

## The known failure

`bytecode.om` fails to parse when `mini.om` reads it:

```
craft executeFrom code, start, vars {   →  unexpected '=' at the start of a statement
```

It has been narrowed to the function above and, inside it, to the long `when`
chain. Every single construct in that chain has been tested on its own and
works; the failure needs the chain and the statement after it together. That
is where the next attempt starts.

## The rule for this folder

A file here must either run under the interpreter or be listed in the table
above as not running. Nothing goes in silently broken.
