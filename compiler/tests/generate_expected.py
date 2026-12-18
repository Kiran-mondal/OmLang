"""Regenerate expected_output.json from the Python compiler + VM.

Run after changing the VM output format; the jest parity test compares the
JavaScript engine against this file.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

from omlang import run_source  # noqa: E402
from omlang.errors import OmLangError  # noqa: E402

PROGRAMS = os.path.join(HERE, "..", "..", "lib", "omlang", "__parity__", "programs.json")


def main():
    with open(PROGRAMS, encoding="utf-8") as handle:
        programs = json.load(handle)
    expected = {}
    for name, code in programs.items():
        try:
            expected[name] = {"ok": True, "output": run_source(code)}
        except OmLangError as err:
            expected[name] = {"ok": False, "error": str(err)}
    with open(os.path.join(HERE, "expected_output.json"), "w", encoding="utf-8") as handle:
        json.dump(expected, handle, indent=2, ensure_ascii=False)
    print(f"wrote {len(expected)} expected outputs")


if __name__ == "__main__":
    main()
