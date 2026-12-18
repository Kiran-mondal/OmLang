"""OmLang compiler package: source -> tokens -> AST -> bytecode -> VM."""

from .errors import OmLangError
from .lexer import tokenize
from .parser import parse
from .compiler import compile_program
from .vm import VM

__all__ = ["OmLangError", "tokenize", "parse", "compile_program", "VM", "run_source"]


def run_source(source: str):
    """Compile and run OmLang source, returning the printed output as a string."""
    if not source or not source.strip():
        return ""
    code = compile_program(parse(tokenize(source)))
    return VM().run(code)
