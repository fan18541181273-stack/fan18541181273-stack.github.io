# -*- coding: utf-8 -*-
"""Build a manifest.csv for each Onshape doc from whatever artifacts exist on disk.

Fixes the W8 P1-13 finding: the evidence baseline promised manifests that were never
written and some subassembly data lives under assets/ instead of data/onshape/.
"""
import csv
import glob
import os
import json

BASE = os.path.join("research", "mechanical", "data", "onshape")
ASSETS = os.path.join("research", "mechanical", "assets")


def find_existing(patterns):
    hits = []
    for p in patterns:
        hits.extend(glob.glob(p))
    return hits


def build(doc):
    d = os.path.join(BASE, doc)
    els = json.load(open(os.path.join(d, "elements.json"), encoding="utf-8-sig"))
    rows = []
    for e in els:
        et, eid, nm = e.get("elementType"), e.get("id"), e.get("name") or ""
        if et not in ("ASSEMBLY", "PARTSTUDIO", "BLOB"):
            continue
        # artifact discovery
        arts = []
        for cand in [
            os.path.join(d, "bom_all", eid + ".json"),
            os.path.join(ASSETS, doc, "tmp", "bom_all", eid + ".json"),
            os.path.join(ASSETS, doc, "_work", "bom", eid + ".json"),
            os.path.join(d, "features_all", eid + ".json"),
            os.path.join(ASSETS, "testrobot", "tmp", "features_all", eid + ".json"),
        ]:
            if os.path.exists(cand):
                arts.append(os.path.relpath(cand, "research/mechanical").replace("\\", "/"))
        # renders by name fragment
        for pattern in [
            os.path.join(d, "renders", "*%s*" % eid + ".png"),
            os.path.join(d, "renders", "*" + nm[:20] + "*.png") if nm else "",
            os.path.join(ASSETS, doc, "renders", "*" + nm[:20] + "*.png") if nm else "",
            os.path.join(ASSETS, doc, "_work", "render", "*" + nm[:12] + "*.png") if nm else "",
        ]:
            if not pattern:
                continue
            for hit in glob.glob(pattern):
                arts.append(os.path.relpath(hit, "research/mechanical").replace("\\", "/"))
        rows.append({
            "doc": doc, "elementType": et, "elementId": eid, "name": nm,
            "artifacts": ";".join(sorted(set(arts))),
        })
    out = os.path.join(d, "manifest.csv")
    with open(out, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["doc", "elementType", "elementId", "name", "artifacts"])
        w.writeheader()
        w.writerows(rows)
    print(doc, "manifest rows", len(rows), "->", out)


for doc in ["16095", "12527", "testrobot"]:
    build(doc)
