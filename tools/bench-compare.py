"""Compare OmLang against other languages on the same workloads.

Each workload is written once per language, as close to the same shape as the
language allows, and run the same way: a fresh process, best of three runs.
The table is sorted by time, and each language gets a rank, so the report
says who was first and who was last rather than only giving ratios.

Run by hand, or from the daily schedule.
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "compiler" / "reports"

# name -> {language: source}. The sources are kept deliberately plain: the
# point is to compare the languages, not to write clever code in any of them.
WORKLOADS = {
    "loop-100k": {
        "omlang": 'i = 0\ntotal = 0\nloop i < 100000 {\n  total = total + i\n  i = i + 1\n}\nsay total\n',
        "python": 'i = 0\ntotal = 0\nwhile i < 100000:\n    total = total + i\n    i = i + 1\nprint(total)\n',
        "javascript": 'let i = 0;\nlet total = 0;\nwhile (i < 100000) {\n  total = total + i;\n  i = i + 1;\n}\nconsole.log(total);\n',
        "perl": 'my $i = 0;\nmy $total = 0;\nwhile ($i < 100000) {\n  $total = $total + $i;\n  $i = $i + 1;\n}\nprint "$total\\n";\n',
    },
    "fib-25": {
        "omlang": 'craft fib n {\n  when n < 2 { give n }\n  give fib(n - 1) + fib(n - 2)\n}\nsay fib(25)\n',
        "python": 'def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(25))\n',
        "javascript": 'function fib(n) {\n  if (n < 2) return n;\n  return fib(n - 1) + fib(n - 2);\n}\nconsole.log(fib(25));\n',
        "perl": 'sub fib {\n  my ($n) = @_;\n  return $n if $n < 2;\n  return fib($n - 1) + fib($n - 2);\n}\nprint fib(25), "\\n";\n',
    },
    "list-5k": {
        "omlang": 'items = []\ni = 0\nloop i < 5000 {\n  items = append(items, i)\n  i = i + 1\n}\nsay len(items)\n',
        "python": 'items = []\ni = 0\nwhile i < 5000:\n    items.append(i)\n    i = i + 1\nprint(len(items))\n',
        "javascript": 'const items = [];\nlet i = 0;\nwhile (i < 5000) {\n  items.push(i);\n  i = i + 1;\n}\nconsole.log(items.length);\n',
        "perl": 'my @items = ();\nmy $i = 0;\nwhile ($i < 5000) {\n  push @items, $i;\n  $i = $i + 1;\n}\nprint scalar(@items), "\\n";\n',
    },
    "string-2k": {
        "omlang": 'text = ""\ni = 0\nloop i < 2000 {\n  text = text + "x"\n  i = i + 1\n}\nsay len(text)\n',
        "python": 'text = ""\ni = 0\nwhile i < 2000:\n    text = text + "x"\n    i = i + 1\nprint(len(text))\n',
        "javascript": 'let text = "";\nlet i = 0;\nwhile (i < 2000) {\n  text = text + "x";\n  i = i + 1;\n}\nconsole.log(text.length);\n',
        "perl": 'my $text = "";\nmy $i = 0;\nwhile ($i < 2000) {\n  $text = $text . "x";\n  $i = $i + 1;\n}\nprint length($text), "\\n";\n',
    },
    "sort-5k": {
        "omlang": 'items = []\ni = 0\nloop i < 5000 {\n  items = append(items, (i * 7919) % 5000)\n  i = i + 1\n}\nitems = sort(items)\nsay items[0]\nsay items[4999]\n',
        "python": 'items = []\ni = 0\nwhile i < 5000:\n    items.append((i * 7919) % 5000)\n    i = i + 1\nitems.sort()\nprint(items[0])\nprint(items[4999])\n',
        "javascript": 'const items = [];\nlet i = 0;\nwhile (i < 5000) {\n  items.push((i * 7919) % 5000);\n  i = i + 1;\n}\nitems.sort((a, b) => a - b);\nconsole.log(items[0]);\nconsole.log(items[4999]);\n',
        "perl": 'my @items = ();\nmy $i = 0;\nwhile ($i < 5000) {\n  push @items, ($i * 7919) % 5000;\n  $i = $i + 1;\n}\n@items = sort { $a <=> $b } @items;\nprint $items[0], "\\n";\nprint $items[4999], "\\n";\n',
    },
}

# The omlang command refuses to run without the editor extension installed
# (a product decision), so the benchmark calls the engine directly, the way
# tools/bench-speed.py does. Same compiler, same VM, no gate in the way.
OMLANG_RUNNER = """
import sys
sys.path.insert(0, {compiler!r})
from omlang import run_source
print(run_source(open(sys.argv[1], encoding='utf-8').read()), end='')
"""

RUNNERS = {
    "omlang": lambda path: [sys.executable, "-c", OMLANG_RUNNER.format(compiler=str(ROOT / "compiler")), str(path)],
    "python": lambda path: [sys.executable, str(path)],
    "javascript": lambda path: ["node", str(path)],
    "perl": lambda path: ["perl", str(path)],
}

SUFFIX = {"omlang": ".om", "python": ".py", "javascript": ".js", "perl": ".pl"}


def available():
    """Which of the comparison languages this machine can actually run."""
    have = ["omlang", "python"]
    for name, command in (("javascript", "node"), ("perl", "perl")):
        if shutil.which(command):
            have.append(name)
    return have


def time_one(language, source, folder):
    """Best of three runs, in milliseconds."""
    path = folder / f"bench{SUFFIX[language]}"
    path.write_text(source, encoding="utf-8")
    best = None
    for _ in range(3):
        start = time.perf_counter()
        # the OmLang compiler lives in compiler/, so its package needs to be
        # on the path for `python -m omlang` to find it
        env = dict(os.environ, PYTHONPATH=str(ROOT / "compiler"))
        done = subprocess.run(RUNNERS[language](path), capture_output=True,
                              text=True, timeout=300, cwd=str(ROOT), env=env)
        took = (time.perf_counter() - start) * 1000
        if done.returncode != 0:
            return None, (done.stderr or done.stdout).strip().split("\n")[-1][:70]
        best = took if best is None else min(best, took)
    return best, ""


def main():
    languages = available()
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        for name, sources in WORKLOADS.items():
            times = {}
            for language in languages:
                ms, error = time_one(language, sources[language], folder)
                times[language] = ms
                if ms is None:
                    print(f"{name}: {language} failed: {error}", file=sys.stderr)
            ranked = sorted((v, k) for k, v in times.items() if v is not None)
            for position, (ms, language) in enumerate(ranked, 1):
                rows.append({"workload": name, "language": language,
                             "ms": ms, "rank": position,
                             "of": len(ranked)})

    # a table, one block per workload, sorted by time
    lines = ["# Language comparison", "",
             "| workload | rank | language | time |", "| --- | --- | --- | --- |"]
    for row in rows:
        lines.append(f"| {row['workload']} | {row['rank']}/{row['of']} | "
                     f"{row['language']} | {row['ms']:.1f} ms |")

    # who is first, per workload, in one line each
    firsts = {}
    for row in rows:
        if row["rank"] == 1:
            firsts.setdefault(row["workload"], row["language"])
    lines += ["", "## Who was first", ""]
    for name, language in firsts.items():
        lines.append(f"- **{name}**: {language}")

    stamp = time.strftime("%Y-%m-%d-%H%M")
    REPORTS.mkdir(parents=True, exist_ok=True)
    out = REPORTS / f"{stamp}-compare.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    (REPORTS / f"{stamp}-compare.json").write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print("\n".join(lines))
    print(f"\nwritten to {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
