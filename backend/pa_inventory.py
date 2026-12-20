"""Compare the PythonAnywhere runtime package to a pinned Git tree without importing it."""

import argparse
from collections import Counter
import os
from pathlib import Path
import re
import subprocess
import sys


def git(root, *args):
    return subprocess.check_output(
        ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", *args],
        cwd=root, stderr=subprocess.DEVNULL,
    )


def enclosing_root(root):
    if (root / ".git").exists():
        return None
    try:
        top = git(root, "rev-parse", "--show-toplevel")
    except subprocess.CalledProcessError:
        return None
    return Path(top.decode().strip())


def identity(root):
    # Do not run status in an unrelated parent repository (for example, HOME).
    if not (root / ".git").exists():
        return "no local Git metadata"
    if (root / ".git").is_symlink():
        raise ValueError("unexpected Git metadata")
    top = git(root, "rev-parse", "--show-toplevel").decode().strip()
    if not Path(top).samefile(root):
        raise ValueError("unexpected Git root")
    dirty = git(root, "status", "--porcelain", "--untracked-files=normal")
    if git(root, "rev-parse", "--revs-only", "HEAD").strip() == b"":
        return f"no HEAD commit changes={bool(dirty)}"
    head = git(root, "rev-parse", "--verify", "HEAD").decode().strip()
    branch = git(root, "rev-parse", "--abbrev-ref", "HEAD").strip()
    origin = git(root, "remote").splitlines()
    expected = b"https://github.com/vitrixLab/trade.git"
    remote_ok = b"origin" in origin and git(root, "remote", "get-url", "origin").strip() == expected
    upstream = git(root, "for-each-ref", "--format=%(upstream:short)", "refs/heads/" + branch.decode()).strip()
    return (f"HEAD={head} changes={bool(dirty)} expected_origin={remote_ok} "
            f"expected_branch={branch == b'fix/55-pythonanywhere-backend'} "
            f"origin_tracking={upstream == b'origin/' + branch}")


def inspect(home, pin):
    stage = home / "trade-sync"
    live = home / "trade"
    backend = live / "backend"
    for path in (stage, live, backend):
        if path.is_symlink() or not path.is_dir():
            raise ValueError("unexpected path")
    if not re.fullmatch("[0-9a-f]{40}", pin) or not (stage / ".git").is_dir():
        raise ValueError("expected a pinned checkout")
    print("trade-sync:", identity(stage))
    if git(stage, "rev-parse", "--verify", "HEAD").decode().strip() != pin:
        raise ValueError("unexpected staging revision")
    if enclosing_root(live) is not None:
        raise ValueError("unexpected enclosing Git worktree")
    up = enclosing_root(backend)
    if up is not None and not ((live / ".git").exists() and up.samefile(live)):
        raise ValueError("unexpected enclosing Git worktree")
    print("trade:", identity(live))
    print("trade/backend:", identity(backend))
    # Compare Git blobs, never the possibly modified files in the staging worktree.
    tree = git(stage, "ls-tree", "-rz", pin, "--", "backend/app", "backend/pa_site.py",
               "backend/requirements-pythonanywhere.txt")
    paths = set()
    counts = Counter()
    for entry in tree.split(b"\0"):
        if not entry:
            continue
        meta, name = entry.split(b"\t", 1)
        mode, kind, oid = meta.split()
        if kind != b"blob" or mode not in (b"100644", b"100755"):
            raise ValueError("unexpected tree entry")
        path = live / os.fsdecode(name)
        paths.add(path)
        probe = path
        while True:
            if probe.is_symlink():
                raise ValueError("symlink in runtime path")
            if probe == home or probe.parent == probe:
                break
            probe = probe.parent
        if not path.exists():
            counts["missing"] += 1
        elif not path.is_file():
            raise ValueError("unexpected runtime file type")
        elif git(stage, "hash-object", "--no-filters", "--", str(path)).strip() == oid:
            counts["matching"] += 1
        else:
            counts["different"] += 1
    if not {backend / "pa_site.py", backend / "app/main.py",
            backend / "requirements-pythonanywhere.txt"} <= paths:
        raise ValueError("incomplete candidate")
    # Count unexpected package entries without reading their contents or printing names.
    def fail(error):
        raise error

    app = backend / "app"
    if app.is_dir():
        for base, dirs, files in os.walk(app, onerror=fail):
            for name in dirs[:]:
                if name == "__pycache__" or (Path(base) / name).is_symlink():
                    dirs.remove(name)
                    if name != "__pycache__":
                        counts["extra"] += 1
            # Bytecode beside a package can be importable without its source.
            counts["extra"] += sum(Path(base) / name not in paths for name in files)
    print("Runtime files:", len(paths), "matching:", counts["matching"],
          "different:", counts["different"], "missing:", counts["missing"],
          "extra app entries:", counts["extra"])
    return 0 if counts["matching"] == len(paths) and not counts["extra"] else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pin", help="reviewed full staging SHA")
    args = parser.parse_args()
    try:
        return inspect(Path.home(), args.pin)
    except (OSError, ValueError, subprocess.CalledProcessError):
        print("STOP: verify Git identity, pin, readable files and path types privately.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
