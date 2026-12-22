"""Packages: OmLang programs that other programs can use.

A package is one `.om` file in a folder on the machine. There is no registry
and no network: `install` copies a file in, `use "name"` finds it, `remove`
takes it out. That is the whole idea, and it is enough for a language to share
code without a server behind it.

    omolang install ./shapes.om     # copy it in
    omolang packages                # what is installed
    omolang remove shapes           # take it out

The folder is `~/.omlang/packages`, or whatever OMLANG_HOME says.
"""

import os
import shutil
from pathlib import Path

from .errors import OmLangError


def home():
    """Where packages live: OMLANG_HOME if set, else ~/.omlang."""
    base = os.environ.get("OMLANG_HOME")
    root = Path(base).expanduser() if base else Path.home() / ".omlang"
    return root / "packages"


def ensure():
    folder = home()
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def path_for(name):
    """The file a package name resolves to, or None."""
    return home() / f"{name}.om"


def find(name):
    """The text of a package, or None when it is not installed."""
    path = path_for(name)
    if not path.exists():
        return None
    return path.read_text(encoding="utf-8")


def installed():
    """Every installed package, as (name, lines) pairs, sorted by name."""
    folder = home()
    if not folder.exists():
        return []
    out = []
    for path in sorted(folder.glob("*.om")):
        lines = len(path.read_text(encoding="utf-8").splitlines())
        out.append((path.stem, lines))
    return out


def install(source):
    """Copy one .om file into the packages folder and answer its name."""
    path = Path(source).expanduser()
    if not path.exists():
        raise OmLangError(f"No such file: {source}", None, "Package")
    if path.suffix != ".om":
        raise OmLangError(f"A package must be a .om file: {source}", None, "Package")

    text = path.read_text(encoding="utf-8")
    if not text.strip():
        raise OmLangError(f"That file is empty: {source}", None, "Package")

    folder = ensure()
    target = folder / path.name
    shutil.copyfile(path, target)
    return target.stem


def remove(name):
    """Delete an installed package. Answers True when something was removed."""
    path = path_for(name)
    if not path.exists():
        return False
    path.unlink()
    return True
