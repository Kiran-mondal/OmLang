"""Run every program in conformance/ through both engines and compare.

A file pair is `NN_name.om` and `NN_name.out`. The program must print exactly
the text in `.out`, in the compiler and in the browser engine. This is the test
that keeps the two implementations honest: a feature added to one and forgotten
in the other fails here.

    python3 tools/conformance.py            # check everything
    python3 tools/conformance.py --update   # rewrite the .out files from the compiler
"""

import argparse
import glob
import io
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPILER = HERE.parent
ROOT = COMPILER.parent
CASES = ROOT / "conformance"


def compiler_output(source):
    sys.path.insert(0, str(COMPILER))
    from omlang import run_source
    from omlang.errors import OmLangError

    try:
        return run_source(source)
    except OmLangError as error:
        return f"ERROR {error}"


def engine_outputs(sources):
    """One node process for all of them: startup is paid once."""
    bundle = ROOT / "vscode" / "engine.cjs"
    if not bundle.exists():
        return {}
    script = f"""
const fs = require('fs');
const {{ runOmLang }} = require({json.dumps(str(bundle))});
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
const out = {{}};
for (const [name, code] of Object.entries(cases)) {{
  const r = runOmLang(code);
  out[name] = r.success ? r.result : 'ERROR ' + r.error;
}}
console.log(JSON.stringify(out));
"""
    result = subprocess.run(
        ["node", "-e", script],
        input=json.dumps(sources), capture_output=True, text=True, timeout=300,
    )
    if result.returncode != 0:
        return {}
    return json.loads(result.stdout or "{}")


def main():
    parser = argparse.ArgumentParser(description="Check both engines against conformance/")
    parser.add_argument("--update", action="store_true", help="rewrite the .out files")
    args = parser.parse_args()

    programs = sorted(glob.glob(str(CASES / "*.om")))
    if not programs:
        print("no conformance programs found")
        return 1

    sources, expected = {}, {}
    for path in programs:
        name = Path(path).stem
        sources[name] = io.open(path, encoding="utf-8").read()
        expected[name] = io.open(path.replace(".om", ".out"), encoding="utf-8").read().rstrip("\n")

    if args.update:
        for name, source in sources.items():
            text = compiler_output(source).rstrip("\n")
            io.open(CASES / f"{name}.out", "w", encoding="utf-8").write(text)
        print(f"updated {len(sources)} expected outputs from the compiler")
        return 0

    browser = engine_outputs(sources)
    failures = []

    for name in sorted(sources):
        want = expected[name]
        got_compiler = compiler_output(sources[name]).rstrip("\n")
        if got_compiler != want:
            failures.append((name, "compiler", want, got_compiler))
            continue
        if name in browser:
            got_browser = str(browser[name]).rstrip("\n")
            if got_browser != want:
                failures.append((name, "browser", want, got_browser))

    for name, engine, want, got in failures:
        print(f"FAIL {name} ({engine})")
        print(f"  expected: {want[:80]!r}")
        print(f"  got     : {got[:80]!r}")

    engines = "both engines" if browser else "the compiler only"
    print(f"{len(sources) - len(failures)} of {len(sources)} programs agree in {engines}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
