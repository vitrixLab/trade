"""Run the operator's actual Markdown preflight in disposable homes."""

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


GUIDE = Path(__file__).resolve().parents[2] / "docs/pythonanywhere/deployment.md"


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.home = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.backend = self.home / "trade/backend"
        self.backend.mkdir(parents=True)
        self.stage = self.home / "trade-sync"
        self.bash = shutil.which("bash")
        if os.name == "nt":
            self.bash = Path(shutil.which("git")).parents[1] / "bin/bash.exe"
        if not self.bash or not Path(self.bash).exists():
            self.skipTest("Bash unavailable")
        section = GUIDE.read_text(encoding="utf-8").split("## Inspect Git status before syncing", 1)[1]
        self.script = section.split("```bash\n", 1)[1].split("\n```", 1)[0]

    def check_status(self, success):
        env = dict(os.environ, HOME=self.home.as_posix(),
                   GIT_CEILING_DIRECTORIES=str(self.home.parent))
        result = subprocess.run([self.bash, "--noprofile", "--norc", "-s"],
                                input=self.script + "\n", text=True, env=env,
                                capture_output=True, cwd=self.home, timeout=30)
        self.assertEqual(result.returncode, 0 if success else 1, result.stdout + result.stderr)
        return result.stdout

    def test_first_run_then_existing_checkout(self):
        origin = self.home / "origin"
        subprocess.run(["git", "init", "-q", "-b", "fix/55-pythonanywhere-backend",
                        str(origin)], check=True)
        subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.org",
                        "commit", "--allow-empty", "-qm", "fixture"], cwd=origin, check=True)
        self.assertIn("ready for initial clone", self.check_status(True))
        self.assertFalse(self.stage.exists())
        subprocess.run(["git", "clone", "-q", str(origin), str(self.stage)], check=True)
        self.assertIn("changes=no sync_branch=yes sync_upstream=yes", self.check_status(True))

    def test_missing_live_directory_stops(self):
        self.backend.rmdir()
        self.assertIn("STOP: cannot verify trade/backend", self.check_status(False))

    def test_existing_non_repository_stops(self):
        self.stage.mkdir()
        self.assertIn("STOP: cannot verify trade-sync", self.check_status(False))

    def test_dangling_staging_link_stops(self):
        try:
            self.stage.symlink_to(self.home / "absent", target_is_directory=True)
        except OSError:
            self.skipTest("symlinks unavailable")
        self.assertIn("symlink", self.check_status(False))

    @unittest.skipIf(os.name == "nt" or getattr(os, "geteuid", lambda: 0)() == 0,
                     "requires unprivileged POSIX permissions")
    def test_inaccessible_staging_stops(self):
        self.stage.mkdir(mode=0)
        self.addCleanup(self.stage.chmod, 0o700)
        self.assertIn("STOP: cannot verify trade-sync", self.check_status(False))
