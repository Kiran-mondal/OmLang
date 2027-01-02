"""VM: executes bytecode produced by the compiler."""

import json
import math
import sys

from .errors import OmLangError
from .builtins import BUILTINS, CALLBACK_BUILTINS, ALL_BUILTIN_NAMES
from .values import Matrix, is_matrix, BuiltinRef, OmSet

MAX_STEPS = 1_000_000
# 200 frames is too few for ordinary recursion, and far too few for an
# interpreter running an interpreter. Python itself allows about 1000
# before its own stack gives out, so this follows it rather than
# stopping honest programs early.
MAX_CALL_DEPTH = 500   # the same number the browser engine can reach
MAX_OUTPUT_LINES = 5000

_MISSING = object()
_NO_ARG = object()   # a parameter the caller left out (defaults only)
_CALLED = object()   # sentinel: a frame was pushed, the value arrives later
_BUILTIN_REFS = {}   # one BuiltinRef per builtin name, not a new one per LOAD


class _Aborted(Exception):
    """Raised when an error inside a callback was caught by a handler outside it."""


class OmFunction:
    __slots__ = ("code", "closure", "name")

    def __init__(self, code, closure, name):
        self.code = code
        self.closure = closure
        self.name = name


class Env:
    __slots__ = ("vars", "parent")

    def __init__(self, parent=None):
        self.vars = {}
        self.parent = parent

    def get(self, name):
        # one dict lookup per level, not two: `name in vars` then `vars[name]`
        # doubled the cost of every variable read
        env = self
        while env is not None:
            found = env.vars.get(name, _MISSING)
            if found is not _MISSING:
                return found
            env = env.parent
        return _MISSING

    def define(self, name, value):
        self.vars[name] = value

    def assign(self, name, value):
        env = self
        while env is not None:
            if name in env.vars:
                env.vars[name] = value
                return True
            env = env.parent
        return False


class Frame:
    __slots__ = ("code", "ip", "stack", "env")

    def __init__(self, code, env):
        self.code = code
        self.ip = 0
        self.stack = []
        self.env = env


# -- value helpers -----------------------------------------------------

def _module_name(path):
    """'math' -> math, './helpers.om' -> helpers."""
    base = path.replace("\\", "/").split("/")[-1]
    return base[:-3] if base.endswith(".om") else base


def truthy(value):
    if value is None or value is False:
        return False
    if value is True:
        return True
    if isinstance(value, (int, float)):
        return value != 0 and not (isinstance(value, float) and math.isnan(value))
    if isinstance(value, str):
        return len(value) > 0
    return True


def number_str(n):
    if isinstance(n, float):
        if math.isnan(n):
            return "NaN"
        if math.isinf(n):
            return "Infinity" if n > 0 else "-Infinity"
        if n.is_integer() and abs(n) < 1e21:
            return str(int(n))
    return repr(n) if isinstance(n, float) else str(n)


def type_name(value):
    if value is None:
        return "nothing"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)):
        return "number"
    if isinstance(value, str):
        return "string"
    if isinstance(value, Matrix):
        return "matrix"
    if isinstance(value, list):
        return "list"
    if isinstance(value, dict):
        return "data"
    if isinstance(value, OmSet):
        return "set"
    if isinstance(value, OmFunction):
        return "function"
    if isinstance(value, BuiltinRef):
        return "builtin function"
    return "value"


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def format_value(value, depth=0):
    if value is None:
        return "nothing"
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, (int, float)):
        return number_str(value)
    if isinstance(value, str):
        return value if depth == 0 else json.dumps(value, ensure_ascii=False)
    if isinstance(value, OmFunction):
        return f"func {value.name}({', '.join(value.code.params)})"
    if isinstance(value, BuiltinRef):
        return f"builtin {value.name}"
    if isinstance(value, Matrix):
        if depth == 0:
            return format_matrix(value)
        return "[" + ", ".join(format_value(item, depth + 1) for item in value) + "]"
    if isinstance(value, list):
        return "[" + ", ".join(format_value(item, depth + 1) for item in value) + "]"
    if isinstance(value, OmSet):
        if not value.items:
            return "{}"
        return "{ " + ", ".join(format_value(item, depth + 1) for item in value.items) + " }"
    if isinstance(value, dict):
        if not value:
            return "{}"
        parts = []
        for key, item in value.items():
            shown = key if _is_plain_key(key) else json.dumps(key, ensure_ascii=False)
            parts.append(f"{shown}: {format_value(item, depth + 1)}")
        return "{ " + ", ".join(parts) + " }"
    return str(value)


def _is_plain_key(key):
    if not isinstance(key, str) or not key:
        return False
    if not (key[0].isalpha() or key[0] == "_"):
        return False
    return all(ch.isalnum() or ch == "_" for ch in key[1:]) and key.isascii()


def format_matrix(rows):
    cells = []
    for row in rows:
        items = row if isinstance(row, list) else [row]
        cells.append([format_value(cell, 1) for cell in items])
    widths = []
    for row in cells:
        for index, cell in enumerate(row):
            while len(widths) <= index:
                widths.append(0)
            widths[index] = max(widths[index], len(cell))
    lines = []
    for row in cells:
        padded = [cell.ljust(widths[index]) for index, cell in enumerate(row)]
        lines.append("  ".join(padded).rstrip())
    return "\n".join(lines)


def equals(a, b):
    if a is None or b is None:
        return a is b
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if is_number(a) and is_number(b):
        return a == b
    if isinstance(a, str) and isinstance(b, str):
        return a == b
    return a is b


class VM:
    def __init__(self, module_loader=None, stdin=None):
        self.output = []
        self.stdin = stdin if stdin is not None else sys.stdin
        self.steps = 0
        self.handlers = []   # (frame_index, target_ip, stack_len)
        self.frames = []
        self.module_loader = module_loader
        # the limits start at the defaults; limit("steps", n) changes one
        self.max_steps = MAX_STEPS
        self.max_depth = MAX_CALL_DEPTH
        self.max_output = MAX_OUTPUT_LINES

    # -- entry point ---------------------------------------------------
    def run(self, code, capture=False):
        self.output = []
        self.steps = 0
        self.handlers = []
        root = Env(None)
        self.frames = [Frame(code, root)]
        self._execute_until(0)
        if capture:
            return dict(root.vars)
        return "\n".join(self.output)

    # -- core loop -----------------------------------------------------
    def _execute_until(self, target_depth):
        frames = self.frames
        steps = self.steps          # a local: the attribute is read and written on every STEP
        while len(frames) > target_depth:
            frame = frames[-1]
            instrs = frame.code.instrs
            count = len(instrs)
            if frame.ip >= count:
                frames.pop()
                continue
            stack = frame.stack
            consts = frame.code.consts
            ip = frame.ip                 # a local: frame.ip is read and written per instruction
            while ip < count:
                op, arg = instrs[ip]
                ip += 1

                # Fast path: the twelve opcodes that carry most loops. Each one
                # is a dict or list operation, so skipping the dispatch chain in
                # _step for them is worth more than any other single change.
                # ADD and SUB are here for the two floats case only — a string,
                # a matrix or a mixed pair goes to _arithmetic as before. CALL
                # and RET are here for a plain OmLang function with no defaults
                # and the right number of arguments; anything else falls back.
                stack = frame.stack
                handled = True
                if op == "LOAD":
                    # the current frame's env first: a loop variable is almost
                    # always there. A name from an enclosing scope walks the
                    # parent chain here, without the call into Env.get.
                    env = frame.env
                    value = env.vars.get(arg, _MISSING)
                    while value is _MISSING and env.parent is not None:
                        env = env.parent
                        value = env.vars.get(arg, _MISSING)
                    if value is not _MISSING:
                        stack.append(value)
                    else:
                        # a builtin is not in any env: one cached reference per name
                        value = _BUILTIN_REFS.get(arg)
                        if value is not None:
                            stack.append(value)
                        else:
                            # undefined, or a builtin not seen yet: the slow path
                            # raises the error with its line and column
                            handled = False
                elif op == "STEP":
                    # the step counter and the limit check, without the call into
                    # _step; past the limit the slow path raises with the line.
                    # The counter lives in a local for the whole loop.
                    steps += 1
                    if steps > self.max_steps:
                        handled = False
                elif op == "CONST":
                    stack.append(consts[arg])
                elif op == "STORE":
                    value = stack.pop()
                    env = frame.env
                    if arg in env.vars:
                        env.vars[arg] = value
                    elif not env.assign(arg, value):
                        env.define(arg, value)
                elif op == "ADD":
                    right = stack.pop()
                    left = stack.pop()
                    if (type(left) is float or type(left) is int) and (type(right) is float or type(right) is int):
                        stack.append(left + right)
                    else:
                        stack.append(left)
                        stack.append(right)
                        handled = False
                elif op == "LT":
                    right = stack.pop()
                    left = stack.pop()
                    stack.append(left < right)
                elif op == "JUMP_IF_FALSE":
                    # the common cases without a call: a bool or a float
                    value = stack.pop()
                    if value is True:
                        pass
                    elif value is False or value is None:
                        ip = arg
                    elif type(value) is float or type(value) is int:
                        if value == 0 or value != value:   # zero or NaN
                            ip = arg
                    elif not truthy(value):
                        ip = arg
                elif op == "JUMP":
                    ip = arg
                elif op == "CALL":
                    # a call to an OmLang function, bound here instead of in _call
                    if arg:
                        args = stack[len(stack) - arg:]
                        del stack[len(stack) - arg:]
                    else:
                        args = []
                    callee = stack.pop()
                    if (type(callee) is OmFunction and not callee.code.defaults
                            and len(args) == len(callee.code.params)
                            and len(frames) <= self.max_depth):
                        env = Env(callee.closure)
                        env.vars = dict(zip(callee.code.params, args))
                        frames.append(Frame(callee.code, env))
                    else:
                        # a builtin, a default, a wrong count or too deep: the
                        # slow path raises the error with its line and column
                        stack.append(callee)
                        stack.extend(args)
                        handled = False
                elif op == "RET":
                    value = stack.pop() if stack else None
                    frames.pop()
                    if frames:
                        frames[-1].stack.append(value)
                elif op == "SUB":
                    right = stack.pop()
                    left = stack.pop()
                    if (type(left) is float or type(left) is int) and (type(right) is float or type(right) is int):
                        stack.append(left - right)
                    else:
                        stack.append(left)
                        stack.append(right)
                        handled = False
                elif op == "GT":
                    right = stack.pop()
                    left = stack.pop()
                    stack.append(left > right)
                elif op == "INC":
                    # the folded x = x + <number>: one instruction, no stack.
                    # A string on both sides is text building (text = text + "x")
                    # and is just as common as a number.
                    name, amount = arg
                    env = frame.env
                    value = env.vars.get(name, _MISSING)
                    if (type(value) is float or type(value) is int) and (type(amount) is float or type(amount) is int):
                        env.vars[name] = value + amount
                    elif type(value) is str and type(amount) is str:
                        env.vars[name] = value + amount
                    else:
                        handled = False
                elif op == "ADD_TO":
                    # the folded x = x + y, same idea
                    name, other = arg
                    env = frame.env
                    left = env.vars.get(name, _MISSING)
                    right = env.vars.get(other, _MISSING)
                    if (type(left) is float or type(left) is int) and (type(right) is float or type(right) is int):
                        env.vars[name] = left + right
                    elif type(left) is str and type(right) is str:
                        env.vars[name] = left + right
                    else:
                        handled = False
                elif op == "JUMP_IF_NOT_LT":
                    # the folded loop condition: x < k, jump away when it fails
                    name, limit, target = arg
                    left = frame.env.vars.get(name, _MISSING)
                    if (type(left) is float or type(left) is int) and (type(limit) is float or type(limit) is int):
                        if not (left < limit):
                            ip = target
                    else:
                        handled = False
                else:
                    handled = False

                if not handled:
                    self.steps = steps
                    frame.ip = ip - 1
                    token = frame.code.lines[ip - 1]
                    frame.ip = ip
                    try:
                        halt = self._step(op, arg, frame, token)
                    except OmLangError as err:
                        if not self._unwind(err):
                            raise
                        # the handler's target is in frame.ip now; take it back.
                        # _unwind may have reset the step budget (a caught
                        # limit error) — the local copy has to see that.
                        ip = frame.ip
                        steps = self.steps
                        break
                    except _Aborted:
                        break
                    ip = frame.ip
                    if halt:
                        self.steps = steps
                        return
                    if frames[-1] is not frame:
                        break
                if frames[-1] is not frame:
                    break
            frame.ip = ip
            if frames and frames[-1] is frame and ip >= count:
                frames.pop()
        self.steps = steps

    def _unwind(self, err):
        """Give the error to the nearest handler. False when nothing catches it."""
        while self.handlers:
            frame_index, target_ip, stack_len = self.handlers.pop()
            if frame_index >= len(self.frames):
                continue
            del self.frames[frame_index + 1:]
            frame = self.frames[frame_index]
            frame.ip = target_ip
            del frame.stack[stack_len:]
            frame.stack.append(err.raw)
            if err.kind == "Limit":
                # the step budget was spent to raise this; a handler that
                # catches it gets a fresh one, or the next STEP would raise
                # again at once and the guard could never recover
                self.steps = 0
            return True
        return False

    # -- instructions ---------------------------------------------------
    def _step(self, op, arg, frame, token):
        stack = frame.stack

        if op == "STEP":
            self.steps += 1
            if self.steps > self.max_steps:
                raise OmLangError(
                    "Maximum execution limit exceeded (possible infinite loop).", token, "Limit"
                )
            return False

        if op == "CONST":
            stack.append(frame.code.consts[arg])
            return False

        if op == "LOAD":
            value = frame.env.get(arg)
            if value is _MISSING:
                if arg in ALL_BUILTIN_NAMES:
                    value = _BUILTIN_REFS.get(arg)
                    if value is None:
                        value = BuiltinRef(arg)
                        _BUILTIN_REFS[arg] = value
                else:
                    raise OmLangError(f"Undefined variable '{arg}'", token, "Runtime")
            stack.append(value)
            return False

        if op == "STORE":
            value = stack.pop()
            if not frame.env.assign(arg, value):
                frame.env.define(arg, value)
            return False

        if op == "DEFINE":
            frame.env.define(arg, stack.pop())
            return False

        if op == "POP":
            stack.pop()
            return False

        if op == "MAKE_FUNC":
            child = frame.code.children[arg]
            stack.append(OmFunction(child, frame.env, child.name))
            return False

        if op == "CALL":
            args = stack[len(stack) - arg:] if arg else []
            del stack[len(stack) - arg:]
            callee = stack.pop()
            value = self._call(callee, args, token)
            if value is not _CALLED:
                stack.append(value)
            return False

        if op == "RET":
            value = stack.pop() if stack else None
            self.frames.pop()
            if self.frames:
                self.frames[-1].stack.append(value)
            return False

        if op == "HALT":
            self.frames.clear()
            return True

        if op == "JUMP":
            frame.ip = arg
            return False

        if op == "JUMP_IF_FALSE":
            if not truthy(stack.pop()):
                frame.ip = arg
            return False

        if op == "JUMP_IF_TRUE":
            if truthy(stack.pop()):
                frame.ip = arg
            return False

        if op == "TRUTHY":
            stack.append(truthy(stack.pop()))
            return False

        if op == "NEG":
            value = stack.pop()
            if not is_number(value):
                raise OmLangError(f"Cannot negate {type_name(value)}", token, "Runtime")
            stack.append(-value)
            return False

        if op == "NOT":
            stack.append(not truthy(stack.pop()))
            return False

        if op == "JUMP_IF_NOT_LT":
            # the folded `x < k`, the long way round: LOAD x, CONST k, LT, JUMP_IF_FALSE
            name, limit, target = arg
            left = frame.env.get(name)
            if left is _MISSING:
                if name in ALL_BUILTIN_NAMES:
                    left = _BUILTIN_REFS.get(name)
                    if left is None:
                        left = BuiltinRef(name)
                        _BUILTIN_REFS[name] = left
                else:
                    raise OmLangError(f"Undefined variable '{name}'", token, "Runtime")
            if not truthy(self._compare("LT", left, limit, token)):
                frame.ip = target
            return False

        if op == "ADD_TO":
            # the folded x = x + y, the long way round: LOAD x, LOAD y, ADD, STORE x
            name, other = arg
            left = frame.env.get(name)
            if left is _MISSING:
                if name in ALL_BUILTIN_NAMES:
                    left = _BUILTIN_REFS.get(name)
                    if left is None:
                        left = BuiltinRef(name)
                        _BUILTIN_REFS[name] = left
                else:
                    raise OmLangError(f"Undefined variable '{name}'", token, "Runtime")
            right = frame.env.get(other)
            if right is _MISSING:
                if other in ALL_BUILTIN_NAMES:
                    right = _BUILTIN_REFS.get(other)
                    if right is None:
                        right = BuiltinRef(other)
                        _BUILTIN_REFS[other] = right
                else:
                    raise OmLangError(f"Undefined variable '{other}'", token, "Runtime")
            result = self._arithmetic("ADD", left, right, token)
            if not frame.env.assign(name, result):
                frame.env.define(name, result)
            return False

        if op == "INC":
            # the folded x = x + <number>, the long way round: LOAD x, ADD, STORE x
            name, amount = arg
            value = frame.env.get(name)
            if value is _MISSING:
                if name in ALL_BUILTIN_NAMES:
                    value = _BUILTIN_REFS.get(name)
                    if value is None:
                        value = BuiltinRef(name)
                        _BUILTIN_REFS[name] = value
                else:
                    raise OmLangError(f"Undefined variable '{name}'", token, "Runtime")
            result = self._arithmetic("ADD", value, amount, token)
            if not frame.env.assign(name, result):
                frame.env.define(name, result)
            return False

        if op in ("ADD", "SUB", "MUL", "DIV", "MOD"):
            right = stack.pop()
            left = stack.pop()
            stack.append(self._arithmetic(op, left, right, token))
            return False

        if op in ("EQ", "NE"):
            right = stack.pop()
            left = stack.pop()
            same = equals(left, right)
            stack.append(same if op == "EQ" else not same)
            return False

        if op in ("LT", "GT", "LE", "GE"):
            right = stack.pop()
            left = stack.pop()
            stack.append(self._compare(op, left, right, token))
            return False

        if op == "IS_MISSING":
            # true when the caller left this parameter out (defaults only)
            stack.append(stack.pop() is _NO_ARG)
            return False

        if op == "TO_TEXT":
            # weave: a value written the way say would print it
            stack.append(format_value(stack.pop(), 0))
            return False

        if op == "LEN":
            value = stack.pop()
            if isinstance(value, (list, str)):
                stack.append(len(value))
            elif isinstance(value, (dict, OmSet)):
                stack.append(len(value))
            else:
                raise OmLangError(f"Cannot take the length of {type_name(value)}", token, "Runtime")
            return False

        if op == "KEYS":
            # what an each loop walks: a map gives its keys, a list and a
            # string are already what they walk
            value = stack.pop()
            if isinstance(value, dict):
                stack.append(list(value.keys()))
            elif isinstance(value, OmSet):
                stack.append(list(value.items))
            else:
                stack.append(value)
            return False

        if op == "TO_MATRIX":
            value = stack.pop()
            if is_matrix(value):
                stack.append(value)
            elif isinstance(value, list):
                stack.append(Matrix([list(value)]))
            else:
                raise OmLangError(f"Cannot make a matrix from {type_name(value)}", token, "Runtime")
            return False

        if op == "BUILD_LIST":
            items = stack[len(stack) - arg:] if arg else []
            del stack[len(stack) - arg:]
            stack.append(list(items))
            return False

        if op == "BUILD_MATRIX":
            rows = stack[len(stack) - arg:] if arg else []
            del stack[len(stack) - arg:]
            stack.append(Matrix(rows))
            return False

        if op == "BUILD_DICT":
            count = arg * 2
            items = stack[len(stack) - count:] if count else []
            del stack[len(stack) - count:]
            result = {}
            for index in range(0, len(items), 2):
                result[str(items[index])] = items[index + 1]
            stack.append(result)
            return False

        if op == "INDEX":
            index = stack.pop()
            container = stack.pop()
            stack.append(self._index(container, index, token))
            return False

        if op == "SLICE":
            end = stack.pop()
            start = stack.pop()
            container = stack.pop()
            stack.append(self._slice(container, start, end, token))
            return False

        if op == "SET_INDEX":
            value = stack.pop()
            index = stack.pop()
            container = stack.pop()
            self._set_index(container, index, value, token)
            return False

        if op == "SET_NAMED_INDEX":
            value = stack.pop()
            index = stack.pop()
            current = frame.env.get(arg)
            # A record takes any key; only a list or a string needs a number.
            if isinstance(current, dict):
                current[str(index)] = value
                return False
            position = self._as_index(index, token)
            if isinstance(current, str):
                if position < 0 or position >= len(current):
                    raise OmLangError(
                        f"Index {position} is out of range for a string of length {len(current)}",
                        token, "Runtime",
                    )
                text = value if isinstance(value, str) else format_value(value, 0)
                updated = current[:position] + text + current[position + 1:]
                if not frame.env.assign(arg, updated):
                    frame.env.define(arg, updated)
                return False
            if isinstance(current, list):
                if position < 0 or position >= len(current):
                    raise OmLangError(
                        f"Index {position} is out of range for a list of length {len(current)}",
                        token, "Runtime",
                    )
                current[position] = value
                return False
            raise OmLangError("Cannot set an index on this value", token, "Runtime")

        if op == "GET_MEMBER":
            container = stack.pop()
            stack.append(self._member(container, arg, token))
            return False

        if op == "SET_MEMBER":
            value = stack.pop()
            container = stack.pop()
            if isinstance(container, dict):
                container[arg] = value
            elif isinstance(container, list):
                setattr(container, arg, value)
            else:
                raise OmLangError(f"Cannot set '{arg}' on {type_name(container)}", token, "Runtime")
            return False

        if op == "SHOW":
            value = stack.pop()
            if len(self.output) >= self.max_output:
                raise OmLangError(f"Output limit of {self.max_output} lines reached.", token, "Limit")
            self.output.append(format_value(value, 0))
            return False

        if op == "TRACE":
            # the value and the line it came from: `trace x` -> [trace] line 4: 42
            value = stack.pop()
            if len(self.output) >= self.max_output:
                raise OmLangError(f"Output limit of {self.max_output} lines reached.", token, "Limit")
            line = token["line"] if token else 0
            self.output.append(f"[trace] line {line}: {format_value(value, 0)}")
            return False

        if op == "THROW":
            value = stack.pop()
            raise OmLangError(format_value(value, 0), token, "Runtime")

        if op == "ASK":
            name, prompt = arg
            if prompt is not None:
                # Anything printed so far comes out first, then the prompt, or
                # the two appear in the wrong order.
                if self.output:
                    sys.stdout.write("\n".join(self.output) + "\n")
                    self.output = []
                sys.stdout.flush()
                sys.stdout.write(str(prompt) + " ")
                sys.stdout.flush()
            line = self.stdin.readline()
            if line == "":
                raise OmLangError(
                    f"ask needs a line of input for '{name}', but the input ended",
                    token, "Runtime",
                )
            frame.env.define(name, line.rstrip("\n"))
            return False

        if op == "USE":
            namespace = self.module_loader(arg) if self.module_loader else None
            if namespace is None:
                raise OmLangError(f"Unknown module '{arg}'", token, "Runtime")
            frame.env.define(_module_name(arg), namespace)
            return False

        if op == "UNUSE":
            # a module brought inside a block is gone when the block ends
            frame.env.vars.pop(arg, None)
            return False

        if op == "IMPORT":
            path, names = arg
            namespace = self.module_loader(path) if self.module_loader else None
            if namespace is None:
                raise OmLangError(f"Unknown module '{_module_name(path)}'", token, "Runtime")
            for name in names:
                if name not in namespace:
                    raise OmLangError(
                        f"Module '{_module_name(path)}' has no name '{name}'", token, "Runtime")
                frame.env.define(name, namespace[name])
            return False

        if op == "PUSH_HANDLER":
            self.handlers.append((len(self.frames) - 1, arg, len(stack)))
            return False

        if op == "POP_HANDLER":
            if self.handlers:
                self.handlers.pop()
            return False

        raise OmLangError(f"Unknown instruction '{op}'", token, "Runtime")

    # -- operations -----------------------------------------------------
    def _arithmetic(self, op, left, right, token):
        if is_matrix(left) or is_matrix(right):
            return self._matrix_arithmetic(op, left, right, token)

        if op == "ADD":
            if isinstance(left, str) or isinstance(right, str):
                return format_value(left, 0) + format_value(right, 0)
            if is_number(left) and is_number(right):
                # two ints stay ints: a whole number is exact at any size
                return left + right
            raise OmLangError(f"Cannot add {type_name(left)} and {type_name(right)}", token, "Runtime")

        if not (is_number(left) and is_number(right)):
            raise OmLangError(
                f"Operator '{self._op_symbol(op)}' needs numbers, got "
                f"{type_name(left)} and {type_name(right)}",
                token, "Runtime",
            )

        if op == "SUB":
            return float(left - right)
        if op == "MUL":
            return left * right   # int * int stays exact
        if op == "DIV":
            if right == 0:
                if left == 0:
                    return float("nan")
                return math.inf if left > 0 else -math.inf
            return left / right
        # MOD
        if right == 0:
            return float("nan")
        if isinstance(left, int) and isinstance(right, int):
            # the same sign rule as fmod: the remainder takes the sign of left
            remainder = abs(left) % abs(right)
            return -remainder if left < 0 else remainder
        return math.fmod(left, right)

    def _matrix_arithmetic(self, op, left, right, token):
        """A + B and A - B element-wise; A * B is the matrix product; n * A scales."""
        if op in ("ADD", "SUB"):
            if not (is_matrix(left) and is_matrix(right)):
                symbol = "+" if op == "ADD" else "-"
                raise OmLangError(
                    f"Operator '{symbol}' needs two matrices, got "
                    f"{type_name(left)} and {type_name(right)}", token, "Runtime")
            if left.shape() != right.shape():
                raise OmLangError(
                    f"Matrix shapes do not match: {left.shape()} and {right.shape()}",
                    token, "Runtime")
            sign = 1 if op == "ADD" else -1
            return Matrix([[a + sign * b for a, b in zip(lrow, rrow)]
                           for lrow, rrow in zip(left, right)])

        if op == "MUL":
            if is_number(left) and is_matrix(right):
                return Matrix([[left * cell for cell in row] for row in right])
            if is_matrix(left) and is_number(right):
                return Matrix([[cell * right for cell in row] for row in left])
            if is_matrix(left) and is_matrix(right):
                if left.cols != right.rows:
                    raise OmLangError(
                        f"Cannot multiply a {left.shape()} matrix by a {right.shape()} matrix",
                        token, "Runtime")
                product = []
                for row in left:
                    out_row = []
                    for col in range(right.cols):
                        total = 0
                        for k, cell in enumerate(row):
                            total += cell * right[k][col]
                        out_row.append(total)
                    product.append(out_row)
                return Matrix(product)
            raise OmLangError(
                f"Operator '*' needs numbers or matrices, got {type_name(left)} and {type_name(right)}",
                token, "Runtime")

        raise OmLangError(
            f"Operator '{self._op_symbol(op)}' is not defined for "
            f"{type_name(left)} and {type_name(right)}", token, "Runtime")

    def _op_symbol(self, op):
        return {"SUB": "-", "MUL": "*", "DIV": "/", "MOD": "%"}[op]

    def _compare(self, op, left, right, token):
        comparable = (is_number(left) and is_number(right)) or (
            isinstance(left, str) and isinstance(right, str)
        )
        if not comparable:
            raise OmLangError(
                f"Cannot compare {type_name(left)} with {type_name(right)}", token, "Runtime"
            )
        if op == "LT":
            return left < right
        if op == "GT":
            return left > right
        if op == "LE":
            return left <= right
        return left >= right

    def _index(self, container, index, token):
        if isinstance(container, list):
            position = self._as_index(index, token)
            if position < 0 or position >= len(container):
                raise OmLangError(
                    f"Index {position} is out of range for a list of length {len(container)}",
                    token, "Runtime",
                )
            return container[position]
        if isinstance(container, str):
            position = self._as_index(index, token)
            if position < 0 or position >= len(container):
                raise OmLangError(
                    f"Index {position} is out of range for a string of length {len(container)}",
                    token, "Runtime",
                )
            return container[position]
        if isinstance(container, dict):
            return container.get(str(index))
        raise OmLangError(f"Cannot read an index from {type_name(container)}", token, "Runtime")

    def _slice(self, container, start, end, token):
        """l[1:3] — the items from start up to, not including, end."""
        if not isinstance(container, (list, str)):
            raise OmLangError(f"Cannot slice {type_name(container)}", token, "Runtime")
        length = len(container)
        begin = 0 if start is None else self._as_index(start, token)
        finish = length if end is None else self._as_index(end, token)
        if begin < 0 or finish < 0:
            raise OmLangError("Slice bounds cannot be negative", token, "Runtime")
        begin = min(begin, length)
        finish = min(finish, length)
        if finish < begin:
            finish = begin
        piece = container[begin:finish]
        return piece if isinstance(container, str) else list(piece)

    def _set_index(self, container, index, value, token):
        if isinstance(container, list):
            position = self._as_index(index, token)
            if position < 0 or position > len(container):
                raise OmLangError(
                    f"Index {position} is out of range for a list of length {len(container)}",
                    token, "Runtime",
                )
            if position == len(container):
                container.append(value)
            else:
                container[position] = value
            return
        if isinstance(container, dict):
            container[str(index)] = value
            return
        raise OmLangError(f"Cannot set an index on {type_name(container)}", token, "Runtime")

    def _as_index(self, index, token):
        if isinstance(index, bool) or not is_number(index):
            raise OmLangError("List index must be a whole number", token, "Runtime")
        if isinstance(index, float):
            if not index.is_integer():
                raise OmLangError("List index must be a whole number", token, "Runtime")
            return int(index)
        return index

    def _member(self, container, name, token):
        if container is None:
            raise OmLangError(f"Cannot read '{name}' from null", token, "Runtime")
        if isinstance(container, (list, str)) and name == "length":
            return len(container)
        if isinstance(container, dict):
            return container.get(name)
        if isinstance(container, (list, str)):
            return None
        raise OmLangError(f"Cannot read '{name}' from {type_name(container)}", token, "Runtime")

    # -- calls -----------------------------------------------------------
    def _limit(self, args, token):
        """limit("steps", 5000000) raises or lowers one execution limit.

        limit("steps") reads it. A program that must read a big file asks for
        a bigger budget instead of dying at the default.
        """
        fields = {"steps": "max_steps", "depth": "max_depth", "output": "max_output"}
        if not args or args[0] not in fields:
            raise OmLangError(
                'limit() needs a name: limit("steps", 5000000) — steps, depth or output',
                token, "Runtime",
            )
        field = fields[args[0]]
        if len(args) < 2:
            return float(getattr(self, field))
        value = args[1]
        if isinstance(value, bool) or not isinstance(value, (int, float)) or value < 1:
            raise OmLangError("limit() needs a number of at least 1", token, "Runtime")
        setattr(self, field, int(value))
        return float(getattr(self, field))

    def _call(self, callee, args, token):
        if isinstance(callee, BuiltinRef):
            if callee.name == "limit":
                return self._limit(args, token)
            if callee.fn is not None:
                try:
                    return callee.fn(*args)
                except OmLangError:
                    raise
                except TypeError:
                    raise OmLangError(
                        f"{callee.name}() called with the wrong number of arguments", token, "Runtime"
                    )
                except Exception as err:  # noqa: BLE001 - surfaced to the program
                    raise OmLangError(str(err), token, "Runtime")
            if callee.name in CALLBACK_BUILTINS:
                return self._callback(callee.name, args, token)
            function = BUILTINS[callee.name]
            try:
                return function(*args)
            except TypeError:
                raise OmLangError(
                    f"{callee.name}() called with the wrong number of arguments", token, "Runtime"
                )
            except OmLangError:
                raise
            except Exception as err:  # noqa: BLE001 - surfaced to the program
                raise OmLangError(str(err), token, "Runtime")

        if isinstance(callee, OmFunction):
            frames = self.frames
            # > not >=: the browser engine allows exactly MAX_CALL_DEPTH calls
            if len(frames) > self.max_depth:
                raise OmLangError(
                    "Maximum call depth exceeded (possible runaway recursion).", token, "Limit"
                )
            code = callee.code
            env = Env(callee.closure)
            params = code.params
            if not code.defaults and len(args) == len(params):
                # the common case: every parameter given, no defaults to check
                env.vars = dict(zip(params, args))
            else:
                for index, param in enumerate(params):
                    if index < len(args):
                        env.vars[param] = args[index]
                    elif index in code.defaults:
                        # the function body fills it from the default
                        env.vars[param] = _NO_ARG
                    else:
                        env.vars[param] = None
            frames.append(Frame(code, env))
            return _CALLED

        raise OmLangError(f"{type_name(callee)} is not callable", token, "Runtime")

    def _invoke(self, function, args, token):
        """Call an OmLang function from inside a builtin and wait for its value."""
        caller = self.frames[-1]
        depth = len(self.frames)
        status = self._call(function, args, token)
        if status is not _CALLED:
            return status
        self._execute_until(depth)
        if len(self.frames) < depth:
            # An error escaped past this callback and a handler further out took over.
            raise _Aborted()
        return caller.stack.pop() if caller.stack else None

    def _callback(self, name, args, token):
        if name == "sort":
            # sort(list) sorts by itself; sort(list, f) with f(a, b) asks which
            # of two comes first (a negative number or yes means a first), and
            # f(x) with one parameter gives the value to sort by.
            if not args or not isinstance(args[0], list):
                raise OmLangError("sort() needs a list", token, "Runtime")
            items = list(args[0])
            if len(args) < 2:
                return sorted(items)
            function = args[1]

            params = getattr(getattr(function, "code", None), "params", None)
            if params is not None and len(params) == 1:
                # a key function: f(x) returns the value to sort by
                try:
                    return sorted(items, key=lambda item: self._invoke(function, [item], token))
                except TypeError:
                    raise OmLangError(
                        "sort() cannot compare mixed types — the key must give values of one kind",
                        token, "Runtime",
                    )

            def compare(a, b):
                if a == b:
                    return 0
                answer = self._invoke(function, [a, b], token)
                if isinstance(answer, bool):
                    return -1 if answer else 1
                if isinstance(answer, (int, float)):
                    return -1 if answer < 0 else (1 if answer > 0 else 0)
                return 0

            import functools
            return sorted(items, key=functools.cmp_to_key(compare))
        if not args:
            raise OmLangError(f"{name}() needs a function", token, "Runtime")
        if name == "lattice.mapCells":
            if len(args) < 2 or not isinstance(args[0], list):
                raise OmLangError("lattice.mapCells() needs a grid and a function", token, "Runtime")
            grid, function = args[0], args[1]
            rows = []
            for row in grid:
                rows.append([self._invoke(function, [cell], token) for cell in row])
            return Matrix(rows)
        function = args[0]
        if name == "map":
            if len(args) < 2 or not isinstance(args[1], list):
                raise OmLangError("map() needs a function and a list", token, "Runtime")
            return [self._invoke(function, [item], token) for item in args[1]]
        if name == "filter":
            if len(args) < 2 or not isinstance(args[1], list):
                raise OmLangError("filter() needs a function and a list", token, "Runtime")
            return [item for item in args[1] if truthy(self._invoke(function, [item], token))]
        # reduce
        if len(args) < 2 or not isinstance(args[1], list):
            raise OmLangError("reduce() needs a function and a list", token, "Runtime")
        accumulator = args[2] if len(args) > 2 else None
        for item in args[1]:
            accumulator = self._invoke(function, [accumulator, item], token)
        return accumulator
