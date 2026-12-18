"""Errors raised by the compiler and the VM, each carrying a source position."""


class OmLangError(Exception):
    def __init__(self, message, token=None, kind="Runtime"):
        self.raw = message          # what `except e` binds
        self.kind = kind
        self.line = token["line"] if token else None
        self.col = token["col"] if token else None
        where = f"line {self.line}, column {self.col}: " if self.line else ""
        super().__init__(f"[OmLang {kind} Error] {where}{message}")

    @property
    def message_only(self):
        """The message without the [OmLang ... Error] decoration."""
        return self.raw
