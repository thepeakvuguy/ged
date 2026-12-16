#!/usr/bin/env python3
"""Code-drawn TTG Dash branding artwork.

No external fonts or image generation models are used: every glyph is a pixel
bitmap defined below and rendered with PIL rectangles.
"""
from PIL import Image, ImageDraw
import json
import os
import struct
import io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# TTG DASH logo glyphs: chunky lime pixel letters with a white outline and a
# dark-green 3D extrusion, rebuilt from the owner's reference artwork.
GLYPHS = {
    "T": ["111111", "111111", "001100", "001100", "001100", "001100", "001100", "001100", "001100"],
    "G": ["011110", "111111", "110000", "110000", "110111", "110011", "110011", "111111", "011110"],
    "D": ["111110", "111111", "110011", "110011", "110011", "110011", "110011", "111111", "011110"],
    "A": ["011110", "111111", "110011", "110011", "110011", "111111", "110011", "110011", "110011"],
    "S": ["011111", "111111", "110000", "110000", "011110", "000011", "000011", "111111", "111110"],
    "H": ["110011", "110011", "110011", "110011", "111111", "110011", "110011", "110011", "110011"],
}

ROW_COLORS = [
    (186, 255, 62),
    (177, 255, 50),
    (168, 255, 40),
    (157, 253, 32),
    (144, 247, 25),
    (129, 239, 19),
    (111, 226, 14),
    (92, 208, 10),
    (72, 186, 7),
]


def layout_text(text):
    placed = []
    x = 0
    space_extra = 0
    for ti, token in enumerate(text.split(" ")):
        if ti:
            space_extra += 6
        for ci, ch in enumerate(token):
            if ci:
                space_extra += 1
            rows = GLYPHS[ch]
            w = len(rows[0])
            for ry, row in enumerate(rows):
                for rx, bit in enumerate(row):
                    if bit == "1":
                        placed.append((x + space_extra + rx, ry))
            x += w
    return placed, x + space_extra, 9


def render_wordmark(text, canvas_w, canvas_h, margin_x=20, margin_y=6, max_cell=18):
    """Draw the transparent TTG DASH logo at the largest crisp size that fits."""
    placed, gw, gh = layout_text(text)
    chosen = None
    for cell in range(max_cell, 1, -1):
        outline = max(2, int(round(cell * 0.27)))
        ex_dx = max(2, int(round(cell * 0.62)))
        ex_dy = max(3, int(round(cell * 0.83)))
        total_w = gw * cell + ex_dx + outline * 2
        total_h = gh * cell + ex_dy + outline * 2
        if total_w <= canvas_w - margin_x * 2 and total_h <= canvas_h - margin_y * 2:
            chosen = (cell, outline, ex_dx, ex_dy, total_w, total_h)
            break
    if chosen is None:
        raise ValueError("canvas too small for wordmark")
    cell, outline, ex_dx, ex_dy, total_w, total_h = chosen
    left = (canvas_w - total_w) // 2
    top = (canvas_h - total_h) // 2
    ox = left + outline
    oy = top + outline

    # Render at 4x and downsample for clean edges like the reference picture.
    S = 4
    sw, sh = canvas_w * S, canvas_h * S
    face = Image.new("L", (sw, sh), 0)
    ext = Image.new("L", (sw, sh), 0)
    fd = ImageDraw.Draw(face)
    ed = ImageDraw.Draw(ext)
    border = Image.new("L", (sw, sh), 0)
    bd = ImageDraw.Draw(border)
    for cxx, cyy in placed:
        x0 = (ox + cxx * cell) * S
        y0 = (oy + cyy * cell) * S
        x1 = x0 + cell * S - 1
        y1 = y0 + cell * S - 1
        fd.rectangle([x0, y0, x1, y1], fill=255)
        ed.rectangle([x0 + ex_dx * S, y0 + ex_dy * S, x1 + ex_dx * S, y1 + ex_dy * S], fill=255)
        g = outline * S
        bd.rectangle([x0 - g, y0 - g, x1 + g, y1 + g], fill=255)
        ex0 = x0 + ex_dx * S
        ey0 = y0 + ex_dy * S
        bd.rectangle([ex0 - g, ey0 - g, ex0 + cell * S - 1 + g, ey0 + cell * S - 1 + g], fill=255)

    big = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    big.paste(Image.new("RGBA", (sw, sh), (252, 255, 250, 255)), (0, 0), border)
    big.paste(Image.new("RGBA", (sw, sh), (28, 124, 3, 255)), (0, 0), ext)
    dr = ImageDraw.Draw(big)
    for cxx, cyy in placed:
        color = ROW_COLORS[min(cyy, len(ROW_COLORS) - 1)]
        x0 = (ox + cxx * cell) * S
        y0 = (oy + cyy * cell) * S
        dr.rectangle([x0, y0, x0 + cell * S - 1, y0 + cell * S - 1], fill=color + (255,))
    return big.resize((canvas_w, canvas_h), Image.LANCZOS)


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


def patch_atlases():
    sheets = os.path.join(ROOT, "assets/ui-graphics/sheets")
    # GJ_WebSheet
    web_json = os.path.join(sheets, "GJ_WebSheet.json")
    wf = load_frames(web_json)
    web_png = os.path.join(sheets, "GJ_WebSheet.png")
    im = Image.open(web_png).convert("RGBA")
    logo = im.size  # keep reference
    f = wf["GJ_logo_001.png"]
    logo_art = render_wordmark("TTG DASH", f["frame"]["w"], f["frame"]["h"], margin_x=4, margin_y=2)
    paste_frame(im, f, logo_art)
    logo_art.save("/tmp/new_logo_atlas.png")
    f = wf["TTGLogoBig_001.png"]
    paste_frame(im, f, render_wordmark("TTG DASH", f["frame"]["w"], f["frame"]["h"], margin_x=4, margin_y=4))
    for name in ("downloadApple_001.png", "downloadGoogle_001.png", "downloadSteam_001.png"):
        if name in wf:
            clear_frame(im, wf[name])
    im.save(web_png)

    # GJ_LaunchSheet
    launch_json = os.path.join(sheets, "GJ_LaunchSheet.json")
    lf = load_frames(launch_json)
    launch_png = os.path.join(sheets, "GJ_LaunchSheet.png")
    im = Image.open(launch_png).convert("RGBA")
    f = lf["GJ_logo_001.png"]
    paste_frame(im, f, render_wordmark("TTG DASH", f["frame"]["w"], f["frame"]["h"], margin_x=4, margin_y=2))
    f = lf["TTGLogoBig_001.png"]
    paste_frame(im, f, render_wordmark("TTG DASH", f["frame"]["w"], f["frame"]["h"], margin_x=4, margin_y=4))
    im.save(launch_png)

    # GJ_GameSheet03: replace small partner logo with TTG, hide social icons
    g3_json = os.path.join(sheets, "GJ_GameSheet03.json")
    g3 = load_frames(g3_json)
    g3_png = os.path.join(sheets, "GJ_GameSheet03.png")
    im = Image.open(g3_png).convert("RGBA")
    f = g3["ttglogo_small.png"]
    paste_frame(im, f, render_wordmark("TTG DASH", f["frame"]["w"], f["frame"]["h"], margin_x=3, margin_y=2))
    for name in ("hidden_social_a_001.png", "hidden_social_b_001.png"):
        if name in g3:
            clear_frame(im, g3[name])
    im.save(g3_png)



def make_icon(size=512):
    S = size
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    pad = max(2, S // 32)
    r = int(S * 0.23)
    # background vertical gradient inside rounded square
    bg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bg)
    for y in range(S):
        t = y / max(1, S - 1)
        c = (
            int(186 + (40 - 186) * t),
            int(255 + (205 - 255) * t),
            int(64 + (12 - 64) * t),
            255,
        )
        bd.line([(0, y), (S, y)], fill=c)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([pad, pad, S - pad - 1, S - pad - 1], radius=r, fill=255)
    img.paste(bg, (0, 0), mask)
    # dark border + inner light border
    for inset, width, color in ((pad, max(4, S // 28), (8, 8, 8, 255)), (pad + max(4, S // 28), max(2, S // 64), (247, 255, 245, 255))):
        dr.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1], radius=max(4, r - inset // 2), outline=color, width=width)
    # pixel T glyph with outline/extrusion
    rows = GLYPHS["T"]
    gw, gh = len(rows[0]), len(rows)
    cell = int(S * 0.088)
    tw, th = gw * cell, gh * cell
    ox = (S - tw) // 2
    oy = (S - th) // 2 + int(S * 0.01)
    cells = [(x, y) for y in range(gh) for x in range(gw) if rows[y][x] == "1"]
    o = max(3, S // 42)
    sh_dx, sh_dy = max(3, S // 26), max(4, S // 22)
    ex_dx, ex_dy = max(2, S // 40), max(4, S // 26)

    def draw_cells(color, dx=0, dy=0, grow=0):
        for cx, cy in cells:
            x0 = ox + cx * cell + dx - grow
            y0 = oy + cy * cell + dy - grow
            dr.rectangle([x0, y0, x0 + cell + grow * 2 - 1, y0 + cell + grow * 2 - 1], fill=color)

    draw_cells((28, 124, 3, 255), sh_dx, sh_dy, o + 2)
    draw_cells((8, 8, 8, 255), ex_dx, ex_dy, o + 2)
    draw_cells((24, 128, 0, 255), ex_dx, ex_dy, 0)
    draw_cells((8, 8, 8, 255), 0, 0, o + 2)
    draw_cells((247, 255, 245, 255), 0, 0, 2)
    for cx, cy in cells:
        x0 = ox + cx * cell
        y0 = oy + cy * cell
        dr.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=ROW_COLORS[min(cy, len(ROW_COLORS) - 1)] + (255,))
    return img


def save_ico(img, path, sizes=(16, 32, 48, 64, 128, 256)):
    base = img.resize((256, 256), Image.LANCZOS)
    base.save(path, format="ICO", sizes=[(s, s) for s in sizes])


def save_icns(img, path):
    # Minimal valid ICNS container with PNG chunks for All standard icon sizes.
    chunks = []
    for tag, size in (("icp4", 16), ("icp5", 32), ("icp6", 64), ("ic07", 128), ("ic08", 256), ("ic09", 512), ("ic10", 1024)):
        buf = io.BytesIO()
        img.resize((size, size), Image.LANCZOS).save(buf, format="PNG")
        data = buf.getvalue()
        chunks.append(tag.encode("ascii") + struct.pack(">I", len(data) + 8) + data)
    body = b"".join(chunks)
    with open(path, "wb") as f:
        f.write(b"icns" + struct.pack(">I", len(body) + 8) + body)


def make_thumbnail(W, H):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    dr = ImageDraw.Draw(img)
    for y in range(H):
        t = y / max(1, H - 1)
        r = int(7 + (39 - 7) * t)
        g = int(10 + (10 - 10) * t)
        b = int(46 + (82 - 46) * t)
        dr.line([(0, y), (W, y)], fill=(r, g, b, 255))
    # faint pixel grid
    step = max(16, W // 32)
    for gy in range(0, H, step):
        for gx in range(0, W, step):
            if (gx // step + gy // step) % 2 == 0:
                dr.rectangle([gx, gy, gx + 2, gy + 2], fill=(120, 180, 255, 35))
    # glowing pixel columns like the game's neon background
    cols = [
        (0.13, (64, 255, 80), 0.78),
        (0.27, (0, 220, 255), 0.58),
        (0.74, (0, 220, 255), 0.60),
        (0.87, (96, 255, 72), 0.70),
    ]
    for fx, color, hfrac in cols:
        x = int(W * fx)
        col_w = max(6, W // 80)
        h = int(H * hfrac)
        for yy in range(H - h, H, max(6, col_w)):
            alpha = 90 if (yy // max(6, col_w)) % 2 == 0 else 45
            dr.rectangle([x - col_w // 2, yy, x + col_w // 2, yy + max(3, col_w // 3)], fill=color + (alpha,))
        for k in range(3):
            rr = int(W * (0.028 - k * 0.007))
            yy = H - h + int(rr * 1.2)
            dr.ellipse([x - rr, yy - rr, x + rr, yy + rr], outline=color + (180,), width=max(2, W // 400))
    # pixel ground and spikes
    ground_h = int(H * 0.14)
    dr.rectangle([0, H - ground_h, W, H], fill=(10, 22, 54, 255))
    dr.rectangle([0, H - ground_h, W, H - ground_h + max(3, H // 120)], fill=(108, 255, 44, 255))
    tile = max(14, W // 48)
    for row in range(3):
        for gx in range(0, W, tile):
            if (gx // tile + row) % 2 == 0:
                y0 = H - ground_h + max(4, H // 90) + row * (tile // 2)
                dr.rectangle([gx + 2, y0, gx + tile - 3, y0 + max(3, tile // 3)], fill=(28, 84, 170, 255 if row < 2 else 160))
    # pixel spikes on the floor
    for sx, color in ((0.06, (0, 225, 255)), (0.93, (255, 80, 190))):
        cx = int(W * sx)
        sw = int(W * 0.045)
        sh = int(H * 0.13)
        dr.polygon([(cx - sw, H - ground_h), (cx, H - ground_h - sh), (cx + sw, H - ground_h)], fill=(8, 12, 32, 255), outline=color + (255,))
    # wordmark centered
    wm = render_wordmark("TTG DASH", W, H, margin_x=int(W * 0.12), margin_y=int(H * 0.24), max_cell=18)
    img.alpha_composite(wm)
    return img.convert("RGBA")


def main():
    patch_atlases()
    brand = os.path.join(ROOT, "ttg_branding")
    os.makedirs(os.path.join(brand, "logo"), exist_ok=True)
    render_wordmark("TTG DASH", 1093, 233, margin_x=12, margin_y=8).save(os.path.join(brand, "logo", "ttg_dash_logo.png"))
    for name in ("wordmark_500.png", "wordmark_1080.png", "wordmark_2k.png", "wordmark_4k.png"):
        p = os.path.join(brand, "wordmark", name)
        w, h = Image.open(p).size
        margin_x = max(8, int(w * 0.045))
        margin_y = max(6, int(h * 0.07))
        render_wordmark("TTG DASH", w, h, margin_x=margin_x, margin_y=margin_y, max_cell=256).save(p)
    for name in ("wordmark-gd.png", "wordmark-gd_hd.png", "wordmark-gd_WebSheet.png"):
        p = os.path.join(brand, "wordmark_gd", name)
        w, h = Image.open(p).size
        render_wordmark("TTG DASH", w, h, margin_x=max(6, int(w * 0.012)), margin_y=max(6, int(h * 0.04)), max_cell=256).save(p)
    icon = make_icon(512)
    save_ico(icon, os.path.join(ROOT, "assets/favicon.ico"))
    for name in ("icon_512x512.png", "icon_256x256.png", "icon_128x128.png", "icon_32x32.png"):
        p = os.path.join(brand, "icons", name)
        w, h = Image.open(p).size
        side = min(w, h)
        art = icon.resize((side, side), Image.LANCZOS)
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        canvas.alpha_composite(art, ((w - side) // 2, (h - side) // 2))
        canvas.save(p)
    save_ico(icon, os.path.join(brand, "icons/icon.ico"))
    save_icns(icon, os.path.join(brand, "icons/icon.icns"))
    for name in ("thumbnail_1024.png", "thumbnail_2k.png"):
        p = os.path.join(brand, "thumbnail", name)
        w, h = Image.open(p).size
        make_thumbnail(w, h).save(p)
    print("branding generated")


if __name__ == "__main__":
    main()
