"""Runtime value types shared by the VM and the builtins."""


class Matrix(list):
    """A list of rows, marked so it prints as a grid and takes matrix arithmetic."""

    __slots__ = ()

    @property
    def rows(self):
        return len(self)

    @property
    def cols(self):
        return len(self[0]) if self else 0

    def shape(self):
        return (self.rows, self.cols)


def is_matrix(value):
    return isinstance(value, Matrix)


class OmSet:
    """An ordered set of unique values: set([1, 2, 2]) -> { 1, 2 }.

    Order is the order the values were first seen, so printing is the same
    in both engines.
    """

    __slots__ = ("items",)

    def __init__(self, items=()):
        unique = []
        for item in items:
            if item not in unique:
                unique.append(item)
        self.items = unique

    def __len__(self):
        return len(self.items)

    def __contains__(self, item):
        return item in self.items


def is_set(value):
    return isinstance(value, OmSet)


class BuiltinRef:
    """A function value. `fn` is set for module functions, looked up for globals."""

    __slots__ = ("name", "fn")

    def __init__(self, name, fn=None):
        self.name = name
        self.fn = fn
