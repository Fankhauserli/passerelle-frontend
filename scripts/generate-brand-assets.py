#!/usr/bin/env python3
"""Generate Swiss Editorial app icons & splash screens for Android/iOS Capacitor."""
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAPER = (0xF6, 0xF3, 0xEC, 0xFF)
INK = (0x1A, 0x19, 0x17, 0xFF)
VERMILION = (0xC2, 0x3B, 0x22, 0xFF)
PRUSSIAN = (0x2E, 0x52, 0x7D, 0xFF)


def make_png(width: int, height: int, draw_fn) -> bytes:
    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter byte
        for x in range(width):
            r, g, b, a = draw_fn(x, y, width, height)
            raw.extend((r, g, b, a))

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )


def swiss_mark(x: int, y: int, w: int, h: int, pad_ratio: float = 0.14):
    # Normalize around centered square
    side = min(w, h)
    ox = (w - side) / 2
    oy = (h - side) / 2
    nx = (x - ox) / side
    ny = (y - oy) / side
    if nx < pad_ratio or nx > 1 - pad_ratio or ny < pad_ratio or ny > 1 - pad_ratio:
        return PAPER
    # Map inner square to 0..1
    u = (nx - pad_ratio) / (1 - 2 * pad_ratio)
    v = (ny - pad_ratio) / (1 - 2 * pad_ratio)
    # Thin outer ink hairline
    t = 0.045
    if u < t or u > 1 - t or v < t or v > 1 - t:
        return INK
    # Vermilion vertical bar on left
    if 0.16 <= u <= 0.38 and 0.16 <= v <= 0.84:
        return VERMILION
    # Three Swiss typographic bars on right
    if 0.48 <= u <= 0.84 and 0.16 <= v <= 0.32:
        return INK
    if 0.48 <= u <= 0.76 and 0.42 <= v <= 0.58:
        return INK
    if 0.48 <= u <= 0.62 and 0.68 <= v <= 0.84:
        return PRUSSIAN
    return PAPER


def write_png(path: str, w: int, h: int, pad_ratio: float = 0.14):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(make_png(w, h, lambda x, y, ww, hh: swiss_mark(x, y, ww, hh, pad_ratio)))


def main():
    # Android launcher icons (standard mipmaps)
    android_res = os.path.join(ROOT, "android", "app", "src", "main", "res")
    if os.path.isdir(android_res):
        densities = {
            "mipmap-mdpi": 48,
            "mipmap-hdpi": 72,
            "mipmap-xhdpi": 96,
            "mipmap-xxhdpi": 144,
            "mipmap-xxxhdpi": 192,
        }
        for folder, size in densities.items():
            write_png(os.path.join(android_res, folder, "ic_launcher.png"), size, size, 0.12)
            write_png(os.path.join(android_res, folder, "ic_launcher_round.png"), size, size, 0.12)
            write_png(os.path.join(android_res, folder, "ic_launcher_foreground.png"), size, size, 0.22)
        # Splash screens
        write_png(os.path.join(android_res, "drawable", "splash.png"), 480, 800, 0.34)
        for folder, (w, h) in {
            "drawable-port-hdpi": (480, 800),
            "drawable-port-xhdpi": (720, 1280),
            "drawable-land-hdpi": (800, 480),
            "drawable-land-xhdpi": (1280, 720),
        }.items():
            write_png(os.path.join(android_res, folder, "splash.png"), w, h, 0.34)
    # iOS app icon
    ios_icon = os.path.join(
        ROOT, "ios", "App", "App", "Assets.xcassets", "AppIcon.appiconset", "AppIcon-512@2x.png"
    )
    if os.path.isdir(os.path.dirname(ios_icon)):
        write_png(ios_icon, 1024, 1024, 0.12)
    print("Generated Swiss Editorial brand icons and splash screens.")


if __name__ == "__main__":
    main()
