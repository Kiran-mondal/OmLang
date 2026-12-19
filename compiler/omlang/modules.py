"""Built-in modules, in the spirit of Python's standard library.

    use "math"
    show math.sqrt(16)

Every module is a plain dict of values, so `math.sqrt` is member access on data
and nothing in the language had to change to support it.
"""

import math as _math
import random as _random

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
    "log": _fn("math.log", lambda n: _math.log(n)),
    "exp": _fn("math.exp", lambda n: _math.exp(n)),
    "pow": _fn("math.pow", lambda a, b: a ** b),
    "percent": _fn("math.percent", _percent),
    "min": _fn("math.min", lambda *args: min(args) if args else 0),
    "max": _fn("math.max", lambda *args: max(args) if args else 0),
}

# -- random ------------------------------------------------------------
RANDOM = {
    "random": _fn("random.random", lambda: _random.random()),
    "int": _fn("random.int", lambda a, b: _random.randint(int(a), int(b))),
    "choice": _fn("random.choice", lambda items: _random.choice(items) if items else None),
    "shuffle": _fn("random.shuffle", lambda items: _random.sample(list(items), len(items)) if isinstance(items, list) else items),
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
}

MODULES = {
    "math": MATH,
    # OmLang's own names; "chart" and "turtle" stay as aliases so older
    # programs keep running.
    # English names are the ones to teach; the old names still resolve.
    "charts": CHART,
    "turtle": TURTLE,
    "chitra": CHART,
    "lekha": TURTLE,
    "chart": CHART,
    "turtle": TURTLE,
    "random": RANDOM,
    "string": STRING,
    "list": LIST,
}
