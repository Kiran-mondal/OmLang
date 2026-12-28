"""A language server for editors other than VS Code.

`omlang lsp` speaks the Language Server Protocol over stdin and stdout: one
JSON-RPC message per Content-Length block. It answers what an editor asks
without an extension of its own:

  - diagnostics     the same parse and check the compiler runs, on every edit
  - completion      keywords, builtins, module names and the names in the file
  - hover           what a keyword or a function is
  - definition      where a function was written
  - documentSymbol  the functions in the file

It never runs the program: reading and checking only.
"""

import json
import sys

from .builtins import ALL_BUILTIN_NAMES
from .checker import check as check_program
from .errors import OmLangError
from .lexer import KEYWORDS, tokenize
from .modules import MODULES, _LAZY
from .parser import parse

VERSION = "0.10.4"

CAPABILITIES = {
    "textDocumentSync": 1,          # 1 = full text on every change
    "completionProvider": {},
    "hoverProvider": True,
    "definitionProvider": True,
    "documentSymbolProvider": True,
}

# What a hover says about each keyword, in one line.
KEYWORD_HELP = {
    "say": "say value - print it on its own line",
    "ask": "ask name - read a line the person types",
    "when": "when condition { ... } - run the block if the condition holds",
    "elsewhen": "elsewhen condition - the next condition in the same chain",
    "otherwise": "otherwise - the block that runs when no condition held",
    "loop": "loop condition { ... } - repeat while the condition holds",
    "repeat": "repeat i = 1 till 5 { ... } - count from one number to another",
    "each": "each item among list { ... } - walk a list",
    "craft": "craft name params { ... } - define a function",
    "give": "give value - return a value from a function",
    "halt": "halt - stop the loop or the program",
    "skip": "skip - jump to the next turn of a loop",
    "fling": "fling value - raise an error",
    "guard": "guard { ... } oops { ... } - catch an error",
    "oops": "oops - the block that runs when an error was caught",
    "record": "record Name field1, field2 - a value with named fields",
    "grid": "grid rows written with | between them - a matrix",
    "bring": 'bring "name" - pull a module in by name',
    "take": 'take "name" pick a, b - bind names from a module',
    "yes": "yes / no - the two boolean values",
    "no": "yes / no - the two boolean values",
    "nothing": "nothing - the absence of a value",
    "both": "both - and, a condition joined to another",
    "either": "either - or",
    "invert": "invert - not",
    "till": "till - the last number of a counting loop",
    "among": "among - the list an each loop walks",
    "pick": "pick - the names a take statement brings in",
    "weave": 'weave "hi {name}" - an interpolated string',
}

MODULE_NAMES = sorted(set(MODULES) | set(_LAZY))


# -- JSON-RPC over stdio ------------------------------------------------
def read_message(stream):
    """One message: headers up to a blank line, then Content-Length bytes."""
    headers = {}
    while True:
        line = stream.readline()
        if not line:
            return None
        if line in (b"\r\n", b"\n"):
            break
        key, _, value = line.decode("utf-8").partition(":")
        headers[key.strip().lower()] = value.strip()
    length = int(headers.get("content-length", 0) or 0)
    if not length:
        return None
    body = stream.read(length)
    try:
        return json.loads(body.decode("utf-8"))
    except ValueError:
        return None


def write_message(stream, payload):
    body = json.dumps(payload).encode("utf-8")
    stream.write(f"Content-Length: {len(body)}\r\n\r\n".encode("ascii"))
    stream.write(body)
    stream.flush()


def reply(stream, ident, result):
    write_message(stream, {"jsonrpc": "2.0", "id": ident, "result": result})


# -- reading the source -------------------------------------------------
def diagnose(text):
    """The parse and check the compiler runs, as LSP diagnostics."""
    try:
        tokens = tokenize(text)
        tree = parse(tokens)
        check_program(tree)
    except OmLangError as error:
        line = max((error.line or 1) - 1, 0)
        col = max((error.col or 1) - 1, 0)
        return [{
            "range": {"start": {"line": line, "character": col},
                      "end": {"line": line, "character": col + 1}},
            "severity": 1,
            "source": "omlang",
            "message": error.message_only,
        }]
    return []


def _tokens(text):
    try:
        return tokenize(text)
    except OmLangError:
        return []


def word_at(text, position):
    """The identifier or keyword under the cursor, or None."""
    line = position.get("line", 0) + 1
    character = position.get("character", 0)
    for token in _tokens(text):
        if token["line"] != line:
            continue
        start = token["col"] - 1
        value = str(token["value"])
        if start <= character < start + len(value):
            return token
    return None


def functions_in(text):
    """Every `craft` in the file: name, parameters and the token it started at."""
    try:
        tree = parse(tokenize(text))
    except OmLangError:
        return []
    found = []

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "FuncDecl":
                found.append(node)
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(tree)
    return found


def completion_items(text):
    items = []
    for word in sorted(KEYWORDS):
        items.append({"label": word, "kind": 14, "detail": "keyword"})
    for name in sorted(ALL_BUILTIN_NAMES):
        items.append({"label": name, "kind": 3, "detail": "builtin"})
    for name in MODULE_NAMES:
        items.append({"label": name, "kind": 9, "detail": "module"})
    for node in functions_in(text):
        items.append({"label": node["name"], "kind": 3,
                      "detail": "craft " + ", ".join(node.get("params", []))})
    return items


def hover_at(text, position):
    token = word_at(text, position)
    if token is None:
        return None
    word = str(token["value"])
    if word in KEYWORD_HELP:
        return {"contents": {"kind": "plaintext", "value": KEYWORD_HELP[word]}}
    for node in functions_in(text):
        if node["name"] == word:
            params = ", ".join(node.get("params", []))
            return {"contents": {"kind": "plaintext",
                                 "value": f"craft {word} {params}".rstrip()}}
    if word in ALL_BUILTIN_NAMES:
        return {"contents": {"kind": "plaintext", "value": f"{word} - builtin function"}}
    if word in MODULE_NAMES:
        return {"contents": {"kind": "plaintext", "value": f"{word} - module"}}
    return None


def definition_of(text, position):
    token = word_at(text, position)
    if token is None:
        return None
    for node in functions_in(text):
        if node["name"] == token["value"]:
            start = node["token"]
            line = start["line"] - 1
            col = start["col"] - 1
            return {"uri": None, "range": {"start": {"line": line, "character": col},
                                           "end": {"line": line, "character": col + 1}}}
    return None


def document_symbols(text):
    symbols = []
    for node in functions_in(text):
        start = node["token"]
        line = start["line"] - 1
        col = start["col"] - 1
        span = {"start": {"line": line, "character": col},
                "end": {"line": line, "character": col + 1}}
        symbols.append({"name": node["name"], "kind": 12, "range": span,
                        "selectionRange": span})
    return symbols


# -- the server loop -----------------------------------------------------
def serve(stdin=None, stdout=None):
    inp = stdin or sys.stdin.buffer
    out = stdout or sys.stdout.buffer
    documents = {}

    def publish(uri, text):
        write_message(out, {"jsonrpc": "2.0", "method": "textDocument/publishDiagnostics",
                            "params": {"uri": uri, "diagnostics": diagnose(text)}})

    while True:
        message = read_message(inp)
        if message is None:
            return 0
        method = message.get("method")
        ident = message.get("id")
        params = message.get("params") or {}

        if method == "initialize":
            reply(out, ident, {"capabilities": CAPABILITIES,
                               "serverInfo": {"name": "omlang", "version": VERSION}})
        elif method == "initialized":
            continue
        elif method == "shutdown":
            reply(out, ident, None)
        elif method == "exit":
            return 0
        elif method == "textDocument/didOpen":
            document = params.get("textDocument", {})
            uri = document.get("uri", "")
            documents[uri] = document.get("text", "")
            publish(uri, documents[uri])
        elif method == "textDocument/didChange":
            uri = params.get("textDocument", {}).get("uri", "")
            changes = params.get("contentChanges") or []
            if changes:
                documents[uri] = changes[-1].get("text", "")
            publish(uri, documents.get(uri, ""))
        elif method == "textDocument/didClose":
            documents.pop(params.get("textDocument", {}).get("uri", ""), None)
        elif method == "textDocument/completion":
            uri = params.get("textDocument", {}).get("uri", "")
            reply(out, ident, {"isIncomplete": False,
                               "items": completion_items(documents.get(uri, ""))})
        elif method == "textDocument/hover":
            uri = params.get("textDocument", {}).get("uri", "")
            reply(out, ident, hover_at(documents.get(uri, ""), params.get("position", {})))
        elif method == "textDocument/definition":
            uri = params.get("textDocument", {}).get("uri", "")
            found = definition_of(documents.get(uri, ""), params.get("position", {}))
            if found is not None:
                found["uri"] = uri
            reply(out, ident, found)
        elif method == "textDocument/documentSymbol":
            uri = params.get("textDocument", {}).get("uri", "")
            reply(out, ident, document_symbols(documents.get(uri, "")))
        elif ident is not None:
            # a request this server does not know: answer with null, never hang
            reply(out, ident, None)


def main():
    return serve()
