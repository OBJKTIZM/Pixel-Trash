#!/usr/bin/env python3
"""Write the catalog into the library browser page (index.html) from docs/objects.md.

objects.md is the source: its "## N. Group" headings and
"- **Category:** object, object" lines. catalog.md is only used to
check that both docs list the same categories.

Run from anywhere:  python3 library/browser/build.py
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent / "docs"

GROUP = re.compile(r"^##\s+\d+\.\s+(.+?)\s*$")
CAT_LINE = re.compile(r"^-\s+\*\*(.+?):\*\*\s*(.+?)\s*$")
CATALOG_CAT = re.compile(r"^-\s+([^\[\n]+?)(?:\s*\[[^\]]*\])?(?:\s*\(new\))?\s*$")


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

    page = HERE / "index.html"
    html = page.read_text(encoding="utf-8")
    start, end = "// DATA START", "// DATA END"
    a, z = html.index(start), html.index(end)
    a = html.index("\n", a) + 1
    data = json.dumps({"groups": groups}, ensure_ascii=False, separators=(",", ":"))
    data = data.replace("</", "<\\/")
    page.write_text(html[:a] + "window.LIBRARY = " + data + ";\n" + html[z:], encoding="utf-8")
    print(f"{len(groups)} groups, {len(in_objects)} categories, {len(names)} objects -> {page.name}")


if __name__ == "__main__":
    main()
