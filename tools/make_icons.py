"""Draw the Home Screen icons with the standard library only.

One set per character: icon-* (Sniper, a crosshair), dyme-* (a coiled whip), bard-* (a gear with a music note),
zenik-* (a pipe) and victor-* (a stitched lightning bolt).

Usage: python tools/make_icons.py    (writes every set to icons/, at 180, 192 and 512 px)
"""
import math
import os
import struct
import zlib

BACKGROUND = (29, 42, 69)
RING = (241, 239, 232)
DOT = (226, 87, 76)

DYME_BACKGROUND = (56, 26, 48)
BARD_BACKGROUND = (60, 42, 20)
ZENIK_BACKGROUND = (36, 36, 42)
VICTOR_BACKGROUND = (24, 48, 42)


def bezier(p0, p1, p2, p3, steps=14):
    """Points along a cubic curve."""
    points = []
    for i in range(steps + 1):
        t = i / steps
        weights = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
        points.append(tuple(sum(w * p[axis] for w, p in zip(weights, (p0, p1, p2, p3))) for axis in (0, 1)))
    return points


# All shapes below are fractions of the icon: (0, 0) is the top left corner, (1, 1) the bottom right.
# The whip: a spiral from its tip outward, then a straight end into the handle.
WHIP_COIL = [
    (0.47 + (0.055 + 0.0072 * i) * math.cos(0.2 * i), 0.43 + (0.055 + 0.0072 * i) * math.sin(0.2 * i)) for i in range(36)
] + [(0.70, 0.72)]
WHIP_HANDLE = [(0.70, 0.72), (0.82, 0.86)]
PIPE_BOWL = [(0.20, 0.54), (0.42, 0.54), (0.41, 0.70), (0.37, 0.775), (0.25, 0.775), (0.21, 0.70)]
PIPE_STEM = bezier((0.36, 0.74), (0.52, 0.80), (0.62, 0.58), (0.86, 0.44))
PIPE_SMOKE = bezier((0.30, 0.42), (0.18, 0.34), (0.44, 0.27), (0.31, 0.13))
# Corners of the bolt, then the stitches across it (left, right, middle height), as fractions of the icon.
BOLT = [(0.58, 0.12), (0.26, 0.55), (0.46, 0.55), (0.40, 0.88), (0.74, 0.42), (0.53, 0.42)]
STITCHES = [(0.36, 0.62, 0.30), (0.34, 0.66, 0.485), (0.34, 0.60, 0.67)]


def crosshair(x, y, size):
    c = (size - 1) / 2
    dx, dy = x - c, y - c
    r = math.hypot(dx, dy)
    s = size
    if r < 0.05 * s:
        return DOT
    if abs(r - 0.31 * s) < 0.03 * s:
        return RING
    on_cross = (abs(dx) < 0.02 * s or abs(dy) < 0.02 * s) and 0.12 * s < r < 0.42 * s
    return RING if on_cross else BACKGROUND


def inside(px, py, corners):
    result = False
    for (x1, y1), (x2, y2) in zip(corners, corners[1:] + corners[:1]):
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
            result = not result
    return result


def distance(px, py, line):
    """Shortest distance from a point to a line of joined segments."""
    best = math.inf
    for (x1, y1), (x2, y2) in zip(line, line[1:]):
        dx, dy = x2 - x1, y2 - y1
        t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(px - x1 - t * dx, py - y1 - t * dy))
    return best


def coiled_whip(x, y, size):
    px, py = x / (size - 1), y / (size - 1)
    if distance(px, py, WHIP_HANDLE) < 0.042:
        return DOT
    return RING if distance(px, py, WHIP_COIL) < 0.021 else DYME_BACKGROUND


def music_note(px, py):
    head = ((px - 0.442) / 0.065) ** 2 + ((py - 0.615) / 0.049) ** 2 < 1
    stem = abs(px - 0.496) < 0.0126 and 0.342 < py < 0.615
    flag = inside(px, py, [(0.483, 0.342), (0.605, 0.426), (0.605, 0.50), (0.483, 0.421)])
    return head or stem or flag


def gear_and_note(x, y, size):
    px, py = x / (size - 1), y / (size - 1)
    if music_note(px, py):
        return DOT
    r, angle = math.hypot(px - 0.5, py - 0.5), math.atan2(py - 0.5, px - 0.5)
    tooth = 0.30 < r < 0.41 and math.cos(8 * angle) > 0.25 + (r - 0.32) * 2
    return RING if 0.245 < r < 0.325 or tooth else BARD_BACKGROUND


def smoking_pipe(x, y, size):
    px, py = x / (size - 1), y / (size - 1)
    if 0.21 < px < 0.41 and 0.47 < py < 0.525:
        return DOT
    solid = inside(px, py, PIPE_BOWL) or distance(px, py, PIPE_STEM) < 0.026 or distance(px, py, PIPE_SMOKE) < 0.014
    return RING if solid else ZENIK_BACKGROUND


def stitched_bolt(x, y, size):
    px, py = x / (size - 1), y / (size - 1)
    if any(left <= px <= right and abs(py - middle) < 0.014 for left, right, middle in STITCHES):
        return DOT
    return RING if inside(px, py, BOLT) else VICTOR_BACKGROUND


def png(size, pixel):
    rows = b"".join(
        b"\x00" + b"".join(bytes(pixel(x, y, size)) + b"\xff" for x in range(size)) for y in range(size)
    )

    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


def main():
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")
    os.makedirs(out, exist_ok=True)
    icons = {"icon": crosshair, "dyme": coiled_whip, "bard": gear_and_note, "zenik": smoking_pipe, "victor": stitched_bolt}
    for name, pixel in icons.items():
        for size in (180, 192, 512):
            with open(os.path.join(out, f"{name}-{size}.png"), "wb") as f:
                f.write(png(size, pixel))
            print(f"icons/{name}-{size}.png")


if __name__ == "__main__":
    main()
