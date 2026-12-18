"""OmLang runs through the official VS Code extension.

The command line refuses to execute a program unless that extension is
installed, which is the product decision: the extension is the way the language
is meant to be used, and the CLI is a convenience for people who have it.

The check looks for the extension folder the editor creates when a `.vsix` is
installed. It covers VS Code, Insiders, Remote/WSL and the common forks.
"""

import os
from pathlib import Path

EXTENSION_PREFIX = "kiran-mondal.omlang-"

SEARCH_PATHS = (
    ".vscode/extensions",
    ".vscode-insiders/extensions",
    ".vscode-server/extensions",
    ".vscode-oss/extensions",
    ".cursor/extensions",
    ".windsurf/extensions",
)

MESSAGE = """OmLang runs through the official VS Code extension.

Install it once:

    code --install-extension omlang-0.2.0.vsix

Then open a .om file and use "OmLang: Run File", or run this command again.
"""


def find_extension(home=None):
    """The installed extension folder, or None."""
    root = Path(home or os.path.expanduser("~"))
    for relative in SEARCH_PATHS:
        folder = root / relative
        if not folder.is_dir():
            continue
        try:
            entries = sorted(folder.iterdir())
        except OSError:
            continue
        for entry in entries:
            if entry.name.startswith(EXTENSION_PREFIX):
                return entry
    return None


def require_extension(home=None):
    """Raise SystemExit with the install instructions when it is missing."""
    found = find_extension(home)
    if found is None:
        raise SystemExit(MESSAGE)
    return found
