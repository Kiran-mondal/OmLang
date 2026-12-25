"""Watch programs run, and write a report about anything that went wrong.

This is the trainer: it runs every .om file it is given, records what
happened, and writes a Markdown report. It never sends anything anywhere -
the report is a file on this machine, and that is the whole of it.

    python3 tools/trainer.py path/to/folder       # every .om in a folder
    python3 tools/trainer.py one.om other.om      # named programs

A report entry is a problem, not a crash: a syntax error, a check error, a
runtime error, a limit hit, or a program that printed nothing at all.
"""

import argparse
import sys
import time
import traceback
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPILER = HERE.parent
REPORTS = COMPILER / "reports"


def classify(error):
    """Turn an error message into the kind of problem it is."""
    if not error:
        return None
    if "[OmLang Syntax Error]" in error:
        return "syntax"
    if "[OmLang Check Error]" in error:
        return "check"
    if "[OmLang Limit Error]" in error:
        return "limit"
    if "[OmLang Runtime Error]" in error:
        return "runtime"
    return "internal"


def examine(path):
    """Run one program and describe what happened."""
    sys.path.insert(0, str(COMPILER))
    from omlang import run_with_scene
    from omlang.errors import OmLangError

    source = path.read_text(encoding="utf-8")
    entry = {
        "file": path.name,
        "lines": source.count("\n") + 1,
        "output_lines": 0,
        "ops": 0,
        "ms": 0.0,
        "problem": None,
        "detail": "",
    }
    started = time.perf_counter()
    try:
        printed, drawn = run_with_scene(source)
        entry["ms"] = (time.perf_counter() - started) * 1000
        entry["output_lines"] = printed.count("\n") + 1 if printed else 0
        entry["ops"] = len(drawn["ops"]) if drawn else 0
        if not printed and not entry["ops"]:
            entry["problem"] = "silent"
            entry["detail"] = "the program printed nothing and drew nothing"
    except OmLangError as error:
        entry["ms"] = (time.perf_counter() - started) * 1000
        entry["problem"] = classify(str(error))
        entry["detail"] = str(error)
    except Exception as error:  # an internal fault is the worst kind: report it
        entry["ms"] = (time.perf_counter() - started) * 1000
        entry["problem"] = "internal"
        entry["detail"] = f"{type(error).__name__}: {error}\n{traceback.format_exc(limit=2)}"
    return entry


def write_report(entries, target):
    REPORTS.mkdir(exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d-%H%M")
    path = REPORTS / f"{stamp}-{target}.md"
    problems = [e for e in entries if e["problem"]]

    lines = [
        f"# Trainer report — {target}",
        "",
        f"Run {datetime.now().strftime('%Y-%m-%d %H:%M')} · "
        f"{len(entries)} programs · {len(problems)} with a problem",
        "",
        "| program | lines | time | output | shapes | result |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for e in entries:
        result = e["problem"] or "ok"
        lines.append(
            f"| {e['file']} | {e['lines']} | {e['ms']:.1f} ms | "
            f"{e['output_lines']} | {e['ops']} | {result} |"
        )

    if problems:
        lines += ["", "## Problems", ""]
        for e in problems:
            lines += [f"### {e['file']} — {e['problem']}", "", "```", e["detail"].strip(), "```", ""]
    else:
        lines += ["", "No problems found.", ""]

    path.write_text("\n".join(lines), encoding="utf-8")
    return path, problems


def main():
    parser = argparse.ArgumentParser(description="Run programs and report problems")
    parser.add_argument("paths", nargs="*")
    args = parser.parse_args()

    targets = args.paths
    if not targets:
        print("give a folder or one or more .om files")
        return 1
    files = []
    for target in targets:
        path = Path(target)
        if path.is_dir():
            files += sorted(path.glob("*.om"))
        elif path.suffix == ".om":
            files.append(path)
    if not files:
        print("no .om files found")
        return

    entries = [examine(path) for path in files]
    report, problems = write_report(entries, Path(targets[0]).name or "programs")

    for e in entries:
        mark = e["problem"] or "ok"
        print(f"{e['file']:24} {e['ms']:>8.1f} ms  {mark}")
    print(f"\n{len(entries)} programs, {len(problems)} with a problem")
    print(f"report: {report}")


if __name__ == "__main__":
    main()
