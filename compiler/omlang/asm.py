"""A small assembly backend: OmLang to x86-64, assembled with as and ld.

This is the first step of the plan to stop walking a tree. It handles a
deliberately small subset — whole numbers, arithmetic, variables, `say` and
`loop` — because the question it answers is not "can it compile everything",
it is "how fast is it when it does". If this subset is not dramatically faster
than the interpreter, the whole approach is wrong, and it is better to learn
that in a day than in a month.

It talks to the kernel directly: write and exit, no C library. That keeps the
output small and the linking simple — `as` and `ld` are all it needs.
"""

from .errors import OmLangError

# The subset this backend understands, named so a caller can say so plainly.
SUPPORTED = {
    "say", "loop", "take", "when", "otherwise", "elsewhen",
}

REGISTERS = ["%r8", "%r9", "%r10", "%r11"]


class AsmError(OmLangError):
    def __init__(self, message, node=None):
        # a node carries its token, and the token carries the line and column
        token = node.get("token") if isinstance(node, dict) else None
        super().__init__(message, token, "Assembly")


class Emitter:
    def __init__(self):
        self.lines = []
        self.depth = 0          # stack depth in 8-byte slots
        self.slots = {}         # variable name -> offset from %rbp
        self.next_slot = 0
        self.counter = 0        # unique labels
        self.strings = []       # (label, text) for the .data section
        self.lists = []         # (label, values) for the .data section
        self.records = []       # (label, [(key, tag, value)]) for .data
        self.shapes = {}        # variable name -> its field names, in order
        self.functions = {}     # name -> how many parameters it takes

    def label(self, prefix="L"):
        self.counter += 1
        return f".{prefix}{self.counter}"

    def emit(self, line):
        self.lines.append("    " + line)

    def mark(self, label):
        self.lines.append(f"{label}:")

    # -- values ---------------------------------------------------------
    def push(self, register):
        self.emit(f"push {register}")
        self.depth += 1

    def pop(self, register):
        self.emit(f"pop {register}")
        self.depth -= 1

    def slot(self, name):
        if name not in self.slots:
            self.slots[name] = self.next_slot
            self.next_slot += 1
        return self.slots[name]

    def tag_at(self, name):
        return 8 * (2 * self.slot(name) + 1)

    def value_at(self, name):
        return 8 * (2 * self.slot(name) + 2)

    # -- expressions ----------------------------------------------------
    def expression(self, node):
        """Leave the value in %rax."""
        kind = node.get("type")

        if kind == "String":
            raise AsmError("this backend can print a string, but not store one yet", node)

        if kind == "Number":
            value = node["value"]
            if isinstance(value, float) and not value.is_integer():
                raise AsmError("this backend handles whole numbers only", node)
            self.emit(f"mov ${int(value)}, %rax")
            return

        if kind == "Var":
            self.emit(f"mov -{self.value_at(node['name'])}(%rbp), %rax")
            return

        if kind == "List":
            # a list is a length word followed by tagged elements: 16 bytes
            # each, the tag then the value. A list may hold numbers, text or
            # other lists, because every element says what it is.
            label = self.label("list")
            self.lists.append((label, self.list_elements(node)))
            self.emit(f"lea {label}(%rip), %rax")
            self.emit("mov $2, %r10")            # the tag for a list
            return

        if kind == "Dict":
            # a record is its fields in a row: 16 bytes each, tag then value,
            # in the order they were written. Reading a field is a fixed offset.
            label, shape = self.record_literal(node)
            self.emit(f"lea {label}(%rip), %rax")
            self.emit("mov $3, %r10")            # the tag for a record
            return

        if kind == "Member":
            # r.field -> a fixed offset, because the field order is known here
            obj = node["object"]
            shape = self.shapes.get(obj.get("name")) if obj.get("type") == "Var" else None
            if shape is None or node["name"] not in shape:
                raise AsmError("that field is not in this record", node)
            index = shape.index(node["name"])
            self.expression(obj)
            if index:
                # move to the field first, then read it
                self.emit(f"add ${16 * index}, %rax")
            self.emit("mov (%rax), %r10")        # the field's tag
            self.emit("mov 8(%rax), %rax")       # the field's value
            return

        if kind == "Index":
            # the element is 16 bytes: tag first, value second
            self.expression(node["object"])
            self.push("%rax")
            self.expression(node["index"])
            self.emit("mov %rax, %r9")           # the position
            self.pop("%r8")                      # the list
            self.emit("shl $4, %r9")             # 16 bytes per element
            self.emit("lea 8(%r8, %r9), %rax")   # past the length word
            self.emit("mov (%rax), %r10")        # the element's tag
            self.emit("mov 8(%rax), %rax")       # the element's value
            return

        if kind == "Call":
            callee = node.get("callee", {})
            args = node.get("args", [])
            if callee.get("type") == "Var" and callee.get("name") == "len":
                if len(args) != 1:
                    raise AsmError("len takes one value", node)
                self.expression(args[0])
                self.emit("mov (%rax), %rax")    # the length word
                return

            if callee.get("type") != "Var":
                raise AsmError("this backend calls by name only", node)
            name = callee["name"]
            if name not in self.functions:
                raise AsmError(f"no function called '{name}'", node)
            if len(args) > 4:
                raise AsmError("a call takes four arguments at most", node)

            # evaluate right to left, so the first argument ends up in %rdi
            for arg in reversed(args):
                self.expression(arg)
                self.push("%rax")
            for register in ("%rdi", "%rsi", "%rdx", "%rcx")[:len(args)]:
                self.pop(register)
            self.emit(f"call fn_{name}")
            return

        if kind == "String":
            # a string in expression position is a pointer, tagged as text
            text = str(node["value"])
            label = self.label("str")
            self.strings.append((label, text))
            self.emit(f"lea {label}(%rip), %rax")
            self.emit("mov $1, %r10")            # the tag for text
            return

        if kind == "Unary":
            self.expression(node["operand"])
            if node["op"] == "-":
                self.emit("neg %rax")
            elif node["op"] == "not":
                self.emit("cmp $0, %rax")
                self.emit("sete %al")
                self.emit("movzbq %al, %rax")
            return

        if kind == "Binary":
            op = node["op"]
            self.expression(node["left"])
            self.push("%rax")
            self.expression(node["right"])
            self.pop("%r8")            # left in r8, right in rax

            if op == "+":
                self.emit("add %r8, %rax")
            elif op == "-":
                self.emit("sub %rax, %r8")
                self.emit("mov %r8, %rax")
            elif op == "*":
                self.emit("imul %r8, %rax")
            elif op in ("/", "%"):
                self.emit("mov %rax, %r9")      # divisor
                self.emit("mov %r8, %rax")      # dividend
                self.emit("cqto")
                self.emit("idiv %r9")
                if op == "%":
                    self.emit("mov %rdx, %rax")
            elif op in ("<", ">", "<=", ">=", "==", "!="):
                self.emit("cmp %rax, %r8")
                table = {"<": "setl", ">": "setg", "<=": "setle",
                         ">=": "setge", "==": "sete", "!=": "setne"}
                self.emit(f"{table[op]} %al")
                self.emit("movzbq %al, %rax")
            else:
                raise AsmError(f"this backend does not handle '{op}' yet", node)
            return

        if kind == "IfExpr":
            self.expression(node["condition"])
            otherwise = self.label("else")
            done = self.label("end")
            self.emit("cmp $0, %rax")
            self.emit(f"je {otherwise}")
            self.expression(node["then"])
            self.emit(f"jmp {done}")
            self.mark(otherwise)
            self.expression(node["else"])
            self.mark(done)
            return

        raise AsmError(f"this backend does not handle {kind} yet", node)

    def record_literal(self, node):
        """Write a record literal into .data. Answers (label, field names)."""
        label = self.label("rec")
        shape = []
        fields = []
        for pair in node.get("pairs", []):
            key = pair["key"]
            value = pair["value"]
            kind = value.get("type")
            if kind == "Number":
                fields.append((key, 0, int(value["value"])))
            elif kind == "String":
                text = str(value["value"])
                text_label = self.label("str")
                self.strings.append((text_label, text))
                fields.append((key, 1, text_label))
            elif kind == "List":
                inner = self.label("list")
                self.lists.append((inner, self.list_elements(value)))
                fields.append((key, 2, inner))
            else:
                raise AsmError("this backend does not handle that in a record yet", value)
            shape.append(key)
        self.records.append((label, fields))
        return label, shape

    def list_elements(self, node):
        """The tagged elements of a list literal: (tag, value) pairs."""
        out = []
        for item in node.get("items", []):
            kind = item.get("type")
            if kind == "Number":
                out.append((0, int(item["value"])))
            elif kind == "String":
                text = str(item["value"])
                label = self.label("str")
                self.strings.append((label, text))
                out.append((1, label))
            elif kind == "List":
                inner = self.label("list")
                self.lists.append((inner, self.list_elements(item)))
                out.append((2, inner))
            else:
                raise AsmError("this backend does not handle that in a list yet", item)
        return out

    # -- statements -----------------------------------------------------
    def statement(self, node):
        kind = node.get("kind") or node.get("type")

        if kind in ("say", "Show"):
            # A string literal goes straight to write: no conversion needed.
            # Anything else is a number, and print_int turns it into digits.
            literal = node["expr"]
            if literal.get("type") == "String":
                text = str(literal["value"])
                label = self.label("str")
                self.strings.append((label, text))
                self.emit("mov $1, %rax")            # write
                self.emit("mov $1, %rdi")            # stdout
                self.emit(f"lea {label}(%rip), %rsi")
                self.emit(f"mov ${len(text.encode()) + 1}, %rdx")
                self.emit("syscall")
                return
            expr = node["expr"]
            if expr.get("type") == "Var":
                # the name may hold a number or text: the tag decides
                name = expr["name"]
                as_text = self.label("text")
                done = self.label("said")
                self.emit(f"cmpq $1, -{self.tag_at(name)}(%rbp)")
                self.emit(f"je {as_text}")
                self.emit(f"mov -{self.value_at(name)}(%rbp), %rdi")
                self.emit("call print_int")
                self.emit(f"jmp {done}")
                self.mark(as_text)
                self.emit("mov $1, %rax")
                self.emit("mov $1, %rdi")
                self.emit(f"mov -{self.value_at(name)}(%rbp), %rsi")
                self.emit("call print_text")
                self.mark(done)
                return
            if expr.get("type") in ("Index", "Member"):
                # an element and a field both carry a tag, so a list or a
                # record may mix numbers and text and each prints correctly
                as_text = self.label("text")
                done = self.label("said")
                self.expression(expr)
                self.emit("cmp $1, %r10")
                self.emit(f"je {as_text}")
                self.emit("mov %rax, %rdi")
                self.emit("call print_int")
                self.emit(f"jmp {done}")
                self.mark(as_text)
                self.emit("mov %rax, %rsi")
                self.emit("call print_text")
                self.mark(done)
                return

            self.expression(expr)
            self.emit("mov %rax, %rdi")
            self.emit("call print_int")
            return

        if kind in ("take", "assign", "Assign"):
            target = node.get("target")
            name = target["name"] if isinstance(target, dict) else node.get("name")
            # the parser calls an assignment's right side "value"
            right = node.get("expr") or node["value"]
            if right.get("type") == "Dict":
                label, shape = self.record_literal(right)
                self.shapes[name] = shape
                self.emit(f"movq $3, -{self.tag_at(name)}(%rbp)")
                self.emit(f"lea {label}(%rip), %rax")
                self.emit(f"mov %rax, -{self.value_at(name)}(%rbp)")
                return

            if right.get("type") == "List":
                label = self.label("list")
                self.lists.append((label, self.list_elements(right)))
                self.emit(f"movq $2, -{self.tag_at(name)}(%rbp)")
                self.emit(f"lea {label}(%rip), %rax")
                self.emit(f"mov %rax, -{self.value_at(name)}(%rbp)")
                return

            if right.get("type") == "String":
                self.emit(f"movq $-{self.tag_at(name)}, %rax")   # placeholder
                self.emit(f"movq $1, -{self.tag_at(name)}(%rbp)")
                text = str(right["value"])
                label = self.label("str")
                self.strings.append((label, text))
                self.emit(f"lea {label}(%rip), %rax")
                self.emit(f"mov %rax, -{self.value_at(name)}(%rbp)")
                return
            self.expression(right)
            self.emit(f"movq $0, -{self.tag_at(name)}(%rbp)")
            self.emit(f"mov %rax, -{self.value_at(name)}(%rbp)")
            return

        if kind == "set":
            # only plain names here; a field or an index needs a heap, which
            # this first step deliberately does not have
            self.expression(node["expr"])
            offset = self.slot(node["name"])
            self.emit(f"mov %rax, -{8 * (offset + 1)}(%rbp)")
            return

        if kind == "FuncDecl":
            self.functions[node["name"]] = len(node.get("params", []))
            return

        if kind == "Return":
            self.expression(node["value"])
            self.emit("leave")
            self.emit("ret")
            return

        if kind == "If":
            done = self.label("endif")
            for branch in node["branches"]:
                nxt = self.label("next")
                self.expression(branch["condition"])
                self.emit("cmp $0, %rax")
                self.emit(f"je {nxt}")
                for inner in branch["body"]:
                    self.statement(inner)
                self.emit(f"jmp {done}")
                self.mark(nxt)
            if node.get("elseBody"):
                for inner in node["elseBody"]:
                    self.statement(inner)
            self.mark(done)
            return

        if kind == "While":
            top = self.label("while")
            done = self.label("endwhile")
            self.mark(top)
            self.expression(node["condition"])
            self.emit("cmp $0, %rax")
            self.emit(f"je {done}")
            for inner in node["body"]:
                self.statement(inner)
            self.emit(f"jmp {top}")
            self.mark(done)
            return

        if kind == "loop":
            raise AsmError("'loop' as a bare repeat is not in this backend yet", node)

        raise AsmError(f"this backend does not handle a {kind} statement yet", node)


def program(ast):
    """Compile a parsed program to x86-64 assembly text."""
    emitter = Emitter()
    body = ast if isinstance(ast, list) else ast.get("body", [])

    emitter.lines.append(".global _start")
    emitter.lines.append(".text")
    emitter.mark("_start")
    emitter.emit("mov %rsp, %rbp")
    emitter.emit(f"sub ${8 * 64}, %rsp")        # room for 64 variables

    for node in body:
        emitter.statement(node)

    emitter.emit("mov $60, %rax")               # exit
    emitter.emit("xor %rdi, %rdi")
    emitter.emit("syscall")

    # print_text: the pointer in %rsi points at a length word, and the text
    # follows it. One write, no scan for a terminator.
    emitter.mark("print_text")
    emitter.emit("push %rbp")
    emitter.emit("mov %rsp, %rbp")
    emitter.emit("mov (%rsi), %rdx")            # the length
    emitter.emit("add $8, %rsi")                # the text itself
    emitter.emit("mov $1, %rax")                # write
    emitter.emit("mov $1, %rdi")                # stdout
    emitter.emit("syscall")
    emitter.emit("leave")
    emitter.emit("ret")

    # print_int: write the number in %rdi as decimal, then a newline
    emitter.mark("print_int")
    emitter.emit("push %rbp")
    emitter.emit("mov %rsp, %rbp")
    emitter.emit("sub $32, %rsp")
    emitter.emit("lea -1(%rbp), %rsi")
    emitter.emit("movb $10, (%rsi)")            # the newline
    emitter.emit("mov %rdi, %rax")
    emitter.emit("mov $10, %rcx")
    emitter.emit("xor %r8, %r8")                # digit count
    emitter.mark("print_digit")
    emitter.emit("xor %rdx, %rdx")
    emitter.emit("div %rcx")
    emitter.emit("add $48, %dl")
    emitter.emit("dec %rsi")
    emitter.emit("mov %dl, (%rsi)")
    emitter.emit("inc %r8")
    emitter.emit("test %rax, %rax")
    emitter.emit("jnz print_digit")
    emitter.emit("mov $1, %rax")                # write
    emitter.emit("mov $1, %rdi")
    emitter.emit("mov %r8, %rdx")
    emitter.emit("inc %rdx")                    # the newline
    emitter.emit("syscall")
    emitter.emit("leave")
    emitter.emit("ret")

    # the functions, after the main body has run its course
    for node in body:
        if node.get("type") != "FuncDecl":
            continue
        emitter.lines.append("")
        emitter.lines.append(f"fn_{node['name']}:")
        emitter.emit("push %rbp")
        emitter.emit("mov %rsp, %rbp")
        emitter.emit(f"sub ${8 * 64}, %rsp")
        for index, param in enumerate(node.get("params", [])):
            register = ("%rdi", "%rsi", "%rdx", "%rcx")[index]
            emitter.emit(f"mov {register}, -{emitter.value_at(param)}(%rbp)")
            emitter.emit(f"movq $0, -{emitter.tag_at(param)}(%rbp)")
        for inner in node.get("body", []):
            emitter.statement(inner)
        emitter.emit("xor %rax, %rax")          # a function that falls off the end
        emitter.emit("leave")
        emitter.emit("ret")

    if emitter.lists:
        emitter.lines.append(".data")
        for label, elements in emitter.lists:
            emitter.lines.append(f"{label}: .quad {len(elements)}")
            for tag, value in elements:
                emitter.lines.append(f"    .quad {tag}")
                emitter.lines.append(f"    .quad {value}")

    if emitter.records:
        emitter.lines.append(".data")
        for label, fields in emitter.records:
            emitter.lines.append(f"{label}:")
            for _key, tag, value in fields:
                emitter.lines.append(f"    .quad {tag}")
                emitter.lines.append(f"    .quad {value}")

    if emitter.strings:
        emitter.lines.append(".data")
        for label, text in emitter.strings:
            escaped = text.replace("\\", "\\\\").replace('"', '\\"')
            emitter.lines.append(f"{label}: .quad {len(text.encode()) + 1}")
            emitter.lines.append(f'{label}_t: .ascii "{escaped}\\n"')

    return "\n".join(emitter.lines) + "\n"
