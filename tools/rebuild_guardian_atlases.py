#!/usr/bin/env python3
"""
Rebuild all 6 Guardian sprite atlases from the spotless 4x4 white-background sheets
in src/assets/images/. Uses ImageMagick `convert` + Python stdlib only (no PIL needed).

Pipeline per guardian:
  1. Decode 1024x1024 JPEG to raw RGBA via `convert`.
  2. Remove flat white background via BFS 4-edge flood-fill with soft anti-aliased
     edge feathering and white-fringe color decontamination (preserving interior
     highlights, eyes, flames, wings, cyan cores, and gold filigree!).
  3. Clean tiny disconnected noise specks (< MIN_COMPONENT_PIXELS).
  4. Segment 4 rows x 4 cols using alpha-density valleys around quarters so no
     limbs, wings, tails, or elemental arcs are clipped.
  5. Crop each frame to its tight alpha bounding box, scale proportionally to fit
     inside a 192x192 cell with bottom-center foot anchor (footOriginY = 0.958)
     and uniform visible height across strips.
  6. Export:
       - public/assets/sprites/guardians/<gid>-atlas.png (768x1152)
       - public/assets/sprites/guardians/<gid>-atlas.webp
       - public/assets/sprites/guardians/<gid>-atlas.json (Phaser JSON hash)
       - public/assets/sprites/guardians/<gid>_idle.png (256x256 clean preview)
       - public/assets/sprites/fatalities/nobase/phoenix-nobase-strip.png (1152x150)
       - .playwright-cli/qa-atlas-<gid>.png (dark-slate QA sheet with baselines)
  7. Print exact measured StripMetrics JSON for src/game/board/guardians.config.ts.
"""

from __future__ import annotations

import collections
import glob
import json
import os
import subprocess
import sys
from typing import Dict, List, Tuple

ROOT = os.getcwd()
SRC_DIR = os.path.join(ROOT, "src", "assets", "images")
OUT_DIR = os.path.join(ROOT, "public", "assets", "sprites", "guardians")
PHOENIX_NOBASE_OUT = os.path.join(
    ROOT, "public", "assets", "sprites", "fatalities", "nobase", "phoenix-nobase-strip.png"
)
QA_DIR = os.path.join(ROOT, ".playwright-cli")

CELL_W = 192
CELL_H = 192
COLS = 4
SAFE_PAD_X = 6
SAFE_PAD_TOP = 6
FOOT_BOTTOM_MARGIN = 8  # 192 - 8 = 184 => footOriginY = 184/192 = 0.9583
TARGET_BODY_H = 166
TARGET_LOW_H = 128  # fallback max-width cap protects wide horizontal poses

# Thresholds for white-background flood-fill removal
BG_HARD_DIST = 34     # distance from (255,255,255): definitely background
BG_SOFT_DIST = 70     # feather band for JPEG-compressed edges / faint anti-aliasing
MIN_ALPHA_FOR_BBOX = 20
MIN_SPECK_PIXELS = 26

GUARDIAN_ORDER = [
    "chrono-scarab",
    "void-leviathan",
    "solar-phoenix",
    "shadow-oni",
    "astral-golem",
    "venomous-wyrm",
]

# Preferred max body height ratios for wide/low poses relative to TARGET_BODY_H
# so characters feel consistent in mass without ever clipping horizontally.
ROW_HEIGHT_BOOST: Dict[str, Dict[int, float]] = {
    "venomous-wyrm": {1: 0.92},  # low slither stays sleek & grounded
    "void-leviathan": {1: 0.92},
    "chrono-scarab": {1: 0.94},
}


def find_sheet(gid: str) -> str:
    slug = gid.replace("-", "_")
    matches = sorted(glob.glob(os.path.join(SRC_DIR, f"guardian_sheet_{slug}_*.jpg")))
    if not matches:
        raise FileNotFoundError(f"Missing generated sheet for {gid} (pattern guardian_sheet_{slug}_*.jpg)")
    return matches[-1]


def identify_size(path: str) -> Tuple[int, int]:
    out = subprocess.check_output(["identify", "-format", "%w %h", path], text=True).strip()
    w, h = out.split()
    return int(w), int(h)


def load_rgba(path: str) -> Tuple[int, int, bytearray]:
    w, h = identify_size(path)
    raw = subprocess.check_output(["convert", path, "-depth", "8", "rgba:-"])
    if len(raw) != w * h * 4:
        raise RuntimeError(f"Unexpected RGBA byte length for {path}: {len(raw)} vs {w*h*4}")
    return w, h, bytearray(raw)


def save_rgba(path: str, w: int, h: int, buf: bytes | bytearray, extra_args: List[str] | None = None) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    cmd = ["convert", "-size", f"{w}x{h}", "-depth", "8", "rgba:-"]
    if extra_args:
        cmd.extend(extra_args)
    cmd.append(path)
    proc = subprocess.run(cmd, input=bytes(buf), check=True)
    if proc.returncode != 0:
        raise RuntimeError(f"convert failed for {path}")


def is_bg_candidate(r: int, g: int, b: int, max_dist: float) -> bool:
    # White distance + low saturation check so pale saturated cyan/gold/orange stay intact!
    dr = 255 - r
    dg = 255 - g
    db = 255 - b
    dist = (dr * dr + dg * dg + db * db) ** 0.5
    sat = max(r, g, b) - min(r, g, b)
    if sat > 28 and dist > 26:
        return False
    return dist <= max_dist


def remove_white_bg_floodfill(w: int, h: int, buf: bytearray) -> None:
    """BFS flood-fill from ALL 4 outer edges through connected white/near-white pixels."""
    n = w * h
    bg_mask = bytearray(n)  # 1 = connected exterior bg
    q = collections.deque()

    def push(x: int, y: int) -> None:
        idx = y * w + x
        if bg_mask[idx]:
            return
        o = idx * 4
        r, g, b = buf[o], buf[o + 1], buf[o + 2]
        if is_bg_candidate(r, g, b, BG_HARD_DIST):
            bg_mask[idx] = 1
            q.append(idx)

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    while q:
        idx = q.popleft()
        x = idx % w
        y = idx // w
        if x > 0:
            push(x - 1, y)
        if x + 1 < w:
            push(x + 1, y)
        if y > 0:
            push(x, y - 1)
        if y + 1 < h:
            push(x, y + 1)

    # Clear strict exterior background pixels
    for idx in range(n):
        if bg_mask[idx]:
            o = idx * 4
            buf[o + 3] = 0

    # Two subtle edge-feather + white-decontamination passes on boundary pixels adjacent to transparency
    for _pass in range(2):
        to_fade: List[Tuple[int, int]] = []
        for y in range(h):
            row = y * w
            for x in range(w):
                idx = row + x
                o = idx * 4
                a = buf[o + 3]
                if a == 0:
                    continue
                # Adjacent to transparent pixel?
                adj_bg = False
                if x > 0 and buf[(idx - 1) * 4 + 3] == 0:
                    adj_bg = True
                elif x + 1 < w and buf[(idx + 1) * 4 + 3] == 0:
                    adj_bg = True
                elif y > 0 and buf[(idx - w) * 4 + 3] == 0:
                    adj_bg = True
                elif y + 1 < h and buf[(idx + w) * 4 + 3] == 0:
                    adj_bg = True
                if not adj_bg:
                    continue

                r, g, b = buf[o], buf[o + 1], buf[o + 2]
                dr, dg, db = 255 - r, 255 - g, 255 - b
                dist = (dr * dr + dg * dg + db * db) ** 0.5
                sat = max(r, g, b) - min(r, g, b)

                if dist <= BG_SOFT_DIST and sat <= 34:
                    # Pure pale white/grey fringe pixel -> fade & clear near-white
                    if dist <= BG_HARD_DIST + 10:
                        new_a = 0
                    else:
                        t = (dist - (BG_HARD_DIST + 10)) / max(1.0, BG_SOFT_DIST - (BG_HARD_DIST + 10))
                        new_a = min(a, int(round(a * t)))
                    to_fade.append((idx, new_a))
                elif r > 205 and g > 205 and b > 205 and sat <= 46:
                    # Slightly tinted anti-aliased fringe -> gently reduce alpha
                    to_fade.append((idx, min(a, int(a * 0.45))))

        for idx, new_a in to_fade:
            o = idx * 4
            buf[o + 3] = new_a
            # Mild white-fringe decontamination: pull RGB slightly away from pure white
            if 0 < new_a < 230:
                af = new_a / 255.0
                for c in range(3):
                    val = (buf[o + c] - 255.0 * (1.0 - af)) / max(0.25, af)
                    buf[o + c] = max(0, min(255, int(round(val))))


def clear_small_specks(w: int, h: int, buf: bytearray, min_pixels: int = MIN_SPECK_PIXELS) -> int:
    """Remove isolated tiny opaque noise components."""
    n = w * h
    visited = bytearray(n)
    removed = 0
    for start in range(n):
        if visited[start] or buf[start * 4 + 3] < MIN_ALPHA_FOR_BBOX:
            continue
        q = collections.deque([start])
        visited[start] = 1
        comp = [start]
        while q:
            idx = q.popleft()
            x = idx % w
            y = idx // w
            if x > 0:
                nb = idx - 1
                if not visited[nb] and buf[nb * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if x + 1 < w:
                nb = idx + 1
                if not visited[nb] and buf[nb * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if y > 0:
                nb = idx - w
                if not visited[nb] and buf[nb * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if y + 1 < h:
                nb = idx + w
                if not visited[nb] and buf[nb * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
        if len(comp) < min_pixels:
            for idx in comp:
                buf[idx * 4 + 3] = 0
            removed += len(comp)
    return removed


def find_grid_cuts(density: List[int], total: int, parts: int = 4) -> List[int]:
    """Find exact low-density valley cuts between rows/columns around nominal quarters."""
    cuts = [0]
    for i in range(1, parts):
        nominal = (total * i) // parts
        lo = max(1, nominal - int(total * 0.085))
        hi = min(total - 1, nominal + int(total * 0.085))
        min_d = min(density[lo : hi + 1])
        # Pick the center of the flattest minimum band (cleanest empty gap!)
        best_indices = [k for k in range(lo, hi + 1) if density[k] <= min_d + max(2, min_d // 10)]
        # Prefer index closest to nominal if multiple minima exist
        cut = min(best_indices, key=lambda k: abs(k - nominal))
        cuts.append(cut)
    cuts.append(total)
    return cuts


def crop_subimage(w: int, h: int, buf: bytearray, x0: int, y0: int, x1: int, y1: int) -> Tuple[int, int, bytearray]:
    cw = max(1, x1 - x0)
    ch = max(1, y1 - y0)
    out = bytearray(cw * ch * 4)
    for y in range(ch):
        src_start = ((y0 + y) * w + x0) * 4
        dst_start = (y * cw) * 4
        out[dst_start : dst_start + cw * 4] = buf[src_start : src_start + cw * 4]
    return cw, ch, out


def remove_interior_white_pockets_on_cell(
    cw: int, ch: int, buf: bytearray, min_area: int = 24, white_min: int = 240, max_sat: int = 13
) -> int:
    """Clear trapped flat pure-white background pockets enclosed inside dark ink outlines
    (e.g. serpent coils, tucked Phoenix wings, between Golem arms).
    Uses strict low-saturation neutral-white check + minimum area so glowing cyan cores,
    golden flames, warm cream sun rays, teeth, and tiny eye highlights remain untouched."""
    n = cw * ch
    visited = bytearray(n)
    cleared = 0

    def is_pure_flat_white(idx: int) -> bool:
        o = idx * 4
        if buf[o + 3] < 120:
            return False
        r, g, b = buf[o], buf[o + 1], buf[o + 2]
        if r < white_min or g < white_min or b < white_min:
            return False
        return (max(r, g, b) - min(r, g, b)) <= max_sat

    for start in range(n):
        if visited[start] or not is_pure_flat_white(start):
            continue
        q = collections.deque([start])
        visited[start] = 1
        comp = [start]
        while q:
            idx = q.popleft()
            x = idx % cw
            y = idx // cw
            if x > 0:
                nb = idx - 1
                if not visited[nb] and is_pure_flat_white(nb):
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if x + 1 < cw:
                nb = idx + 1
                if not visited[nb] and is_pure_flat_white(nb):
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if y > 0:
                nb = idx - cw
                if not visited[nb] and is_pure_flat_white(nb):
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)
            if y + 1 < ch:
                nb = idx + cw
                if not visited[nb] and is_pure_flat_white(nb):
                    visited[nb] = 1
                    q.append(nb)
                    comp.append(nb)

        if len(comp) < min_area:
            continue

        # Extra safety: verify pocket average color is truly paper-white (avg >= 246)
        avg_lum = sum((buf[i * 4] + buf[i * 4 + 1] + buf[i * 4 + 2]) / 3.0 for i in comp) / len(comp)
        if avg_lum < 245.5:
            continue

        # Collect border pixels around the pocket
        comp_set = set(comp)
        border = set()
        for idx in comp:
            x = idx % cw
            y = idx // cw
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < cw and 0 <= ny < ch:
                    ni = ny * cw + nx
                    if ni not in comp_set and buf[ni * 4 + 3] > 0:
                        border.add(ni)
        if not border:
            continue

        # Check a 3px neighborhood around the pocket border to skip JPEG anti-aliasing grey pixels.
        # Background pockets trapped inside coils/wings are enclosed by low-saturation dark ink.
        # Glowing crystal/eye/beam cores are surrounded by vivid high-saturation colored glow!
        ink_hits = 0
        glow_hits = 0
        for idx in border:
            bx = idx % cw
            by = idx // cw
            found_ink = False
            found_glow = False
            for dy in (-3, -2, -1, 0, 1, 2, 3):
                ny = by + dy
                if ny < 0 or ny >= ch:
                    continue
                for dx in (-3, -2, -1, 0, 1, 2, 3):
                    nx = bx + dx
                    if nx < 0 or nx >= cw:
                        continue
                    ni = ny * cw + nx
                    if ni in comp_set:
                        continue
                    no = ni * 4
                    if buf[no + 3] < 120:
                        continue
                    nr, ng, nb = buf[no], buf[no + 1], buf[no + 2]
                    nlum = (nr + ng + nb) / 3.0
                    nsat = max(nr, ng, nb) - min(nr, ng, nb)
                    if nlum < 88:
                        found_ink = True
                    elif nlum >= 120 and nsat >= 75:
                        found_glow = True
            if found_ink:
                ink_hits += 1
            if found_glow and not found_ink:
                glow_hits += 1
        if ink_hits / len(border) < 0.55 or glow_hits / len(border) > 0.25:
            continue

        for idx in comp:
            buf[idx * 4 + 3] = 0
        cleared += len(comp)

        # Soft 1px feather around cleared dark-ink pocket boundary
        for idx in border:
            o = idx * 4
            r, g, b = buf[o], buf[o + 1], buf[o + 2]
            sat = max(r, g, b) - min(r, g, b)
            lum = (r + g + b) / 3.0
            if lum > 205 and sat <= 24:
                buf[o + 3] = min(buf[o + 3], int((255 - lum) * 3.8))
    return cleared


def tight_bbox(cw: int, ch: int, buf: bytearray) -> Tuple[int, int, int, int] | None:
    min_x, min_y = cw, ch
    max_x, max_y = -1, -1
    for y in range(ch):
        row = y * cw
        for x in range(cw):
            if buf[(row + x) * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y
    if max_x < min_x or max_y < min_y:
        return None
    return (min_x, min_y, max_x + 1, max_y + 1)


def resize_rgba(cw: int, ch: int, buf: bytearray, new_w: int, new_h: int) -> bytearray:
    """High-quality Lanczos resize via ImageMagick preserving straight alpha cleanly."""
    cmd = [
        "convert",
        "-size", f"{cw}x{ch}",
        "-depth", "8",
        "rgba:-",
        "-filter", "Lanczos",
        "-resize", f"{new_w}x{new_h}!",
        "-depth", "8",
        "rgba:-",
    ]
    out = subprocess.check_output(cmd, input=bytes(buf))
    if len(out) != new_w * new_h * 4:
        raise RuntimeError(f"Resize mismatch: got {len(out)} vs {new_w*new_h*4}")
    return bytearray(out)


def place_in_cell(
    src_w: int,
    src_h: int,
    src_buf: bytearray,
    cell_w: int,
    cell_h: int,
    target_h: float,
    foot_margin: int = FOOT_BOTTOM_MARGIN,
    pad_x: int = SAFE_PAD_X,
    pad_top: int = SAFE_PAD_TOP,
) -> Tuple[bytearray, int, int]:
    """Scale proportionally and anchor bottom-center at y = cell_h - foot_margin."""
    max_w = cell_w - pad_x * 2
    max_h = cell_h - foot_margin - pad_top
    scale = min(target_h / max(1, src_h), max_w / max(1, src_w), max_h / max(1, src_h))
    nw = max(1, int(round(src_w * scale)))
    nh = max(1, int(round(src_h * scale)))
    resized = resize_rgba(src_w, src_h, src_buf, nw, nh)

    cell = bytearray(cell_w * cell_h * 4)
    ox = (cell_w - nw) // 2
    oy = cell_h - foot_margin - nh
    oy = max(0, min(cell_h - nh, oy))

    for y in range(nh):
        src_start = y * nw * 4
        dst_start = ((oy + y) * cell_w + ox) * 4
        cell[dst_start : dst_start + nw * 4] = resized[src_start : src_start + nw * 4]
    return cell, nw, nh


def blit_cell(
    atlas: bytearray, atlas_w: int, cell: bytearray, cell_w: int, cell_h: int, dst_x: int, dst_y: int
) -> None:
    for y in range(cell_h):
        src_start = y * cell_w * 4
        dst_start = ((dst_y + y) * atlas_w + dst_x) * 4
        atlas[dst_start : dst_start + cell_w * 4] = cell[src_start : src_start + cell_w * 4]


def write_qa_sheet(
    gid: str, rows_cells: List[List[bytearray]], row_labels: List[str]
) -> None:
    """Render a crisp dark-slate QA contact sheet with gold cell borders & red foot baselines."""
    os.makedirs(QA_DIR, exist_ok=True)
    qa_w = COLS * CELL_W
    qa_h = len(rows_cells) * CELL_H
    qa = bytearray(qa_w * qa_h * 4)
    # Fill checkerboard dark navy (#0d1526 / #131d33)
    for y in range(qa_h):
        for x in range(qa_w):
            is_alt = ((x // 16) + (y // 16)) % 2 == 0
            r, g, b = (13, 21, 38) if is_alt else (22, 33, 56)
            o = (y * qa_w + x) * 4
            qa[o] = r
            qa[o + 1] = g
            qa[o + 2] = b
            qa[o + 3] = 255

    for r_idx, row in enumerate(rows_cells):
        dy = r_idx * CELL_H
        for c_idx, cell in enumerate(row):
            dx = c_idx * CELL_W
            for y in range(CELL_H):
                for x in range(CELL_W):
                    so = (y * CELL_W + x) * 4
                    sa = cell[so + 3]
                    if sa == 0:
                        continue
                    do = ((dy + y) * qa_w + (dx + x)) * 4
                    af = sa / 255.0
                    qa[do] = int(cell[so] * af + qa[do] * (1.0 - af))
                    qa[do + 1] = int(cell[so + 1] * af + qa[do + 1] * (1.0 - af))
                    qa[do + 2] = int(cell[so + 2] * af + qa[do + 2] * (1.0 - af))
                    qa[do + 3] = 255

            # Subtle gold cell border
            for x in range(CELL_W):
                for by in (dy, dy + CELL_H - 1):
                    do = (by * qa_w + (dx + x)) * 4
                    qa[do], qa[do + 1], qa[do + 2] = 180, 145, 58
            for y in range(CELL_H):
                for bx in (dx, dx + CELL_W - 1):
                    do = ((dy + y) * qa_w + bx) * 4
                    qa[do], qa[do + 1], qa[do + 2] = 180, 145, 58
            # Red foot-anchor baseline tick at y = CELL_H - FOOT_BOTTOM_MARGIN
            base_y = dy + CELL_H - FOOT_BOTTOM_MARGIN
            for x in range(dx + 16, dx + CELL_W - 16):
                do = (base_y * qa_w + x) * 4
                qa[do], qa[do + 1], qa[do + 2] = 239, 68, 68

    qa_path = os.path.join(QA_DIR, f"qa-atlas-{gid}.png")
    save_rgba(qa_path, qa_w, qa_h, qa)


def build_guardian(gid: str) -> Tuple[Dict[str, Dict[str, float]], List[List[bytearray]]]:
    sheet_path = find_sheet(gid)
    w, h, buf = load_rgba(sheet_path)
    print(f"[{gid}] Loaded {os.path.basename(sheet_path)} ({w}x{h})")

    remove_white_bg_floodfill(w, h, buf)
    specks = clear_small_specks(w, h, buf)
    print(f"[{gid}] Cleaned white bg & removed {specks} stray speck px")

    # Compute row and col alpha densities for exact valley segmentation
    row_density = [0] * h
    col_density = [0] * w
    for y in range(h):
        rsum = 0
        row_off = y * w
        for x in range(w):
            if buf[(row_off + x) * 4 + 3] >= MIN_ALPHA_FOR_BBOX:
                rsum += 1
                col_density[x] += 1
        row_density[y] = rsum

    y_cuts = find_grid_cuts(row_density, h, 4)
    x_cuts = find_grid_cuts(col_density, w, 4)
    print(f"[{gid}] Row cuts={y_cuts} | Col cuts={x_cuts}")

    # Slice all 4x4 raw tight-cropped frames
    raw_rows: List[List[Tuple[int, int, bytearray]]] = []
    for r in range(4):
        raw_row = []
        for c in range(4):
            cw, ch, sub = crop_subimage(w, h, buf, x_cuts[c], y_cuts[r], x_cuts[c + 1], y_cuts[r + 1])
            clear_small_specks(cw, ch, sub, min_pixels=36)
            remove_interior_white_pockets_on_cell(cw, ch, sub, min_area=20, white_min=238, max_sat=14)
            bbox = tight_bbox(cw, ch, sub)
            if not bbox:
                raise RuntimeError(f"[{gid}] Empty frame at row={r} col={c}!")
            bx0, by0, bx1, by1 = bbox
            tcw, tch, tsub = crop_subimage(cw, ch, sub, bx0, by0, bx1, by1)
            raw_row.append((tcw, tch, tsub))
        raw_rows.append(raw_row)

    # Normalize each row into 192x192 grounded cells
    norm_rows: List[List[bytearray]] = []
    row_metrics: List[Tuple[float, float]] = []
    for r in range(4):
        boost = ROW_HEIGHT_BOOST.get(gid, {}).get(r, 1.0)
        target_h = TARGET_BODY_H * boost
        cells: List[bytearray] = []
        ws: List[int] = []
        hs: List[int] = []
        for c in range(4):
            src_w, src_h, src_buf = raw_rows[r][c]
            cell, nw, nh = place_in_cell(src_w, src_h, src_buf, CELL_W, CELL_H, target_h)
            cells.append(cell)
            ws.append(nw)
            hs.append(nh)
        norm_rows.append(cells)
        row_metrics.append((round(sum(hs) / len(hs), 1), round(sum(ws) / len(ws), 1)))
        print(f"  row {r}: avg visible={row_metrics[-1][1]}w x {row_metrics[-1][0]}h px (sizes={list(zip(ws, hs))})")

    # Pack 6-strip atlas (768x1152):
    #   0: idle_0..3          <- sheet row 0
    #   1: offArena_0..3      <- sheet row 0 (clean pedestal-free calm stance)
    #   2: moveTile_0..3      <- sheet row 1
    #   3: victoryCenter_0..3 <- sheet row 2
    #   4: allyJubilee_0..3   <- sheet row 2 (joyful celebration on ally capture/goal)
    #   5: strike_0..3        <- sheet row 3 (4-beat fatality combat choreography!)
    strip_defs = [
        ("idle", 0),
        ("offArena", 0),
        ("moveTile", 1),
        ("victoryCenter", 2),
        ("allyJubilee", 2),
        ("strike", 3),
    ]

    atlas_w = COLS * CELL_W
    atlas_h = len(strip_defs) * CELL_H
    atlas = bytearray(atlas_w * atlas_h * 4)
    frames_json: Dict[str, Dict] = {}
    measured: Dict[str, Dict[str, float]] = {}
    foot_origin_y = round((CELL_H - FOOT_BOTTOM_MARGIN) / CELL_H, 3)

    for s_idx, (strip_name, src_row) in enumerate(strip_defs):
        dy = s_idx * CELL_H
        for c_idx in range(COLS):
            dx = c_idx * CELL_W
            blit_cell(atlas, atlas_w, norm_rows[src_row][c_idx], CELL_W, CELL_H, dx, dy)
            frames_json[f"{strip_name}_{c_idx}"] = {
                "frame": {"x": dx, "y": dy, "w": CELL_W, "h": CELL_H},
                "rotated": False,
                "trimmed": False,
                "spriteSourceSize": {"x": 0, "y": 0, "w": CELL_W, "h": CELL_H},
                "sourceSize": {"w": CELL_W, "h": CELL_H},
            }
        ch, cw = row_metrics[src_row]
        measured[strip_name] = {
            "cellWidth": CELL_W,
            "cellHeight": CELL_H,
            "contentHeight": ch,
            "contentWidth": cw,
            "footOriginY": foot_origin_y,
        }

    # Save PNG, WebP, JSON
    os.makedirs(OUT_DIR, exist_ok=True)
    png_path = os.path.join(OUT_DIR, f"{gid}-atlas.png")
    webp_path = os.path.join(OUT_DIR, f"{gid}-atlas.webp")
    json_path = os.path.join(OUT_DIR, f"{gid}-atlas.json")

    save_rgba(png_path, atlas_w, atlas_h, atlas)
    save_rgba(webp_path, atlas_w, atlas_h, atlas, ["-quality", "88", "-define", "webp:alpha-quality=95"])

    meta_json = {
        "frames": frames_json,
        "meta": {
            "image": f"{gid}-atlas.webp",
            "format": "RGBA8888",
            "size": {"w": atlas_w, "h": atlas_h},
            "scale": "1",
        },
    }
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump(meta_json, fh, indent=2)

    # Save clean <gid>_idle.png preview (256x256 upscale from idle_0)
    idle_256 = resize_rgba(CELL_W, CELL_H, norm_rows[0][0], 256, 256)
    save_rgba(os.path.join(OUT_DIR, f"{gid}_idle.png"), 256, 256, idle_256)

    # Write QA contact sheet
    write_qa_sheet(gid, norm_rows, ["idle", "moveTile", "victoryCenter", "strike"])

    # If solar-phoenix, also build the 6-frame pedestal-free phoenix-nobase-strip.png (1152x150)
    if gid == "solar-phoenix":
        pw, ph = 192, 150
        p_frames = [
            raw_rows[1][0],  # wingbeat lift
            raw_rows[1][1],  # gliding sweep
            raw_rows[1][2],  # incandescent bank
            raw_rows[3][1],  # meteor winged dive!
            raw_rows[3][2],  # fiery flare burst!
            raw_rows[2][3],  # solar ascension triumph!
        ]
        strip = bytearray(pw * 6 * ph * 4)
        for idx, (fw, fh, fbuf) in enumerate(p_frames):
            cell, _, _ = place_in_cell(fw, fh, fbuf, pw, ph, target_h=132, foot_margin=10, pad_x=6, pad_top=4)
            blit_cell(strip, pw * 6, cell, pw, ph, idx * pw, 0)
        save_rgba(PHOENIX_NOBASE_OUT, pw * 6, ph, strip)
        print(f"[solar-phoenix] Rebuilt pedestal-free {os.path.relpath(PHOENIX_NOBASE_OUT, ROOT)} (1152x150)")

    return measured, norm_rows


def main() -> None:
    all_metrics: Dict[str, Dict[str, Dict[str, float]]] = {}
    for gid in GUARDIAN_ORDER:
        measured, _ = build_guardian(gid)
        all_metrics[gid] = measured

    print("\n=== EXACT MEASURED METRICS JSON ===")
    print(json.dumps(all_metrics, indent=2))
    out_metrics = os.path.join(QA_DIR, "rebuilt-metrics.json")
    os.makedirs(QA_DIR, exist_ok=True)
    with open(out_metrics, "w", encoding="utf-8") as fh:
        json.dump(all_metrics, fh, indent=2)
    print(f"\nSaved metrics -> {out_metrics}")


if __name__ == "__main__":
    main()
