"""Matrix algebra, so a program can write a network without numpy.

`lattice` holds the four operations a small neural network needs: a matrix
product, a bias added to every row, a function applied to every cell, and a
scale. Matrices are the language's own `grid` values.
"""

from .errors import OmLangError
from .values import BuiltinRef, Matrix


def _fn(name, function):
    return BuiltinRef(name, function)


def _check(a, b, token="lattice"):
    if not isinstance(a, list) or not a or not isinstance(a[0], list):
        raise OmLangError("lattice needs a grid on the left", None, "Runtime")
    if not isinstance(b, list) or not b or not isinstance(b[0], list):
        raise OmLangError("lattice needs a grid on the right", None, "Runtime")
    if len(a[0]) != len(b):
        raise OmLangError(
            f"Cannot multiply a {len(a)}x{len(a[0])} grid by a {len(b)}x{len(b[0])} one",
            None, "Runtime")


def multiply(a, b):
    """The matrix product: rows of a times columns of b."""
    _check(a, b)
    out = []
    for row in a:
        line = []
        for column in range(len(b[0])):
            total = 0
            for k in range(len(b)):
                total += row[k] * b[k][column]
            line.append(total)
        out.append(line)
    return Matrix(out)


def bias(a, offsets):
    """Add one number to each column, so a bias row reaches every row."""
    if not isinstance(a, list) or not a:
        raise OmLangError("lattice.bias needs a grid", None, "Runtime")
    offsets = list(offsets) if isinstance(offsets, list) else [offsets]
    out = []
    for row in a:
        line = []
        for i, cell in enumerate(row):
            line.append(cell + (offsets[i] if i < len(offsets) else offsets[-1]))
        out.append(line)
    return Matrix(out)


def scale(a, factor):
    """Multiply every cell by one number."""
    if not isinstance(a, list) or not a:
        raise OmLangError("lattice.scale needs a grid", None, "Runtime")
    return Matrix([[cell * factor for cell in row] for row in a])


# mapCells takes a function, so it cannot run as plain Python: the VM calls
# back into the program for every cell. Registering it without a function is
# what routes it to the callback path.
LATTICE = {
    "multiply": _fn("lattice.multiply", multiply),
    "mapCells": BuiltinRef("lattice.mapCells", None),
    "bias": _fn("lattice.bias", bias),
    "scale": _fn("lattice.scale", scale),
}
