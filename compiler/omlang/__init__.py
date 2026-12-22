"""OmLang compiler package: source -> tokens -> AST -> bytecode -> VM."""

from .errors import OmLangError
from .lexer import tokenize
from .parser import parse
from .compiler import compile_program
from .checker import check
from .vm import VM
import os
from . import scene
from .modules import MODULES

__all__ = ["OmLangError", "tokenize", "parse", "compile_program", "VM", "run_source",
           "run_with_scene", "run_module", "compile_source", "make_loader", "scene", "MODULES"]


def make_loader(base_dir=None):
    """Resolve `use "name"` to a built-in module, or to name.om next to the entry file.

    Each module is loaded once per program, and a module that ends up importing
    itself is reported instead of recursing until the stack gives out.
    """
    cache = {}
    loading = []

    def load(name):
        if name in cache:
            return cache[name]

        if name in loading:
            chain = " -> ".join(loading + [name])
            raise OmLangError(f"Circular import: {chain}", None, "Runtime")

        module = MODULES.get(name)
        if module is None:
            path = os.path.join(base_dir or os.getcwd(), f"{name}.om")
            if not os.path.exists(path):
                # an installed package, if one has that name
                from . import packages

                text = packages.find(name)
                if text is None:
                    return None
                loading.append(name)
                try:
                    module = run_module(text, load)
                finally:
                    loading.pop()
                cache[name] = module
                return module
            loading.append(name)
            try:
                with open(path, "r", encoding="utf-8") as handle:
                    module = run_module(handle.read(), load)
            finally:
                loading.pop()

        cache[name] = module
        return module

    return load


def compile_source(source):
    """Parse, check and compile. Deep nesting is reported, not crashed on."""
    try:
        ast = parse(tokenize(source))
        check(ast)
        return compile_program(ast)
    except RecursionError:
        raise OmLangError(
            "Program is nested too deeply (around 350 levels of blocks)", None, "Limit"
        )


def run_module(source, loader=None):
    """Run a module's source and return its top-level names."""
    return VM(module_loader=loader).run(compile_source(source), capture=True)


def run_source(source: str, module_loader=None):
    """Compile and run OmLang source, returning the printed output as a string."""
    if not source or not source.strip():
        return ""
    return VM(module_loader=module_loader or make_loader()).run(compile_source(source))


def run_with_scene(source, module_loader=None):
    """Compile and run, returning (printed output, scene of drawing commands)."""
    if not source or not source.strip():
        return "", scene.begin_scene()
    code = compile_source(source)
    scene.begin_scene()
    output = VM(module_loader=module_loader or make_loader()).run(code)
    return output, scene.current_scene()
