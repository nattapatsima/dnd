"""Tests for the publish guard: real commits and pushes in throwaway repos.

Usage: python tools/test_guard.py
"""
import json
import os
import shutil
import subprocess
import tempfile
import time
import unittest

TOOLS = os.path.dirname(os.path.abspath(__file__))
PAGES = ["tests/index.html", "tests/fit.html"]


class Repo(unittest.TestCase):
    """A small app with the real tools and hooks, plus a local remote standing in for GitHub."""

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="guard-test-")
        self.addCleanup(shutil.rmtree, self.tmp, onexc=self.force_remove)
        self.root = os.path.join(self.tmp, "app")
        os.mkdir(self.root)
        # Leave out the git variables a hook sets, or these commands would act on the real repo.
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env["GIT_CONFIG_GLOBAL"] = os.devnull
        self.env["GIT_CONFIG_NOSYSTEM"] = "1"
        shutil.copytree(TOOLS, os.path.join(self.root, "tools"), ignore=shutil.ignore_patterns("__pycache__"))
        self.write(".gitignore", "__pycache__/\n.superpowers/\n")
        self.write("GLOSSARY.md", "words\n")
        self.write("index.html", "<main></main>\n")
        self.write("js/main.js", "// app\n")
        self.write("js/character.js", "export const C = {\n  buildVersion: 6,\n};\n")
        self.write("js/characters/dyme.js", "export const D = {\n  buildVersion: 3,\n};\n")
        self.write("dyme/index.html", "<main></main>\n")
        self.write("tests/a.test.js", "// test\n")
        self.write("sw.js", self.worker(9))
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@localhost")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "start")
        self.git("init", "-q", "--bare", "-b", "main", os.path.join(self.tmp, "remote.git"))
        self.git("remote", "add", "origin", os.path.join(self.tmp, "remote.git"))
        self.git("push", "-q", "-u", "origin", "main")
        self.git("config", "core.hooksPath", "tools/hooks")
        self.report()

    @staticmethod
    def force_remove(func, path, _):
        os.chmod(path, 0o700)  # git marks its object files read-only
        func(path)

    @staticmethod
    def worker(cache, extra=""):
        return (f"const CACHE = 'quickstep-v{cache}';\nconst ASSETS = [\n  './',\n  './index.html',\n  './js/main.js',\n"
                f"  './js/character.js',\n  './js/characters/dyme.js',\n  './dyme/',\n  './dyme/index.html',\n{extra}];\n")

    def write(self, path, text):
        full = os.path.join(self.root, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8", newline="") as f:
            f.write(text)

    def run_git(self, *args):
        return subprocess.run(["git", *args], cwd=self.root, env=self.env, capture_output=True, text=True, encoding="utf-8")

    def git(self, *args):
        done = self.run_git(*args)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        return done.stdout

    def report(self, pages=PAGES, failed=0, age=0):
        """Save browser results, `age` seconds old, as the dev server would."""
        for page in pages:
            path = f".superpowers/test-results/{page.replace('/', '_')}.json"
            self.write(path, json.dumps({"passed": 5, "failed": failed, "failures": ["Hex chip"] * failed}))
            when = time.time() + 60 - age
            os.utime(os.path.join(self.root, path), (when, when))

    def tested_ten_minutes_ago(self):
        """Fresh results: every file and folder is older than they are."""
        self.report(age=660)
        long_ago = time.time() - 9000
        for base, dirs, files in os.walk(self.root):
            dirs[:] = [d for d in dirs if d not in (".git", ".superpowers")]
            for path in [base] + [os.path.join(base, f) for f in files]:
                os.utime(path, (long_ago, long_ago))

    def blocked(self, done, *words):
        self.assertNotEqual(done.returncode, 0, "not blocked")
        for word in words:
            self.assertIn(word, done.stdout + done.stderr)

    def passes(self, done):
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def commit(self, *args):
        self.git("add", "-A")
        return self.run_git("commit", "-m", "change", *args)


class CommitCheck(Repo):
    def test_fresh_passing_results_let_an_app_change_in(self):
        self.write("js/main.js", "// new\n")
        self.report()
        self.passes(self.commit())

    def test_failed_results_block(self):
        self.write("js/main.js", "// new\n")
        self.report(failed=1)
        self.blocked(self.commit(), "FAIL Hex chip")

    def test_results_older_than_the_change_block(self):
        self.write("js/main.js", "// new\n")
        self.report(age=600)
        self.blocked(self.commit(), "stale", "?report")

    def test_a_missing_fit_check_blocks(self):
        self.write("js/main.js", "// new\n")
        os.remove(os.path.join(self.root, ".superpowers/test-results/tests_fit.html.json"))
        self.blocked(self.commit(), "tests/fit.html")

    def test_a_change_in_a_character_page_folder_makes_results_stale(self):
        self.tested_ten_minutes_ago()
        self.write("dyme/index.html", "<main>new</main>\n")
        self.blocked(self.commit(), "stale")

    def test_deleting_an_app_file_makes_results_stale(self):
        for path in ["js/main.js", "index.html"]:
            with self.subTest(path):
                self.tested_ten_minutes_ago()
                os.remove(os.path.join(self.root, path))
                self.blocked(self.commit(), "stale")

    def test_renaming_an_app_file_makes_results_stale(self):
        self.tested_ten_minutes_ago()
        self.git("mv", "index.html", "home.html")
        self.blocked(self.commit(), "stale")

    def test_results_newer_than_every_file_are_fresh(self):
        self.write("js/main.js", "// new\n")
        self.tested_ten_minutes_ago()
        self.passes(self.commit())

    def test_an_unstaged_app_change_blocks(self):
        self.write("js/main.js", "// new\n")
        self.write("index.html", "<main>new</main>\n")
        self.report()
        self.git("add", "js/main.js")
        self.blocked(self.run_git("commit", "-m", "change"), "index.html")

    def test_a_forgotten_new_app_file_blocks(self):
        self.write("js/main.js", "// new\n")
        self.write("js/extra.js", "// new\n")
        self.report()
        self.git("add", "js/main.js")
        self.blocked(self.run_git("commit", "-m", "change"), "js/extra.js")

    def test_docs_and_tools_need_no_results(self):
        shutil.rmtree(os.path.join(self.root, ".superpowers"))
        self.write("GLOSSARY.md", "more words\n")
        self.write("docs/note.md", "note\n")
        self.write("tools/extra.py", "pass\n")
        self.passes(self.commit())

    def test_no_verify_skips_the_check(self):
        self.write("js/main.js", "// new\n")
        self.report(failed=1)
        self.passes(self.commit("--no-verify"))


class PublishCheck(Repo):
    def change(self, **files):
        """Commit a change without the commit check, which has its own tests."""
        for path, text in files.items():
            self.write(path, text)
        self.passes(self.commit("--no-verify"))

    def push(self, *args):
        return self.run_git("push", *(args or ["origin", "main"]))

    def published(self):
        return self.git("ls-remote", "origin", "refs/heads/main").split()[0] == self.git("rev-parse", "HEAD").strip()

    def test_a_raised_cache_version_publishes(self):
        self.change(**{"js/main.js": "// new\n", "sw.js": self.worker(10)})
        self.passes(self.push())
        self.assertTrue(self.published())

    def test_a_downloaded_file_without_a_raised_cache_version_blocks(self):
        self.change(**{"js/main.js": "// new\n"})
        self.blocked(self.push(), "js/main.js", "CACHE", "v9")
        self.assertFalse(self.published())

    def test_a_character_page_reached_by_its_folder_counts(self):
        self.change(**{"dyme/index.html": "<main>new</main>\n"})
        self.blocked(self.push(), "dyme/index.html")

    def test_either_quote_style_in_the_file_list_counts(self):
        self.change(**{"sw.js": self.worker(10).replace("'./js/main.js'", '"./js/main.js"')})
        self.passes(self.push())
        self.change(**{"js/main.js": "// new\n"})
        self.blocked(self.push(), "js/main.js")

    def test_an_unreadable_file_list_blocks(self):
        self.change(**{"sw.js": self.worker(10).replace("const ASSETS = [", "const FILES = [")})
        self.blocked(self.push(), "ASSETS")

    def test_a_lower_cache_version_blocks(self):
        self.change(**{"js/main.js": "// new\n", "sw.js": self.worker(8)})
        self.blocked(self.push(), "CACHE")

    def test_versions_compare_as_numbers(self):
        self.change(**{"js/main.js": "// new\n", "sw.js": self.worker(100)})
        self.passes(self.push())
        self.change(**{"js/main.js": "// newer\n", "sw.js": self.worker(99)})
        self.blocked(self.push(), "CACHE")

    def test_a_changed_build_without_a_raised_build_version_blocks(self):
        self.change(**{"js/characters/dyme.js": "export const D = {\n  buildVersion: 3,\n  hp: 9,\n};\n", "sw.js": self.worker(10)})
        self.blocked(self.push(), "js/characters/dyme.js", "buildVersion")

    def test_a_changed_build_with_both_versions_raised_publishes(self):
        self.change(**{"js/character.js": "export const C = {\n  buildVersion: 7,\n};\n", "sw.js": self.worker(10)})
        self.passes(self.push())

    def test_several_commits_share_one_version(self):
        self.change(**{"js/main.js": "// new\n", "sw.js": self.worker(10)})
        self.change(**{"index.html": "<main>new</main>\n"})
        self.passes(self.push())

    def test_a_new_character_page_publishes(self):
        self.change(**{"js/characters/bard.js": "export const B = {\n  buildVersion: 1,\n};\n",
                       "sw.js": self.worker(10, "  './js/characters/bard.js',\n")})
        self.passes(self.push())

    def test_docs_and_tests_publish_without_a_new_version(self):
        self.change(**{"GLOSSARY.md": "more words\n", "tests/a.test.js": "// new\n"})
        self.passes(self.push())

    def test_other_branches_are_left_alone(self):
        self.change(**{"js/main.js": "// new\n"})
        self.passes(self.push("origin", "main:draft"))

    def test_another_branch_pushed_to_main_is_checked(self):
        self.git("checkout", "-q", "-b", "draft")
        self.change(**{"js/main.js": "// new\n"})
        self.blocked(self.push("origin", "draft:main"), "js/main.js")

    def test_a_remote_ahead_of_this_clone_asks_for_a_fetch(self):
        other = os.path.join(self.tmp, "other")
        self.git("clone", "-q", os.path.join(self.tmp, "remote.git"), other)
        self.git("-C", other, "-c", "user.name=T", "-c", "user.email=t@localhost", "commit", "-q", "--allow-empty", "-m", "elsewhere")
        self.git("-C", other, "push", "-q")
        self.change(**{"js/main.js": "// new\n", "sw.js": self.worker(10)})
        self.blocked(self.push(), "git fetch")


if __name__ == "__main__":
    unittest.main()
