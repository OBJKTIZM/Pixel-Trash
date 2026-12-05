"""Convert Grok's prop spreadsheet into zone CSVs that tools/places.py reads.

    python3 library/tools/grok_import.py library/research/prop_library.xlsx

Reads the sheets "Objects" and "Occurrences" and writes one file per place and zone:
research/places/grok-<place>-<zone>.csv, in the columns of the brief's prompt B.

- variants are left empty: Grok's variants mix damage, placement and material
  ("empty", "in the ditch", "rusted", "plastic"), which aren't shape variants. The
  spreadsheet keeps them.
- aftermath is copied, but places.py lets our own research decide it for any object
  both rated, because Grok rates higher than we do.

Uses only the standard library, so it reads the .xlsx file as zipped XML.
"""

import csv
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent
OUT = LIB / "research" / "places"
M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
COLUMNS = ["place", "zone", "object", "scatter", "variants", "aftermath", "elsewhere", "why", "also_called"]


def col_index(ref):
    letters = re.match(r"[A-Z]+", ref).group(0)
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n - 1


def read_sheets(path):
    z = zipfile.ZipFile(path)
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(f"{M}si"):
            shared.append("".join(t.text or "" for t in si.iter(f"{M}t")))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    sheets = {}
    for sheet in ET.fromstring(z.read("xl/workbook.xml")).find(f"{M}sheets"):
        target = rels[sheet.get(f"{R}id")].lstrip("/")
        target = target if target.startswith("xl/") else "xl/" + target
        rows = []
        for row in ET.fromstring(z.read(target)).iter(f"{M}row"):
            cells = {}
            for c in row.findall(f"{M}c"):
                v, t = c.find(f"{M}v"), c.get("t")
                if t == "s" and v is not None:
                    val = shared[int(v.text)]
                elif t == "inlineStr":
                    val = "".join(x.text or "" for x in c.iter(f"{M}t"))
                else:
                    val = v.text if v is not None else ""
                cells[col_index(c.get("r"))] = val
            if cells:
                rows.append([cells.get(i, "") for i in range(max(cells) + 1)])
        head, body = rows[0], rows[1:]
        sheets[sheet.get("name")] = [dict(zip(head, r + [""] * (len(head) - len(r)))) for r in body]
    return sheets


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sheets = read_sheets(sys.argv[1])
    objects = {o["id"]: o for o in sheets["Objects"]}
    files = {}
    for occ in sheets["Occurrences"]:
        obj = objects[occ["object_id"]]
        key = (occ["place"].strip().lower(), occ["zone"].strip().lower())
        files.setdefault(key, []).append({
            "place": key[0], "zone": key[1], "object": obj["object"].strip(),
            "scatter": occ["scatter"].strip(), "variants": "", "aftermath": obj["aftermath"].strip(),
            "elsewhere": occ["elsewhere"].strip(), "why": occ["why"].strip(),
            "also_called": obj["also_called"].strip(),
        })
    for old in OUT.glob("grok-*.csv"):
        old.unlink()
    for (place, zone), rows in sorted(files.items()):
        path = OUT / f"grok-{slug(place)}-{slug(zone)}.csv"
        with path.open("w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=COLUMNS)
            w.writeheader()
            w.writerows(rows)
        print(f"{path.name}: {len(rows)} rows")


if __name__ == "__main__":
    main()
