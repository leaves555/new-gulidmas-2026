#!/usr/bin/env python3
"""TODO Digest Elf for 12 Days of Guildmas (Stop D).

Finds TODO/FIXME markers, uses `git blame` to attribute each to an author and
age, groups them per author, and writes TODO_DIGEST.md.
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
import re
import subprocess
from collections import defaultdict
from pathlib import Path

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "dist", "build"}
TEXT_EXTS = {".py", ".js", ".ts", ".tsx", ".jsx", ".html", ".css", ".md", ".yml", ".yaml", ".sh", ".go", ".rs", ".java"}
MARKER_RE = re.compile(r"(?:#|//|/\*|<!--|--)\s*(TODO|FIXME)\b[:\s(-]*(.*)")
SELF_NAME = "todo_digest_elf.py"


def blame_line(repo: Path, rel: str, line_no: int) -> tuple[str, int]:
    """Return (author, age_in_days) for a line; falls back to ('unknown', 0)."""
    res = subprocess.run(
        ["git", "-C", str(repo), "blame", "-L", f"{line_no},{line_no}", "--porcelain", "--", rel],
        capture_output=True, text=True,
    )
    if res.returncode != 0:
        return "unknown", 0
    author, ts = "unknown", None
    for row in res.stdout.splitlines():
        if row.startswith("author "):
            author = row[7:]
        elif row.startswith("author-time "):
            ts = int(row[12:])
    if ts is None:
        return author, 0
    age = (dt.datetime.now(dt.timezone.utc) - dt.datetime.fromtimestamp(ts, dt.timezone.utc)).days
    return author, age


def collect(repo: Path) -> list[dict]:
    items = []
    for dirpath, dirnames, filenames in os.walk(repo):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            fpath = Path(dirpath) / fname
            if fpath.suffix.lower() not in TEXT_EXTS or fname == SELF_NAME:
                continue
            rel = str(fpath.relative_to(repo))
            try:
                text = fpath.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            for idx, line in enumerate(text.splitlines(), start=1):
                m = MARKER_RE.search(line)
                if m:
                    author, age = blame_line(repo, rel, idx)
                    items.append({"file": rel, "line": idx, "tag": m.group(1),
                                  "msg": m.group(2).strip() or "(no details)",
                                  "author": author, "age": age})
    return items


def main() -> None:
    parser = argparse.ArgumentParser(description="Guildmas TODO Digest Elf")
    parser.add_argument("--repo", default=".", help="Repository root")
    parser.add_argument("--out", default="TODO_DIGEST.md", help="Output markdown path")
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    items = collect(repo)
    by_author: dict[str, list[dict]] = defaultdict(list)
    for it in items:
        by_author[it["author"]].append(it)

    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# Guildmas TODO Digest",
        "",
        f"- **Repository**: `{repo.name}`",
        f"- **Generated**: {now}",
        f"- **Open Markers**: {len(items)}",
        "",
    ]
    if not items:
        lines.append("No TODO/FIXME markers found. The elves are idle and happy!")
    for author, group in sorted(by_author.items(), key=lambda kv: -len(kv[1])):
        lines.append(f"## {author} ({len(group)})")
        for it in sorted(group, key=lambda x: -x["age"]):
            lines.append(f"- `{it['file']}:{it['line']}` **{it['tag']}** ({it['age']}d) {it['msg']}")
        lines.append("")

    report = "\n".join(lines) + "\n"
    out = Path(args.out)
    if not out.is_absolute():
        out = repo / out
    out.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
