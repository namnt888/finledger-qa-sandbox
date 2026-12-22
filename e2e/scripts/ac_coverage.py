#!/usr/bin/env python3
"""
Automated Acceptance Criteria (AC) Coverage & Requirement Traceability Matrix (RTM) Reporter.

Zero-dependency Python 3 script that:
1. Scans `specs/jira-tickets/*.md` for Jira ticket keys and `AC-<num>-<num>` identifiers.
2. Cross-references `e2e/features/*.feature` (BDD Gherkin) and `e2e/tests/*.spec.ts` (Playwright E2E).
3. Prints a clean CLI + Markdown Requirement Traceability Matrix (RTM) with per-ticket and overall %.

Usage:
  python3 e2e/scripts/ac_coverage.py
  python3 e2e/scripts/ac_coverage.py --fail-under 100
  python3 e2e/scripts/ac_coverage.py --write-md e2e/RTM-REPORT.md
"""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

AC_ID_PATTERN = re.compile(r"\bAC-\d+-\d+\b")
AC_BULLET_PATTERN = re.compile(
    r"^\s*[-*]\s*\*\*(AC-\d+-\d+)(?:\s*\(([^)]+)\))?\s*:?\*\*\s*(.*)$"
)
TICKET_PATTERN = re.compile(r"\b([A-Z]+-\d+)\b")


@dataclass
class AcceptanceCriterion:
    ticket_id: str
    ac_id: str
    title: str
    spec_file: str
    feature_files: list[str] = field(default_factory=list)
    test_files: list[str] = field(default_factory=list)

    @property
    def has_feature(self) -> bool:
        return bool(self.feature_files)

    @property
    def has_test(self) -> bool:
        return bool(self.test_files)

    @property
    def is_covered(self) -> bool:
        return self.has_feature and self.has_test


def extract_ticket_id(path: Path, text: str) -> str:
    first_line = text.splitlines()[0] if text.splitlines() else ""
    m = TICKET_PATTERN.search(first_line)
    if m:
        return m.group(1)
    m = TICKET_PATTERN.search(path.stem)
    return m.group(1) if m else path.stem


def parse_jira_specs(specs_dir: Path) -> list[AcceptanceCriterion]:
    criteria: list[AcceptanceCriterion] = []
    seen_ids: set[str] = set()

    for md_path in sorted(specs_dir.glob("*.md")):
        content = md_path.read_text(encoding="utf-8")
        ticket_id = extract_ticket_id(md_path, content)

        for line in content.splitlines():
            bullet_match = AC_BULLET_PATTERN.match(line)
            if bullet_match:
                ac_id = bullet_match.group(1)
                short_title = (bullet_match.group(2) or bullet_match.group(3)).strip()
                if ac_id not in seen_ids:
                    seen_ids.add(ac_id)
                    criteria.append(
                        AcceptanceCriterion(
                            ticket_id=ticket_id,
                            ac_id=ac_id,
                            title=short_title[:60],
                            spec_file=md_path.name,
                        )
                    )
                continue

            for ac_id in AC_ID_PATTERN.findall(line):
                if ac_id not in seen_ids:
                    seen_ids.add(ac_id)
                    criteria.append(
                        AcceptanceCriterion(
                            ticket_id=ticket_id,
                            ac_id=ac_id,
                            title="(inline AC reference)",
                            spec_file=md_path.name,
                        )
                    )

    return criteria


def index_ac_references(directory: Path, glob_pattern: str) -> dict[str, list[str]]:
    refs: dict[str, list[str]] = {}
    if not directory.exists():
        return refs

    for file_path in sorted(directory.rglob(glob_pattern)):
        text = file_path.read_text(encoding="utf-8")
        found = sorted(set(AC_ID_PATTERN.findall(text)))
        rel_name = file_path.relative_to(directory).as_posix()
        for ac_id in found:
            refs.setdefault(ac_id, []).append(rel_name)

    return refs


def render_markdown_report(criteria: list[AcceptanceCriterion]) -> tuple[str, float]:
    by_ticket: dict[str, list[AcceptanceCriterion]] = {}
    for item in criteria:
        by_ticket.setdefault(item.ticket_id, []).append(item)

    total = len(criteria)
    covered_total = sum(1 for c in criteria if c.is_covered)
    overall_pct = (covered_total / total * 100.0) if total else 0.0

    lines: list[str] = []
    lines.append("# Requirement Traceability Matrix (RTM) & Jira AC Coverage")
    lines.append("")
    lines.append(
        f"**Overall AC Coverage:** `{covered_total}/{total} = {overall_pct:.1f}%`"
    )
    lines.append("")
    lines.append("## Summary by Jira Ticket")
    lines.append("")
    lines.append(
        "| Jira Ticket | Spec File | Total ACs | BDD (`.feature`) | Playwright (`.spec.ts`) | Fully Covered | Coverage % |"
    )
    lines.append("|---|---|---:|---:|---:|---:|---:|")

    for ticket_id, items in by_ticket.items():
        t_total = len(items)
        t_feat = sum(1 for i in items if i.has_feature)
        t_test = sum(1 for i in items if i.has_test)
        t_cov = sum(1 for i in items if i.is_covered)
        t_pct = (t_cov / t_total * 100.0) if t_total else 0.0
        spec_name = items[0].spec_file
        lines.append(
            f"| `{ticket_id}` | `{spec_name}` | {t_total} | {t_feat}/{t_total} | {t_test}/{t_total} | {t_cov}/{t_total} | **{t_pct:.1f}%** |"
        )

    lines.append("")
    lines.append("## Detailed AC Traceability Matrix")
    lines.append("")
    lines.append(
        "| Ticket | AC ID | Acceptance Criterion | BDD Feature | Playwright Spec | Status |"
    )
    lines.append("|---|---|---|---|---|---|")

    for item in criteria:
        feat_str = ", ".join(f"`{f}`" for f in item.feature_files) or "— MISSING —"
        test_str = ", ".join(f"`{t}`" for t in item.test_files) or "— MISSING —"
        if item.is_covered:
            status = "✅ Covered"
        elif item.has_feature or item.has_test:
            status = "⚠️ Partial"
        else:
            status = "❌ Uncovered"
        lines.append(
            f"| `{item.ticket_id}` | `{item.ac_id}` | {item.title} | {feat_str} | {test_str} | {status} |"
        )

    lines.append("")
    return "\n".join(lines), overall_pct


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compute Jira Acceptance Criteria coverage across BDD features and Playwright tests."
    )
    parser.add_argument(
        "--fail-under",
        type=float,
        default=0.0,
        help="Exit with code 1 if overall AC coverage percentage is below this threshold.",
    )
    parser.add_argument(
        "--write-md",
        type=str,
        default=None,
        help="Optional output path to save the Markdown RTM report.",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[2]
    specs_dir = repo_root / "specs" / "jira-tickets"
    features_dir = repo_root / "e2e" / "features"
    tests_dir = repo_root / "e2e" / "tests"

    if not specs_dir.exists():
        print(f"ERROR: Jira specs directory not found: {specs_dir}", file=sys.stderr)
        return 2

    criteria = parse_jira_specs(specs_dir)
    if not criteria:
        print(f"WARNING: No AC-XX-YY identifiers found in {specs_dir}", file=sys.stderr)
        return 1

    feature_refs = index_ac_references(features_dir, "*.feature")
    test_refs = index_ac_references(tests_dir, "*.spec.ts")

    for item in criteria:
        item.feature_files = feature_refs.get(item.ac_id, [])
        item.test_files = test_refs.get(item.ac_id, [])

    report_md, overall_pct = render_markdown_report(criteria)
    print(report_md)

    if args.write_md:
        out_path = Path(args.write_md)
        if not out_path.is_absolute():
            out_path = repo_root / out_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(report_md, encoding="utf-8")
        print(f"Saved RTM Markdown report to: {out_path}")

    if overall_pct < args.fail_under:
        print(
            f"FAIL: Overall AC coverage {overall_pct:.1f}% is below threshold {args.fail_under:.1f}%",
            file=sys.stderr,
        )
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
