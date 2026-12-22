"""Check the latest browser test results reported to the dev server.

Test pages opened with ?report in the browser pane POST their results to
tools/serve.py, which saves them under .superpowers/test-results/. This script
fails when a page has no saved results, when any source file changed after the
results were saved (a stale run), or when any test failed.

Usage: python tools/check_results.py [page ...]    (default: tests/index.html)
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serve import results_name  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Everything else in the repo is the app or its tests, so a new character page is covered without a change here.
NOT_APP_DIRS = {"docs", "tools"}


def is_app_file(path):
    """Whether a repo path ('dyme/boot.js') is part of the app or its tests."""
    parts = path.split("/")
    hidden = any(p.startswith(".") or p == "__pycache__" for p in parts)
    return not hidden and parts[0] not in NOT_APP_DIRS and not path.endswith(".md")


def newest_source_mtime():
    times = []
    for base, dirs, files in os.walk(ROOT):
        folder = os.path.relpath(base, ROOT).replace(os.sep, "/")
        prefix = "" if folder == "." else f"{folder}/"
        dirs[:] = [d for d in dirs if is_app_file(f"{prefix}{d}")]
        times += [os.path.getmtime(os.path.join(base, f)) for f in files if is_app_file(f"{prefix}{f}")]
        # A deleted or renamed file leaves its mark only on its folder. Adding or removing a non-app
        # file in the top folder counts too: that costs one rerun, and misses nothing.
        times.append(os.path.getmtime(base))
    return max(times, default=0)


def main(pages):
    all_ok = True
    newest = newest_source_mtime()
    for page in pages or ["tests/index.html"]:
        path = os.path.join(ROOT, ".superpowers", "test-results", results_name(page))
        if not os.path.exists(path):
            print(f"{page}: no results reported yet (open it with ?report in the browser pane)")
            all_ok = False
            continue
        if os.path.getmtime(path) < newest:
            print(f"{page}: stale results (a source file changed after the last run)")
            all_ok = False
            continue
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        print(f"{page}: {data['passed']} passed, {data['failed']} failed")
        for failure in data.get("failures", []):
            print(f"  FAIL {failure}")
        all_ok = all_ok and data["failed"] == 0
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
