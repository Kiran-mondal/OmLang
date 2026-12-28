"""Measures how fast OmLang runs, and writes a dated report.

Run it by hand, or let the schedule run it every hour. Each report is a line
per workload, so two reports can be compared with diff.
"""

import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "compiler" / "reports"
sys.path.insert(0, str(ROOT / "compiler"))

from omlang import run_source  # noqa: E402

# name, source, a Python equivalent for the baseline
WORKLOADS = [
    ("loop-10k", 'i = 0\ntotal = 0\nloop i < 10000 {\n  total = total + i\n  i = i + 1\n}\nsay total', 10000),
    ("loop-100k", 'i = 0\ntotal = 0\nloop i < 100000 {\n  total = total + i\n  i = i + 1\n}\nsay total', 100000),
    ("calls-5k", 'craft add a, b {\n  give a + b\n}\ni = 0\ntotal = 0\nloop i < 5000 {\n  total = add(total, i)\n  i = i + 1\n}\nsay total', 5000),
    ("list-5k", 'items = []\ni = 0\nloop i < 5000 {\n  items = append(items, i)\n  i = i + 1\n}\nsay len(items)', 5000),
    ("string-2k", 'text = ""\ni = 0\nloop i < 2000 {\n  text = text + "x"\n  i = i + 1\n}\nsay len(text)', 2000),
    ("sort-5k", 'items = []\ni = 0\nloop i < 5000 {\n  items = append(items, (i * 7919) % 5000)\n  i = i + 1\n}\nitems = sort(items)\nsay items[0]', 0),
]


def python_baseline(n):
    if n <= 0:
        return 0.0
    start = time.perf_counter()
    total = 0
    for i in range(n):
        total += i
    return time.perf_counter() - start


def python_sort_baseline(n):
    """The Python side of sort-5k: build the same list and sort it."""
    start = time.perf_counter()
    items = sorted([(i * 7919) % n for i in range(n)])
    return time.perf_counter() - start


def baseline_for(name, n):
    # sort-5k has no loop count — its baseline builds and sorts the list
    if name == "sort-5k":
        return python_sort_baseline(5000)
    return python_baseline(n)


def read_report_times(path):
    """workload -> seconds, read back from a speed report's table."""
    times = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 2 or not cells[1].endswith(" s"):
            continue
        try:
            times[cells[0]] = float(cells[1][:-2])
        except ValueError:
            continue
    return times


def previous_report(stamp):
    """The newest speed report written before this one, or None.

    Only the latest report is compared with — never an older one — so the
    number always says what the last change did.
    """
    if not REPORTS.exists():
        return None
    earlier = sorted(path for path in REPORTS.glob("*-speed.md")
                     if path.name < f"{stamp}-speed.md")
    return earlier[-1] if earlier else None


def main():
    stamp = time.strftime("%Y-%m-%d-%H%M")
    prev_path = previous_report(stamp)
    prev_times = read_report_times(prev_path) if prev_path else {}

    rows = []
    for name, source, n in WORKLOADS:
        best = None
        for _ in range(3):
            start = time.perf_counter()
            try:
                run_source(source)
                took = time.perf_counter() - start
            except Exception as error:
                took = None
                rows.append((name, "error", "-", "-", 0.0))
                break
            best = took if best is None else min(best, took)
        else:
            base = baseline_for(name, n)
            ratio = best / base if base else 0
            before = prev_times.get(name)
            if before:
                change = (best - before) / before * 100
                delta = f"{change:+.0f}%"
            elif prev_path is None:
                delta = "-"
            else:
                delta = "new"
            rows.append((name, f"{best:.3f} s", delta, f"{ratio:.0f}x python", base))

    REPORTS.mkdir(parents=True, exist_ok=True)
    out = REPORTS / f"{stamp}-speed.md"
    if prev_path:
        compared = f"compared with {prev_path.name} (the previous report)"
    else:
        compared = "no earlier report to compare with"
    lines = [f"# Speed report {stamp}", compared, "",
             "| workload | omLang | vs previous | vs python | python baseline |",
             "| --- | --- | --- | --- | --- |"]
    for name, took, delta, ratio, base in rows:
        lines.append(f"| {name} | {took} | {delta} | {ratio} | {base * 1000:.3f} ms |")
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    print(f"\nwritten to {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
