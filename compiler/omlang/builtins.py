"""Built-in functions, matching the JavaScript standard library."""

from .errors import OmLangError
import math
import time

from .values import Matrix, OmSet
from . import scene as _scene


def _len(item):
    if isinstance(item, str):
        return len(item)
    if isinstance(item, list):
        return len(item)
    if isinstance(item, (dict, OmSet)):
        return len(item)
    return 0


def _ascii_map(text, low, high, delta):
    if not isinstance(text, str):
        return text
    out = []
    for ch in text:
        code = ord(ch)
        out.append(chr(code + delta) if low <= code <= high else ch)
    return "".join(out)


def upper(text):
    return _ascii_map(text, 97, 122, -32)


def lower(text):
    return _ascii_map(text, 65, 90, 32)


def append(arr, value):
    if not isinstance(arr, list):
        return [arr, value]
    return list(arr) + [value]


def pop(arr):
    if not isinstance(arr, list) or not arr:
        return arr
    return list(arr)[:-1]


def reverse(arr):
    if not isinstance(arr, list):
        return arr
    return list(reversed(arr))


def abs_(num):
    if not isinstance(num, (int, float)) or isinstance(num, bool):
        return num
    return -num if num < 0 else num


def pow_(base, exp):
    if not isinstance(base, (int, float)) or not isinstance(exp, (int, float)):
        return 0
    if isinstance(base, bool) or isinstance(exp, bool):
        return 0
    if exp == 0:
        return 1
    result = 1
    i = 0.0
    while i < abs_(exp):
        result = result * base
        i += 1
    return 1 / result if exp < 0 else result


def split(text, sep):
    if not isinstance(text, str):
        return [text]
    if not isinstance(sep, str) or sep == "":
        return [text]
    return text.split(sep)


def join(arr, sep):
    if not isinstance(arr, list):
        return arr
    return str(sep).join(str(item) for item in arr)


def replace(text, old, new):
    if not isinstance(text, str) or not isinstance(old, str) or old == "":
        return text
    return text.replace(old, str(new))


def sort(arr):
    if not isinstance(arr, list):
        return arr
    # Timsort, the same rule the batch module's sort uses. The old loop here was
    # a bubble sort: O(n^2), and sort-5k spent 0.8 s in it.
    return sorted(arr)


def ceil(n):
    return math.ceil(n)


def floor(n):
    return math.floor(n)


def max_(*args):
    return max(args) if args else float("-inf")


def min_(*args):
    return min(args) if args else float("inf")


def random_():
    import random
    return random.random()


def sqrt(n):
    return math.sqrt(n)


def now():
    return int(time.time() * 1000)


def transpose(matrix):
    if not isinstance(matrix, list) or not matrix:
        return matrix
    rows = [row if isinstance(row, list) else [row] for row in matrix]
    width = max(len(row) for row in rows)
    return Matrix([[row[col] if col < len(row) else 0 for row in rows] for col in range(width)])


def identity(n):
    if not isinstance(n, (int, float)) or isinstance(n, bool) or n < 1:
        return Matrix([])
    size = int(n)
    return Matrix([[1 if row == col else 0 for col in range(size)] for row in range(size)])


def determinant(matrix):
    if not isinstance(matrix, list) or not matrix:
        return 0
    rows = [[cell for cell in row] for row in matrix]
    size = len(rows)
    if any(len(row) != size for row in rows):
        return None
    result = 1.0
    for col in range(size):
        pivot = max(range(col, size), key=lambda r: abs(rows[r][col]))
        if rows[pivot][col] == 0:
            return 0
        if pivot != col:
            rows[col], rows[pivot] = rows[pivot], rows[col]
            result = -result
        result *= rows[col][col]
        for row in range(col + 1, size):
            factor = rows[row][col] / rows[col][col]
            for k in range(col, size):
                rows[row][k] -= factor * rows[col][k]
    return result


# -- drawing -----------------------------------------------------------

def size(w, h):
    target = _scene.current_scene()
    if is_number(w) and is_number(h):
        target["width"] = max(1, int(w))
        target["height"] = max(1, int(h))
    return None


def clear(color=None):
    target = _scene.reset_scene()
    target["ops"].append({"op": "clear", "args": [color if isinstance(color, str) else None]})
    return None


def color(value):
    """Set the ink for everything drawn next, shapes and turtle alike."""
    ink = value if isinstance(value, str) else "black"
    _scene.push_op("color", [ink])
    from . import turtle as _turtle
    _turtle._state["ink"] = ink
    return None


def rect(x, y, w, h):
    _scene.push_op("rect", [_num(x), _num(y), _num(w), _num(h)])
    return None


def circle(x, y, r):
    _scene.push_op("circle", [_num(x), _num(y), _num(r)])
    return None


def line(x1, y1, x2, y2):
    _scene.push_op("line", [_num(x1), _num(y1), _num(x2), _num(y2)])
    return None


def text(value, x, y, *rest):
    """text(value, x, y[, align[, size]]) - size defaults to 14."""
    args = [str(value), _num(x), _num(y)]
    if rest:
        args.append(rest[0] if isinstance(rest[0], str) else "left")
    if len(rest) > 1:
        args.append(_num(rest[1]))
    _scene.push_op("text", args)
    return None


def _num(value):
    return value if is_number(value) else 0


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def copy(value):
    """A shallow copy, so changing one list does not change the other."""
    if isinstance(value, list):
        return list(value)
    if isinstance(value, dict):
        return dict(value)
    return value


def fixed(value, places=2):
    """A number written with exactly this many decimal places."""
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        return str(value)
    count = 0 if places is None else max(0, min(20, int(places)))
    return f"{value:.{count}f}"


def _resolve(path):
    """A path inside the current folder, or an error. Nothing above it."""
    from pathlib import Path

    text = str(path)
    if text.startswith("/") or (len(text) > 1 and text[1] == ":"):
        raise OmLangError(f"Cannot open '{text}': use a path inside the current folder", None, "Runtime")
    base = Path.cwd().resolve()
    target = (base / text).resolve()
    if target != base and base not in target.parents:
        raise OmLangError(f"Cannot open '{text}': that path is outside the current folder", None, "Runtime")
    return target


def read(path):
    """The whole file as a string. Only inside the folder the program runs in."""
    target = _resolve(path)
    if not target.is_file():
        raise OmLangError(f"Cannot read '{path}': no such file", None, "Runtime")
    return target.read_text(encoding="utf-8")


def write(path, text=""):
    """Write text to a file, replacing what was there. Returns null."""
    target = _resolve(path)
    target.write_text("" if text is None else str(text), encoding="utf-8")
    return None


def append_file(path, text=""):
    """Add text to the end of a file, creating it when it is not there."""
    target = _resolve(path)
    with target.open("a", encoding="utf-8") as handle:
        handle.write("" if text is None else str(text))
    return None


def exists(path):
    """True when the file or folder is there."""
    try:
        return _resolve(path).exists()
    except OmLangError:
        return False


def files(folder="."):
    """The names in a folder, sorted."""
    target = _resolve(folder)
    if not target.is_dir():
        raise OmLangError(f"Cannot list '{folder}': not a folder", None, "Runtime")
    return sorted(entry.name for entry in target.iterdir())


def number(value):
    """Text to a number: "42" -> 42, "3.5" -> 3.5. Nothing when it is not one.

    This is the other half of `+` joining text: a program that reads a number
    from a file or a person has to say so, and get `nothing` back when the text
    was not a number, rather than a silent 0.
    """
    if isinstance(value, bool):
        return 1 if value else 0
    if isinstance(value, (int, float)):
        return value
    text = str(value).strip()
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _elapsed(start):
    """Seconds between a value from now() and this moment."""
    return (time.time() * 1000 - start) / 1000


def keys(value):
    """The keys of a map, in the order they were added."""
    if isinstance(value, dict):
        return list(value.keys())
    raise OmLangError(f"keys() needs a map, got {_type(value)}", None, "Runtime")


def values(value):
    """The values of a map, in the order they were added."""
    if isinstance(value, dict):
        return list(value.values())
    raise OmLangError(f"values() needs a map, got {_type(value)}", None, "Runtime")


def has(value, key):
    """Whether a map holds this key, or a set this value."""
    if isinstance(value, dict):
        return str(key) in value
    if isinstance(value, OmSet):
        return key in value
    raise OmLangError(f"has() needs a map or a set, got {_type(value)}", None, "Runtime")


def set_(items):
    """A set from a list: set([1, 2, 2]) -> { 1, 2 }."""
    if not isinstance(items, list):
        raise OmLangError(f"set() needs a list, got {_type(items)}", None, "Runtime")
    return OmSet(items)


def add(value, item):
    """A set with one more value in it."""
    if not isinstance(value, OmSet):
        raise OmLangError(f"add() needs a set, got {_type(value)}", None, "Runtime")
    return OmSet(value.items + [item])


def union(first, second):
    """Every value in either set."""
    if not isinstance(first, OmSet) or not isinstance(second, OmSet):
        raise OmLangError("union() needs two sets", None, "Runtime")
    return OmSet(first.items + second.items)


def intersect(first, second):
    """The values both sets hold."""
    if not isinstance(first, OmSet) or not isinstance(second, OmSet):
        raise OmLangError("intersect() needs two sets", None, "Runtime")
    return OmSet([item for item in first.items if item in second])


def minus(first, second):
    """The values of the first set that the second does not hold."""
    if not isinstance(first, OmSet) or not isinstance(second, OmSet):
        raise OmLangError("minus() needs two sets", None, "Runtime")
    return OmSet([item for item in first.items if item not in second])


def get(value, key, fallback=None):
    """A map's value for this key, or the fallback when the key is not there."""
    if isinstance(value, dict):
        return value.get(str(key), fallback)
    raise OmLangError(f"get() needs a map, got {_type(value)}", None, "Runtime")


def _help(*args):
    """help() lists the modules; help("reckon") a module's names.

    help("reckon.prime") shows one small module inside a big one, and
    help("sort") says a name is a global function.
    """
    from .modules import MODULES, MODULE_NAMES

    if not args or args[0] in (None, ""):
        return "modules: " + ", ".join(MODULE_NAMES)
    name = args[0]
    if not isinstance(name, str):
        raise OmLangError('help() needs a name: help("reckon") or help("sort")', None, "Runtime")

    if "." in name:
        head, _, tail = name.partition(".")
        table = MODULES.get(head)
        sub = table.get(tail) if isinstance(table, dict) else None
        if isinstance(sub, dict):
            return f"{tail}: " + ", ".join(sorted(sub))
        raise OmLangError(f"No help for '{name}'", None, "Runtime")

    table = MODULES.get(name)
    if isinstance(table, dict):
        names, subs = [], []
        for key, value in table.items():
            if isinstance(value, dict):
                subs.append((key, sorted(value)))
            else:
                names.append(key)
        lines = [f"{name}: " + ", ".join(sorted(names))]
        for sub_name, sub_names in sorted(subs):
            lines.append(f"  {name}.{sub_name}: " + ", ".join(sub_names))
        return "\n".join(lines)

    if name in BUILTINS:
        return f"{name}: a global function"
    if name in CALLBACK_BUILTINS:
        return f"{name}: a global function that takes a function"
    raise OmLangError(f"No help for '{name}'", None, "Runtime")


def _type(value):
    """The kind of a value, in the language's own words."""
    if value is None:
        return "nothing"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)):
        return "number"
    if isinstance(value, str):
        return "string"
    if isinstance(value, list):
        return "list"
    if isinstance(value, dict):
        return "record"
    if isinstance(value, OmSet):
        return "set"
    return "function"


# The gates that are not operators. and, or and not are syntax; these are
# their complements, so a circuit can be written without a temporary.
def _truth(value):
    if value is None or value is False or value == 0 or value == "":
        return False
    return True


def _xor(a, b):
    return _truth(a) != _truth(b)


def _nand(a, b):
    return not (_truth(a) and _truth(b))


def _nor(a, b):
    return not (_truth(a) or _truth(b))


def _xnor(a, b):
    return _truth(a) == _truth(b)


def _buffer(value):
    """The identity gate: whatever goes in comes out, as a yes or a no."""
    return _truth(value)


def _implies(a, b):
    """a implies b: true unless a is true and b is not."""
    return (not _truth(a)) or _truth(b)


def _band(a, b):
    return int(a) & int(b)


def _bor(a, b):
    return int(a) | int(b)


def _bxor(a, b):
    return int(a) ^ int(b)


def _bnot(a):
    return ~int(a)


def _shl(a, b):
    return int(a) << int(b)


def _shr(a, b):
    return int(a) >> int(b)


BUILTINS = {
    "len": _len,
    "keys": keys,
    "values": values,
    "has": has,
    "get": get,
    "set": set_,
    "add": add,
    "union": union,
    "intersect": intersect,
    "minus": minus,
    "xor": _xor,
    "nand": _nand,
    "nor": _nor,
    "xnor": _xnor,
    "buffer": _buffer,
    "implies": _implies,
    "band": _band,
    "bor": _bor,
    "bxor": _bxor,
    "bnot": _bnot,
    "shl": _shl,
    "shr": _shr,
    "type": _type,
    "help": _help,
    "elapsed": _elapsed,
    "upper": upper,
    "lower": lower,
    "append": append,
    "pop": pop,
    "reverse": reverse,
    "abs": abs_,
    "pow": pow_,
    "split": split,
    "join": join,
    "replace": replace,
    "sort": sort,
    "ceil": ceil,
    "floor": floor,
    "max": max_,
    "min": min_,
    "random": random_,
    "sqrt": sqrt,
    "number": number,
    "now": now,
    "copy": copy,
    "fixed": fixed,
    "read": read,
    "append_file": append_file,
    "exists": exists,
    "files": files,
    "write": write,
    "transpose": transpose,
    "identity": identity,
    "determinant": determinant,
    "size": size,
    "clear": clear,
    "color": color,
    "rect": rect,
    "circle": circle,
    "line": line,
    "text": text,
}

# These take an OmLang function, so the VM has to call back into itself.
CALLBACK_BUILTINS = {"map", "filter", "reduce", "lattice.mapCells", "sort"}

VM_BUILTINS = {"limit"}   # handled inside the VM: they change its own limits
ALL_BUILTIN_NAMES = set(BUILTINS) | CALLBACK_BUILTINS | VM_BUILTINS
