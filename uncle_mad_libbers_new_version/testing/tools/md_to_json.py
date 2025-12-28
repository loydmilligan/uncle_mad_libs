#!/usr/bin/env python3
"""
Convert a structured markdown test file into JSON.

Usage:
    python md_to_json.py path/to/test.md [path/to/output.json]

The markdown file must follow the template used in
`uncle_mad_libbers_new_version/testing/phase1/tests/*.md`.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Dict, List


SECTION_HEADERS = {
    "TITLE": "title",
    "PHASE": "phase",
    "CATEGORY": "category",
    "OBJECTIVE": "objective",
    "PREREQUISITES": "prerequisites",
    "AUTOMATION HOOKS": "automation",
    "STEPS": "steps",
    "RESULTS": "results",
}


def parse_markdown(path: Path) -> Dict[str, object]:
    with path.open("r", encoding="utf-8") as f:
        lines = [line.rstrip("\n") for line in f]

    data: Dict[str, object] = {
        "prerequisites": [],
        "automation_hooks": {},
        "steps": [],
        "results": {"status": "", "tester": "", "run_at": "", "notes": ""},
    }

    current_section = None
    buffer: List[str] = []
    current_step: Dict[str, str] | None = None

    def flush_buffer(section: str | None):
        nonlocal buffer
        if not section or not buffer:
            buffer = []
            return
        text = "\n".join([line for line in buffer if line.strip()])
        if not text:
            buffer = []
            return
        if section == "title":
            data["title"] = text
        elif section == "phase":
            data["phase"] = text
        elif section == "category":
            data["category"] = text
        elif section == "objective":
            data["objective"] = text
        buffer = []

    for line in lines:
        stripped = line.strip()

        if stripped.startswith("# Test ID:"):
            data["id"] = stripped.split(":", 1)[1].strip()
            continue

        if stripped.startswith("## "):
            flush_buffer(current_section)
            header = stripped[3:].strip().upper()
            current_section = SECTION_HEADERS.get(header)
            continue

        if current_section in {"title", "phase", "category", "objective"}:
            buffer.append(line)
            continue

        if current_section == "prerequisites":
            match = re.match(r"[\-\*\d\.]+(.*)", stripped)
            if match:
                entry = match.group(1).strip()
                if entry:
                    data["prerequisites"].append(entry)
            continue

        if current_section == "automation":
            match = re.match(r"[\-\*]\s*(.+?):\s*(.+)", stripped)
            if match:
                key = match.group(1).strip().lower()
                data["automation_hooks"][key] = match.group(2).strip()
            continue

        if current_section == "steps":
            step_match = re.match(r"(\d+)\.\s*(.*)", stripped)
            if step_match:
                if current_step:
                    data["steps"].append(current_step)
                current_step = {
                    "description": step_match.group(2).strip(),
                    "expected": "",
                }
                continue
            expected_match = re.match(r"[\-\*]\s*Expected:\s*(.*)", stripped)
            if expected_match and current_step is not None:
                current_step["expected"] = expected_match.group(1).strip()
            continue

        if current_section == "results":
            res_match = re.match(r"[\-\*]\s*(\w+):\s*(.*)", stripped)
            if res_match:
                key = res_match.group(1).lower()
                data["results"][key] = res_match.group(2).strip()
            continue

    flush_buffer(current_section)
    if current_step:
        data["steps"].append(current_step)

    return data


def main():
    if len(sys.argv) < 2:
        print("Usage: python md_to_json.py path/to/test.md [output.json]")
        sys.exit(1)

    md_path = Path(sys.argv[1])
    if not md_path.exists():
        print(f"Markdown file not found: {md_path}")
        sys.exit(1)

    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else md_path.with_suffix(".json")

    data = parse_markdown(md_path)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

    print(f"Wrote {output_path}")


if __name__ == "__main__":
    main()
