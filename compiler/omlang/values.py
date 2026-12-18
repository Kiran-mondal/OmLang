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


class BuiltinRef:
    """A function value. `fn` is set for module functions, looked up for globals."""

    __slots__ = ("name", "fn")

    def __init__(self, name, fn=None):
        self.name = name
        self.fn = fn
