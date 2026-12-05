"""Merge the place research, score every object, and add approved ones to objects.md.

Reads:
  research/places/*.csv   one file per zone, in the columns of the Grok brief (prompt B)
  research/places/gates.csv   decisions on objects that aren't listed yet:
      add   put it in objects.md, under the category named in "into"
      merge   it's a variant or another name of the object named in "into"
      hold   waiting on the owner; the note says why
      drop   fails a gate; the note says which
  docs/objects.md, docs/places.md

Writes research/places/candidates.md: every object found, its score and where it stands.
The score follows docs/scoring.md.

    python3 library/tools/places.py           report only
    python3 library/tools/places.py --apply   also add the "add" objects to objects.md
"""

import csv
import re
import sys
from collections import defaultdict
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent
DOCS = LIB / "docs"
RESEARCH = LIB / "research" / "places"
OBJECTS = DOCS / "objects.md"

COLUMNS = ["place", "zone", "object", "scatter", "variants", "aftermath", "elsewhere", "why", "also_called"]
SCATTER = {"one": 1, "few": 2, "dozens": 3}
DECISIONS = {"add", "merge", "hold", "drop"}
GROUP = re.compile(r"^##\s+\d+\.\s+(.+?)\s*$")
CAT_LINE = re.compile(r"^-\s+\*\*(.+?):\*\*\s*(.+?)\s*$")
PLACE = re.compile(r"^\d+\.\s+\*\*(.+?):\*\*")


def norm(name):
    return " ".join(name.strip().lower().split())


def read_objects():
    """Category name -> (group, [objects]); object -> (group, category)."""
    cats, where, group = {}, {}, None
    for line in OBJECTS.read_text(encoding="utf-8").splitlines():
        if m := GROUP.match(line):
            group = m.group(1)
        elif group and (m := CAT_LINE.match(line)):
            names = [n.strip() for n in m.group(2).split(",") if n.strip()]
            cats[m.group(1)] = (group, names)
            for n in names:
                where[norm(n)] = (group, m.group(1))
    return cats, where


def read_places():
    text = (DOCS / "places.md").read_text(encoding="utf-8").split("## The list", 1)[1]
    return {norm(m.group(1)) for line in text.splitlines() if (m := PLACE.match(line))}


def read_gates(warn):
    gates = {}
    path = RESEARCH / "gates.csv"
    if not path.exists():
        return gates
    for row in csv.DictReader(path.open(encoding="utf-8")):
        name, decision = norm(row["object"]), row["decision"].strip()
        if decision not in DECISIONS:
            warn(f"gates.csv: '{name}' has decision '{decision}'")
            continue
        gates[name] = (decision, row.get("into", "").strip(), row.get("note", "").strip())
    return gates


def band(n, low, high):
    return 1 if n <= low else 2 if n <= high else 3


def main():
    apply = "--apply" in sys.argv
    warnings = []
    warn = warnings.append
    cats, where = read_objects()
    places = read_places()
    gates = read_gates(warn)

    found = defaultdict(lambda: {"places": set(), "zones": set(), "variants": set(),
                                 "scatter": 0, "aftermath": 0, "grok_aftermath": 0, "also": set(), "seen_as": set(), "display": None})
    files = sorted(p for p in RESEARCH.glob("*.csv") if p.name != "gates.csv")
    for path in files:
        rows = list(csv.DictReader(path.open(encoding="utf-8")))
        if rows and list(rows[0].keys()) != COLUMNS:
            warn(f"{path.name}: columns are {list(rows[0].keys())}")
            continue
        for i, row in enumerate(rows, start=2):
            name = norm(row["object"])
            decision = gates.get(name)
            key = norm(decision[1]) if decision and decision[0] == "merge" else name
            item = found[key]
            item["seen_as"].add(name)
            if item["display"] is None:
                item["display"] = decision[1] if key != name else row["object"].strip()
            place = norm(row["place"])
            for p in [place] + [norm(e) for e in row["elsewhere"].split(";") if e.strip()]:
                if p not in places:
                    warn(f"{path.name} line {i}: '{name}' names unknown place '{p}'")
                item["places"].add(p)
            item["zones"].add(f"{place}: {norm(row['zone'])}")
            item["variants"].update(norm(v) for v in row["variants"].split(";") if v.strip())
            if name != key:
                item["variants"].add(name)
            s = SCATTER.get(norm(row["scatter"]))
            if s is None:
                warn(f"{path.name} line {i}: '{name}' has scatter '{row['scatter']}'")
            item["scatter"] = max(item["scatter"], s or 0)
            try:
                field = "grok_aftermath" if path.name.startswith("grok-") else "aftermath"
                item[field] = max(item[field], int(row["aftermath"]))
            except ValueError:
                warn(f"{path.name} line {i}: '{name}' has aftermath '{row['aftermath']}'")
            item["also"].update(norm(a) for a in row["also_called"].split(";") if a.strip())

    for name, (decision, into, _) in gates.items():
        if decision == "add" and into not in cats:
            warn(f"gates.csv: '{name}' goes into unknown category '{into}'")
        if decision == "merge" and norm(into) not in where and gates.get(norm(into), ("",))[0] != "add":
            warn(f"gates.csv: '{name}' merges into '{into}', which is not in objects.md")

    rows = []
    for name, item in found.items():
        # Grok rates aftermath higher than our own research, so ours decides when both rated it.
        item["grok_only"] = not item["aftermath"] and bool(item["grok_aftermath"])
        item["aftermath"] = item["aftermath"] or item["grok_aftermath"]
        reach = band(len(item["places"]), 1, 4)
        variants = band(len(item["variants"]), 1, 4)
        total = item["aftermath"] + reach + item["scatter"] + variants
        decision = gates.get(name, (None, "", ""))
        if name in where:
            status, place_in = "listed", " / ".join(where[name])
        elif decision[0] == "add":
            status, place_in = "add", f"{cats[decision[1]][0]} / {decision[1]}" if decision[1] in cats else decision[1]
        elif decision[0] in ("hold", "drop"):
            status, place_in = decision[0], decision[2]
        else:
            hint = [where[a][1] + ": " + a for a in item["also"] if a in where]
            status, place_in = "new", ("maybe listed as " + ", ".join(hint)) if hint else ""
        rows.append((total, len(item["places"]), item["scatter"], name, item, reach, variants, status, place_in))
    rows.sort(key=lambda r: (-r[0], -r[1], -r[2], r[3]))

    added = []
    if apply:
        to_add = defaultdict(list)
        for r in rows:
            if r[7] == "add":
                to_add[gates[r[3]][1]].append(r[4]["display"])
        lines = OBJECTS.read_text(encoding="utf-8").splitlines(keepends=True)
        for i, line in enumerate(lines):
            m = CAT_LINE.match(line.rstrip("\n"))
            if m and m.group(1) in to_add:
                new = sorted(to_add[m.group(1)], key=str.lower)
                lines[i] = line.rstrip("\n") + ", " + ", ".join(new) + "\n"
                added += new
        OBJECTS.write_text("".join(lines), encoding="utf-8")
        cats, where = read_objects()
        rows = [r[:7] + (("listed", " / ".join(where[r[3]])) if r[3] in where else r[7:]) for r in rows]

    counts = defaultdict(int)
    for r in rows:
        counts[r[7]] += 1
    out = [
        "# Place research: candidates",
        "",
        "Written by `library/tools/places.py`. Don't edit by hand: change the CSV files or `gates.csv` and run it again.",
        "Scores follow [scoring.md](../../docs/scoring.md): A aftermath, R reach, S scatter, V variants, each 1 to 3.",
        "A star on A means only Grok rated it (files starting `grok-`); Grok rates higher than our own research, so ours decides when both did.",
        "",
        f"Zone files: {', '.join(p.name for p in files)}",
        "",
        f"{len(rows)} objects found: " + ", ".join(f"{counts[k]} {k}" for k in ("listed", "add", "new", "hold", "drop") if counts[k]) + ".",
        "",
        "| Score | A | R | S | V | Object | Status | Where | Places | Variants seen |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for total, nplaces, _, name, item, reach, variants, status, place_in in rows:
        seen = "; ".join(sorted(item["variants"]))
        out.append(f"| {total} | {item['aftermath']}{'*' if item['grok_only'] else ''} | {reach} | {item['scatter']} | {variants} | {item['display']} | {status} | {place_in} | {nplaces} | {seen} |")
    (RESEARCH / "candidates.md").write_text("\n".join(out) + "\n", encoding="utf-8")

    for w in warnings:
        print("warning:", w)
    print(f"{len(rows)} objects from {len(files)} zone files: " + ", ".join(f"{counts[k]} {k}" for k in sorted(counts)))
    if added:
        print(f"added {len(added)} to objects.md: {', '.join(added)}")
    new = [r[3] for r in rows if r[7] == "new"]
    if new:
        print("no decision yet:", ", ".join(new))


if __name__ == "__main__":
    main()
