"""Command line: omlang run <file>, omlang compile <file> [-d], omlang version."""

import argparse
import sys
import time

import os

from . import run_source, run_with_scene, compile_source, make_loader, scene as scene_module
from .gate import require_extension
from .errors import OmLangError

VERSION = "0.10.4"


def _read(path):
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return handle.read()
    except OSError as err:
        print(f"omlang: cannot read {path}: {err}", file=sys.stderr)
        raise SystemExit(2)


def repl():
    """Read statements one line at a time and show what each one prints.

    The session is kept as one growing program and re-run after each line, so
    the output shown is only the part that is new. The catch, stated plainly
    because it matters: anything with a side effect - a file write, a drawing -
    happens again on every line. The repl is for trying expressions, not for
    running a program.
    """
    require_extension()
    session = []
    shown = 0
    print("OmLang repl. Type a statement, or :quit to leave.")

    while True:
        try:
            line = input("om> ")
        except (EOFError, KeyboardInterrupt):
            print()
            return 0
        if line.strip() in (":quit", ":q", ""):
            return 0

        session.append(line)
        source = "\n".join(session)
        try:
            output = run_source(source)
        except OmLangError as error:
            print(error)
            session.pop()
            continue

        lines = output.split("\n") if output else []
        for fresh in lines[shown:]:
            print(fresh)
        shown = len(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(prog="omlang", description="OmLang compiler and virtual machine")
    parser.add_argument("--version", action="version", version=f"omlang {VERSION}")
    sub = parser.add_subparsers(dest="command")

    run_cmd = sub.add_parser("run", help="compile and run a program")
    run_cmd.add_argument("file")
    run_cmd.add_argument("-q", "--quiet", action="store_true", help="do not print how long the run took")

    compile_cmd = sub.add_parser("compile", help="compile a program and print its bytecode")
    compile_cmd.add_argument("file")
    compile_cmd.add_argument("-d", "--disassemble", action="store_true", help="print the bytecode")

    render_cmd = sub.add_parser("render", help="run a program and write its drawing as SVG")
    render_cmd.add_argument("file")
    render_cmd.add_argument("-o", "--out", help="write the SVG here instead of stdout")

    check_cmd = sub.add_parser("check", help="read a program and report mistakes without running it")
    check_cmd.add_argument("file")

    asm_cmd = sub.add_parser("asm", help="compile a program to x86-64 assembly")
    asm_cmd.add_argument("file")
    asm_cmd.add_argument("-o", "--out", help="write the assembly here instead of stdout")

    sub.add_parser("repl", help="type statements and see them run straight away")
    sub.add_parser("lsp", help="run the language server for editors other than VS Code")
    sub.add_parser("version", help="print the version")

    # packages: one .om file in a folder, no registry and no network
    install_cmd = sub.add_parser("install", help="copy an .om file in as a package")
    install_cmd.add_argument("file", help="the .om file to install")
    sub.add_parser("packages", help="list the installed packages")
    remove_cmd = sub.add_parser("remove", help="delete an installed package")
    remove_cmd.add_argument("name")

    args = parser.parse_args(argv)

    if args.command == "repl":
        return repl()

    if args.command == "lsp":
        # the language server only reads and checks; it never runs a program,
        # so the editor-extension gate does not apply to it
        from .lsp import serve
        return serve()

    if args.command in ("install", "packages", "remove"):
        from . import packages

        if args.command == "install":
            name = packages.install(args.file)
            print(f"installed {name} into {packages.home()}")
            return 0
        if args.command == "packages":
            found = packages.installed()
            if not found:
                print(f"no packages installed in {packages.home()}")
                return 0
            for name, lines in found:
                print(f"  {name}  {lines} lines")
            return 0
        removed = packages.remove(args.name)
        print(f"removed {args.name}" if removed else f"no package called {args.name}")
        return 0 if removed else 1

    if args.command == "version" or args.command is None:
        print(f"omlang {VERSION}")
        return 0

    # The language runs through the official VS Code extension; without it the
    # command stops here with the install instructions.
    require_extension()

    source = _read(args.file)

    try:
        if args.command == "check":
            # parse and check, and stop there: a program with a mistake in it
            # can be reported without any of its side effects happening
            from . import check as check_program, parse as parse_program, tokenize as tokenize_source

            checked = parse_program(tokenize_source(source))
            check_program(checked)
            print(f"{args.file}: no problems found")
            return 0

        if args.command == "asm":
            from .asm import program as to_assembly
            from . import parse as parse_program, tokenize as tokenize_source

            text = to_assembly(parse_program(tokenize_source(source)))
            if args.out:
                with open(args.out, "w", encoding="utf-8") as handle:
                    handle.write(text)
                print(f"wrote {args.out}")
            else:
                print(text, end="")
            return 0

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

        started = time.perf_counter()
        output = run_source(source, loader)
        took = time.perf_counter() - started
        if output:
            print(output)
        if not getattr(args, "quiet", False):
            print(f"ran in {took:.3f} s", file=sys.stderr)
        return 0
    except OmLangError as err:
        print(str(err), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
