"""Static checks, run after parsing and before compiling.

Catches the mistakes a beginner makes most often, before a single instruction
executes: names that were never defined, calls with the wrong number of
arguments, and `return` outside a function.

Scopes follow the language: a function gets its own scope, blocks do not.
"""

from .errors import OmLangError
from .builtins import ALL_BUILTIN_NAMES


def module_name(path):
    """'math' -> math, './helpers.om' -> helpers."""
    base = path.replace("\\", "/").split("/")[-1]
    return base[:-3] if base.endswith(".om") else base


def check(ast):
    _Checker().program(ast)


def _distance(a, b):
    """How many single-character edits turn a into b."""
    if a == b:
        return 0
    previous = list(range(len(b) + 1))
    for i, char_a in enumerate(a, 1):
        current = [i]
        for j, char_b in enumerate(b, 1):
            current.append(min(
                previous[j] + 1,          # delete
                current[j - 1] + 1,       # insert
                previous[j - 1] + (char_a != char_b),  # substitute
            ))
        previous = current
    return previous[-1]


def _suggestion(name, known):
    """The nearest known name, when it is close enough to be a typo."""
    best, best_score = None, 99
    for candidate in known:
        if candidate.startswith("__"):
            continue
        score = _distance(name, candidate)
        if score < best_score:
            best, best_score = candidate, score
    limit = 1 if len(name) <= 3 else 2
    return best if best_score <= limit else None



class _Checker:
    def __init__(self):
        self.scopes = []
        self.arities = [{}]
        # A program that loads a module may use names the checker cannot see:
        # the module is read at run time. Skip undefined-name reports there
        # rather than reject a correct program.
        self.loads_module = False

    # -- scopes ---------------------------------------------------------
    def arity_of(self, name):
        """(most, fewest) arguments of the nearest definition, or None."""
        for table in reversed(self.arities):
            if name in table:
                return table[name]
        return None

    def all_arities(self):
        names = set()
        for table in self.arities:
            names |= set(table)
        return names

    def is_defined(self, name):
        return any(name in scope for scope in self.scopes)

    def collect(self, statements, scope):
        """Names declared directly in this scope; nested functions are not entered."""
        for node in statements:
            kind = node["type"]
            if kind == "Assign" and node["target"]["type"] == "Var":
                scope.add(node["target"]["name"])
            elif kind == "MultiAssign":
                for target in node["targets"]:
                    if target["type"] == "Var":
                        scope.add(target["name"])
            elif kind == "FuncDecl":
                scope.add(node["name"])
                # (most arguments it takes, fewest it takes)
                fewest = len(node["params"]) - len(node.get("defaults") or ())
                self.arities[-1][node["name"]] = (len(node["params"]), fewest)
            elif kind in ("For", "ForIn"):
                scope.add(node["name"])
                if node.get("index"):
                    scope.add(node["index"])
                self.collect(node["body"], scope)
            elif kind == "MatrixDecl":
                scope.add(node["name"])
            elif kind == "Ask":
                scope.add(node["name"])
            elif kind == "Use":
                scope.add(module_name(node["path"]))
            elif kind == "FromImport":
                scope.update(node["names"])
            elif kind == "If":
                for branch in node["branches"]:
                    self.collect(branch["body"], scope)
                if node["elseBody"]:
                    self.collect(node["elseBody"], scope)
            elif kind in ("While", "Try"):
                self.collect(node["body"], scope)
                if kind == "Try":
                    if node["errorName"]:
                        scope.add(node["errorName"])
                    self.collect(node["handler"], scope)

    def program(self, ast):
        self.loads_module = any(node["type"] == "Use" for node in ast["body"])
        top = set()
        self.scopes = [top]
        self.collect(ast["body"], top)
        self.block(ast["body"], in_function=False)

    def function_body(self, node):
        inner = set(node["params"])
        self.arities.append({})
        try:
            self.collect(node["body"], inner)
            self.scopes.append(inner)
            try:
                self.block(node["body"], in_function=True)
            finally:
                self.scopes.pop()
        finally:
            self.arities.pop()

    # -- statements -----------------------------------------------------
    def block(self, statements, in_function):
        for node in statements:
            self.statement(node, in_function)

    def statement(self, node, in_function):
        kind = node["type"]

        if kind == "Show":
            self.expression(node["expr"])
        elif kind == "ExprStatement":
            self.expression(node["expr"])
        elif kind == "Assign":
            self.expression(node["value"])
            target = node["target"]
            if target["type"] == "Index":
                self.expression(target["object"])
                self.expression(target["index"])
            elif target["type"] == "Member":
                self.expression(target["object"])
        elif kind == "If":
            for branch in node["branches"]:
                self.expression(branch["condition"])
                self.block(branch["body"], in_function)
            if node["elseBody"]:
                self.block(node["elseBody"], in_function)
        elif kind == "While":
            self.expression(node["condition"])
            self.block(node["body"], in_function)
        elif kind in ("For", "ForIn"):
            if kind == "For":
                self.expression(node["from"])
                self.expression(node["to"])
            else:
                self.expression(node["list"])
            self.block(node["body"], in_function)
        elif kind == "FuncDecl":
            self.function_body(node)
        elif kind == "Return":
            if not in_function:
                raise OmLangError("'return' outside of a function", node["token"], "Check")
            if node["value"] is not None:
                self.expression(node["value"])
        elif kind == "Throw":
            self.expression(node["value"])
        elif kind == "Try":
            self.block(node["body"], in_function)
            self.block(node["handler"], in_function)
        elif kind == "MatrixDecl":
            self.expression(node["value"])
        elif kind in ("Use", "FromImport"):
            pass

    # -- expressions -----------------------------------------------------
    def expression(self, node):
        kind = node["type"]

        if kind == "Var":
            name = node["name"]
            if (not self.is_defined(name) and name not in ALL_BUILTIN_NAMES
                    and not self.loads_module):
                known = set()
                for scope in self.scopes:
                    known |= set(scope)
                hint = _suggestion(name, known | self.all_arities())
                message = f"Undefined variable '{name}'"
                if hint:
                    message += f" — did you mean '{hint}'?"
                raise OmLangError(message, node["token"], "Check")
        elif kind == "Call":
            self.expression(node["callee"])
            for arg in node["args"]:
                self.expression(arg)
            callee = node["callee"]
            expected = self.arity_of(callee["name"]) if callee["type"] == "Var" else None
            if expected is not None:
                most, fewest = expected
                if len(node["args"]) > most or len(node["args"]) < fewest:
                    if fewest == most:
                        plural = "" if most == 1 else "s"
                        raise OmLangError(
                            f"{callee['name']}() takes {most} argument{plural} "
                            f"but got {len(node['args'])}",
                            node["token"], "Check",
                        )
                    raise OmLangError(
                        f"{callee['name']}() takes {fewest} to {most} arguments "
                        f"but got {len(node['args'])}",
                        node["token"], "Check",
                    )
        elif kind == "Binary":
            self.expression(node["left"])
            self.expression(node["right"])
        elif kind == "Unary":
            self.expression(node["operand"])
        elif kind == "Template":
            for part in node["parts"]:
                if "expr" in part:
                    self.expression(part["expr"])
        elif kind == "Slice":
            self.expression(node["object"])
            if node["start"] is not None:
                self.expression(node["start"])
            if node["end"] is not None:
                self.expression(node["end"])
        elif kind == "Index":
            self.expression(node["object"])
            self.expression(node["index"])
        elif kind == "Member":
            self.expression(node["object"])
        elif kind == "List":
            for item in node["items"]:
                self.expression(item)
        elif kind == "Matrix":
            for row in node["rows"]:
                for cell in row:
                    self.expression(cell)
        elif kind == "Dict":
            for pair in node["pairs"]:
                self.expression(pair["value"])
        elif kind == "FuncExpr":
            self.function_body(node)
