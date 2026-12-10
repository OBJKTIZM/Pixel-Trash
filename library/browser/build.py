#!/usr/bin/env python3
"""Write the library browser's data from the docs: the catalog and the specs.

The catalog comes from docs/objects.md: its "## N. Group" headings and
"- **Category:** object, object" lines. catalog.md is only used to
check that both docs list the same categories. It is written twice:
- js/catalog-data.js, which the browser (index.html) loads
- the block between "DATA START" and "DATA END" in the spec editor (editor.html)

The tags come from docs/tags.md: each table row under a category heading
gives an object, its materials (the bold one is main, first) and its size
class. They go into js/catalog-data.js only, as "tags" by object name, for
the browser's filters; the editor doesn't use them.

The specs come from the facts blocks in docs/specs/*.md, with what
docs/shared-lists.md adds for each one. They are written to
one file each, specs/<object id>.json, read when its object opens, with a
small index, js/specs-index.js: which objects have a spec, their "also"
words for search, and a short hash of each file to load it fresh. A spec
that fails tools/check.py is left out, and its object shows the template. This part needs PyYAML and Pydantic, as the
check does; without them only the catalog is written.

Run from anywhere:  python3 library/browser/build.py
"""
import hashlib
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent / "docs"
TOOLS = HERE.parent / "tools"

# Looks are not in the specs or the shared lists yet, so every object gets these for now.
STAND_IN_LOOKS = ["New", "Used", "Weathered", "Ruined"]

GROUP = re.compile(r"^##\s+\d+\.\s+(.+?)\s*$")
CAT_LINE = re.compile(r"^-\s+\*\*(.+?):\*\*\s*(.+?)\s*$")
CATALOG_CAT = re.compile(r"^-\s+([^\[\n]+?)(?:\s*\[[^\]]*\])?(?:\s*\(new\))?\s*$")


TAG_ROW = re.compile(r"^\|(.+)\|\s*$")
SIZE_CLASSES = ["tiny", "small", "medium", "large", "huge"]


def shared_materials():
    """The material names in the shared lists' Materials table, lower case."""
    text = (DOCS / "shared-lists.md").read_text(encoding="utf-8")
    block = text.split("## Materials", 1)[1].split("\n## ", 1)[0]
    rows = [line for line in block.splitlines() if line.startswith("|")][2:]   # past the heading and its rule
    return {row.strip("|").split("|")[0].strip().lower() for row in rows}


def read_tags(names):
    """docs/tags.md as {object name: {"material": [main, ...], "size": class}}, warning on what doesn't fit."""
    path = DOCS / "tags.md"
    if not path.exists():
        return {}
    known = {name.lower(): name for name in names}   # tags.md capitalizes names its own way ("T-shirt", "Tv stand")
    materials, tags, unlisted = shared_materials(), {}, {}
    for line in path.read_text(encoding="utf-8").splitlines():
        m = TAG_ROW.match(line)
        if not m:
            continue
        cells = [cell.strip() for cell in m.group(1).split("|")]
        if len(cells) < 3 or cells[2].lower() not in SIZE_CLASSES:
            continue   # a heading row, its rule, or another table
        name, size = known.get(cells[0].lower()), cells[2].lower()
        found = [part.strip().strip("*").strip().lower() for part in cells[1].split(",") if part.strip()]
        main = re.search(r"\*\*(.+?)\*\*", cells[1])
        if main:   # the main one first, however it was written
            first = main.group(1).strip().lower()
            found = [first] + [each for each in found if each != first]
        if not name:   # kept under the name as objects.md writes it, which the browser looks it up by
            print(f"warning: tags.md tags '{cells[0]}', which isn't an object in objects.md")
            continue
        for each in found:
            if each not in materials:
                unlisted[each] = unlisted.get(each, 0) + 1
        tags[name] = {"material": found, "size": size}
    # Materials not in the shared lists yet (proposed in tags.md): kept, and named once each
    for each, count in sorted(unlisted.items()):
        print(f"note: tags.md uses '{each}' ({count} objects), which isn't in the shared lists' Materials yet")
    return tags


def parse_objects():
    groups = []
    for line in (DOCS / "objects.md").read_text(encoding="utf-8").splitlines():
        m = GROUP.match(line)
        if m:
            groups.append({"name": m.group(1), "cats": []})
            continue
        m = CAT_LINE.match(line)
        if m and groups:
            objs = [o.strip() for o in m.group(2).split(",") if o.strip()]
            groups[-1]["cats"].append({"name": m.group(1), "objects": objs})
    return groups


def catalog_categories():
    cats, in_groups = [], False
    for line in (DOCS / "catalog.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            in_groups = line.strip() == "## Groups"
            continue
        if in_groups:
            m = CATALOG_CAT.match(line)
            if m:
                # "Disposable tableware: plates, forks" -> "Disposable tableware"
                cats.append(m.group(1).split(":")[0].strip())
    return cats


# ---------- specs ----------

def slug(text):
    """The browser's id for an object: 'Drink can' -> 'drink_can'."""
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


def capital(text):
    return text[:1].upper() + text[1:]


def small(text):
    return text[:1].lower() + text[1:]


def number(value):
    return f"{value:g}"


def table(block):
    """A Markdown table as a list of rows, each a dict by column heading."""
    rows = [[cell.strip() for cell in line.split("|")[1:-1]]
            for line in block.splitlines() if line.startswith("|")]
    return [dict(zip(rows[0], row)) for row in rows[2:]] if len(rows) > 2 else []


def for_browser(spec, text, check, shared):
    """One checked spec, as the browser shows it."""
    materials, classes, every_class, class_limits = shared
    sizes = spec.shape.sizes
    anchors = {name: size.anchor for name, size in sizes.items() if size.anchor is not None}

    def end(value):   # an end of a range is a number, or the name of another size
        return value if isinstance(value, (int, float)) else anchors[value]

    # Sizes: name, standard, range. A range the browser can read ("50 to 70") becomes a slider.
    size_rows = []
    for name, size in sizes.items():
        if size.ratio is not None:
            whole = anchors.get(size.of)
            standard = number(round(size.ratio * whole)) if whole is not None else ""
            size_rows.append([capital(name), standard, f"{number(size.ratio)} of {size.of}"])
        else:
            span = f"{number(end(size.range[0]))} to {number(end(size.range[1]))}" if size.range else ""
            label = capital(name) + (", degrees" if size.unit == "degrees" else "")   # an angle (format 6)
            size_rows.append([label, number(size.anchor), span])

    # Variants: each is the object's sizes with its own changes on top. It shows its longest side.
    variant_rows = []
    for name, changes in (spec.variants or {"standard": {}}).items():
        merged = {**anchors, **{key: value for key, value in changes.items() if key in sizes and isinstance(value, (int, float))}}
        for dropped in changes.get("without", []):   # a variant can drop a size (format 6)
            merged.pop(dropped, None)
        longest = round(check.outline_longest(sizes, merged))   # the outline only, as the check works it out
        era = changes.get("era", spec.tags.era) or ""
        variant_rows.append([capital(name), f"{number(longest)} mm" if longest else "", capital(era)])

    # What the shared lists add: the size class with its budget, and how each material gives way.
    longest = round(check.outline_longest(sizes, anchors))
    size_class = check.size_class(longest, class_limits)
    budget = classes.get(size_class, {})
    triangles = re.match(r"([\d,]+) to ([\d,]+)$", budget.get("Triangles", ""))
    triangle_range = None
    if triangles:
        fewest, most = (int(n.replace(",", "")) for n in triangles.groups())
        triangle_range = [fewest, round((fewest + most) / 2), most]   # no standard yet: start in the middle
    texture = budget.get("Texture", "")

    lines = [f"Size class: {size_class}, longest side {number(longest)} mm"]
    lines += [f"{heading}: {small(budget[heading])}" for heading in
              ("Triangles", "Texture", "Sides on round parts", "Judged at") if budget.get(heading)]
    lines += every_class
    own = spec.tags.material if isinstance(spec.tags.material, list) else [spec.tags.material]
    used_by = {material.lower(): [] for material in own}
    for name, changes in spec.variants.items():
        if "material" in changes:
            used_by.setdefault(changes["material"].lower(), [])
            if changes["material"].lower() not in [m.lower() for m in own]:
                used_by[changes["material"].lower()].append(name)
    for material, variants in used_by.items():
        row = materials.get(material)
        if row:
            who = f" ({', '.join(variants)})" if variants else ""
            lines.append(f"{capital(material)}{who}: breaks by {small(row['Breaks by'])}; ages by {small(row['Ages by'])}")
    if spec.exceptions:
        lines.append("The spec's own exceptions override these defaults.")

    return {
        "also": spec.also_called,
        "variants": variant_rows,
        "damage": ["Whole"] + [capital(shape) for shape in spec.damage],
        "looks": STAND_IN_LOOKS,
        "sizes": size_rows,
        "triangleRange": triangle_range,
        "texture": f"{texture} × {texture}" if texture.isdigit() else None,
        "shared": lines,
        "source": text,
    }


def read_specs(groups):
    """{object id: spec for the browser}, or None when the check's tools are missing."""
    sys.path.insert(0, str(TOOLS))
    try:
        import check
    except ImportError as error:
        print(f"warning: specs not read ({error}). Run: python3 -m pip install pyyaml pydantic")
        return None

    lists, catalog = check.shared_lists(), check.catalog()
    shared_text = check.SHARED.read_text(encoding="utf-8")
    class_block = check.section(shared_text, "Size classes")
    shared = (
        {row["Material"].lower(): row for row in table(check.section(shared_text, "Materials"))},
        {row["Class"].lower(): row for row in table(class_block)},
        [line[2:].strip() for line in class_block.splitlines() if line.startswith("- ")],
        lists[3],
    )
    known = {slug(o) for g in groups for c in g["cats"] for o in c["objects"]}

    specs = {}
    paths = check.spec_paths()
    for path in paths:
        problems, _ = check.check(path, lists, catalog)
        if problems:
            print(f"warning: {path.name} left out, {len(problems)} problem(s). Run: python3 library/tools/check.py")
            continue
        facts = check.read_block(path)
        spec = check.Spec.model_validate(facts)
        if slug(spec.name) not in known:
            print(f"warning: {path.name} left out, '{spec.name}' is not an object in objects.md")
            continue
        specs[slug(spec.name)] = for_browser(spec, path.read_text(encoding="utf-8"), check, shared)
        specs[slug(spec.name)]["facts"] = facts   # the facts block as written, keys as in a probe's spec.json
    return specs


def main():
    groups = parse_objects()
    if not groups:
        sys.exit("No groups found in objects.md")

    in_objects = [c["name"] for g in groups for c in g["cats"]]
    in_catalog = catalog_categories()
    for name in sorted(set(in_catalog) - set(in_objects)):
        print(f"warning: '{name}' is in catalog.md but not objects.md")
    for name in sorted(set(in_objects) - set(in_catalog)):
        print(f"warning: '{name}' is in objects.md but not catalog.md")

    names = [o for g in groups for c in g["cats"] for o in c["objects"]]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        print("warning: listed more than once: " + ", ".join(dupes))

    data = json.dumps({"groups": groups}, ensure_ascii=False, separators=(",", ":"))
    note = "// Generated by build.py from docs/objects.md and docs/tags.md. Don't edit by hand.\n"

    # The browser loads the catalog as a module, with the tags for its filters.
    tags = read_tags(names)
    browser_data = json.dumps({"groups": groups, "tags": tags}, ensure_ascii=False, separators=(",", ":"))
    (HERE / "js" / "catalog-data.js").write_text(note + "export default " + browser_data + ";\n", encoding="utf-8")

    # The spec editor keeps its own copy inside the page.
    page = HERE / "editor.html"
    html = page.read_text(encoding="utf-8")
    start, end = "// DATA START", "// DATA END"
    a, z = html.index(start), html.index(end)
    a = html.index("\n", a) + 1
    inline = data.replace("</", "<\\/")   # so the data can't end the page's script early
    page.write_text(html[:a] + "window.LIBRARY = " + inline + ";\n" + html[z:], encoding="utf-8")

    print(f"{len(groups)} groups, {len(in_objects)} categories, {len(names)} objects -> js/catalog-data.js, {page.name}")
    print(f"{len(tags)} objects tagged (docs/tags.md) -> js/catalog-data.js")

    specs = read_specs(groups)
    if specs is not None:
        note = "// Generated by build.py from docs/specs/*.md and docs/shared-lists.md. Don't edit by hand.\n"
        # One line per part of a spec, so a change in a spec file shows up as a small change in its file.
        compact = lambda value: json.dumps(value, ensure_ascii=False, separators=(", ", ": "), default=str)

        # One file per spec, read when its object opens, and the small index the browser loads at the start.
        folder = HERE / "specs"
        folder.mkdir(exist_ok=True)
        index = {}
        for object_id, spec in specs.items():
            text = "{\n" + ",\n".join(f"  {compact(key)}: {compact(value)}" for key, value in spec.items()) + "\n}\n"
            path = folder / f"{object_id}.json"
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                path.write_text(text, encoding="utf-8")
            index[object_id] = {"also": spec["also"], "v": hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]}
        for path in folder.glob("*.json"):   # a spec left out or renamed loses its old file
            if path.stem not in specs:
                path.unlink()
        lines = ",\n".join(f"  {compact(object_id)}: {compact(entry)}" for object_id, entry in index.items())
        (HERE / "js" / "specs-index.js").write_text(note + "export const specIndex = {\n" + lines + "\n};\n", encoding="utf-8")
        print(f"{len(specs)} spec(s) -> specs/<object id>.json, js/specs-index.js")


if __name__ == "__main__":
    main()
