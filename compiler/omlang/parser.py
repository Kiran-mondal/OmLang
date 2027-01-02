"""Parser: tokens -> AST. Recursive descent with precedence climbing."""

from .errors import OmLangError


def parse(tokens):
    return _Parser(tokens).program()


class _Parser:
    def __init__(self, tokens):
        self.tokens = tokens
        self.pos = 0

    # -- token helpers -------------------------------------------------
    def peek(self, offset=0):
        return self.tokens[min(self.pos + offset, len(self.tokens) - 1)]

    def advance(self):
        tok = self.tokens[self.pos]
        if self.pos < len(self.tokens) - 1:
            self.pos += 1
        return tok

    def is_(self, kind, value=None):
        tok = self.peek()
        return tok["type"] == kind and (value is None or tok["value"] == value)

    def is_keyword(self, word):
        return self.is_("KEYWORD", word)

    def is_punct(self, value):
        return self.is_("PUNCT", value)

    def is_op(self, value):
        return self.is_("OP", value)

    def eat(self, kind, value=None):
        if self.is_(kind, value):
            return self.advance()
        return None

    def expect(self, kind, value, message):
        if self.is_(kind, value):
            return self.advance()
        raise OmLangError(message, self.peek(), "Syntax")

    def skip_newlines(self):
        while self.is_("NEWLINE"):
            self.advance()

    # -- statements ----------------------------------------------------
    def program(self):
        body = []
        self.skip_newlines()
        while not self.is_("EOF"):
            stmt = self.statement()
            if stmt:
                body.append(stmt)
            self.skip_newlines()
        return {"type": "Program", "body": body}

    def statement(self):
        tok = self.peek()
        if tok["type"] == "NEWLINE":
            self.advance()
            return None
        # OmLang has no classes. `class Counter { ... }` would otherwise be
        # read as a name followed by a map, and the error would land on the
        # next line ("Expected ':' after the key") instead of naming the cause.
        if (tok["type"] == "IDENT" and tok["value"] == "class"
                and self.peek(1)["type"] in ("IDENT", "KEYWORD")):
            raise OmLangError(
                "OmLang has no classes — write a `record` for the fields and "
                "`craft` functions for the steps (no methods, no inheritance)",
                tok, "Syntax",
            )
        if tok["type"] == "KEYWORD":
            handler = {
                "say": self.show,
                "ask": self.ask_stmt,
                "when": self.if_stmt,
                "loop": self.while_stmt,
                "each": self.for_stmt,
                "repeat": self.for_stmt,
                "craft": self.func_decl,
                "give": self.return_stmt,
                "halt": self.break_stmt,
                "skip": self.continue_stmt,
                "fling": self.throw_stmt,
                "guard": self.try_stmt,
                "grid": self.matrix_decl,
                "bring": self.use_stmt,
                "take": self.from_import,
                "trace": self.trace_stmt,
            }.get(tok["value"])
            if handler:
                return handler()
        return self.assignment_or_expression()

    def ask_stmt(self):
        """`ask name` reads a line of text; `ask "prompt", name` asks first."""
        tok = self.advance()
        prompt = None
        if self.is_("STRING"):
            prompt = self.advance()["value"]
            self.eat("PUNCT", ",")
        name = self.expect("IDENT", None, "Expected a name after 'ask'")["value"]
        return {"type": "Ask", "name": name, "prompt": prompt, "token": tok}

    def show(self):
        tok = self.advance()
        return {"type": "Show", "expr": self.expression(), "token": tok}

    def trace_stmt(self):
        """`trace x` prints the value with the line it came from."""
        tok = self.advance()
        return {"type": "Trace", "expr": self.expression(), "token": tok}

    def block(self):
        self.expect("PUNCT", "{", "Expected '{' to open a block")
        body = []
        self.skip_newlines()
        while not self.is_punct("}") and not self.is_("EOF"):
            stmt = self.statement()
            if stmt:
                body.append(stmt)
            self.skip_newlines()
        self.expect("PUNCT", "}", "Expected '}' to close the block")
        return body

    def if_stmt(self):
        tok = self.advance()
        branches = [{"condition": self.expression(), "body": self.block()}]

        while True:
            self.skip_newlines()
            if self.is_keyword("elsewhen"):
                self.advance()
            else:
                break
            branches.append({"condition": self.expression(), "body": self.block()})

        self.skip_newlines()
        else_body = None
        if self.is_keyword("otherwise"):
            self.advance()
            else_body = self.block()
        return {"type": "If", "branches": branches, "elseBody": else_body, "token": tok}

    def _next_is_brace(self):
        nxt = self.peek(1)
        return nxt["type"] == "PUNCT" and nxt["value"] == "{"

    def while_stmt(self):
        tok = self.advance()
        cond = self.expression()
        return {"type": "While", "condition": cond, "body": self.block(), "token": tok}

    def for_stmt(self):
        tok = self.advance()
        name = self.expect("IDENT", None, "Expected a variable name after 'each'")["value"]

        # `each i, item among list` gives the index with the item
        index_name = None
        if self.is_punct(","):
            self.advance()
            index_name = name
            name = self.expect("IDENT", None, "Expected a variable name after ','")["value"]

        # for item in list { ... }
        if self.is_keyword("among"):
            self.advance()
            source = self.expression()
            node = {"type": "ForIn", "name": name, "list": source, "body": self.block(), "token": tok}
            if index_name is not None:
                node["index"] = index_name
            return node
        if index_name is not None:
            raise OmLangError("each i, x needs 'among' and a list", tok, "Syntax")

        self.expect("OP", "=", "Expected '=' or 'among' after the loop variable")
        start = self.expression()
        self.expect("KEYWORD", "till", "Expected 'till' in the counting loop")
        end = self.expression()
        return {"type": "For", "name": name, "from": start, "to": end, "body": self.block(), "token": tok}

    def func_decl(self):
        tok = self.advance()
        name = self.expect("IDENT", None, "Expected a function name after 'craft'")["value"]
        # `func add a, b { ... }` is the paren-free form; `func add(a, b)` still works.
        if self.is_punct("("):
            params, defaults = self.parenthesised_params()
        else:
            params, defaults = self.bare_params()
        return {"type": "FuncDecl", "name": name, "params": params,
                "defaults": defaults, "body": self.block(), "token": tok}

    def one_param(self):
        """A parameter name, and the default value when it has one: `n = 0`."""
        name = self.expect("IDENT", None, "Expected a parameter name")["value"]
        if self.eat("OP", "="):
            return name, self.expression()
        return name, None

    def parenthesised_params(self):
        self.expect("PUNCT", "(", "Expected '(' after the function name")
        params, defaults = [], {}
        if not self.is_punct(")"):
            while True:
                name, default = self.one_param()
                if default is not None:
                    defaults[len(params)] = default
                params.append(name)
                if not self.eat("PUNCT", ","):
                    break
        self.expect("PUNCT", ")", "Expected ')' after the parameters")
        return params, defaults

    def bare_params(self):
        params, defaults = [], {}
        if not self.is_punct("{"):
            while True:
                name, default = self.one_param()
                if default is not None:
                    defaults[len(params)] = default
                params.append(name)
                if not self.eat("PUNCT", ","):
                    break
            # `func f a b {` is the mistake everyone makes; say what is wrong.
            if not self.is_punct("{"):
                raise OmLangError(
                    "Expected ',' between parameter names, or '{' to open the body",
                    self.peek(), "Syntax",
                )
        return params, defaults

    def break_stmt(self):
        tok = self.advance()
        return {"type": "Break", "token": tok}

    def continue_stmt(self):
        tok = self.advance()
        return {"type": "Continue", "token": tok}

    def return_stmt(self):
        tok = self.advance()
        if self.is_("NEWLINE") or self.is_punct("}") or self.is_("EOF"):
            return {"type": "Return", "value": None, "token": tok}
        return {"type": "Return", "value": self.expression(), "token": tok}

    def throw_stmt(self):
        tok = self.advance()
        return {"type": "Throw", "value": self.expression(), "token": tok}

    def try_stmt(self):
        tok = self.advance()
        body = self.block()
        self.skip_newlines()
        if self.is_keyword("oops"):
            self.advance()
        else:
            self.expect("KEYWORD", "except", "Expected 'except' or 'oops' after the try block")
        error_name = None
        if self.is_("IDENT"):
            error_name = self.advance()["value"]
        return {"type": "Try", "body": body, "errorName": error_name, "handler": self.block(), "token": tok}

    def use_stmt(self):
        tok = self.advance()  # 'use'
        path = self.expect("STRING", None, "Expected a module name in quotes after 'bring'")["value"]
        return {"type": "Use", "path": path, "token": tok}

    def from_import(self):
        tok = self.advance()  # 'from'
        path = self.expect("STRING", None, "Expected a module name in quotes after 'take'")["value"]
        self.expect("KEYWORD", "pick", "Expected 'pick' after the module name")
        names = [self.expect("IDENT", None, "Expected a name to import")["value"]]
        while self.eat("PUNCT", ","):
            names.append(self.expect("IDENT", None, "Expected a name to import")["value"])
        return {"type": "FromImport", "path": path, "names": names, "token": tok}

    def matrix_decl(self):
        tok = self.advance()
        name = self.expect("IDENT", None, "Expected a name after 'grid'")["value"]
        self.expect("OP", "=", "Expected '=' after the matrix name")
        return {"type": "MatrixDecl", "name": name, "value": self.expression(), "token": tok}

    def assignment_or_expression(self):
        start = self.peek()
        expr = self.expression()
        # a, b = b, a
        if self.is_punct(",") and expr["type"] == "Var":
            targets = [expr]
            while self.eat("PUNCT", ","):
                targets.append(self.expression())
            eq = self.expect("OP", "=", "Expected '=' after the names")
            values = [self.expression()]
            while self.eat("PUNCT", ","):
                values.append(self.expression())
            return {"type": "MultiAssign", "targets": targets, "values": values, "token": eq}
        if self.is_op("="):
            eq = self.advance()
            if expr["type"] not in ("Var", "Index", "Member"):
                raise OmLangError("Invalid assignment target", eq, "Syntax")
            return {"type": "Assign", "target": expr, "value": self.expression(), "token": eq}
        return {"type": "ExprStatement", "expr": expr, "token": start}

    # -- expressions ---------------------------------------------------
    def expression(self):
        return self.logical_or()

    def _binary(self, sub, ops, keywords=None):
        left = sub()
        while True:
            if self.peek()["type"] == "OP" and self.peek()["value"] in ops:
                tok = self.advance()
                op = tok["value"]
            elif keywords and self.peek()["type"] == "KEYWORD" and self.peek()["value"] in keywords:
                tok = self.advance()
                op = keywords[tok["value"]]
            else:
                break
            right = sub()
            left = {"type": "Binary", "op": op, "left": left, "right": right, "token": tok}
        return left

    def logical_or(self):
        return self._binary(self.logical_and, {"||"}, {"either": "||"})

    def logical_and(self):
        return self._binary(self.equality, {"&&"}, {"both": "&&"})

    def equality(self):
        return self._binary(self.comparison, {"==", "!="})

    def comparison(self):
        return self._binary(self.additive, {"<", ">", "<=", ">="})

    def additive(self):
        return self._binary(self.multiplicative, {"+", "-"})

    def multiplicative(self):
        return self._binary(self.unary, {"*", "/", "%"})

    def unary(self):
        if self.is_op("!") or self.is_op("-") or self.is_keyword("invert"):
            tok = self.advance()
            op = "!" if tok["value"] == "invert" else tok["value"]
            return {"type": "Unary", "op": op, "operand": self.unary(), "token": tok}
        return self.postfix()

    def starts_argument(self):
        """Can the next token begin a bare argument list?"""
        tok = self.peek()
        if tok["type"] in ("NUMBER", "STRING", "IDENT"):
            return True
        if tok["type"] == "KEYWORD" and tok["value"] in (
            "yes", "no", "nothing", "record"
        ):
            return True
        return False

    def bare_arguments(self):
        args = [self.expression()]
        while self.eat("PUNCT", ","):
            args.append(self.expression())
        return args

    def postfix(self):
        expr = self.primary()
        if expr["type"] == "Var" and self.starts_argument():
            expr = {"type": "Call", "callee": expr, "args": self.bare_arguments(), "token": expr["token"]}
        while True:
            if self.is_punct("("):
                tok = self.advance()
                args = []
                if not self.is_punct(")"):
                    while True:
                        args.append(self.expression())
                        if not self.eat("PUNCT", ","):
                            break
                self.expect("PUNCT", ")", "Expected ')' after the arguments")
                expr = {"type": "Call", "callee": expr, "args": args, "token": tok}
                continue
            if self.is_punct("["):
                tok = self.advance()
                # a slice: l[1:3], l[:2], l[1:]
                start = None
                if not self.is_punct(":"):
                    start = self.expression()
                if self.eat("PUNCT", ":"):
                    end = None
                    if not self.is_punct("]"):
                        end = self.expression()
                    self.expect("PUNCT", "]", "Expected ']' after the slice")
                    expr = {"type": "Slice", "object": expr, "start": start,
                            "end": end, "token": tok}
                    continue
                index = start
                self.expect("PUNCT", "]", "Expected ']' after the index")
                expr = {"type": "Index", "object": expr, "index": index, "token": tok}
                continue
            if self.is_punct("."):
                self.advance()
                tok = self.peek()
                if tok["type"] not in ("IDENT", "KEYWORD"):
                    raise OmLangError("Expected a property name after '.'", tok, "Syntax")
                self.advance()
                expr = {"type": "Member", "object": expr, "name": str(tok["value"]), "token": tok}
                continue
            break
        return expr

    def primary(self):
        tok = self.peek()

        # An inline conditional: `biggest = when a > b { a } otherwise { b }`.
        # A statement `when` opens a block of statements; this one is an
        # expression, so it answers a value and can be assigned.
        if tok["type"] == "KEYWORD" and tok["value"] == "when":
            self.advance()
            condition = self.expression()
            self.expect("PUNCT", "{", "expected { after the condition")
            self.skip_newlines()
            then_value = self.expression()
            self.skip_newlines()
            self.expect("PUNCT", "}", "expected } to close the branch")
            self.skip_newlines()
            if not (self.is_keyword("otherwise") or self.is_keyword("else")):
                raise OmLangError("an inline when needs otherwise { }", self.peek(), "Syntax")
            self.advance()
            self.expect("PUNCT", "{", "expected { after otherwise")
            self.skip_newlines()
            else_value = self.expression()
            self.skip_newlines()
            self.expect("PUNCT", "}", "expected } to close otherwise")
            return {"type": "IfExpr", "condition": condition,
                    "then": then_value, "else": else_value, "token": tok}

        # Grouping. The language is paren-free by style, but a program must be
        # able to force a grouping when precedence is not what it wants.
        if tok["type"] == "PUNCT" and tok["value"] == "(":
            self.advance()
            inner = self.expression()
            self.expect("PUNCT", ")", "expected ) to close the group")
            return inner
        if tok["type"] == "NUMBER":
            self.advance()
            return {"type": "Number", "value": tok["value"], "token": tok}
        if tok["type"] == "STRING":
            self.advance()
            return {"type": "String", "value": tok["value"], "token": tok}
        if tok["type"] == "IDENT":
            self.advance()
            return {"type": "Var", "name": tok["value"], "token": tok}
        if tok["type"] == "KEYWORD":
            if tok["value"] in ("yes", "no"):
                self.advance()
                return {"type": "Boolean", "value": tok["value"] == "yes", "token": tok}
            if tok["value"] == "nothing":
                self.advance()
                return {"type": "Null", "token": tok}
            if tok["value"] == "record":
                return self.dict_literal()
            if tok["value"] == "craft":
                return self.lambda_expr()
            if tok["value"] == "weave":
                return self.template()
        if self.is_punct("("):
            self.advance()
            inner = self.expression()
            self.expect("PUNCT", ")", "Expected ')' after the expression")
            return inner
        if self.is_punct("["):
            return self.list_literal()
        if self.is_punct("{"):
            return self.map_literal()

        if tok["type"] == "KEYWORD":
            raise OmLangError(
                f"'{tok['value']}' is a reserved word and cannot be used as a name here",
                tok, "Syntax",
            )
        shown = "end of line" if tok["type"] == "NEWLINE" else ("end of file" if tok["value"] == "" else tok["value"])
        raise OmLangError(f"Unexpected token '{shown}'", tok, "Syntax")

    def template(self):
        """An interpolated string: weave "hello {name}, {age + 1} years".

        {{ and }} write a literal brace; everything else in braces is an
        expression, read with the same parser a program uses.
        """
        from .lexer import tokenize

        tok = self.advance()  # weave
        piece = self.peek()
        if piece["type"] != "STRING":
            raise OmLangError("weave needs a string after it", piece, "Syntax")
        self.advance()

        text = piece["value"]
        parts = []
        literal = ""
        i = 0
        while i < len(text):
            ch = text[i]
            if ch == "{" and text[i:i + 2] == "{{":
                literal += "{"
                i += 2
                continue
            if ch == "}" and text[i:i + 2] == "}}":
                literal += "}"
                i += 2
                continue
            if ch == "{":
                depth = 1
                j = i + 1
                while j < len(text) and depth:
                    if text[j] == "{":
                        depth += 1
                    elif text[j] == "}":
                        depth -= 1
                    j += 1
                if depth:
                    raise OmLangError("A { in the weave string is never closed", piece, "Syntax")
                source = text[i + 1:j - 1].strip()
                if not source:
                    raise OmLangError("A {} in the weave string has no expression", piece, "Syntax")
                inner = _Parser(tokenize(source))
                inner.skip_newlines()
                expr = inner.expression()
                inner.skip_newlines()
                if not inner.is_("EOF"):
                    raise OmLangError("Something is left over in the weave expression",
                                      piece, "Syntax")
                if literal:
                    parts.append({"text": literal})
                    literal = ""
                parts.append({"expr": expr})
                i = j
                continue
            literal += ch
            i += 1
        if literal:
            parts.append({"text": literal})
        return {"type": "Template", "parts": parts, "token": tok}

    def list_literal(self):
        tok = self.expect("PUNCT", "[", "Expected '[' to open a list")
        rows = [[]]
        while not self.is_punct("]") and not self.is_("EOF"):
            if self.is_punct("|"):
                self.advance()
                rows.append([])
                continue
            rows[-1].append(self.expression())
            if self.eat("PUNCT", ","):
                continue
            if self.is_punct("|") or self.is_punct("]"):
                continue
            raise OmLangError("Expected ',' or ']' in the list", self.peek(), "Syntax")
        self.expect("PUNCT", "]", "Expected ']' to close the list")
        if len(rows) > 1:
            if any(len(r) == 0 for r in rows):
                raise OmLangError("Empty matrix row", tok, "Syntax")
            return {"type": "Matrix", "rows": rows, "token": tok}
        return {"type": "List", "items": rows[0], "token": tok}

    def lambda_expr(self):
        """An unnamed function used as a value: craft (n) { give n * 2 }.

        The short form `craft n { give n * 2 }` takes the same paren-free
        parameters a named function does.
        """
        tok = self.advance()  # 'craft'
        params, defaults = [], {}
        if self.is_punct("("):
            params, defaults = self.parenthesised_params()
        elif not self.is_punct("{"):
            while True:
                name, default = self.one_param()
                if default is not None:
                    defaults[len(params)] = default
                params.append(name)
                if not self.eat("PUNCT", ","):
                    break
        return {"type": "FuncExpr", "params": params, "defaults": defaults,
                "body": self.block(), "token": tok}

    def map_literal(self):
        """A map written with braces: { "a": 1, "b": 2 }.

        It is the same value as a record — a key answers its value with
        d["a"] — so the two literals build one thing.
        """
        tok = self.peek()
        self.expect("PUNCT", "{", "Expected '{' to open a map")
        pairs = []
        self.skip_newlines()
        if not self.is_punct("}"):
            while True:
                self.skip_newlines()
                key_tok = self.peek()
                if key_tok["type"] not in ("IDENT", "STRING", "KEYWORD", "NUMBER"):
                    raise OmLangError("Expected a key in the map literal", key_tok, "Syntax")
                self.advance()
                self.expect("PUNCT", ":", "Expected ':' after the key")
                pairs.append({"key": str(key_tok["value"]), "value": self.expression()})
                self.skip_newlines()
                if self.eat("PUNCT", ","):
                    self.skip_newlines()
                    if self.is_punct("}"):
                        break
                    continue
                break
        self.skip_newlines()
        self.expect("PUNCT", "}", "Expected '}' to close the map literal")
        return {"type": "Dict", "pairs": pairs, "token": tok}

    def dict_literal(self):
        tok = self.advance()  # 'data'
        if not self.is_punct("{"):
            raise OmLangError(
                "'data' is a reserved word and cannot be used as a variable name",
                tok, "Syntax",
            )
        self.expect("PUNCT", "{", "Expected '{' after 'record'")
        pairs = []
        self.skip_newlines()
        if not self.is_punct("}"):
            while True:
                self.skip_newlines()
                key_tok = self.peek()
                if key_tok["type"] not in ("IDENT", "STRING", "KEYWORD"):
                    raise OmLangError("Expected a key name in the data literal", key_tok, "Syntax")
                self.advance()
                self.expect("PUNCT", ":", "Expected ':' after the key")
                pairs.append({"key": str(key_tok["value"]), "value": self.expression()})
                self.skip_newlines()
                if self.eat("PUNCT", ","):
                    # a trailing comma before the brace is allowed, so a record
                    # can be written one key per line without a special case
                    self.skip_newlines()
                    if self.is_punct("}"):
                        break
                    continue
                break
        self.skip_newlines()
        self.expect("PUNCT", "}", "Expected '}' to close the data literal")
        return {"type": "Dict", "pairs": pairs, "token": tok}
