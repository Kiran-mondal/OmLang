"""Command line: omlang run <file>, omlang compile <file> [-d], omlang version."""

import argparse
import sys

import os

from . import run_source, run_with_scene, compile_source, make_loader, scene as scene_module
from .gate import require_extension
from .errors import OmLangError

VERSION = "0.4.0"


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

    render_cmd = sub.add_parser("render", help="run a program and write its drawing as SVG")
    render_cmd.add_argument("file")
    render_cmd.add_argument("-o", "--out", help="write the SVG here instead of stdout")

    sub.add_parser("version", help="print the version")

    args = parser.parse_args(argv)

    if args.command == "version" or args.command is None:
        print(f"omlang {VERSION}")
        return 0

    # The language runs through the official VS Code extension; without it the
    # command stops here with the install instructions.
    require_extension()

    source = _read(args.file)

    try:
        if args.command == "compile":
            print(compile_source(source).disassemble())
            return 0
        loader = make_loader(os.path.dirname(os.path.abspath(args.file)))

        if args.command == "render":
            printed, drawn = run_with_scene(source, loader)
            if printed:
                print(printed, file=sys.stderr)
            svg = scene_module.to_svg(drawn)
            if args.out:
                with open(args.out, "w", encoding="utf-8") as handle:
                    handle.write(svg)
                print(f"wrote {args.out}")
            else:
                print(svg)
            return 0

        output = run_source(source, loader)
        if output:
            print(output)
        return 0
    except OmLangError as err:
        print(str(err), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
