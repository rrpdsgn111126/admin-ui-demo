"""Prepare an immutable local snapshot of the latest origin/main for one test run."""
import atexit
import re
import stat
import subprocess
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

MAIN_REF = "refs/remotes/origin/main"
ORIGIN_PATTERN = re.compile(
    r"^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)rrpdsgn111126/admin-ui-demo(?:\.git)?/?$",
    re.I
)

def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args],
                                   stderr=subprocess.STDOUT, timeout=180).decode("utf-8", "replace").strip()

def prepare_latest(repo, offline=False):
    repo = Path(repo).resolve()
    origin = git(repo, "remote", "get-url", "origin")
    if not ORIGIN_PATTERN.fullmatch(origin):
        raise RuntimeError("Unexpected origin; use the existing admin-ui-demo clone.")
    if not offline:
        # Explicit refspec and non-forced update. Failure never falls back to old files.
        git(repo, "fetch", "--no-tags", "origin", "refs/heads/main:"+MAIN_REF)
    revision = git(repo, "rev-parse", "--verify", MAIN_REF+"^{commit}")
    if not re.fullmatch(r"[0-9a-f]{40,64}", revision):
        raise RuntimeError("Cannot identify target commit")
    tmp = tempfile.TemporaryDirectory(prefix="admin-ui-ux-source-")
    try:
        folder = Path(tmp.name)
        archive = folder/"source.zip"
        target = folder/"app"
        target.mkdir()
        git(repo, "archive", "--format=zip", "--output="+str(archive), revision)
        with zipfile.ZipFile(archive) as z:
            for member in z.infolist():
                path = (target/member.filename).resolve()
                if not path.is_relative_to(target) or stat.S_ISLNK(member.external_attr >> 16):
                    raise RuntimeError("Unsafe archive entry")
            z.extractall(target)
        archive.unlink()
        for name in ("index.html","js/team.js","js/demo.js","mocks/data.js","AGENTS.md"):
            if not (target/name).is_file():
                raise RuntimeError("Target prototype incomplete: "+name)
    except BaseException:
        tmp.cleanup()
        raise
    atexit.register(tmp.cleanup)
    metadata = {
        "branch": "origin/main", "commit": revision,
        "source_mode": "cached-main" if offline else "fresh-main",
        "prepared_at_utc": datetime.now(timezone.utc).isoformat(),
        "commit_date": git(repo,"show","-s","--format=%cI",revision),
    }
    print("Прототип: "+metadata["branch"]+" @ "+revision+
          (" (явно выбран локальный кэш)" if offline else " (обновлён перед запуском)"),flush=True)
    return target, metadata
