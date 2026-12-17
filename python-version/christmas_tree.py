#!/usr/bin/env python3
"""
christmas_tree.py — rotating 3D ASCII Christmas tree in your terminal.

Pure Python, no libraries to install. Just run:

    python christmas_tree.py

Options:
    python christmas_tree.py --frames 90    # stop after 90 frames
    python christmas_tree.py --points 6000  # fewer/more glyphs

Press Ctrl+C to stop. Merry Christmas!
"""

import argparse
import math
import random
import sys
import time

GLYPHS = "****####%%XW"
GARLAND_GLYPHS = "#%&@+="
LIGHT_COLORS = [196, 51, 231, 226, 213, 141]  # ANSI 256-colour codes
GREENS = [22, 28, 34, 40, 46, 82, 118, 157]
GOLD = [130, 178, 220, 229]

WIDTH, HEIGHT = 104, 44
RESET = "\033[0m"


def build_points(count):
    points = []
    for _ in range(count):
        t = 1 - math.sqrt(random.random())          # denser near the base
        a = random.uniform(0, math.tau)
        r = (1 - t) * 24 * random.uniform(0.7, 1.0)
        points.append((t, a, r, random.choice(GLYPHS), "leaf", random.random()))
    for i in range(700):                            # golden garland helix
        t = i / 700
        a = t * math.tau * 5
        points.append((t, a, (1 - t) * 25, random.choice(GARLAND_GLYPHS), "garland", random.random()))
    for _ in range(105):                            # twinkling lights
        t = 1 - math.sqrt(random.random())
        a = random.uniform(0, math.tau)
        points.append((t, a, (1 - t) * 25, "o", "light", random.random()))
    return points


def render(points, angle, growth, elapsed):
    grid = [[" "] * WIDTH for _ in range(HEIGHT)]
    colors = [[None] * WIDTH for _ in range(HEIGHT)]
    depth = [[1e9] * WIDTH for _ in range(HEIGHT)]

    cx, base_y, tree_h = WIDTH // 2, HEIGHT - 5, HEIGHT - 10
    cos_a, sin_a = math.cos(angle), math.sin(angle)

    # starfield + snow
    rng = random.Random(42)
    for _ in range(90):
        x, y = rng.randrange(WIDTH), rng.randrange(HEIGHT - 8)
        if grid[y][x] == " ":
            grid[y][x] = "." if rng.random() < 0.8 else "+"
            colors[y][x] = 189
    for i in range(70):
        x = (i * 37 + int(elapsed * (6 + i % 5))) % WIDTH
        y = (i * 13 + int(elapsed * (3 + i % 4))) % (HEIGHT - 3)
        grid[y][x] = "*"
        colors[y][x] = 231

    projected = []
    for t, a, r, glyph, kind, shade in points:
        if t > growth:
            continue
        x3, z3 = math.cos(a) * r, math.sin(a) * r
        rx = x3 * cos_a - z3 * sin_a
        rz = x3 * sin_a + z3 * cos_a
        scale = 90 / (90 + rz)
        sx = int(cx + rx * scale * 1.35)
        sy = int(base_y - t * tree_h)
        projected.append((rz, sx, sy, glyph, kind, shade, t))

    for rz, sx, sy, glyph, kind, shade, t in sorted(projected, key=lambda p: -p[0]):
        if not (0 <= sx < WIDTH and 0 <= sy < HEIGHT):
            continue
        if rz >= depth[sy][sx]:   # a nearer glyph already owns this cell
            continue
        depth[sy][sx] = rz
        near = 0.5 - rz / 70
        shimmer = 0.5 + 0.5 * math.sin(elapsed * 3 + shade * 6.28)
        if kind == "light":
            colors[sy][sx] = LIGHT_COLORS[int(shade * len(LIGHT_COLORS)) % len(LIGHT_COLORS)]
        elif kind == "garland":
            colors[sy][sx] = GOLD[min(3, max(0, int(near * 2.4 + shimmer)))]
        else:
            colors[sy][sx] = GREENS[min(7, max(0, int(near * 4.6 + shade * 2.2 + shimmer)))]
        grid[sy][sx] = glyph

    # glowing star
    star_y = base_y - tree_h - 2
    for dy, row in enumerate(["  *  ", " *** ", "*****", " *** ", "  *  "]):
        for dx, ch in enumerate(row):
            if ch != " " and 0 <= star_y + dy < HEIGHT:
                grid[star_y + dy][cx - 2 + dx] = ch
                colors[star_y + dy][cx - 2 + dx] = 220

    # trunk + gifts
    for i, ch in enumerate("|:;.|"):
        grid[base_y + 1][cx - 2 + i] = ch
        colors[base_y + 1][cx - 2 + i] = 130
    gift_rows = [" * * ", "#####", "#+++#", "#####"]
    for gx, color in [(cx - 26, 196), (cx - 15, 51), (cx + 11, 46), (cx + 21, 220)]:
        for dy, row in enumerate(gift_rows):
            for dx, ch in enumerate(row):
                if ch != " ":
                    grid[base_y + dy][gx + dx] = ch
                    colors[base_y + dy][gx + dx] = color

    lines = []
    for y in range(HEIGHT):
        line, current = [], None
        for x in range(WIDTH):
            c = colors[y][x]
            if c != current:
                line.append(RESET if c is None else f"\033[38;5;{c}m")
                current = c
            line.append(grid[y][x])
        lines.append("".join(line) + RESET)
    hud = f"christmas_tree   {int(math.degrees(angle) % 360)}°   lights 105   gifts 6"
    return "\n".join(lines) + f"\n\033[38;5;103m{hud}{RESET}"


def main():
    parser = argparse.ArgumentParser(description="ASCII Christmas tree")
    parser.add_argument("--frames", type=int, default=0, help="stop after N frames (0 = forever)")
    parser.add_argument("--points", type=int, default=7000, help="foliage glyph count")
    args = parser.parse_args()

    points = build_points(args.points)
    start = time.time()
    frame = 0
    try:
        while True:
            elapsed = time.time() - start
            growth = min(1.0, max(0.0, (elapsed - 0.35) / 2.15))
            output = render(points, elapsed * 0.38, growth, elapsed)
            if frame == 0:
                sys.stdout.write("\033[2J")
            sys.stdout.write("\033[H" + output + "\n")
            sys.stdout.flush()
            frame += 1
            if args.frames and frame >= args.frames:
                break
            time.sleep(1 / 30)
    except KeyboardInterrupt:
        pass
    print("\nMerry Christmas! Ho ho ho!")


if __name__ == "__main__":
    main()
