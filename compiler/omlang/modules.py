"""Built-in modules, in the spirit of Python's standard library.

    use "math"
    show math.sqrt(16)

Every module is a plain dict of values, so `math.sqrt` is member access on data
and nothing in the language had to change to support it.
"""

import base64 as _b64
import json as _json
import math as _math
from datetime import datetime as _datetime, timezone as _timezone
import random as _random
import re as _re

from .values import Matrix, BuiltinRef
from .charts import CHART
from .turtle import TURTLE


def _fn(name, function):
    return BuiltinRef(name, function)


def _is_num(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _round(number, places=None):
    if places is None:
        return float(_math.floor(number + 0.5))
    return round(float(number), int(places))


def _percent(part, whole):
    """The share of `whole` that `part` is, as a percentage."""
    if not whole:
        return 0.0
    return float(part) / float(whole) * 100.0


MATH = {
    "pi": _math.pi,
    "e": _math.e,
    "sqrt": _fn("math.sqrt", lambda n: _math.sqrt(n)),
    "abs": _fn("math.abs", lambda n: abs(n) if _is_num(n) else n),
    "floor": _fn("math.floor", lambda n: int(_math.floor(n))),
    "ceil": _fn("math.ceil", lambda n: int(_math.ceil(n))),
    "round": _fn("math.round", _round),
    "sin": _fn("math.sin", lambda n: _math.sin(n)),
    "cos": _fn("math.cos", lambda n: _math.cos(n)),
    "tan": _fn("math.tan", lambda n: _math.tan(n)),
    "atan2": _fn("math.atan2", lambda y, x: _math.atan2(y, x) * 180 / _math.pi),
    "log": _fn("math.log", lambda n: _math.log(n)),
    "exp": _fn("math.exp", lambda n: _math.exp(n)),
    "pow": _fn("math.pow", lambda a, b: a ** b),
    "percent": _fn("math.percent", _percent),
    "min": _fn("math.min", lambda *args: min(args) if args else 0),
    "max": _fn("math.max", lambda *args: max(args) if args else 0),
}

# -- random ------------------------------------------------------------
def _seed(value):
    """Start the generator over, so the next numbers are the same every run."""
    _random.seed(value)
    return value


RANDOM = {
    "random": _fn("random.random", lambda: _random.random()),
    "int": _fn("random.int", lambda a, b: _random.randint(int(a), int(b))),
    "choice": _fn("random.choice", lambda items: _random.choice(items) if items else None),
    "shuffle": _fn("random.shuffle", lambda items: _random.sample(list(items), len(items)) if isinstance(items, list) else items),
    # a bell curve, which is what a network's starting weights need; the
    # uniform random above is not the same thing
    "normal": _fn("random.normal", lambda mean, spread: _random.gauss(mean, spread)),
    # A seed makes a run repeatable: the same weights, the same simulation,
    # the same test result every time. Without it nothing here can be checked.
    "seed": _fn("random.seed", lambda value: _seed(int(value))),
}

# -- string ------------------------------------------------------------
def _trim(text):
    return text.strip() if isinstance(text, str) else text


STRING = {
    "upper": _fn("string.upper", lambda text: text.upper() if isinstance(text, str) else text),
    "lower": _fn("string.lower", lambda text: text.lower() if isinstance(text, str) else text),
    "trim": _fn("string.trim", _trim),
    "split": _fn("string.split", lambda text, sep=" ": text.split(sep) if isinstance(text, str) else [text]),
    "join": _fn("string.join", lambda items, sep="": str(sep).join(str(item) for item in items) if isinstance(items, list) else items),
    "replace": _fn("string.replace", lambda text, old, new: text.replace(old, str(new)) if isinstance(text, str) and old else text),
    "contains": _fn("string.contains", lambda text, part: part in text if isinstance(text, str) else False),
    "startsWith": _fn("string.startsWith", lambda text, part: text.startswith(part) if isinstance(text, str) else False),
    "endsWith": _fn("string.endsWith", lambda text, part: text.endswith(part) if isinstance(text, str) else False),
    "chars": _fn("string.chars", lambda text: list(text) if isinstance(text, str) else []),
}

# -- list --------------------------------------------------------------
def _range(*args):
    if len(args) == 1:
        start, stop = 0, args[0]
    elif len(args) >= 2:
        start, stop = args[0], args[1]
    else:
        return []
    step = args[2] if len(args) > 2 else 1
    if step == 0:
        return []
    out = []
    value = start
    while (step > 0 and value < stop) or (step < 0 and value > stop):
        out.append(value)
        value += step
    return out


def _sum(items):
    if not isinstance(items, list):
        return 0
    total = 0
    for item in items:
        if not _is_num(item):
            return 0
        total += item
    return total


LIST = {
    "len": _fn("list.len", lambda items: len(items) if isinstance(items, (list, str)) else 0),
    "push": _fn("list.push", lambda items, value: list(items) + [value] if isinstance(items, list) else [value]),
    "pop": _fn("list.pop", lambda items: list(items)[:-1] if isinstance(items, list) and items else items),
    "sort": _fn("list.sort", lambda items: sorted(items) if isinstance(items, list) else items),
    "reverse": _fn("list.reverse", lambda items: list(reversed(items)) if isinstance(items, list) else items),
    "sum": _fn("list.sum", _sum),
    "range": _fn("list.range", _range),
    "index": _fn("list.index", lambda items, value: items.index(value) if isinstance(items, list) and value in items else -1),
    "contains": _fn("list.contains", lambda items, value: value in items if isinstance(items, list) else False),
    "popFront": _fn("list.popFront", lambda items: list(items)[1:] if isinstance(items, list) and items else []),
    "fill": _fn("list.fill", lambda value, count: [value] * int(count) if isinstance(count, (int, float)) and count > 0 else []),
}


def _clamp(value, low=0.0, high=1.0):
    return low if value < low else high if value > high else value


def _hex_parts(text):
    raw = str(text).strip().lstrip("#")
    if len(raw) == 3:
        raw = "".join(ch * 2 for ch in raw)
    if len(raw) != 6:
        return (0, 0, 0)
    try:
        return (int(raw[0:2], 16), int(raw[2:4], 16), int(raw[4:6], 16))
    except ValueError:
        return (0, 0, 0)


def _to_hex(r, g, b):
    def part(n):
        n = int(_clamp(round(n), 0, 255))
        return f"{n:02x}"
    return "#" + part(r) + part(g) + part(b)


def _mix(a, b, amount):
    ar, ag, ab = _hex_parts(a)
    br, bg, bb = _hex_parts(b)
    t = _clamp(amount)
    return _to_hex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t)


PALETTE = {
    "mix": _fn("palette.mix", _mix),
    "lighten": _fn("palette.lighten", lambda c, amount: _mix(c, "#ffffff", amount)),
    "darken": _fn("palette.darken", lambda c, amount: _mix(c, "#000000", amount)),
    "hex": _fn("palette.hex", lambda r, g, b: _to_hex(r, g, b)),
    "parts": _fn("palette.parts", lambda c: list(_hex_parts(c))),
}


def _distance(x1, y1, x2, y2):
    return _math.hypot(x2 - x1, y2 - y1)


def _angle_to(x1, y1, x2, y2):
    return _math.degrees(_math.atan2(y2 - y1, x2 - x1))


ATLAS = {
    "distance": _fn("atlas.distance", _distance),
    "angle": _fn("atlas.angle", _angle_to),
    "point_on": _fn("atlas.point_on", lambda x, y, angle, length: [
        x + length * _math.cos(_math.radians(angle)),
        y + length * _math.sin(_math.radians(angle)),
    ]),
    "midpoint": _fn("atlas.midpoint", lambda x1, y1, x2, y2: [(x1 + x2) / 2, (y1 + y2) / 2]),
    "clamp": _fn("atlas.clamp", lambda n, low, high: _clamp(n, low, high)),
}

# The heavy modules are imported when a program first asks for one, not when
# this file is read. Importing all six cost about 180 ms on every run, whether
# the program used them or not; a program that says `use "reckon"` paid for the
# periodic table, the heritage texts and the http client as well.
_LAZY = {
    "atoms": (".atoms", "ATOMS_MODULE"),
    "quanta": (".quanta", "QUANTA"),
    "tally": (".quanta", "TALLY"),
    "heritage": (".heritage", "HERITAGE"),
    "wire": (".wire", "WIRE"),
    "lattice": (".lattice", "LATTICE"),
    "glyph": (".glyph", "GLYPH"),
    "scene": (".stage", "SCENE"),
}


class _Modules(dict):
    """The module table, filled one module at a time as a program asks for it."""

    def __missing__(self, name):
        target = _LAZY.get(name)
        if target is None:
            raise KeyError(name)
        module_name, attribute = target
        from importlib import import_module

        value = getattr(import_module(module_name, __package__), attribute)
        self[name] = value
        return value

    def __contains__(self, name):
        return dict.__contains__(self, name) or name in _LAZY

    def get(self, name, default=None):
        """dict.get does not call __missing__, so a lazy module would look absent."""
        try:
            return self[name]
        except KeyError:
            return default

# -- json ---------------------------------------------------------------
def _json_plain(value):
    """OmLang value -> something json can write.

    A whole number is written without ".0", the way JSON.stringify does it in
    the browser engine, so both engines print the same text.
    """
    if isinstance(value, dict):
        return {str(key): _json_plain(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [_json_plain(item) for item in value]
    if isinstance(value, float) and value.is_integer() and abs(value) < 1e21:
        return int(value)
    return value


JSON = {
    "parse": _fn("json.parse", lambda text: _json.loads(text) if isinstance(text, str) else None),
    "stringify": _fn("json.stringify", lambda value: _json.dumps(_json_plain(value), ensure_ascii=False, separators=(",", ":"))),
}

# -- regex ---------------------------------------------------------------
REGEX = {
    "test": _fn("regex.test", lambda text, pattern: bool(_re.search(pattern, text)) if isinstance(text, str) else False),
    "find": _fn("regex.find", lambda text, pattern: _re.findall(pattern, text) if isinstance(text, str) else []),
    "replace": _fn("regex.replace", lambda text, pattern, new: _re.sub(pattern, new, text) if isinstance(text, str) else text),
    "split": _fn("regex.split", lambda text, pattern: _re.split(pattern, text) if isinstance(text, str) else [text]),
}

# -- date ---------------------------------------------------------------
# Everything here is UTC, so the two engines answer the same on any machine.
_DAY_MS = 86400000.0


def _date_parts(ms):
    moment = _datetime.fromtimestamp(ms / 1000.0, _timezone.utc)
    return {
        "year": moment.year,
        "month": moment.month,
        "day": moment.day,
        "hour": moment.hour,
        "minute": moment.minute,
        "second": moment.second,
        "weekday": moment.strftime("%A"),
    }


def _date_make(year, month, day):
    moment = _datetime(int(year), int(month), int(day), tzinfo=_timezone.utc)
    return moment.timestamp() * 1000.0


def _date_text(ms):
    return _datetime.fromtimestamp(ms / 1000.0, _timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


DATE = {
    "today": _fn("date.today", lambda: _datetime.now(_timezone.utc).strftime("%Y-%m-%d")),
    "parts": _fn("date.parts", _date_parts),
    "make": _fn("date.make", _date_make),
    "text": _fn("date.text", _date_text),
    "add": _fn("date.add", lambda ms, days: ms + days * _DAY_MS),
    "between": _fn("date.between", lambda a, b: (b - a) / _DAY_MS),
    "weekday": _fn("date.weekday", lambda ms: _date_parts(ms)["weekday"]),
}

# -- bits ----------------------------------------------------------------
# Whole numbers in binary and hex, and the bit moves. Nothing here needs a
# library: format() and int(text, base) already do the work.
def _bits_binary(n):
    return format(int(n), "b") if _is_num(n) else "0"


def _bits_hex(n):
    return format(int(n), "x") if _is_num(n) else "0"


def _bits_popcount(n):
    return bin(abs(int(n))).count("1") if _is_num(n) else 0


BITS = {
    "binary": _fn("bits.binary", _bits_binary),
    "fromBinary": _fn("bits.fromBinary", lambda text: int(str(text), 2) if isinstance(text, str) else 0),
    "hex": _fn("bits.hex", _bits_hex),
    "fromHex": _fn("bits.fromHex", lambda text: int(str(text), 16) if isinstance(text, str) else 0),
    "popcount": _fn("bits.popcount", _bits_popcount),
    "shiftLeft": _fn("bits.shiftLeft", lambda n, k: int(n) * 2 ** int(k) if _is_num(n) else 0),
    "shiftRight": _fn("bits.shiftRight", lambda n, k: _math.floor(int(n) / 2 ** int(k)) if _is_num(n) else 0),
}

# -- seal ----------------------------------------------------------------
# A checksum for a piece of text: FNV-1a over the UTF-8 bytes, the same 32-bit
# answer on both engines.
def _seal_bytes(text):
    return str(text).encode("utf-8")


def _seal_fnv1a(text):
    h = 2166136261
    for byte in _seal_bytes(text):
        h ^= byte
        h = (h * 16777619) & 0xFFFFFFFF
    return h


SEAL = {
    "fnv1a": _fn("seal.fnv1a", _seal_fnv1a),
    "hex": _fn("seal.hex", lambda text: format(_seal_fnv1a(text), "08x")),
    "sum": _fn("seal.sum", lambda text: sum(_seal_bytes(text))),
}

# -- ratio ---------------------------------------------------------------
# A fraction is a two-item list, [top, bottom], kept in lowest terms.
def _ratio_make(top, bottom):
    a, b = int(top), int(bottom)
    if b == 0:
        return [a, 0]
    if b < 0:
        a, b = -a, -b
    g = _math.gcd(abs(a), b) or 1
    return [a // g, b // g]


def _ratio_pair(value):
    return value[0], value[1] if len(value) > 1 else 1


def _ratio_number(value):
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def _ratio_text(a):
    if a[1] == 1:
        return _ratio_number(a[0])
    return f"{_ratio_number(a[0])}/{_ratio_number(a[1])}"


RATIO = {
    "make": _fn("ratio.make", _ratio_make),
    "add": _fn("ratio.add", lambda a, b: _ratio_make(a[0] * b[1] + b[0] * a[1], a[1] * b[1])),
    "sub": _fn("ratio.sub", lambda a, b: _ratio_make(a[0] * b[1] - b[0] * a[1], a[1] * b[1])),
    "mul": _fn("ratio.mul", lambda a, b: _ratio_make(a[0] * b[0], a[1] * b[1])),
    "div": _fn("ratio.div", lambda a, b: _ratio_make(a[0] * b[1], a[1] * b[0])),
    "value": _fn("ratio.value", lambda a: a[0] / a[1] if a[1] else float("nan")),
    # 3.0 and 3 must print the same, the way the JS engine does
    "text": _fn("ratio.text", lambda a: _ratio_text(a)),
}

# -- rows ----------------------------------------------------------------
# A small CSV reader and writer: one line per row, commas between cells.
def _rows_parse(text):
    if not isinstance(text, str):
        return []
    rows = []
    for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if line == "":
            continue
        rows.append(line.split(","))
    return rows


ROWS = {
    "parse": _fn("rows.parse", _rows_parse),
    "text": _fn("rows.text", lambda rows: "\n".join(",".join(str(cell) for cell in row) for row in rows)),
    "column": _fn("rows.column", lambda rows, index: [row[int(index)] for row in rows
                                                      if len(row) > int(index)]),
    "head": _fn("rows.head", lambda rows, count: rows[:int(count)]),
}

# -- trail ---------------------------------------------------------------
# Walks on a map of neighbours: a node is a key, its value is the list of the
# nodes it leads to. Breadth first, so the path found is the shortest one.
def _trail_neighbours(edges, node):
    if isinstance(edges, dict):
        found = edges.get(node)
        if found is None:
            found = edges.get(str(node))
        return list(found) if isinstance(found, list) else []
    return []


def _trail_path(edges, start, end):
    seen = [start]
    queue = [[start]]
    while queue:
        path = queue.pop(0)
        node = path[-1]
        if node == end:
            return path
        for nxt in _trail_neighbours(edges, node):
            if nxt not in seen:
                seen.append(nxt)
                queue.append(path + [nxt])
    return []


def _trail_reachable(edges, start):
    seen = [start]
    queue = [start]
    while queue:
        node = queue.pop(0)
        for nxt in _trail_neighbours(edges, node):
            if nxt not in seen:
                seen.append(nxt)
                queue.append(nxt)
    return seen


TRAIL = {
    "path": _fn("trail.path", _trail_path),
    "reachable": _fn("trail.reachable", _trail_reachable),
}

# -- cipher --------------------------------------------------------------
# The old letter ciphers, and base64 for text.
def _cipher_caesar(text, shift):
    step = int(shift) % 26
    out = []
    for ch in str(text):
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - 97 + step) % 26 + 97))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 + step) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)


CIPHER = {
    "caesar": _fn("cipher.caesar", _cipher_caesar),
    "rot13": _fn("cipher.rot13", lambda text: _cipher_caesar(text, 13)),
    "toBase64": _fn("cipher.toBase64", lambda text: _b64.b64encode(str(text).encode("utf-8")).decode("ascii")),
    "fromBase64": _fn("cipher.fromBase64", lambda text: _b64.b64decode(str(text)).decode("utf-8", "replace")),
}

# -- encode --------------------------------------------------------------
# Percent-encoding for a URL, and text as hex bytes.
_SAFE_URL = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.~")


def _encode_url(text):
    out = []
    for byte in str(text).encode("utf-8"):
        ch = chr(byte)
        out.append(ch if ch in _SAFE_URL else f"%{byte:02X}")
    return "".join(out)


def _encode_from_url(text):
    raw = bytearray()
    i = 0
    while i < len(text):
        ch = text[i]
        if ch == "%" and i + 2 < len(text) + 1:
            try:
                raw.append(int(text[i + 1:i + 3], 16))
                i += 3
                continue
            except ValueError:
                pass
        raw.extend(ch.encode("utf-8"))
        i += 1
    return raw.decode("utf-8", "replace")


ENCODE = {
    "url": _fn("encode.url", _encode_url),
    "fromUrl": _fn("encode.fromUrl", _encode_from_url),
    "hex": _fn("encode.hex", lambda text: str(text).encode("utf-8").hex()),
    "fromHex": _fn("encode.fromHex", lambda text: bytes.fromhex(str(text)).decode("utf-8", "replace")),
}

# -- prime ---------------------------------------------------------------
def _is_prime(n):
    if not _is_num(n) or n < 2 or int(n) != n:
        return False
    n = int(n)
    if n % 2 == 0:
        return n == 2
    d = 3
    while d * d <= n:
        if n % d == 0:
            return False
        d += 2
    return True


def _prime_next(n):
    candidate = int(n) + 1
    while not _is_prime(candidate):
        candidate += 1
    return candidate


def _prime_factor(n):
    n = int(n)
    factors = []
    d = 2
    while d * d <= n:
        while n % d == 0:
            factors.append(d)
            n //= d
        d += 1 if d == 2 else 2
    if n > 1:
        factors.append(n)
    return factors


PRIME = {
    "is": _fn("prime.is", _is_prime),
    "next": _fn("prime.next", _prime_next),
    "factor": _fn("prime.factor", _prime_factor),
    "gcd": _fn("prime.gcd", lambda a, b: _math.gcd(int(a), int(b))),
    "lcm": _fn("prime.lcm", lambda a, b: abs(int(a) * int(b)) // _math.gcd(int(a), int(b)) if int(a) and int(b) else 0),
}

# -- vector --------------------------------------------------------------
def _vec_op(a, b, sign):
    return [x + sign * y for x, y in zip(a, b)]


def _vec_len(a):
    return _math.sqrt(sum(x * x for x in a))


VECTOR = {
    "add": _fn("vector.add", lambda a, b: _vec_op(a, b, 1)),
    "sub": _fn("vector.sub", lambda a, b: _vec_op(a, b, -1)),
    "scale": _fn("vector.scale", lambda a, k: [x * k for x in a]),
    "dot": _fn("vector.dot", lambda a, b: sum(x * y for x, y in zip(a, b))),
    "cross": _fn("vector.cross", lambda a, b: [a[1] * b[2] - a[2] * b[1],
                                                a[2] * b[0] - a[0] * b[2],
                                                a[0] * b[1] - a[1] * b[0]]),
    "length": _fn("vector.length", _vec_len),
    "normalize": _fn("vector.normalize", lambda a: [x / _vec_len(a) for x in a] if _vec_len(a) else [0.0 for _ in a]),
}

# -- complex -------------------------------------------------------------
# A complex number is a two-item list, [real, imaginary].
def _complex_text(a):
    def fmt(x):
        return str(int(x)) if isinstance(x, float) and x.is_integer() else str(x)
    re, im = a[0], a[1]
    if im == 0:
        return fmt(re)
    if re == 0:
        return ("-" if im < 0 else "") + fmt(abs(im)) + "i"
    return fmt(re) + ("+" if im >= 0 else "-") + fmt(abs(im)) + "i"


COMPLEX = {
    "add": _fn("complex.add", lambda a, b: [a[0] + b[0], a[1] + b[1]]),
    "sub": _fn("complex.sub", lambda a, b: [a[0] - b[0], a[1] - b[1]]),
    "mul": _fn("complex.mul", lambda a, b: [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]),
    "abs": _fn("complex.abs", lambda a: _math.hypot(a[0], a[1])),
    "arg": _fn("complex.arg", lambda a: _math.atan2(a[1], a[0])),
    "text": _fn("complex.text", _complex_text),
}

# -- order ---------------------------------------------------------------
# Three sorting algorithms, each returning a new list.
def _order_insertion(items):
    out = []
    for item in items:
        low, high = 0, len(out)
        while low < high:
            mid = (low + high) // 2
            if out[mid] <= item:
                low = mid + 1
            else:
                high = mid
        out.insert(low, item)
    return out


def _order_merge(items):
    if len(items) <= 1:
        return list(items)
    mid = len(items) // 2
    left, right = _order_merge(items[:mid]), _order_merge(items[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]


def _order_bubble(items):
    out = list(items)
    for i in range(len(out) - 1):
        for j in range(len(out) - 1 - i):
            if out[j] > out[j + 1]:
                out[j], out[j + 1] = out[j + 1], out[j]
    return out


ORDER = {
    # One sort: bubble, insertion and merge all return the same list, so the
    # module keeps the one that is fastest (merge).
    "sort": _fn("order.sort", _order_merge),
}

# -- search --------------------------------------------------------------
def _search_linear(items, target):
    for index, item in enumerate(items):
        if item == target:
            return index
    return -1


def _search_binary(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


SEARCH = {
    # linear and binary answer the same index; keep the one that needs no
    # sorted list.
    "find": _fn("search.find", _search_linear),
}

# -- lineup --------------------------------------------------------------
# A stack and a queue on a list; every call returns the new list.
LINEUP = {
    # enqueue was the same call as push, so there is one: push.
    "push": _fn("lineup.push", lambda items, value: list(items) + [value]),
    "pop": _fn("lineup.pop", lambda items: list(items)[:-1]),
    "top": _fn("lineup.top", lambda items: items[-1] if items else None),
    "dequeue": _fn("lineup.dequeue", lambda items: list(items)[1:]),
    "front": _fn("lineup.front", lambda items: items[0] if items else None),
}

# -- logic ---------------------------------------------------------------
LOGIC = {
    # and, or and not were dropped: the language already has both, either and
    # invert with the same answer.
    "xor": _fn("logic.xor", lambda a, b: bool(a) != bool(b)),
    "implies": _fn("logic.implies", lambda a, b: (not bool(a)) or bool(b)),
    "same": _fn("logic.same", lambda a, b: bool(a) == bool(b)),
    "table": _fn("logic.table", lambda n: [[bool(bits >> shift & 1) for shift in range(int(n) - 1, -1, -1)]
                                          for bits in range(2 ** int(n))]),
}

# -- unit ----------------------------------------------------------------
# The everyday conversions. Exact factors, so both engines answer the same.
UNIT = {
    "kmToMiles": _fn("unit.kmToMiles", lambda x: x * 0.621371),
    "milesToKm": _fn("unit.milesToKm", lambda x: x / 0.621371),
    "cToF": _fn("unit.cToF", lambda x: x * 9 / 5 + 32),
    "fToC": _fn("unit.fToC", lambda x: (x - 32) * 5 / 9),
    "kgToLb": _fn("unit.kgToLb", lambda x: x * 2.20462),
    "lbToKg": _fn("unit.lbToKg", lambda x: x / 2.20462),
    "litresToGallons": _fn("unit.litresToGallons", lambda x: x * 0.264172),
    "gallonsToLitres": _fn("unit.gallonsToLitres", lambda x: x / 0.264172),
}

MODULES = _Modules({
    # Names of OmLang's own. Python's standard library already owns "math",
    # "random", "string" and "list", so none of them are borrowed here.
    # The seven heavy modules are not listed: _Modules fills them in from
    # _LAZY the first time a program asks for one.
    "reckon": MATH,
    "chance": RANDOM,
    "words": STRING,
    "batch": LIST,
    "mural": CHART,
    "wander": TURTLE,
    "palette": PALETTE,
    "atlas": ATLAS,
    "json": JSON,
    "regex": REGEX,
    "date": DATE,
    "bits": BITS,
    "seal": SEAL,
    "ratio": RATIO,
    "rows": ROWS,
    "trail": TRAIL,
    "cipher": CIPHER,
    "encode": ENCODE,
    "prime": PRIME,
    "vector": VECTOR,
    "complex": COMPLEX,
    "order": ORDER,
    "search": SEARCH,
    "lineup": LINEUP,
    "logic": LOGIC,
    "unit": UNIT,
})
