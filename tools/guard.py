"""Publish guard: the checks git runs before a commit and before a push (see tools/hooks/).

commit: a commit that touches the app needs fresh, passing browser results for both
        test pages, and no app file left out of it (the tests ran on the whole folder).
push:   a push to main (a publish) needs a higher CACHE number when a file the iPad downloads
        changed, and a higher buildVersion in every changed build file. Both are compared
        with what the remote already has, so several commits can share one raise.

Turn the hooks on once per clone: git config core.hooksPath tools/hooks
Skip them in an emergency: git commit --no-verify, git push --no-verify
"""
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_results  # noqa: E402

TEST_PAGES = ["tests/index.html", "tests/fit.html"]
PUBLISHED = "refs/heads/main"
WORKER = "sw.js"
CACHE_VERSION = r"const CACHE = '[^']*?(\d+)'"
BUILD_FILE = r"js/character\.js|js/characters/[^/]+\.js"
BUILD_VERSION = r"\bbuildVersion: (\d+)"


def git(*args):
    done = subprocess.run(["git", *args], cwd=check_results.ROOT, capture_output=True, check=True)
    return done.stdout.decode("utf-8", "replace")


def app_files(*args):
    """App files named by a git command that lists paths separated by NUL."""
    return [path for path in git(*args).split("\0") if path and check_results.is_app_file(path)]


def check_commit():
    if not app_files("diff", "--cached", "--name-only", "--no-renames", "-z"):
        return []
    problems = []
    left_out = app_files("diff", "--name-only", "-z") + app_files("ls-files", "--others", "--exclude-standard", "-z")
    if left_out:
        problems.append(f"App files changed but not in this commit: {', '.join(left_out)}. Add them, or undo them and rerun the tests.")
    if check_results.main(TEST_PAGES) != 0:
        problems.append("The browser tests aren't fresh and passing. With the dev server running, open "
                        + " and ".join(f"/{page}?report" for page in TEST_PAGES) + ", then commit again.")
    return problems


def show(commit, path):
    """A file's text in a commit, or None when the commit doesn't have it."""
    if not git("ls-tree", commit, "--", path):
        return None
    return git("show", f"{commit}:{path}")


def downloaded(worker):
    """The files the service worker saves on the iPad, itself included. './dyme/' is dyme/index.html."""
    listed = re.search(r"const ASSETS = \[(.*?)\]", worker or "", re.S)
    paths = re.findall(r"""['"]\./([^'"]*)['"]""", listed.group(1)) if listed else []
    return {WORKER} | {f"{p}index.html" if not p or p.endswith("/") else p for p in paths}


def missing_raise(pattern, old, new):
    """None when the version went up, else 'v9 to v9'."""
    before, after = (re.search(pattern, text or "") for text in (old, new))
    if before and after and int(after.group(1)) > int(before.group(1)):
        return None
    return " to ".join(f"v{m.group(1)}" if m else "no version" for m in (before, after))


def check_publish(old, new):
    problems = []
    changed = [p for p in git("diff", "--name-only", "--no-renames", "-z", old, new).split("\0") if p]
    old_worker, new_worker = show(old, WORKER), show(new, WORKER)
    needs_cache = sorted((downloaded(old_worker) | downloaded(new_worker)) & set(changed))
    if new_worker and len(downloaded(new_worker)) == 1:
        problems.append(f"Can't read the ASSETS list in {WORKER}, so the check can't tell what the iPad downloads. Fix the list or this check.")
    versions = missing_raise(CACHE_VERSION, old_worker, new_worker)
    if needs_cache and versions:
        problems.append(f"The iPad would keep its old copy of {', '.join(needs_cache)}. Raise the CACHE number in {WORKER} (now {versions}).")
    for path in changed:
        before, after = show(old, path), show(new, path)
        if not re.fullmatch(BUILD_FILE, path) or before is None or after is None:
            continue
        versions = missing_raise(BUILD_VERSION, before, after)
        if versions:
            problems.append(f"{path} changed. Raise its buildVersion (now {versions}), so the iPad says it was updated.")
    return problems


def check_push():
    problems = []
    # Git gives one line per pushed branch: local name, local commit, remote name, remote commit.
    for line in sys.stdin.read().splitlines():
        _, new, target, old = line.split()
        if target != PUBLISHED or not new.strip("0") or not old.strip("0"):
            continue  # another branch, a deletion, or a first push with nothing published yet
        known = subprocess.run(["git", "cat-file", "-e", old], cwd=check_results.ROOT, capture_output=True)
        if known.returncode != 0:
            problems.append("The remote has commits this clone doesn't. Run git fetch and bring them in first.")
            continue
        problems += check_publish(old, new)
    return problems


def main(args):
    checks = {"commit": check_commit, "push": check_push}
    if len(args) != 1 or args[0] not in checks:
        print(__doc__)
        return 2
    sys.stdout.reconfigure(errors="replace")
    problems = checks[args[0]]()
    for problem in problems:
        print(f"BLOCKED: {problem}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
