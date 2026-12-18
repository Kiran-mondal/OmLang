"""Measure how long a program takes and how much memory it costs.

Runs the same .om files through both engines and prints a table. Useful for
spotting a regression after a change to the lexer, parser or VM, and for
knowing what the language actually costs before promising anything about speed.

    python3 tools/bench.py                 # the examples in compiler/examples
    python3 tools/bench.py path/to/*.om    # your own files
    python3 tools/bench.py --js-only ...   # one engine at a time
"""

import argparse
import glob
import json
import os
import resource
import subprocess
import sys
import time
import tracemalloc
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPILER = HERE.parent
ROOT = COMPILER.parent


def run_python(source, repeat=3):
    """Best of `repeat` runs, with the peak allocation of the last one."""
    sys.path.insert(0, str(COMPILER))
    from omlang import run_source  # imported here so --js-only stays cheap

    best = None
    for _ in range(repeat):
        tracemalloc.start()
        started = time.perf_counter()
        try:
            run_source(source)
            failed = None
        except Exception as error:  # a failing program still costs time to fail
            failed = str(error)[:60]
        elapsed = (time.perf_counter() - started) * 1000
        _, peak = tracemalloc.get_traced_memory()
        tracemalloc.stop()
        if best is None or elapsed < best[0]:
            best = (elapsed, peak, failed)
    return best


def run_javascript(paths, repeat=3):
    """One node process for all files: the startup cost is paid once."""
    bundle = ROOT / "vscode" / "engine.cjs"
    if not bundle.exists():
        return {}
    script = f"""
const fs = require('fs');
const {{ runOmLang }} = require({json.dumps(str(bundle))});
const files = {json.dumps([str(p) for p in paths])};
const out = {{}};
for (const file of files) {{
  const code = fs.readFileSync(file, 'utf8');
  let best = null;
  for (let i = 0; i < {repeat}; i += 1) {{
    const before = process.memoryUsage().heapUsed;
    const t0 = process.hrtime.bigint();
    let failed = null;
    try {{ const r = runOmLang(code); if (!r.success) failed = r.error.slice(0, 60); }}
    catch (e) {{ failed = String(e.message).slice(0, 60); }}
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const peak = process.memoryUsage().heapUsed - before;
    if (best === null || ms < best[0]) best = [ms, peak, failed];
  }}
  out[file] = best;
}}
console.log(JSON.stringify(out));
"""
    try:
        result = subprocess.run(["node", "-e", script], capture_output=True, text=True, timeout=300)
        return json.loads(result.stdout or "{}")
    except (subprocess.SubprocessError, json.JSONDecodeError):
        return {}


def human_kb(value):
    return f"{value / 1024:.0f} MB" if value > 1024 * 1024 else f"{value / 1024:.0f} KB"


def main():
    parser = argparse.ArgumentParser(description="Time and memory for OmLang programs")
    parser.add_argument("files", nargs="*", help="programs to measure")
    parser.add_argument("--js-only", action="store_true")
    parser.add_argument("--py-only", action="store_true")
    parser.add_argument("--repeat", type=int, default=3)
    args = parser.parse_args()

    files = args.files or sorted(glob.glob(str(COMPILER / "examples" / "*.om")))
    files = [Path(f) for f in files if f.endswith(".om")]
    if not files:
        print("no .om files found")
        return

    js = {} if args.py_only else run_javascript(files, args.repeat)

    print(f"{'program':22} {'lines':>5} {'python':>10} {'mem':>9} {'browser':>10} {'mem':>9}")
    print("-" * 72)
    total_py = total_js = 0.0
    for path in files:
        source = path.read_text(encoding="utf-8")
        lines = source.count("\n") + 1
        py_ms = py_mem = None
        if not args.js_only:
            py_ms, py_mem, failed = run_python(source, args.repeat)
            total_py += py_ms
        entry = js.get(str(path))
        if entry:
            total_js += entry[0]
        print(f"{path.name:22} {lines:>5} "
              f"{'' if py_ms is None else f'{py_ms:>8.1f}ms'} "
              f"{'' if py_mem is None else human_kb(py_mem):>9} "
              f"{'' if not entry else f'{entry[0]:>8.1f}ms'} "
              f"{'' if not entry else human_kb(max(entry[1], 0)):>9}")

    print("-" * 72)
    print(f"{len(files)} programs | python total {total_py:.0f} ms"
          + (f" | browser total {total_js:.0f} ms" if js else ""))
    print(f"peak process memory {human_kb(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)}")


if __name__ == "__main__":
    main()
