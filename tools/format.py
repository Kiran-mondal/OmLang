"""Format OmLang source: two spaces per level, no trailing spaces.

    python3 tools/format.py file.om          # rewrite the file
    python3 tools/format.py --check file.om  # say whether it is formatted
    python3 tools/format.py -                 # read stdin, write stdout

Only the whitespace at the start of a line and at its end changes: the words
of the program are never touched. Braces inside a string or a comment are
not counted, so `say "{"` does not open a block.
"""

import sys
from pathlib import Path

INDENT = "  "


OPENERS = "{[("
CLOSERS = "}])"


def scan(line):
    """(opens, closes) of the brackets in a line, ignoring strings and comments.

    A list or a call opened on one line and closed on a later one is counted
    too, so the items of `give [ ... ]` sit one level in.
    """
    opens = closes = 0
    quoted = False
    i = 0
    n = len(line)
    while i < n:
        ch = line[i]
        if quoted:
            if ch == "\\":
                i += 2
                continue
            if ch == '"':
                quoted = False
        elif ch == '"':
            quoted = True
        elif ch == "/" and i + 1 < n and line[i + 1] == "/":
            break                      # a comment: the rest is words, not braces
        elif ch in OPENERS:
            opens += 1
        elif ch in CLOSERS:
            closes += 1
        i += 1
    return opens, closes


def format_text(text):
    """The same program, indented by two spaces per open brace."""
    out = []
    depth = 0
    for raw in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = raw.rstrip()
        if line.strip() == "":
            out.append("")
            continue
        stripped = line.lstrip()
        # a line that starts with } or ] or ) closes the block above it
        leading = 0
        while leading < len(stripped) and stripped[leading] in CLOSERS:
            leading += 1
        level = max(depth - leading, 0)
        out.append(INDENT * level + stripped)
        opens, closes = scan(stripped)
        depth = max(depth + opens - closes, 0)
    return "\n".join(out)


def main(argv):
    check = False
    names = []
    for name in argv:
        if name == "--check":
            check = True
        else:
            names.append(name)
    if not names:
        print(__doc__.strip())
        return 2

    changed = 0
    for name in names:
        if name == "-":
            text = sys.stdin.read()
            formatted = format_text(text)
            sys.stdout.write(formatted)
            continue
        path = Path(name)
        text = path.read_text(encoding="utf-8")
        formatted = format_text(text)
        if formatted == text:
            continue
        changed += 1
        if check:
            print(f"not formatted: {name}")
        else:
            path.write_text(formatted, encoding="utf-8")
            print(f"formatted {name}")
    if check and changed:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
