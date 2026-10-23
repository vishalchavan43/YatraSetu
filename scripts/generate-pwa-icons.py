#!/usr/bin/env python3
"""Generate crisp standalone PNG & SVG PWA icons for YatraSetu without external dependencies."""
import math
import os
import struct
import zlib

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "public", "icons")
os.makedirs(OUT_DIR, exist_ok=True)


def write_png(path: str, width: int, height: int, rgba_bytes: bytearray) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw_rows), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render_icon(size: int) -> bytearray:
    buf = bytearray(size * size * 4)
    navy = (15, 33, 55, 255)
    saffron = (224, 114, 34, 255)
    cream = (252, 250, 247, 255)
    cx = cy = (size - 1) / 2.0

    for y in range(size):
        ny = y / size
        for x in range(size):
            nx = x / size
            color = navy

            # North compass diamond accent near top center
            if abs(nx - 0.5) + abs(ny - 0.24) < 0.075:
                color = saffron

            # Bridge deck bar ("Setu")
            if 0.16 <= nx <= 0.84 and 0.43 <= ny <= 0.49:
                color = saffron

            # Three classical bridge arches supporting the Setu
            for acx in (0.31, 0.50, 0.69):
                dist = math.hypot((nx - acx) / 0.095, (ny - 0.63) / 0.14)
                if ny <= 0.63 and ny >= 0.48:
                    if dist >= 0.62 and abs(nx - acx) <= 0.105:
                        color = saffron
                    elif dist < 0.62:
                        color = navy

            # River ripple line below arches
            wave_y = 0.74 + 0.022 * math.sin(nx * math.pi * 5.0)
            if 0.18 <= nx <= 0.82 and abs(ny - wave_y) < 0.022:
                color = cream

            idx = (y * size + x) * 4
            buf[idx : idx + 4] = bytes(color)
    return buf


SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="14" fill="#0f2137"/>
  <polygon points="32,10 36.5,15.5 32,21 27.5,15.5" fill="#e07222"/>
  <path d="M10 28H54V33H49V42H43V37.5C43 35 41 33 38.5 33C36 33 34 35 34 37.5V42H30V37.5C30 35 28 33 25.5 33C23 33 21 35 21 37.5V42H15V33H10V28Z" fill="#e07222"/>
  <path d="M12 49C17 46.5 21 51.5 26 49C31 46.5 35 51.5 40 49C45 46.5 49 51.5 52 49" stroke="#fcfaf7" stroke-width="3" stroke-linecap="round"/>
</svg>
"""

with open(os.path.join(OUT_DIR, "yatrasetu-icon.svg"), "w", encoding="utf-8") as svg_file:
    svg_file.write(SVG)

write_png(os.path.join(OUT_DIR, "icon-192.png"), 192, 192, render_icon(192))
write_png(os.path.join(OUT_DIR, "icon-512.png"), 512, 512, render_icon(512))
print("Generated PWA icons in", OUT_DIR)
