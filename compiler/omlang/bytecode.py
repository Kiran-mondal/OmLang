"""Bytecode: the instruction set, the Code container, and a disassembler."""


class Code:
    """One compiled function (or the top-level program)."""

    __slots__ = ("name", "params", "defaults", "instrs", "consts", "children", "lines")

    def __init__(self, name="<main>", params=None):
        self.name = name
        self.params = params or []
        self.defaults = ()    # indexes of the parameters that have a default
        self.instrs = []      # list of [op, arg]
        self.consts = []      # literal values, referenced by CONST
        self.children = []    # nested Code objects, referenced by MAKE_FUNC
        self.lines = []       # source line of each instruction

    def emit(self, op, arg=None, token=None):
        self.instrs.append([op, arg])
        self.lines.append(token)
        return len(self.instrs) - 1

    def const(self, value):
        for index, existing in enumerate(self.consts):
            if type(existing) is type(value) and existing == value:
                return index
        self.consts.append(value)
        return len(self.consts) - 1

    def add_child(self, code):
        self.children.append(code)
        return len(self.children) - 1

    def patch(self, index, target):
        self.instrs[index][1] = target

    def here(self):
        return len(self.instrs)

    def disassemble(self, indent=0):
        pad = "  " * indent
        out = [f"{pad}== {self.name}({', '.join(self.params)}) =="]
        for index, (op, arg) in enumerate(self.instrs):
            line = self.lines[index]
            suffix = "" if arg is None else f" {arg}"
            where = f"    ; line {line['line']}" if line else ""
            out.append(f"{pad}{index:4d}  {op}{suffix}" + where)
        for child in self.children:
            out.append(child.disassemble(indent + 1))
        return "\n".join(out)
