# -*- coding: utf-8 -*-
"""Dump the complete anonymous-accessible Onshape dataset for the three FTC CAD docs.

For every element:
  ASSEMBLY    -> BOM json (+csv) and default shaded view
  PARTSTUDIO  -> features json and default shaded view
Writes a manifest.csv at the doc root. Safe to re-run (skips existing files unless --force).
"""
import argparse
import csv
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import onshape_client as oc  # noqa: E402

MAX_RENDER = 1000


def safe_name(s):
    keep = "-_.() 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    out = "".join(c if c in keep or ord(c) > 127 else "_" for c in s).strip()
    return out[:60] or "unnamed"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("docs", nargs="*", default=list(oc.DOCS))
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--max", type=int, default=0, help="limit elements per doc for testing")
    args = ap.parse_args()

    for name in (args.docs or list(oc.DOCS)):
        doc = oc.DOCS[name]
        base = os.path.join(oc.DATA, name)
        os.makedirs(os.path.join(base, "bom_all"), exist_ok=True)
        os.makedirs(os.path.join(base, "features_all"), exist_ok=True)
        os.makedirs(os.path.join(base, "renders"), exist_ok=True)
        els = oc.get_elements(name)
        rows = []
        n = 0
        for e in els:
            et, eid, nm = e.get("elementType"), e.get("id"), e.get("name") or ""
            if et not in ("ASSEMBLY", "PARTSTUDIO"):
                continue
            n += 1
            if args.max and n > args.max:
                break
            rec = {"doc": name, "type": et, "eid": eid, "name": nm}
            try:
                if et == "ASSEMBLY":
                    f = os.path.join(base, "bom_all", eid + ".json")
                    if args.force or not os.path.exists(f):
                        bom = oc.get_bom(name, eid=eid)
                        oc.save_json(name, "bom_all/" + eid, bom)
                        rows_ = oc.bom_to_rows(bom)
                        with open(os.path.join(base, "bom_all", eid + ".csv"), "w",
                                  encoding="utf-8-sig", newline="") as fh:
                            cols = ["_indent", "_elementId", "item", "quantity", "partNumber",
                                    "description", "name", "material", "vendor", "mass"]
                            w = csv.DictWriter(fh, fieldnames=cols, extrasaction="ignore")
                            w.writeheader()
                            for r in rows_:
                                w.writerow({k: r.get(k) for k in cols})
                    rec["rows"] = len(oc.bom_to_rows(oc._get(
                        oc.api_url(f"/assemblies/d/{doc['did']}/w/{doc['wid']}/e/{eid}/bom")))
                        ) if False else ""
                else:
                    f = os.path.join(base, "features_all", eid + ".json")
                    if args.force or not os.path.exists(f):
                        feats = oc.get_features(name, eid=eid)
                        with open(f, "w", encoding="utf-8") as fh:
                            import json
                            json.dump({"name": nm, "features": feats.get("features", [])},
                                      fh, ensure_ascii=False)
                    rec["features"] = ""
                # render
                png = os.path.join(base, "renders", f"{et[:3]}_{safe_name(nm)}_{eid}.png")
                rec["render"] = os.path.relpath(png, base).replace("\\", "/")
                if args.force or not os.path.exists(png):
                    kind = "assemblies" if et == "ASSEMBLY" else "partstudios"
                    data = oc.get_shaded(name, eid=eid, kind=kind, view="default",
                                         w=MAX_RENDER, h=int(MAX_RENDER * 0.75))
                    with open(png, "wb") as fh:
                        fh.write(data)
                rows.append(rec)
                print(f"OK {name} {et:10} {nm[:40]:40} {eid}")
            except Exception as ex:  # noqa: BLE001
                rec["error"] = str(ex)
                rows.append(rec)
                print(f"ERR {name} {et} {nm[:40]} {eid}: {ex}")
            time.sleep(0.18)
        with open(os.path.join(base, "manifest.csv"), "w", encoding="utf-8-sig", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=["doc", "type", "eid", "name", "rows", "features",
                                               "render", "error"], extrasaction="ignore")
            w.writeheader()
            for r in rows:
                w.writerow(r)
        print(f"=== {name} done: {len(rows)} elements")


if __name__ == "__main__":
    main()
