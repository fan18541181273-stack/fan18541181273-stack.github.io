# -*- coding: utf-8 -*-
"""Fetch a Chief Delphi (Discourse) thread as markdown + images for offline study."""
import argparse
import html
import json
import os
import re
import time
import urllib.request

UA = "Mozilla/5.0 (research; FTC design study)"


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def get_bytes(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


TAG_RE = re.compile(r"<[^>]+>")


def cooked_to_md(cooked):
    # keep links, images, block structure before stripping tags
    s = cooked
    # lightbox anchors wrap the real image: keep the <img>, drop the anchor
    s = re.sub(r'<a [^>]*class="lightbox"[^>]*>\s*<img [^>]*src="([^"]+)"[^>]*>.*?</a>',
               lambda m: f"\n![]({m.group(1)})\n", s, flags=re.S)
    s = re.sub(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>', lambda m: f"[{TAG_RE.sub('', m.group(2))}]({m.group(1)})", s, flags=re.S)
    s = re.sub(r'<img [^>]*src="([^"]+)"[^>]*>', lambda m: f"\n![]({m.group(1)})\n", s)
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"</(p|div|h1|h2|h3|li|tr)>", "\n", s)
    s = re.sub(r"<(h1|h2|h3)[^>]*>", "\n### ", s)
    s = re.sub(r"<li[^>]*>", "- ", s)
    s = re.sub(r"</?(strong|b)>", "**", s)
    s = re.sub(r"</?(em|i)>", "*", s)
    s = re.sub(r"<code[^>]*>", "`", s)
    s = re.sub(r"</code>", "`", s)
    s = TAG_RE.sub("", s)
    s = html.unescape(s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("topic_id", type=int)
    ap.add_argument("--outdir", default=None)
    args = ap.parse_args()

    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    outdir = args.outdir or os.path.join(here, "data", "cd", str(args.topic_id))
    imgdir = os.path.join(outdir, "images")
    os.makedirs(imgdir, exist_ok=True)

    # Discourse: /t/{id}.json returns the first ~20 posts; follow stream for the rest
    data = get_json(f"https://www.chiefdelphi.com/t/{args.topic_id}.json")
    title = data.get("title", str(args.topic_id))
    posts = list(data.get("post_stream", {}).get("posts", []))
    have = {p["id"] for p in posts}
    stream = data.get("post_stream", {}).get("stream", [])
    missing = [pid for pid in stream if pid not in have]
    for pid in missing:
        try:
            p = get_json(f"https://www.chiefdelphi.com/posts/{pid}.json")
            posts.append(p)
            time.sleep(0.3)
        except Exception as e:  # noqa: BLE001
            print("post fetch failed", pid, e)
    posts.sort(key=lambda p: p.get("post_number", 0))

    img_urls = []

    def fetch_img(u):
        fn = re.sub(r"[^A-Za-z0-9._-]+", "_", u.split("/")[-1])[-80:]
        path = os.path.join(imgdir, fn)
        if not os.path.exists(path):
            try:
                with open(path, "wb") as f:
                    f.write(get_bytes(u))
                time.sleep(0.2)
            except Exception as e:  # noqa: BLE001
                print("img failed", u, e)
                return u
        img_urls.append((u, path))
        return path

    lines = [f"# CD thread {args.topic_id}: {title}", ""]
    for p in posts:
        pn = p.get("post_number")
        who = p.get("username") or p.get("name") or "?"
        when = (p.get("created_at") or "")[:10]
        lines.append(f"\n---\n\n## #{pn} @{who} ({when})\n")
        md = cooked_to_md(p.get("cooked", ""))
        # download images and rewrite links to local paths relative to md file
        for u in re.findall(r"!\[\]\((https?://[^)]+)\)", md):
            path = fetch_img(u)
            rel = os.path.relpath(path, outdir).replace("\\", "/")
            md = md.replace(f"![]({u})", f"![]({rel})")
        lines.append(md)
    out = os.path.join(outdir, f"thread_{args.topic_id}.md")
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print("wrote", out, "posts=", len(posts), "images=", len(img_urls))


if __name__ == "__main__":
    main()
