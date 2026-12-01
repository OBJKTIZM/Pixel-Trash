#!/usr/bin/env python3
"""Validate every family spec and compile the dataset into data/dataset.json.

Usage:  python3 scripts/build_dataset.py          # validate + write data/dataset.json
        python3 scripts/build_dataset.py --check  # validate only, exit 1 on errors

Needs PyYAML (pip install pyyaml). Run from the repo root.
"""
import json
import pathlib
import sys

import yaml

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCHEMA = json.loads((ROOT / "schema/family.schema.json").read_text())
TAXONOMY = json.loads((ROOT / "data/taxonomy.json").read_text())
CORE = SCHEMA["x-core-fields"]
FIELDS = set(SCHEMA["properties"])
MODEL_FIELDS = set(SCHEMA["properties"]["models"]["items"]["properties"])
SIZE = SCHEMA["properties"]["size_class"]["enum"]
STATUS = SCHEMA["properties"]["models"]["items"]["properties"]["status"]["enum"]


def filled(v):
    return str(v if v is not None else "").strip() != ""


def main():
    check_only = "--check" in sys.argv
    errors = []
    index = {}
    for g in TAXONOMY["groups"]:
        for c in g["categories"]:
            index[(g["name"], c["name"])] = (g["id"], c["id"])

    out = {"version": TAXONOMY["version"], "groups": []}
    by_cat = {}
    for path in sorted((ROOT / "families").rglob("*.yaml")):
        rel = path.relative_to(ROOT)
        try:
            spec = yaml.safe_load(path.read_text()) or {}
        except yaml.YAMLError as e:
            errors.append(f"{rel}: YAML error: {e}")
            continue
        for k in ("family", "name", "group", "category", "models"):
            if k not in spec:
                errors.append(f"{rel}: missing '{k}'")
        extra = set(spec) - FIELDS
        if extra:
            errors.append(f"{rel}: unknown fields {sorted(extra)}")
        key = (spec.get("group"), spec.get("category"))
        if key not in index:
            errors.append(f"{rel}: group/category {key} not in data/taxonomy.json")
            continue
        gid, cid = index[key]
        if rel.parts[1:3] != (gid, cid):
            errors.append(f"{rel}: should live in families/{gid}/{cid}/")
        if spec.get("family") != path.stem:
            errors.append(f"{rel}: 'family' must equal the file name '{path.stem}'")
        if spec.get("size_class", "") not in SIZE:
            errors.append(f"{rel}: size_class must be one of {SIZE[1:]}")
        for i, m in enumerate(spec.get("models") or []):
            if not isinstance(m, dict) or "name" not in m:
                errors.append(f"{rel}: models[{i}] needs a name")
                continue
            if set(m) - MODEL_FIELDS:
                errors.append(f"{rel}: models[{i}] unknown fields {sorted(set(m) - MODEL_FIELDS)}")
            if m.get("status", "") not in STATUS:
                errors.append(f"{rel}: models[{i}] status must be one of {STATUS[1:]}")
        done = sum(filled(spec.get(k)) for k in CORE)
        fam = {
            "name": spec.get("name", path.stem),
            "spec": {k: "" if spec.get(k) is None else str(spec.get(k)) for k in FIELDS
                     if k not in ("family", "name", "group", "category", "models") and filled(spec.get(k))},
            "models": [{"name": m["name"], "spec": {k: str(v) for k, v in m.items() if k != "name" and filled(v)}}
                       for m in (spec.get("models") or []) if isinstance(m, dict) and "name" in m],
            "core_filled": done,
        }
        by_cat.setdefault((gid, cid), []).append(fam)

    for g in TAXONOMY["groups"]:
        out["groups"].append({
            "name": g["name"],
            "cats": [{"name": c["name"], "ex": ", ".join(c["examples"]),
                      "fams": by_cat.get((g["id"], c["id"]), [])} for c in g["categories"]],
        })

    fams = [f for v in by_cat.values() for f in v]
    print(f"{len(fams)} families, {sum(f['core_filled'] == len(CORE) for f in fams)} fully specced, "
          f"{sum(len(f['models']) for f in fams)} base models")
    if errors:
        print(f"\n{len(errors)} problem(s):")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    if not check_only:
        (ROOT / "data/dataset.json").write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
        print("wrote data/dataset.json")


if __name__ == "__main__":
    main()
