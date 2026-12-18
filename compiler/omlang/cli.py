"""Command line: omlang run <file>, omlang compile <file> [-d], omlang version."""

import argparse
import sys

from . import run_source
from .compiler import compile_program
from .errors import OmLangError
from .lexer import tokenize
from .parser import parse

VERSION = "2.0.0"


def _read(path):
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return handle.read()
    except OSError as err:
        print(f"omlang: cannot read {path}: {err}", file=sys.stderr)
        raise SystemExit(2)


def main(argv=None):
    parser = argparse.ArgumentParser(prog="omlang", description="OmLang compiler and virtual machine")
    parser.add_argument("--version", action="version", version=f"omlang {VERSION}")
    sub = parser.add_subparsers(dest="command")

    run_cmd = sub.add_parser("run", help="compile and run a program")
    run_cmd.add_argument("file")

    compile_cmd = sub.add_parser("compile", help="compile a program and print its bytecode")
    compile_cmd.add_argument("file")
    compile_cmd.add_argument("-d", "--disassemble", action="store_true", help="print the bytecode")

    sub.add_parser("version", help="print the version")

    args = parser.parse_args(argv)

    if args.command == "version" or args.command is None:
        print(f"omlang {VERSION}")
        return 0

    source = _read(args.file)

    try:
        if args.command == "compile":
            code = compile_program(parse(tokenize(source)))
            print(code.disassemble())
            return 0
        output = run_source(source)
        if output:
            print(output)
        return 0
    except OmLangError as err:
        print(str(err), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
