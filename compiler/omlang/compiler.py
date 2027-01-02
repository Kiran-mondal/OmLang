"""Compiler: AST -> bytecode. One Code object per function, plus the main body."""

from .bytecode import Code
from .errors import OmLangError


def compile_program(ast):
    code = _Compiler().compile(ast)
    peephole(code)
    return code


JUMP_OPS = ("JUMP", "JUMP_IF_FALSE", "JUMP_IF_TRUE")


def peephole(code):
    """Fold `x = x + ...` into one instruction, in every Code object.

        LOAD x; CONST k; ADD; STORE x   ->   INC (x, k)
        LOAD x; LOAD y; ADD; STORE x    ->   ADD_TO (x, y)
        LOAD x; CONST k; LT; JUMP_IF_FALSE t   ->   JUMP_IF_NOT_LT (x, k, t)

    Four instructions and three stack moves become one. Jump targets are
    remapped to the new positions; a match is skipped when a jump lands
    inside it, so no branch ever starts in the middle of a folded run.
    """
    for child in code.children:
        peephole(child)

    instrs = code.instrs
    lines = code.lines
    n = len(instrs)
    # PUSH_HANDLER's argument is a jump target too: a `guard` block's handler.
    # Leaving it out meant a fold before a guard moved the handler and the
    # handler landed in the middle of its own code (oops e was undefined).
    targets = {arg for op, arg in instrs
               if (op in JUMP_OPS or op == "PUSH_HANDLER") and isinstance(arg, int)}

    out, out_lines = [], []
    remap = {}
    i = 0
    while i < n:
        if (i + 3 < n
                and instrs[i][0] == "LOAD"
                and instrs[i + 1][0] == "CONST"
                and instrs[i + 2][0] == "ADD"
                and instrs[i + 3][0] == "STORE"
                and instrs[i][1] == instrs[i + 3][1]
                and not any(t in (i + 1, i + 2, i + 3) for t in targets)):
            for offset in range(4):
                remap[i + offset] = len(out)
            out.append(["INC", (instrs[i][1], code.consts[instrs[i + 1][1]])])
            out_lines.append(lines[i])
            i += 4
            continue
        # the same fold with a name on the right: total = total + i
        if (i + 3 < n
                and instrs[i][0] == "LOAD"
                and instrs[i + 1][0] == "LOAD"
                and instrs[i + 2][0] == "ADD"
                and instrs[i + 3][0] == "STORE"
                and instrs[i][1] == instrs[i + 3][1]
                and not any(t in (i + 1, i + 2, i + 3) for t in targets)):
            for offset in range(4):
                remap[i + offset] = len(out)
            out.append(["ADD_TO", (instrs[i][1], instrs[i + 1][1])])
            out_lines.append(lines[i])
            i += 4
            continue
        # the loop condition: LOAD x; CONST k; LT; JUMP_IF_FALSE target
        if (i + 3 < n
                and instrs[i][0] == "LOAD"
                and instrs[i + 1][0] == "CONST"
                and instrs[i + 2][0] == "LT"
                and instrs[i + 3][0] == "JUMP_IF_FALSE"
                and isinstance(instrs[i + 3][1], int)
                and not any(t in (i + 1, i + 2, i + 3) for t in targets)):
            for offset in range(4):
                remap[i + offset] = len(out)
            out.append(["JUMP_IF_NOT_LT",
                        (instrs[i][1], code.consts[instrs[i + 1][1]], instrs[i + 3][1])])
            out_lines.append(lines[i])
            i += 4
            continue
        remap[i] = len(out)
        out.append(instrs[i])
        out_lines.append(lines[i])
        i += 1
    remap[n] = len(out)

    for entry in out:
        if (entry[0] in JUMP_OPS or entry[0] == "PUSH_HANDLER") and isinstance(entry[1], int):
            entry[1] = remap.get(entry[1], entry[1])
        elif entry[0] == "JUMP_IF_NOT_LT":
            name, limit, target = entry[1]
            entry[1] = (name, limit, remap.get(target, target))

    code.instrs = out
    code.lines = out_lines


class _Compiler:
    def __init__(self):
        self.scope = None
        self.temp_counter = 0
        self.loops = []
        # one entry per function being compiled: its name, its parameters and
        # where its body starts, so `give f(...)` can jump back to the top
        self.functions = []
        # a module brought inside a block belongs to that block: this stack
        # records what each open block brought, so the name can be dropped at
        # the end of the block
        self.module_scopes = [set()]

    # -- helpers -------------------------------------------------------
    def temp_name(self):
        self.temp_counter += 1
        return f"__omlang_tmp_{self.temp_counter}"

    def emit(self, op, arg=None, node=None):
        token = node.get("token") if node else None
        return self.scope.emit(op, arg, token)

    def patch_to_here(self, index):
        self.scope.patch(index, self.scope.here())

    def block_statements(self, stmts):
        """Compile a block's statements.

        A module brought inside the block is gone when the block ends: only
        that block sees it. A name already brought outside stays.
        """
        self.module_scopes.append(set())
        for stmt in stmts:
            self.statement(stmt)
        brought = self.module_scopes.pop()
        outer = set()
        for scope in self.module_scopes:
            outer |= scope
        for name in brought:
            if name not in outer:
                self.emit("UNUSE", name, None)

    def compile(self, ast):
        main = Code("<main>")
        self.scope = main
        for stmt in ast["body"]:
            self.statement(stmt)
        self.emit("HALT")
        return main

    # -- statements ----------------------------------------------------
    def statement(self, node):
        kind = node["type"]
        # One STEP per statement keeps the budget the same in both engines.
        self.emit("STEP", None, node)

        if kind == "Show":
            self.expression(node["expr"])
            self.emit("SHOW", None, node)
            return

        if kind == "Trace":
            self.expression(node["expr"])
            self.emit("TRACE", None, node)
            return

        if kind == "ExprStatement":
            self.expression(node["expr"])
            self.emit("POP", None, node)
            return

        if kind == "Assign":
            target = node["target"]
            if target["type"] == "Var":
                self.expression(node["value"])
                self.emit("STORE", target["name"], node)
            elif target["type"] == "Index":
                if target["object"]["type"] == "Var":
                    # The name is known, so a string in it can be rebuilt and
                    # stored back; a plain list is set the usual way.
                    self.expression(target["index"])
                    self.expression(node["value"])
                    self.emit("SET_NAMED_INDEX", target["object"]["name"], node)
                else:
                    self.expression(target["object"])
                    self.expression(target["index"])
                    self.expression(node["value"])
                    self.emit("SET_INDEX", None, node)
            else:  # Member
                self.expression(target["object"])
                self.expression(node["value"])
                self.emit("SET_MEMBER", target["name"], node)
            return

        if kind == "MultiAssign":
            values = list(node["values"])
            while len(values) < len(node["targets"]):
                values.append({"type": "Null", "token": node["token"]})
            for value in values:
                self.expression(value)
            for target in reversed(node["targets"]):
                self.emit("STORE", target["name"], node)
            for _ in range(len(values) - len(node["targets"])):
                self.emit("POP", None, node)
            return

        if kind == "Break":
            if not self.loops:
                raise OmLangError("'break' is only allowed inside a loop", node["token"], "Syntax")
            self.loops[-1]["breaks"].append(self.emit("JUMP", 0, node))
            return

        if kind == "Continue":
            if not self.loops:
                raise OmLangError("'continue' is only allowed inside a loop", node["token"], "Syntax")
            self.loops[-1]["continues"].append(self.emit("JUMP", 0, node))
            return

        if kind == "If":
            end_jumps = []
            for branch in node["branches"]:
                self.expression(branch["condition"])
                jump_if_false = self.emit("JUMP_IF_FALSE", None, node)
                self.block_statements(branch["body"])
                end_jumps.append(self.emit("JUMP", None, node))
                self.patch_to_here(jump_if_false)
            if node["elseBody"]:
                self.block_statements(node["elseBody"])
            for jump in end_jumps:
                self.patch_to_here(jump)
            return

        if kind == "While":
            top = self.scope.here()
            self.emit("STEP", None, node)
            self.expression(node["condition"])
            exit_jump = self.emit("JUMP_IF_FALSE", None, node)
            self.loops.append({"breaks": [], "continues": []})
            self.block_statements(node["body"])
            context = self.loops.pop()
            for jump in context["continues"]:
                self.scope.patch(jump, top)
            self.emit("JUMP", top, node)
            self.patch_to_here(exit_jump)
            for jump in context["breaks"]:
                self.patch_to_here(jump)
            return

        if kind == "For":
            limit = self.temp_name()
            self.expression(node["from"])
            self.emit("STORE", node["name"], node)
            self.expression(node["to"])
            self.emit("STORE", limit, node)
            top = self.scope.here()
            self.emit("STEP", None, node)
            self.emit("LOAD", node["name"], node)
            self.emit("LOAD", limit, node)
            self.emit("LE", None, node)
            exit_jump = self.emit("JUMP_IF_FALSE", None, node)
            self.loops.append({"breaks": [], "continues": []})
            self.block_statements(node["body"])
            context = self.loops.pop()
            increment = self.scope.here()
            for jump in context["continues"]:
                self.scope.patch(jump, increment)
            self.emit("LOAD", node["name"], node)
            self.emit("CONST", self.scope.const(1), node)
            self.emit("ADD", None, node)
            self.emit("STORE", node["name"], node)
            self.emit("JUMP", top, node)
            self.patch_to_here(exit_jump)
            for jump in context["breaks"]:
                self.patch_to_here(jump)
            return

        if kind == "ForIn":
            source = self.temp_name()
            index = self.temp_name()
            self.expression(node["list"])
            self.emit("STORE", source, node)
            self.emit("LOAD", source, node)
            self.emit("KEYS", None, node)      # a map walks its keys
            self.emit("STORE", source, node)
            self.emit("CONST", self.scope.const(0), node)
            self.emit("STORE", index, node)
            top = self.scope.here()
            self.emit("STEP", None, node)
            self.emit("LOAD", index, node)
            self.emit("LOAD", source, node)
            self.emit("LEN", None, node)
            self.emit("LT", None, node)
            exit_jump = self.emit("JUMP_IF_FALSE", None, node)
            self.emit("LOAD", source, node)
            self.emit("LOAD", index, node)
            self.emit("INDEX", None, node)
            self.emit("STORE", node["name"], node)
            if node.get("index"):
                self.emit("LOAD", index, node)
                self.emit("STORE", node["index"], node)
            self.loops.append({"breaks": [], "continues": []})
            self.block_statements(node["body"])
            context = self.loops.pop()
            advance = self.scope.here()
            for jump in context["continues"]:
                self.scope.patch(jump, advance)
            self.emit("LOAD", index, node)
            self.emit("CONST", self.scope.const(1), node)
            self.emit("ADD", None, node)
            self.emit("STORE", index, node)
            self.emit("JUMP", top, node)
            self.patch_to_here(exit_jump)
            for jump in context["breaks"]:
                self.patch_to_here(jump)
            return

        if kind == "FuncDecl":
            child = self.compile_function(node["name"], node["params"], node["body"], node,
                                          node.get("defaults"))
            self.emit("MAKE_FUNC", self.scope.add_child(child), node)
            # DEFINE, not STORE: an inner function must not overwrite an outer
            # one with the same name.
            self.emit("DEFINE", node["name"], node)
            return

        if kind == "Return":
            if node["value"] is None:
                self.emit("CONST", self.scope.const(None), node)
            elif self.tail_call(node):
                return
            else:
                self.expression(node["value"])
            self.emit("RET", None, node)
            return

        if kind == "Throw":
            self.expression(node["value"])
            self.emit("THROW", None, node)
            return

        if kind == "Try":
            handler_jump = self.emit("PUSH_HANDLER", None, node)
            self.block_statements(node["body"])
            self.emit("POP_HANDLER", None, node)
            end_jump = self.emit("JUMP", None, node)
            self.patch_to_here(handler_jump)
            if node["errorName"]:
                self.emit("STORE", node["errorName"], node)
            else:
                self.emit("POP", None, node)
            self.block_statements(node["handler"])
            self.patch_to_here(end_jump)
            return

        if kind == "Ask":
            self.emit("ASK", (node["name"], node["prompt"]), node)
            return

        if kind == "Use":
            self.emit("USE", node["path"], node)
            self.module_scopes[-1].add(node["path"])
            return

        if kind == "FromImport":
            self.emit("IMPORT", (node["path"], tuple(node["names"])), node)
            return

        if kind == "MatrixDecl":
            self.expression(node["value"])
            self.emit("TO_MATRIX", None, node)   # `matrix M = [1, 2, 3]` is a 1x3 grid
            self.emit("STORE", node["name"], node)
            return

        raise OmLangError(f"Cannot compile statement '{kind}'", node.get("token"), "Compiler")

    def compile_function(self, name, params, body, node, defaults=None):
        """Compile a function body into its own Code object."""
        child = Code(name, params)
        child.defaults = tuple(sorted(defaults or ()))
        outer = self.scope
        self.scope = child
        # A parameter with a default starts as the missing sentinel; the
        # prelude gives it its default when the caller left it out.
        for index in child.defaults:
            self.emit("LOAD", params[index], node)
            self.emit("IS_MISSING", None, node)
            skip = self.emit("JUMP_IF_FALSE", None, node)
            self.expression((defaults or node.get("defaults") or {})[index])
            self.emit("STORE", params[index], node)
            self.patch_to_here(skip)
        start = self.scope.here()
        self.functions.append({"name": name, "params": params, "start": start})
        try:
            for stmt in body:
                self.statement(stmt)
        finally:
            self.functions.pop()
        self.emit("CONST", child.const(None), node)   # implicit null return
        self.emit("RET", None, node)
        self.scope = outer
        return child

    def tail_call(self, node):
        """A `give f(...)` that calls this very function: jump, do not call.

        It keeps the one frame, so a recursion that is really a loop does not
        hit the call limit. Only an exact argument count is used, because a
        shorter call must still run the defaults.
        """
        if not self.functions:
            return False
        value = node["value"]
        if value is None or value["type"] != "Call":
            return False
        callee = value["callee"]
        if callee["type"] != "Var" or callee["name"] != self.functions[-1]["name"]:
            return False
        params = self.functions[-1]["params"]
        if len(value["args"]) != len(params) or callee["name"] in params:
            return False
        temps = []
        for arg in value["args"]:
            self.expression(arg)
            name = self.temp_name()
            self.emit("STORE", name, node)
            temps.append(name)
        for name, param in zip(temps, params):
            self.emit("LOAD", name, node)
            self.emit("STORE", param, node)
        self.emit("JUMP", self.functions[-1]["start"], node)
        return True

    # -- expressions ---------------------------------------------------
    def expression(self, node):
        kind = node["type"]

        if kind == "Number":
            self.emit("CONST", self.scope.const(node["value"]), node)
            return
        if kind == "String":
            self.emit("CONST", self.scope.const(node["value"]), node)
            return
        if kind == "Boolean":
            self.emit("CONST", self.scope.const(node["value"]), node)
            return
        if kind == "Null":
            self.emit("CONST", self.scope.const(None), node)
            return
        if kind == "Var":
            self.emit("LOAD", node["name"], node)
            return

        if kind == "FuncExpr":
            child = self.compile_function("<lambda>", node["params"], node["body"], node,
                                          node.get("defaults"))
            self.emit("MAKE_FUNC", self.scope.add_child(child), node)
            return

        if kind == "Template":
            # weave "a {x} b" -> "a " + to_text(x) + " b"
            first = True
            for part in node["parts"]:
                if "text" in part:
                    self.emit("CONST", self.scope.const(part["text"]), node)
                else:
                    self.expression(part["expr"])
                    self.emit("TO_TEXT", None, node)
                if not first:
                    self.emit("ADD", None, node)
                first = False
            if first:
                self.emit("CONST", self.scope.const(""), node)
            return

        if kind == "List":
            for item in node["items"]:
                self.expression(item)
            self.emit("BUILD_LIST", len(node["items"]), node)
            return

        if kind == "Matrix":
            for row in node["rows"]:
                for cell in row:
                    self.expression(cell)
                self.emit("BUILD_LIST", len(row), node)
            self.emit("BUILD_MATRIX", len(node["rows"]), node)
            return

        if kind == "Dict":
            for pair in node["pairs"]:
                self.emit("CONST", self.scope.const(pair["key"]), node)
                self.expression(pair["value"])
            self.emit("BUILD_DICT", len(node["pairs"]), node)
            return

        if kind == "Unary":
            self.expression(node["operand"])
            self.emit("NEG" if node["op"] == "-" else "NOT", None, node)
            return

        if kind == "Binary":
            if node["op"] in ("&&", "||"):
                self.short_circuit(node)
                return
            self.expression(node["left"])
            self.expression(node["right"])
            self.emit({"==": "EQ", "!=": "NE", "<": "LT", ">": "GT",
                       "<=": "LE", ">=": "GE", "+": "ADD", "-": "SUB",
                       "*": "MUL", "/": "DIV", "%": "MOD"}[node["op"]], None, node)
            return

        if kind == "IfExpr":
            # an inline conditional answers a value: the condition picks which
            # branch is compiled, and both branches leave one value on the stack
            self.expression(node["condition"])
            jump_else = self.emit("JUMP_IF_FALSE", None, node)
            self.expression(node["then"])
            jump_end = self.emit("JUMP", None, node)
            self.patch_to_here(jump_else)
            self.expression(node["else"])
            self.patch_to_here(jump_end)
            return

        if kind == "Call":
            self.expression(node["callee"])
            for arg in node["args"]:
                self.expression(arg)
            self.emit("CALL", len(node["args"]), node)
            return

        if kind == "Index":
            self.expression(node["object"])
            self.expression(node["index"])
            self.emit("INDEX", None, node)
            return

        if kind == "Slice":
            self.expression(node["object"])
            if node["start"] is None:
                self.emit("CONST", self.scope.const(0), node)
            else:
                self.expression(node["start"])
            if node["end"] is None:
                self.emit("CONST", self.scope.const(None), node)
            else:
                self.expression(node["end"])
            self.emit("SLICE", None, node)
            return

        if kind == "Member":
            self.expression(node["object"])
            self.emit("GET_MEMBER", node["name"], node)
            return

        raise OmLangError(f"Cannot compile expression '{kind}'", node.get("token"), "Compiler")

    def short_circuit(self, node):
        """&& and || evaluate to booleans, and only evaluate the right side when needed."""
        if node["op"] == "&&":
            self.expression(node["left"])
            short = self.emit("JUMP_IF_FALSE", None, node)
            self.expression(node["right"])
            self.emit("TRUTHY", None, node)
            end = self.emit("JUMP", None, node)
            self.patch_to_here(short)
            self.emit("CONST", self.scope.const(False), node)
            self.patch_to_here(end)
        else:
            self.expression(node["left"])
            short = self.emit("JUMP_IF_TRUE", None, node)
            self.expression(node["right"])
            self.emit("TRUTHY", None, node)
            end = self.emit("JUMP", None, node)
            self.patch_to_here(short)
            self.emit("CONST", self.scope.const(True), node)
            self.patch_to_here(end)
