#!/usr/bin/env python3
"""Validate relative Markdown links across the repository documentation.

Checks every Markdown file that is part of the documentation surface (root
docs, docs/, .github/, and per-app READMEs) and reports any relative link
whose target does not exist on disk.

Rules:
- External links (http:, https:, mailto:) are skipped.
- Pure anchors (#section) are skipped.
- A link to a directory is valid if the directory exists.
- Fenced code blocks are ignored so example links are not checked.

Usage:
    python3 scripts/check-docs-links.py

Exit code 0 when every relative link resolves, 1 otherwise.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Directories that contain documentation to validate.
SCAN_DIRS = ["docs", ".github"]
SCAN_FILES = [
    "README.md",
    "AGENT.md",
    "CLAUDE.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "CHANGELOG.md",
    "frontend/README.md",
    "frontend/DESIGN.md",
    "design-system/README.md",
    "scripts/README.md",
    "RIVA-Brand-Assets/README.md",
]

LINK_RE = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
FENCE_RE = re.compile(r"^\s*(```|~~~)")


def iter_markdown_files():
    for name in SCAN_FILES:
        path = ROOT / name
        if path.is_file():
            yield path
    for directory in SCAN_DIRS:
        base = ROOT / directory
        if base.is_dir():
            for path in sorted(base.rglob("*.md")):
                yield path


def strip_code_fences(text: str) -> str:
    """Remove fenced code blocks so example links are not validated."""
    out = []
    in_fence = False
    for line in text.splitlines():
        if FENCE_RE.match(line):
            in_fence = not in_fence
            out.append("")
            continue
        out.append("" if in_fence else line)
    return "\n".join(out)


def check_file(path: Path):
    problems = []
    text = strip_code_fences(path.read_text(encoding="utf-8", errors="ignore"))
    for match in LINK_RE.finditer(text):
        target = match.group(1).strip()
        if not target or target.startswith(("#", "http://", "https://", "mailto:")):
            continue
        target = target.split("#", 1)[0].strip()
        if not target:
            continue
        resolved = (path.parent / target).resolve()
        if not resolved.exists():
            problems.append((path.relative_to(ROOT), target))
    return problems


def main() -> int:
    problems = []
    checked = 0
    for path in iter_markdown_files():
        checked += 1
        problems.extend(check_file(path))

    if problems:
        print(f"{len(problems)} broken relative link(s):")
        for source, target in problems:
            print(f"  {source}: {target}")
        return 1

    print(f"Documentation links OK ({checked} files checked).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
