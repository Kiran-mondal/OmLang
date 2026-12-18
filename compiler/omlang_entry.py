"""Entry point for the standalone binary built with PyInstaller."""

import sys

from omlang.cli import main

if __name__ == "__main__":
    sys.exit(main())
