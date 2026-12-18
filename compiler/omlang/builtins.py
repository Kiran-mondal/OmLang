"""Built-in functions, matching the JavaScript standard library."""

import math
import time

from .values import Matrix


def _len(item):
    if isinstance(item, str):
        return len(item)
    if isinstance(item, list):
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
    out = list(arr)
    n = len(out)
    for i in range(n - 1):
        for j in range(n - i - 1):
            if out[j] > out[j + 1]:
                out[j], out[j + 1] = out[j + 1], out[j]
    return out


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


BUILTINS = {
    "len": _len,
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
    "now": now,
    "transpose": transpose,
    "identity": identity,
    "determinant": determinant,
}

# These take an OmLang function, so the VM has to call back into itself.
CALLBACK_BUILTINS = {"map", "filter", "reduce"}

ALL_BUILTIN_NAMES = set(BUILTINS) | CALLBACK_BUILTINS
