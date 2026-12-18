"""OmLang compiler package: source -> tokens -> AST -> bytecode -> VM."""

from .errors import OmLangError
from .lexer import tokenize
from .parser import parse
from .compiler import compile_program
from .checker import check
from .vm import VM
from . import scene

__all__ = ["OmLangError", "tokenize", "parse", "compile_program", "VM", "run_source",
           "run_with_scene", "scene"]


def run_source(source: str):
    """Compile and run OmLang source, returning the printed output as a string."""
    if not source or not source.strip():
        return ""
    ast = parse(tokenize(source))
    check(ast)
    code = compile_program(ast)
    return VM().run(code)


def run_with_scene(source):
    """Compile and run, returning (printed output, scene of drawing commands)."""
    if not source or not source.strip():
        return "", scene.begin_scene()
    ast = parse(tokenize(source))
    check(ast)
    code = compile_program(ast)
    scene.begin_scene()
    output = VM().run(code)
    return output, scene.current_scene()
