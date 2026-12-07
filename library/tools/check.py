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

FORMAT = 7
OLDER = {5, 6}   # still read, with a note to revise: each format only adds to the one before
VARIANT_LISTS = {"loose parts", "fixed details", "switches", "each variant"}   # a variant adds to the first three; its states replace the object's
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
    unit: Optional[str] = None       # 'degrees' for an angle; otherwise mm


class Shape(Facts):
    complexity: str
    recipe: Union[dict[str, Union[str, list[str]]], str] = {}   # {name: spun profile, top: crown finish}; a string is format 4
    rings: Optional[int] = None
    sizes: dict[str, Size] = {}
    loose_parts: list[str] = []
    fixed_details: list[str] = []
    layout: dict[str, str] = {}   # line name: where the main pieces sit and join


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
    tints: Union[dict[str, str], list[str]] = {}   # format 7: {zone: default or others}; a list is format 6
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
    damage = {d.lower() for d in first_column(section(text, "Damage shapes"))}
    classes = []
    for row in [l for l in section(text, "Size classes").splitlines() if l.startswith("|")][2:]:
        cells = [c.strip() for c in row.split("|")[1:-1]]
        m = re.match(r"(Up to|Over) ([\d.]+) (cm|m)", cells[1])
        if m:
            limit = float(m.group(2)) * (10 if m.group(3) == "cm" else 1000)
            classes.append((cells[0].lower(), m.group(1) == "Over", limit))
    recipes = {}   # {recipe: {choice: set of words, or None for any words}}
    for row in [l for l in section(text, "Recipes").splitlines() if l.startswith("|")][2:]:
        cells = [c.strip() for c in row.split("|")[1:-1]]
        words = None if cells[2].lower().startswith("any") else {w.strip().lower() for w in cells[2].split(",")}
        recipes.setdefault(cells[0].lower(), {})[cells[1].lower()] = words
    return materials, complexity, damage, classes, recipes


def recipe_problems(recipe, recipes, where, partial=False):
    """A recipe line, or a variant's change to it: the name and every choice in the shared lists' words."""
    problems = []
    name = recipe.get("name")
    if not partial and name is None:
        return [f"{where}: recipe needs a name, like {{name: spun profile, top: crown finish}}"]
    if not isinstance(name, str) or name.lower() not in recipes:
        return [f"{where}: recipe '{name}' is not in the shared lists"]
    choices = recipes[name.lower()]
    for choice, val in recipe.items():
        if choice == "name":
            continue
        if choice.lower() not in choices:
            problems.append(f"{where}: '{choice}' is not a choice of the {name} (choices: {', '.join(choices)})")
            continue
        words = choices[choice.lower()]
        for w in (val if isinstance(val, list) else [val]):
            if words is not None and str(w).lower() not in words:
                problems.append(f"{where}: {choice} '{w}' should be one of: {', '.join(sorted(words))}")
    if not partial:
        for choice in set(choices) - {c.lower() for c in recipe}:
            problems.append(f"{where}: the {name} needs a '{choice}' choice")
    return problems


def choices(pick):
    """A pick's choices: 'crown cap, cork, foil wrap, or wax dip' -> {'crown cap', 'cork', 'foil wrap', 'wax dip'}."""
    return {c.strip().lower() for c in re.split(r",\s*(?:or\s+)?|\s+or\s+", pick) if c.strip()}


def outline_longest(sizes, merged):
    """The longest outline size, in mm: ratios worked out, sizes marked outline: false skipped."""
    values = dict(merged)
    values = {n: v for n, v in values.items() if not (n in sizes and sizes[n].unit == "degrees")}   # angles aren't lengths
    pending = {n: s for n, s in sizes.items() if s.ratio is not None and s.unit != "degrees" and n not in merged}
    while pending:
        ready = {n: s for n, s in pending.items() if s.of in values}
        if not ready:
            break
        for n, s in ready.items():
            values[n] = s.ratio * values[s.of]
            del pending[n]
    return max((v for n, v in values.items() if not (n in sizes and sizes[n].outline is False)), default=0)


def range_end_longest(sizes, merged, fixed, end):
    """The longest outline with every size at its range's low (end 0) or high (end 1) end; sizes a variant fixed stay put."""
    values, named, at_end = dict(merged), {}, {}
    for n, s in sizes.items():
        if n in fixed or not s.range or s.unit == "degrees":
            at_end[n] = s
            continue
        x = s.range[end]
        if s.ratio is not None and n not in merged:
            at_end[n] = s.model_copy(update={"ratio": x}) if isinstance(x, (int, float)) else s
        else:
            at_end[n] = s
            if isinstance(x, (int, float)):
                values[n] = x
            else:
                named[n] = x
    for n, x in named.items():   # a range end that names another size takes that size at the same end
        if x in values:
            values[n] = values[x]
    return outline_longest(at_end, values)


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
    materials, complexity, damage, classes, recipes = lists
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

    if spec.format in OLDER:
        notes.append(f"format {spec.format}: still read; revise to format {FORMAT}")
    elif spec.format != FORMAT:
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
    if isinstance(spec.tints, list) and spec.tints and spec.format >= 7:
        problems.append("tints: format 7 writes each zone like a pick, {<zone>: <default color> or <others>}")
    if isinstance(spec.shape.recipe, str):
        problems.append("shape: recipe is free text; format 5 writes {name: <recipe>, <choice>: <word>} in the shared lists' words")
    elif spec.shape.recipe:
        problems += recipe_problems(spec.shape.recipe, recipes, "shape")
    else:
        problems.append("shape: no recipe line, like {name: spun profile, top: crown finish}")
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
        if s.unit is not None and s.unit != "degrees":
            problems.append(f"size '{name}': unit '{s.unit}' should be 'degrees', or left out for mm")
        if s.unit == "degrees" and (s.ratio is not None or s.outline is not None):
            problems.append(f"size '{name}': an angle has an anchor and a range in degrees, not a share or an outline mark")
            continue
        if s.ratio is not None:
            if s.of not in sizes:
                problems.append(f"size '{name}' is a share of '{s.of}', which is not a size")
            if s.range is not None:   # a share's range is in shares too: [1.0, 1.3]
                if len(s.range) != 2 or not all(isinstance(x, (int, float)) for x in s.range):
                    problems.append(f"size '{name}': a share's range is two numbers, like [1.0, 1.3]")
                elif not s.range[0] <= s.ratio <= s.range[1]:
                    problems.append(f"size '{name}': share {s.ratio:g} is outside {s.range[0]:g} to {s.range[1]:g}")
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

    # a size and a pick can't share a name (both can be variant keys), nor a variant and a part (without names parts)
    parts = {x.split(",")[0].strip().lower() for x in spec.shape.loose_parts + spec.shape.fixed_details}
    for n in {k.lower() for k in sizes} & {k.lower() for k in spec.picks}:
        problems.append(f"'{n}' is both a size and a pick; name the size by what it measures, like '{n} diameter'")
    for n in {k.lower() for k in spec.variants} & parts:
        problems.append(f"'{n}' is both a variant and a part; give the variant another name")

    # eras
    if spec.tags.era and not era_years(spec.tags.era):
        problems.append(f"era '{spec.tags.era}' doesn't read as an era (see the template)")

    # variants: merge each over the object, then check it
    rows = spec.variants or {"(the object)": {}}
    for vname, v in rows.items():
        merged = dict(anchors)
        vsizes = dict(sizes)
        for key, val in v.items():
            if key in ("era", "material"):
                continue
            if key == "recipe":   # a variant changes a choice: {joins: [side by side, on legs]}
                if not isinstance(val, dict):
                    problems.append(f"variant '{vname}': recipe changes are written {{<choice>: <word>}}")
                else:
                    problems += recipe_problems({"name": spec.shape.recipe.get("name") if isinstance(spec.shape.recipe, dict) else None, **val}, recipes, f"variant '{vname}'", partial=True)
                continue
            if key == "tints":   # a variant sets its own colors for its object's zones, written like the object's (proposed 2026-12-06)
                zones = spec.tints if isinstance(spec.tints, dict) else {}
                if not isinstance(val, dict):
                    problems.append(f"variant '{vname}': tints are written {{<zone>: <default color> or <others>}}")
                    continue
                for zone in val:
                    if zone not in zones:
                        problems.append(f"variant '{vname}': tint zone '{zone}' is not one of the object's tints: {', '.join(zones) or 'none'}")
                continue
            if key == "layout":   # a variant changes or adds layout lines by name
                if not (isinstance(val, dict) and all(isinstance(x, str) for x in val.values())):
                    problems.append(f"variant '{vname}': layout changes are written {{<line name>: <phrase>}}")
                continue
            if key in VARIANT_LISTS or key == "without":
                if not (isinstance(val, list) and all(isinstance(x, str) for x in val)):
                    problems.append(f"variant '{vname}': '{key}' should be a list of phrases")
                elif key == "without":
                    names = {x.split(",")[0].strip().lower()
                             for x in spec.shape.loose_parts + spec.shape.fixed_details + spec.switches}
                    by_lower = {k.lower(): k for k in sizes}
                    dropped = {by_lower[x.strip().lower()] for x in val if x.strip().lower() in by_lower}
                    for x in val:
                        size = by_lower.get(x.strip().lower())
                        if size:   # a variant can drop a size it doesn't have (format 6)
                            leaning = [n for n, s in sizes.items() if n not in dropped and (s.of == size or size in (s.range or []))]   # sizes dropped together don't count
                            if leaning:
                                problems.append(f"variant '{vname}': without '{x}', but {', '.join(leaning)} depends on it")
                            vsizes.pop(size, None)
                            merged.pop(size, None)
                        elif x.strip().lower() in {d.lower() for d in spec.damage}:
                            pass   # a damage this variant can't take (format 7)
                        elif any(x.strip().lower() in choices(c) for c in spec.picks.values()):
                            pass   # one choice of a pick this variant never has (format 7)
                        elif x.strip().lower() not in names:
                            problems.append(f"variant '{vname}': without '{x}', which is not a size, part, detail, switch, damage or pick choice of the object")
                continue
            if isinstance(val, dict):   # a size written out: a changed ratio, or a size only this variant has
                base = sizes.get(key)
                fields = base.model_dump(by_alias=True, exclude_none=True) if base else {}
                if "anchor" in val:
                    fields.pop("ratio", None); fields.pop("of", None)
                if "ratio" in val:
                    fields.pop("anchor", None); fields.pop("range", None)
                try:
                    vs = Size.model_validate({**fields, **val})
                except ValidationError:
                    problems.append(f"variant '{vname}': size '{key}' isn't written as a size")
                    continue
                if base is None and vs.anchor is None:
                    problems.append(f"variant '{vname}': '{key}' is a size only this variant has, so it needs an anchor")
                    continue
                if vs.ratio is not None and vs.of not in sizes:
                    problems.append(f"variant '{vname}': size '{key}' is a share of '{vs.of}', which is not a size")
                    continue
                vsizes[key] = vs
                merged.pop(key, None)
                if vs.anchor is not None and vs.ratio is None:
                    merged[key] = vs.anchor
                    if vs.range and all(isinstance(x, (int, float)) for x in vs.range) and not vs.range[0] <= vs.anchor <= vs.range[1]:
                        problems.append(f"variant '{vname}': {key} {vs.anchor:g} is outside {vs.range[0]:g} to {vs.range[1]:g}")
                continue
            if key in spec.picks and isinstance(val, str):   # a variant can fix one of its object's picks
                if val.strip().lower() not in spec.picks[key].lower():
                    problems.append(f"variant '{vname}': pick '{key}' should be one of: {spec.picks[key]}")
                continue
            if key not in sizes:
                problems.append(f"variant '{vname}': '{key}' is not a size, pick, part list, state list, layout, recipe, era or material "
                                "(a size only this variant has is written {anchor: mm})")
                continue
            if not isinstance(val, (int, float)):
                problems.append(f"variant '{vname}': '{key}' should be a number ({'degrees' if sizes[key].unit == 'degrees' else 'mm'})")
                continue
            if anchors.get(key) == val:
                problems.append(f"variant '{vname}': {key} {val:g} is the object's own anchor; leave it out")
            merged[key] = val
        for key in v:
            if key in vsizes:   # a size the variant wrote out was checked against its own range above
                continue
            s = sizes.get(key)
            if s and s.range and key in merged and s.ratio is not None:   # a share's range is in shares of its parent
                parent = merged.get(s.of)
                if parent is None:
                    continue
                lo, hi = (x * parent for x in s.range)
                if not lo <= merged[key] <= hi:
                    problems.append(f"variant '{vname}': {key} {merged[key]:g} is outside {lo:g} to {hi:g} ({s.range[0]:g} to {s.range[1]:g} of {s.of})")
            elif s and s.range and key in merged:
                lo, hi = (x if isinstance(x, (int, float)) else merged.get(x) for x in s.range)
                if lo is not None and hi is not None and not lo <= merged[key] <= hi:
                    problems.append(f"variant '{vname}': {key} {merged[key]:g} is outside {lo:g} to {hi:g}")
        era = v.get("era", spec.tags.era)
        span = era_years(era) if era else None
        if era and not span:
            problems.append(f"variant '{vname}': era '{era}' doesn't read as an era (see the template)")
        longest = outline_longest(vsizes, merged)
        if not longest:
            problems.append(f"variant '{vname}': no outline size to work out the size class from")
        cls = size_class(longest, classes)
        fixed = {k for k, val in v.items() if isinstance(val, (int, float))}
        for end, word in ((0, "low"), (1, "high")):
            far = range_end_longest(vsizes, merged, fixed, end)
            if far and size_class(far, classes) != cls:
                notes.append(f"~ {vname}: at the ranges' {word} ends it is {size_class(far, classes)} ({far:.0f} mm), not {cls}; "
                             "ranges should keep it in one size class (see the template)")
        when = "" if not span else f", {span[0]} to {span[1] or 'now'}"
        notes.append(f"{vname}: {size_class(longest, classes)} ({longest:.0f} mm){when}")

    return problems, notes


def spec_paths():
    """Every spec file: skips the template, the specs README, the manager page and reference files."""
    return sorted(p for p in SPECS.glob("*.md")
                  if p.name not in ("template.md", "README.md", "manager.md") and not p.name.endswith("-reference.md"))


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
