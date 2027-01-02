"""Lexer: source text -> tokens, each carrying its line and column."""

from .errors import OmLangError

KEYWORDS = {
    # Every keyword is OmLang's own word. None of them is a keyword in
    # another language, so a program cannot be read as two different things.
    "say", "ask", "when", "elsewhen", "otherwise", "loop", "each", "repeat",
    "craft", "give", "halt", "skip", "fling", "guard", "oops", "record",
    "grid", "bring", "take", "yes", "no", "nothing",
    "both", "either", "invert", "till", "among", "pick",
    "weave", "trace",
}

TWO_CHAR_OPS = {"==", "!=", "<=", ">=", "&&", "||"}
ONE_CHAR_OPS = set("+-*/%<>=!")
PUNCTUATION = set("()[]{},.:|")
ESCAPES = {"n": "\n", "t": "\t", "r": "\r", "\\": "\\", '"': '"', "'": "'"}


def tokenize(source):
    tokens = []
    i, line, col = 0, 1, 1
    n = len(source)
    bracket_depth = 0

    def push(kind, value, l, c):
        tokens.append({"type": kind, "value": value, "line": l, "col": c})

    while i < n:
        ch = source[i]

        if ch in " \t\r":
            i += 1
            col += 1
            continue

        if ch == "\n":
            if bracket_depth == 0 and tokens and tokens[-1]["type"] != "NEWLINE":
                push("NEWLINE", "\n", line, col)
            line += 1
            col = 1
            i += 1
            continue

        if ch == "/" and i + 1 < n and source[i + 1] == "/":
            while i < n and source[i] != "\n":
                i += 1
                col += 1
            continue

        if ch in "\"'":
            start_line, start_col = line, col
            quote = ch
            i += 1
            col += 1
            value = []
            closed = False
            while i < n:
                c = source[i]
                if c == "\\":
                    if i + 1 >= n:
                        break
                    nxt = source[i + 1]
                    value.append(ESCAPES.get(nxt, nxt))
                    i += 2
                    col += 2
                    continue
                if c == quote:
                    i += 1
                    col += 1
                    closed = True
                    break
                if c == "\n":
                    break
                value.append(c)
                i += 1
                col += 1
            if not closed:
                raise OmLangError(
                    "Unterminated string literal",
                    {"line": start_line, "col": start_col},
                    "Syntax",
                )
            push("STRING", "".join(value), start_line, start_col)
            continue

        if ch.isdigit():
            start_line, start_col = line, col
            start = i
            while i < n and source[i].isdigit():
                i += 1
                col += 1
            if i < n and source[i] == "." and i + 1 < n and source[i + 1].isdigit():
                i += 1
                col += 1
                while i < n and source[i].isdigit():
                    i += 1
                    col += 1
            # Exponent form, so a physics constant can be written as 6.626e-34
            # rather than thirty zeroes.
            if i < n and source[i] in ("e", "E"):
                j = i + 1
                if j < n and source[j] in ("+", "-"):
                    j += 1
                if j < n and source[j].isdigit():
                    while j < n and source[j].isdigit():
                        j += 1
                    col += j - i
                    i = j
            raw = source[start:i]
            # A whole literal is a whole number, and Python's int is exact at
            # any size, so 9007199254740993 is that and not ...992. A literal
            # with a dot or an exponent stays a float, as in the browser.
            value = int(raw) if raw.isdigit() else float(raw)
            push("NUMBER", value, start_line, start_col)
            continue

        if ch.isalpha() or ch == "_":
            start_line, start_col = line, col
            start = i
            while i < n and (source[i].isalnum() or source[i] == "_"):
                i += 1
                col += 1
            word = source[start:i]
            push("KEYWORD" if word in KEYWORDS else "IDENT", word, start_line, start_col)
            continue

        two = source[i:i + 2]
        if two in TWO_CHAR_OPS:
            push("OP", two, line, col)
            i += 2
            col += 2
            continue

        if ch in ONE_CHAR_OPS:
            push("OP", ch, line, col)
            i += 1
            col += 1
            continue

        if ch in PUNCTUATION:
            if ch in "([":
                bracket_depth += 1
            if ch in ")]" and bracket_depth > 0:
                bracket_depth -= 1
            push("PUNCT", ch, line, col)
            i += 1
            col += 1
            continue

        raise OmLangError(f"Unexpected character '{ch}'", {"line": line, "col": col}, "Syntax")

    push("EOF", "", line, col)
    return tokens
