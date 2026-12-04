#!/usr/bin/env python3
"""Check every spec's facts block against the spec rules and the shared lists.

A spec is a Markdown file in docs/specs/ that starts with a YAML block
between two '---' lines (see docs/specs/template.md). Reference files
and the template are skipped.

Run from anywhere:  python3 library/tools/check.py
Needs PyYAML and Pydantic:  python3 -m pip install pyyaml pydantic

It prints what it works out for each spec (size class, era years per
variant) and lists every problem. It exits with 1 if there are problems.
"""
import re
import sys
from pathlib import Path
from typing import Optional, Union

import yaml
from pydantic import BaseModel, ConfigDict, ValidationError

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent / "docs"
SPECS = DOCS / "specs"
SHARED = DOCS / "shared-lists.md"

FORMAT = 2
DERIVED = {"size class", "form", "broad material", "burnable", "rusts", "floats", "recyclable"}
OBJECTS = DOCS / "objects.md"


# ---------- the shape of a facts block ----------

class Facts(BaseModel):
    """Field names are written with spaces in the YAML, underscores here."""
    model_config = ConfigDict(extra="forbid", alias_generator=lambda s: s.replace("_", " "))


class Tags(Facts):
    model_config = ConfigDict(extra="allow", alias_generator=lambda s: s.replace("_", " "))
    material: Union[str, list[str]]
    era: Optional[str] = None
    place: list[str] = []


class Size(Facts):
    anchor: Optional[float] = None
    range: Optional[list[Union[float, str]]] = None
    ratio: Optional[float] = None
    of: Optional[str] = None
    outline: Optional[bool] = None   # false: a longer size that isn't the outline, skipped for the size class


class Shape(Facts):
    complexity: str
    recipe: Optional[str] = None
    rings: Optional[int] = None
    sizes: dict[str, Size] = {}
    loose_parts: list[str] = []
    fixed_details: list[str] = []


class Spec(Facts):
    format: int
    name: str
    status: str
    reference: Optional[str] = None
    also_called: list[str] = []
    group: str
    category: str
    id: Optional[str] = None
    goes_with: list[str] = []
    tags: Tags
    shape: Shape
    variants: dict[str, dict] = {}
    each_variant: list[str] = []
    picks: dict[str, str] = {}
    switches: list[str] = []
    damage: list[str] = []
    tints: list[str] = []
    labels: Optional[bool] = None
    exceptions: dict = {}


# ---------- shared lists, read from shared-lists.md ----------

def section(text, heading):
    m = re.search(rf"^## {re.escape(heading)}\s*$(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m.group(1) if m else ""


def first_column(block):
    rows = [l for l in block.splitlines() if l.startswith("|")]
    return [r.split("|")[1].strip() for r in rows[2:]]  # skip header and divider


def shared_lists():
    text = SHARED.read_text(encoding="utf-8")
    materials = {m.lower() for m in first_column(section(text, "Materials"))}
    complexity = {c.lower() for c in first_column(section(text, "Complexity"))}
    # the list is the first paragraph after the "Names ..." line; notes below it are not names
    paras = [p.strip() for p in section(text, "Damage shapes").split("\n\n") if p.strip()]
    dmg_list = next((p for p in paras if not p.startswith("Names")), "")
    damage = {d.strip().rstrip(".").lower() for d in dmg_list.split(",") if d.strip()}
    classes = []
    for row in [l for l in section(text, "Size classes").splitlines() if l.startswith("|")][2:]:
        cells = [c.strip() for c in row.split("|")[1:-1]]
        m = re.match(r"(Up to|Over) ([\d.]+) (cm|m)", cells[1])
        if m:
            limit = float(m.group(2)) * (10 if m.group(3) == "cm" else 1000)
            classes.append((cells[0].lower(), m.group(1) == "Over", limit))
    return materials, complexity, damage, classes


def outline_longest(sizes, merged):
    """The longest outline size, in mm: ratios worked out, sizes marked outline: false skipped."""
    values = dict(merged)
    pending = {n: s for n, s in sizes.items() if s.ratio is not None}
    while pending:
        ready = {n: s for n, s in pending.items() if s.of in values}
        if not ready:
            break
        for n, s in ready.items():
            values[n] = s.ratio * values[s.of]
            del pending[n]
    return max((v for n, v in values.items() if not (n in sizes and sizes[n].outline is False)), default=0)


def size_class(longest_mm, classes):
    for name, over, limit in classes:
        if (over and longest_mm > limit) or (not over and longest_mm <= limit):
            return name
    return "?"


# ---------- the catalog, read from objects.md (the source build.py uses) ----------

def catalog():
    """{group: {category: {object names, lower case}}}"""
    groups, group = {}, None
    for line in OBJECTS.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^##\s+\d+\.\s+(.+?)\s*$", line)
        if m:
            group = groups.setdefault(m.group(1), {})
            continue
        m = re.match(r"^-\s+\*\*(.+?):\*\*\s*(.+?)\s*$", line)
        if m and group is not None:
            group[m.group(1)] = {o.strip().lower() for o in m.group(2).split(",") if o.strip()}
    return groups


# ---------- eras ----------

POINT = r"(?:about )?(?:(early|mid|late) )?(\d{4})(s?)|now"
ERA = re.compile(rf"^(?P<a>{POINT})(?: to (?P<b>{POINT}))?$")
PART = {"early": (0, 3), "mid": (4, 6), "late": (7, 9), None: (0, 9)}


def years(point):
    """'late 1970s' -> (1977, 1979); 'about 1965' -> (1965, 1965); 'now' -> (None, None)."""
    if point == "now":
        return None, None
    m = re.match(POINT, point)
    part, year, decade = m.group(1), int(m.group(2)), m.group(3)
    if not decade:
        return year, year
    lo, hi = PART[part]
    return year + lo, year + hi


def era_years(text):
    m = ERA.match(text.strip())
    if not m:
        return None
    start = years(m.group("a"))[0]
    end = years(m.group("b") or m.group("a"))[1]
    return start, end


# ---------- one spec ----------

def read_block(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None
    return yaml.safe_load(m.group(1))


def check(path, lists, groups):
    materials, complexity, damage, classes = lists
    problems, notes = [], []
    raw = read_block(path)
    if raw is None:
        return ["no facts block at the top (between two '---' lines)"], notes
    try:
        spec = Spec.model_validate(raw)
    except ValidationError as e:
        for err in e.errors():
            where = " > ".join(str(p) for p in err["loc"])
            problems.append(f"{where}: {err['msg']}")
        return problems, notes

    if spec.format != FORMAT:
        problems.append(f"format is {spec.format}; this check knows format {FORMAT}")

    # group and category
    if spec.group not in groups:
        problems.append(f"group '{spec.group}' is not in objects.md")
    elif spec.category not in groups[spec.group]:
        problems.append(f"category '{spec.category}' is not under {spec.group} in objects.md")
    elif spec.name.lower() not in groups[spec.group][spec.category]:
        notes.append(f"'{spec.name}' is not listed under {spec.category} in objects.md")

    # shared-list words
    mats = spec.tags.material if isinstance(spec.tags.material, list) else [spec.tags.material]
    for m in mats + [v["material"] for v in spec.variants.values() if "material" in v]:
        if m.lower() not in materials:
            problems.append(f"material '{m}' is not in the shared lists")
    if spec.shape.complexity.lower() not in complexity:
        problems.append(f"complexity '{spec.shape.complexity}' is not in the shared lists")
    for d in spec.damage:
        if d.lower() not in damage:
            problems.append(f"damage '{d}' is not in the shared damage shapes")
    for t in set(spec.tags.model_extra or {}) & DERIVED:
        problems.append(f"tag '{t}' is worked out by the check; leave it out")

    # sizes
    sizes = spec.shape.sizes

    def value(x, anchors):
        if isinstance(x, (int, float)):
            return x
        if x in anchors:
            return anchors[x]
        problems.append(f"range names '{x}', which is not a size with an anchor")
        return None

    anchors = {n: s.anchor for n, s in sizes.items() if s.anchor is not None}
    for name, s in sizes.items():
        if s.ratio is not None:
            if s.of not in sizes:
                problems.append(f"size '{name}' is a share of '{s.of}', which is not a size")
            continue
        if s.anchor is None:
            problems.append(f"size '{name}' has no anchor and no ratio")
            continue
        if s.range is not None:
            if len(s.range) != 2:
                problems.append(f"size '{name}': a range has two ends")
                continue
            lo, hi = (value(x, anchors) for x in s.range)
            if lo is not None and hi is not None:
                if lo > hi:
                    problems.append(f"size '{name}': range {lo} to {hi} runs backwards")
                elif not lo <= s.anchor <= hi:
                    problems.append(f"size '{name}': anchor {s.anchor:g} is outside {lo:g} to {hi:g}")

    # eras
    if spec.tags.era and not era_years(spec.tags.era):
        problems.append(f"era '{spec.tags.era}' doesn't read as an era (see the template)")

    # variants: merge each over the object, then check it
    rows = spec.variants or {"(the object)": {}}
    for vname, v in rows.items():
        merged = dict(anchors)
        for key, val in v.items():
            if key in ("era", "material"):
                continue
            if key not in sizes:
                problems.append(f"variant '{vname}': '{key}' is not a size, era or material")
                continue
            if not isinstance(val, (int, float)):
                problems.append(f"variant '{vname}': '{key}' should be a number in mm")
                continue
            if anchors.get(key) == val:
                problems.append(f"variant '{vname}': {key} {val:g} is the object's own anchor; leave it out")
            merged[key] = val
        for key in v:
            s = sizes.get(key)
            if s and s.range and key in merged:
                lo, hi = (x if isinstance(x, (int, float)) else merged.get(x) for x in s.range)
                if lo is not None and hi is not None and not lo <= merged[key] <= hi:
                    problems.append(f"variant '{vname}': {key} {merged[key]:g} is outside {lo:g} to {hi:g}")
        era = v.get("era", spec.tags.era)
        span = era_years(era) if era else None
        if era and not span:
            problems.append(f"variant '{vname}': era '{era}' doesn't read as an era (see the template)")
        longest = outline_longest(sizes, merged)
        if not longest:
            problems.append(f"variant '{vname}': no outline size to work out the size class from")
        when = "" if not span else f", {span[0]} to {span[1] or 'now'}"
        notes.append(f"{vname}: {size_class(longest, classes)} ({longest:.0f} mm){when}")

    return problems, notes


def spec_paths():
    """Every spec file: skips the template, the specs README and reference files."""
    return sorted(p for p in SPECS.glob("*.md")
                  if p.name not in ("template.md", "README.md") and not p.name.endswith("-reference.md"))


def main():
    lists, groups = shared_lists(), catalog()
    paths = spec_paths()
    total = 0
    for path in paths:
        problems, notes = check(path, lists, groups)
        total += len(problems)
        print(f"{path.name}: {'ok' if not problems else f'{len(problems)} problem(s)'}")
        for n in notes:
            print(f"  {n}")
        for p in problems:
            print(f"  ! {p}")
    print(f"\n{len(paths)} spec(s), {total} problem(s)")
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
