#!/usr/bin/env python3
"""TTG Dash branding generator.

All derived artwork is plain-scaled from the owner's exact cutout at
ttg_branding/logo/ttg_dash_logo.png. Nothing is drawn, recoloured or restyled.
"""
from PIL import Image
import json
import os
import struct
import io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO_PATH = os.path.join(ROOT, "ttg_branding/logo/ttg_dash_logo.png")


def load_logo():
    """Load the owner's exact cutout and refuse to alter it."""
    im = Image.open(LOGO_PATH)
    im.load()
    return im.convert("RGBA")


def fit_scale(logo, width, height):
    """Plain-scale the cutout to fit a transparent canvas, keeping aspect ratio."""
    scale = min(width / logo.width, height / logo.height)
    target_w = min(width, max(1, round(logo.width * scale)))
    target_h = min(height, max(1, round(logo.height * scale)))
    art = logo.resize((target_w, target_h), Image.LANCZOS)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    canvas.alpha_composite(art, ((width - target_w) // 2, (height - target_h) // 2))
    return canvas


def clear_frame(im, frame):
    x, y, w, h = frame["frame"]["x"], frame["frame"]["y"], frame["frame"]["w"], frame["frame"]["h"]
    im.paste((0, 0, 0, 0), (x, y, x + w, y + h))


def paste_frame(im, frame, art):
    x, y, w, h = frame["frame"]["x"], frame["frame"]["y"], frame["frame"]["w"], frame["frame"]["h"]
    clear_frame(im, frame)
    assert art.size == (w, h), (art.size, (w, h))
    im.paste(art, (x, y))


def load_frames(json_path):
    d = json.load(open(json_path))
    out = {}
    for t in d.get("textures", []):
        for f in t.get("frames", []):
            out[f["filename"]] = f
    for k, v in d.get("frames", {}).items():
        out[k] = v
    return out


def patch_atlases(logo):
    sheets = os.path.join(ROOT, "assets/ui-graphics/sheets")

    # GJ_WebSheet: title/loading logo frames, plus the cleared download buttons.
    web_json = os.path.join(sheets, "GJ_WebSheet.json")
    wf = load_frames(web_json)
    web_png = os.path.join(sheets, "GJ_WebSheet.png")
    im = Image.open(web_png).convert("RGBA")
    for name in ("GJ_logo_001.png", "TTGLogoBig_001.png"):
        f = wf[name]
        paste_frame(im, f, fit_scale(logo, f["frame"]["w"], f["frame"]["h"]))
    for name in ("downloadApple_001.png", "downloadGoogle_001.png", "downloadSteam_001.png"):
        if name in wf:
            clear_frame(im, wf[name])
    im.save(web_png)

    # GJ_LaunchSheet: launch logos.
    launch_json = os.path.join(sheets, "GJ_LaunchSheet.json")
    lf = load_frames(launch_json)
    launch_png = os.path.join(sheets, "GJ_LaunchSheet.png")
    im = Image.open(launch_png).convert("RGBA")
    for name in ("GJ_logo_001.png", "TTGLogoBig_001.png"):
        f = lf[name]
        paste_frame(im, f, fit_scale(logo, f["frame"]["w"], f["frame"]["h"]))
    im.save(launch_png)

    # GJ_GameSheet03: small TTG logo, hide social icons.
    g3_json = os.path.join(sheets, "GJ_GameSheet03.json")
    g3 = load_frames(g3_json)
    g3_png = os.path.join(sheets, "GJ_GameSheet03.png")
    im = Image.open(g3_png).convert("RGBA")
    f = g3["ttglogo_small.png"]
    paste_frame(im, f, fit_scale(logo, f["frame"]["w"], f["frame"]["h"]))
    for name in ("hidden_social_a_001.png", "hidden_social_b_001.png"):
        if name in g3:
            clear_frame(im, g3[name])
    im.save(g3_png)


def save_ico(logo, path, sizes=(16, 32, 48, 64, 128, 256)):
    base = fit_scale(logo, 256, 256)
    base.save(path, format="ICO", sizes=[(s, s) for s in sizes])


def save_icns(logo, path):
    chunks = []
    for tag, size in (("icp4", 16), ("icp5", 32), ("icp6", 64), ("ic07", 128), ("ic08", 256), ("ic09", 512), ("ic10", 1024)):
        buf = io.BytesIO()
        fit_scale(logo, size, size).save(buf, format="PNG")
        data = buf.getvalue()
        chunks.append(tag.encode("ascii") + struct.pack(">I", len(data) + 8) + data)
    body = b"".join(chunks)
    with open(path, "wb") as f:
        f.write(b"icns" + struct.pack(">I", len(body) + 8) + body)


def main():
    logo = load_logo()
    brand = os.path.join(ROOT, "ttg_branding")

    patch_atlases(logo)

    for name in ("wordmark_500.png", "wordmark_1080.png", "wordmark_2k.png", "wordmark_4k.png"):
        p = os.path.join(brand, "wordmark", name)
        w, h = Image.open(p).size
        fit_scale(logo, w, h).save(p)

    for name in ("wordmark-gd.png", "wordmark-gd_hd.png", "wordmark-gd_WebSheet.png"):
        p = os.path.join(brand, "wordmark_gd", name)
        w, h = Image.open(p).size
        fit_scale(logo, w, h).save(p)

    for name in ("icon_512x512.png", "icon_256x256.png", "icon_128x128.png", "icon_32x32.png"):
        p = os.path.join(brand, "icons", name)
        w, h = Image.open(p).size
        fit_scale(logo, w, h).save(p)
    save_ico(logo, os.path.join(ROOT, "assets/favicon.ico"))
    save_ico(logo, os.path.join(brand, "icons/icon.ico"))
    save_icns(logo, os.path.join(brand, "icons/icon.icns"))

    for name in ("thumbnail_1024.png", "thumbnail_2k.png"):
        p = os.path.join(brand, "thumbnail", name)
        w, h = Image.open(p).size
        fit_scale(logo, w, h).save(p)

    print("branding generated from exact cutout")


if __name__ == "__main__":
    main()
