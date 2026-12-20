# -*- coding: utf-8 -*-
"""Anonymous Onshape read-only client for public FTC CAD documents.

Only touches endpoints that work with ANONYMOUS_ACCESS:
  - GET /api/v6/documents/{did}
  - GET /api/v6/documents/d/{did}/w/{wid}/elements
  - GET /api/v6/assemblies/d/{did}/w/{wid}/e/{eid}/bom
  - GET /api/v6/partstudios/d/{did}/w/{wid}/e/{eid}/features
  - GET /api/v6/{assemblies|partstudios}/d/{did}/w/{wid}/e/{eid}/shadedviews
Not available anonymously: blob download, assembly definition, massproperties, parts, gltf/step export.
"""
import argparse
import base64
import csv
import json
import os
import sys
import time
import urllib.request
import urllib.error

BASE = "https://cad.onshape.com/api/v6"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # research/mechanical
DATA = os.path.join(ROOT, "data", "onshape")

DOCS = {
    "16095": {
        "did": "40637a2b9fc2c8edd36e3ea8",
        "wid": "b5d09ae35a489304447fe2a9",
        "asm": "4484509e8693031c2f17779a",   # overturn (whole robot)
        "ps": "3fb68a6bdffc8e08f565f8a2",    # overturn parts (import)
        "label": "FTC16095 FatDragon - overturn.step",
    },
    "12527": {
        "did": "22be76a700fda42adfaa2341",
        "wid": "cdcc4e13183d93d7ff58a572",
        "asm": "6e8aa394e3e928b991eb558a",   # 下沉云台精雕细琢
        "ps": "74cbaa12f1320fd33e333e73",    # 下沉云台精雕细琢-3 parts
        "label": "FTC12527 Prototype - 12527-killerking",
    },
    "testrobot": {
        "did": "25a607b07d467f93e9da37d9",
        "wid": "2edf5072a9d6ba55c66d3e98",
        "asm": "b8e0464a902e2ad569e5fc9c",   # 车体
        "ps": "e3dc932a29c50c7ce6849ea6",    # 车体
        "label": "12527/16095 open-source BIOBUZZ test robot - KILLER QUEEN",
    },
}

VIEW_NAMES = ["default", "front", "back", "left", "right", "top", "bottom", "isometric"]


def _get(url, binary=False, timeout=120, retries=3, sleep=0.4):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (research; FTC design study)",
        "Accept": "application/json",
    })
    last = None
    for i in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
                if binary:
                    return raw
                return json.loads(raw.decode("utf-8-sig"))
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(2 * (i + 1))
                continue
            raise
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (i + 1))
    raise last


def doc_url(doc, suffix):
    return f"{BASE}/documents/d/{doc['did']}/w/{doc['wid']}{suffix}"


def api_url(route):
    return f"{BASE}{route}"


def get_meta(name):
    doc = DOCS[name]
    return _get(f"{BASE}/documents/{doc['did']}")


def get_elements(name):
    doc = DOCS[name]
    return _get(doc_url(doc, "/elements"))


def get_bom(name, eid=None):
    doc = DOCS[name]
    eid = eid or doc["asm"]
    return _get(api_url(f"/assemblies/d/{doc['did']}/w/{doc['wid']}/e/{eid}/bom"))


def get_features(name, eid=None):
    doc = DOCS[name]
    eid = eid or doc["ps"]
    return _get(api_url(f"/partstudios/d/{doc['did']}/w/{doc['wid']}/e/{eid}/features"))


def get_shaded(name, eid=None, kind="assemblies", view="default", w=1400, h=1000):
    doc = DOCS[name]
    eid = eid or (doc["asm"] if kind == "assemblies" else doc["ps"])
    q = f"?outputWidth={w}&outputHeight={h}"
    if view != "default":
        q += f"&viewMatrix={view}"
    js = _get(api_url(f"/{kind}/d/{doc['did']}/w/{doc['wid']}/e/{eid}/shadedviews{q}"))
    imgs = js.get("images") or []
    if not imgs:
        raise RuntimeError("no image in shadedviews response")
    return base64.b64decode(imgs[0])


def bom_to_rows(bom):
    """Flatten BOM rows into dicts keyed by the human-readable header names."""
    headers = {h["id"]: h for h in bom.get("headers", [])}
    rows = []
    for r in bom.get("rows", []):
        item = {
            "_indent": r.get("indentLevel", 0),
            "_occ": (r.get("relatedOccurrences") or [""])[0],
            "_elementId": r.get("itemSource", {}).get("elementId", ""),
            "_partId": r.get("itemSource", {}).get("partId", ""),
            "_config": r.get("itemSource", {}).get("configuration", ""),
            "_isStd": r.get("itemSource", {}).get("isStandardContent", False),
        }
        for hid, val in (r.get("headerIdToValue") or {}).items():
            h = headers.get(hid)
            if not h:
                continue
            item[h.get("propertyName") or h.get("name") or hid] = val
        rows.append(item)
    return rows


def save_json(name, kind, obj, suffix=""):
    d = os.path.join(DATA, name)
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f"{kind}{suffix}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    return path


def cmd_dump(args):
    name = args.doc
    os.makedirs(os.path.join(DATA, name), exist_ok=True)
    meta = get_meta(name)
    els = get_elements(name)
    save_json(name, "elements", els)
    save_json(name, "meta", meta)
    print(f"[{name}] {meta.get('name')} | elements={len(els)}")

    # BOM of the default assembly
    try:
        bom = get_bom(name)
        save_json(name, "bom", bom)
        rows = bom_to_rows(bom)
        with open(os.path.join(DATA, name, "bom.csv"), "w", encoding="utf-8-sig", newline="") as f:
            cols = ["_indent", "_elementId", "item", "quantity", "partNumber", "description",
                    "name", "material", "vendor", "mass", "_config", "_occ"]
            w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
            w.writeheader()
            for r in rows:
                w.writerow({k: r.get(k) for k in cols})
        print(f"[{name}] bom rows={len(rows)}")
    except Exception as e:  # noqa: BLE001
        print(f"[{name}] BOM failed: {e}")

    # features of the default part studio
    try:
        feats = get_features(name)
        save_json(name, "features", feats)
        print(f"[{name}] features={len(feats.get('features', []))}")
    except Exception as e:  # noqa: BLE001
        print(f"[{name}] features failed: {e}")

    # renders
    for kind, eid in (("assemblies", DOCS[name]["asm"]), ("partstudios", DOCS[name]["ps"])):
        for view in VIEW_NAMES:
            try:
                png = get_shaded(name, eid=eid, kind=kind, view=view)
                fn = os.path.join(DATA, name, f"render_{kind[:3]}_{view}.png")
                with open(fn, "wb") as f:
                    f.write(png)
                print(f"[{name}] render {kind}/{view} {len(png)}B")
            except Exception as e:  # noqa: BLE001
                print(f"[{name}] render {kind}/{view} failed: {e}")


def cmd_feature_dump(args):
    """Dump features for every part studio element of a doc."""
    name = args.doc
    els = get_elements(name)
    pss = [e for e in els if e.get("elementType") == "PARTSTUDIO"]
    os.makedirs(os.path.join(DATA, name, "features_all"), exist_ok=True)
    for e in pss:
        eid = e["id"]
        fn = os.path.join(DATA, name, "features_all", f"{eid}.json")
        if os.path.exists(fn) and not args.force:
            continue
        try:
            f = get_features(name, eid=eid)
            with open(fn, "w", encoding="utf-8") as fh:
                json.dump({"name": e.get("name"), "features": f.get("features", [])}, fh,
                          ensure_ascii=False)
            print(f"OK {e.get('name')} features={len(f.get('features', []))}")
        except Exception as ex:  # noqa: BLE001
            print(f"ERR {e.get('name')}: {ex}")
        time.sleep(0.25)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("dump")
    p.add_argument("doc", choices=list(DOCS))
    p.set_defaults(func=cmd_dump)

    p = sub.add_parser("feature-dump")
    p.add_argument("doc", choices=list(DOCS))
    p.add_argument("--force", action="store_true")
    p.set_defaults(func=cmd_feature_dump)

    p = sub.add_parser("elements")
    p.add_argument("doc", choices=list(DOCS))
    p.set_defaults(func=lambda a: print(json.dumps(get_elements(a.doc), ensure_ascii=False, indent=1)))

    p = sub.add_parser("render")
    p.add_argument("doc", choices=list(DOCS))
    p.add_argument("eid")
    p.add_argument("--kind", default="assemblies", choices=["assemblies", "partstudios"])
    p.add_argument("--view", default="default")
    p.add_argument("--out", required=True)
    p.set_defaults(func=lambda a: _render_cmd(a))

    args = ap.parse_args()
    args.func(args)


def _render_cmd(a):
    png = get_shaded(a.doc, eid=a.eid, kind=a.kind, view=a.view)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "wb") as f:
        f.write(png)
    print(f"wrote {a.out} {len(png)}B")


if __name__ == "__main__":
    main()
