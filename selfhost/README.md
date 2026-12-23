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
| `parser.om` | 626 | the lexer and parser, the only copy |
| `sums.om` | 190 | maths: gcd, primes, mean, median, standard deviation |
| `text.om` | 183 | text: upper, lower, trim, split, join, replace |
| `lists.om` | 187 | lists: total, sorted, unique, flat, chunk, indexOf |
| `stats.om` | 212 | statistics: spread, commonest, percentile, correlation |
| `shapes.om` | 155 | stars, rings, wedges, arrows, grids |
| `elements.om` | 134 | 118 elements with configuration, shells, valence |
| `compounds.om` | 67 | 36 molecules and 20 reactions |
| `past.om` | 55 | 19 texts, 12 periods, 15 contributions |
| `physics.om` | 84 | constants and formulas |
| `shades.om` | 78 | colour: hex, mix, lighten, darken |
| `geometry.om` | 26 | distance, angle, midpoint |
| `tokenizer.om` | 57 | a standalone tokenizer |

## The last failure, and how it was found

`bytecode.om` did not parse, and nine attempts to split its instruction chain
failed. The bug was elsewhere entirely, and splitting the file into its parts
and testing each one found it in a single run:

```
craft opPushHandler state, ins, code {
  when state.hdepth < len(state.handlers) {
    state.handlers[state.hdepth] = ins.arg      <- this line
  } otherwise {
    state.handlers = append(state.handlers, ins.arg)
  }
```

The parser handled `name.field = value` and `name[index] = value`, but not the
two together. `state.handlers[state.hdepth] = ins.arg` was read as a member
call, and the `=` started a statement of its own, which is exactly what
"unexpected '=' at the start of a statement" meant.

`setmemberindex` is the node that fixes it. Every file in this folder now
parses under the interpreter, and the test that enforces the list has nothing
left to list.

## The rule for this folder

A file here must either run under the interpreter or be listed in the table
above as not running. Nothing goes in silently broken.
