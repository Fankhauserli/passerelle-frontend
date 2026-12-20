#!/usr/bin/env python3
"""Generate Passerelle 2027 ("Der Faden") app icons and splash screens.

Palette is Fog & Pine from DESIGN.md / src/routes/layout.css:
  fog   #E5ECE7   paper #F1F0E4   pine  #0E2D2B
  sage  #3F6F63   pale sage #9FC9B8
  dark background #08110F, dark surface #101B18, dark foreground #F1ECDF

Outputs:
  android/app/src/main/res/mipmap-*/ic_launcher*.png (legacy + adaptive foreground)
  android/app/src/main/res/drawable*/splash.png (light) and
  android/app/src/main/res/drawable*-night*/splash.png (dark)
  ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png (light),
  AppIcon-512@2x-dark.png (dark) and AppIcon-512@2x-tinted.png (tinted)
  ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732*.png (light + dark)
  ios/App/App/Assets.xcassets/Splash.imageset/Contents.json

Pure Python (no Pillow/ImageMagick dependency), deterministic output.
"""
import json
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# --- Fog & Pine palette (public design tokens) ---------------------------------
FOG = (0xE5, 0xEC, 0xE7, 0xFF)
PAPER = (0xF1, 0xF0, 0xE4, 0xFF)
PINE = (0x0E, 0x2D, 0x2B, 0xFF)
SAGE = (0x3F, 0x6F, 0x63, 0xFF)
PALE_SAGE = (0x9F, 0xC9, 0xB8, 0xFF)
DARK_BG = (0x08, 0x11, 0x0F, 0xFF)
DARK_SURFACE = (0x10, 0x1B, 0x18, 0xFF)
DARK_FG = (0xF1, 0xEC, 0xDF, 0xFF)
TRANSPARENT = (0x00, 0x00, 0x00, 0x00)

LIGHT_THEME = {
    "background": FOG,
    "tile": PAPER,
    "hairline": PINE,
    "accent": SAGE,
    "bar1": PINE,
    "bar2": PINE,
    "bar3": SAGE,
}

DARK_THEME = {
    "background": DARK_BG,
    "tile": DARK_SURFACE,
    "hairline": PALE_SAGE,
    "accent": PALE_SAGE,
    "bar1": DARK_FG,
    "bar2": DARK_FG,
    "bar3": PALE_SAGE,
}

# iOS 18 tinted appearance: grayscale luminance map (system applies the user's
# tint colour). Values follow the dark palette's luminance and stay opaque.
TINTED_THEME = {
    "background": (0x0A, 0x0A, 0x0A, 0xFF),
    "tile": (0x19, 0x19, 0x19, 0xFF),
    "hairline": (0xF0, 0xF0, 0xF0, 0xFF),
    "accent": (0xBF, 0xBF, 0xBF, 0xFF),
    "bar1": (0xFF, 0xFF, 0xFF, 0xFF),
    "bar2": (0xEC, 0xEC, 0xEC, 0xFF),
    "bar3": (0xC9, 0xC9, 0xC9, 0xFF),
}


def mark_layers(width: int, height: int, theme: dict, pad_ratio: float):
    """Return axis-aligned rectangles for the Swiss editorial brand mark.

    Shape is preserved from the original mark: thin outer hairline square,
    vertical accent bar on the left, three horizontal typographic bars on the
    right (the third shorter). Colors use only the Fog & Pine palette.
    """
    side = min(width, height)
    ox = (width - side) / 2.0
    oy = (height - side) / 2.0
    x0 = ox + pad_ratio * side
    x1 = ox + (1.0 - pad_ratio) * side
    y0 = oy + pad_ratio * side
    y1 = oy + (1.0 - pad_ratio) * side
    tw = x1 - x0
    th = y1 - y0

    def box(u0: float, v0: float, u1: float, v1: float, color):
        return (
            int(round(x0 + u0 * tw)),
            int(round(y0 + v0 * th)),
            int(round(x0 + u1 * tw)),
            int(round(y0 + v1 * th)),
            color,
        )

    # Paper/dark-surface tile with hairline frame.
    layers = [
        (int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1)), theme["tile"]),
    ]
    t = 0.045
    layers.extend(
        [
            box(0.0, 0.0, 1.0, t, theme["hairline"]),
            box(0.0, 1.0 - t, 1.0, 1.0, theme["hairline"]),
            box(0.0, t, t, 1.0 - t, theme["hairline"]),
            box(1.0 - t, t, 1.0, 1.0 - t, theme["hairline"]),
            # Left vertical accent bar.
            box(0.16, 0.16, 0.38, 0.84, theme["accent"]),
            # Three horizontal bars on the right.
            box(0.48, 0.16, 0.84, 0.32, theme["bar1"]),
            box(0.48, 0.42, 0.76, 0.58, theme["bar2"]),
            box(0.48, 0.68, 0.62, 0.84, theme["bar3"]),
        ]
    )
    return layers


def encode_png(width: int, height: int, rows: list, opaque: bool) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    color_type = 2 if opaque else 6  # RGB or RGBA
    ihdr = struct.pack(">IIBBBBB", width, height, 8, color_type, 0, 0, 0)
    raw = bytearray()
    for row in rows:
        raw.append(0)  # filter type: None
        raw.extend(row)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )


def render_png(
    path: str,
    width: int,
    height: int,
    background,
    layers,
    *,
    opaque: bool = True,
    circle_mask: bool = False,
) -> None:
    """Render layered rectangles row-by-row and write a PNG."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    stride = 3 if opaque else 4
    bg_bytes = bytes(background[:stride])
    prepared = [(x0, y0, x1, y1, bytes(color[:stride])) for x0, y0, x1, y1, color in layers]
    rows = []
    for y in range(height):
        row = bytearray(bg_bytes * width)
        for x0, y0, x1, y1, color in prepared:
            if y0 <= y < y1:
                xa = max(0, x0)
                xb = min(width, x1)
                if xb > xa:
                    row[xa * stride : xb * stride] = color * (xb - xa)
        if circle_mask:
            # Transparent corners outside the centred circle (RGBA only).
            cx = width / 2.0
            cy = height / 2.0
            r = min(width, height) / 2.0
            dy = y + 0.5 - cy
            if abs(dy) >= r:
                row = bytearray(b"\x00" * (width * 4))
            else:
                dx = math.sqrt(max(0.0, r * r - dy * dy))
                left = max(0, int(math.ceil(cx - dx - 0.5)))
                right = min(width, int(math.floor(cx + dx - 0.5)) + 1)
                if left > right:
                    left = right = 0
                if left > 0:
                    row[: left * 4] = b"\x00" * (left * 4)
                if right < width:
                    row[right * 4 :] = b"\x00" * ((width - right) * 4)
        rows.append(row)
    with open(path, "wb") as f:
        f.write(encode_png(width, height, rows, opaque))


def write_square_icon(path: str, size: int, theme: dict) -> None:
    """Legacy / iOS launcher icon: fog background + paper tile + brand mark."""
    render_png(
        path,
        size,
        size,
        theme["background"],
        mark_layers(size, size, theme, 0.12),
        opaque=True,
    )


def write_round_icon(path: str, size: int, theme: dict) -> None:
    """Legacy Android round icon: circular fog background, transparent corners."""
    render_png(
        path,
        size,
        size,
        theme["background"],
        mark_layers(size, size, theme, 0.19),
        opaque=False,
        circle_mask=True,
    )


def write_adaptive_foreground(path: str, size: int, theme: dict) -> None:
    """Android adaptive icon foreground (108dp canvas, transparent outside tile)."""
    render_png(
        path,
        size,
        size,
        TRANSPARENT,
        mark_layers(size, size, theme, 0.29),
        opaque=False,
    )


def write_splash(path: str, width: int, height: int, theme: dict) -> None:
    """Full-bleed native splash: theme background + centred brand mark."""
    render_png(
        path,
        width,
        height,
        theme["background"],
        mark_layers(width, height, theme, 0.34),
        opaque=True,
    )


def ios_splash_contents() -> dict:
    def entry(filename: str, scale: str, dark: bool = False) -> dict:
        item = {"filename": filename, "idiom": "universal", "scale": scale}
        if dark:
            item["appearances"] = [{"appearance": "luminosity", "value": "dark"}]
        return item

    return {
        "images": [
            entry("splash-2732x2732-2.png", "1x"),
            entry("splash-2732x2732-1.png", "2x"),
            entry("splash-2732x2732.png", "3x"),
            entry("splash-2732x2732-2-dark.png", "1x", dark=True),
            entry("splash-2732x2732-1-dark.png", "2x", dark=True),
            entry("splash-2732x2732-dark.png", "3x", dark=True),
        ],
        "info": {"author": "xcode", "version": 1},
    }


def main() -> None:
    # Android launcher icons (legacy mipmaps + adaptive foreground).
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
            target = os.path.join(android_res, folder)
            write_square_icon(os.path.join(target, "ic_launcher.png"), size, LIGHT_THEME)
            write_round_icon(os.path.join(target, "ic_launcher_round.png"), size, LIGHT_THEME)
            # Adaptive foreground canvas is 108dp; density buckets 48dp-based.
            foreground_size = size * 108 // 48
            write_adaptive_foreground(
                os.path.join(target, "ic_launcher_foreground.png"),
                foreground_size,
                LIGHT_THEME,
            )

        # Splash screens: light drawables plus density/orientation night variants.
        splash_sizes = {
            "drawable": (480, 800),
            "drawable-port-mdpi": (320, 480),
            "drawable-port-hdpi": (480, 800),
            "drawable-port-xhdpi": (720, 1280),
            "drawable-port-xxhdpi": (960, 1600),
            "drawable-port-xxxhdpi": (1280, 1920),
            "drawable-land-mdpi": (480, 320),
            "drawable-land-hdpi": (800, 480),
            "drawable-land-xhdpi": (1280, 720),
            "drawable-land-xxhdpi": (1600, 960),
            "drawable-land-xxxhdpi": (1920, 1280),
        }
        for folder, (w, h) in splash_sizes.items():
            write_splash(os.path.join(android_res, folder, "splash.png"), w, h, LIGHT_THEME)
            if folder == "drawable":
                night_folder = "drawable-night"
            else:
                prefix, rest = folder.split("-", 1)
                parts = rest.split("-")
                # ORIENTATION-night-DENSITY keeps Android qualifier precedence.
                if parts[0] in ("port", "land"):
                    night_folder = f"{prefix}-{parts[0]}-night-{'-'.join(parts[1:])}"
                else:
                    night_folder = f"{prefix}-night-{rest}"
            write_splash(
                os.path.join(android_res, night_folder, "splash.png"), w, h, DARK_THEME
            )

    # iOS app icons (1024x1024, opaque): light, dark and iOS 18 tinted appearances.
    assets = os.path.join(ROOT, "ios", "App", "App", "Assets.xcassets")
    ios_icon_dir = os.path.join(assets, "AppIcon.appiconset")
    if os.path.isdir(ios_icon_dir):
        write_square_icon(os.path.join(ios_icon_dir, "AppIcon-512@2x.png"), 1024, LIGHT_THEME)
        write_square_icon(
            os.path.join(ios_icon_dir, "AppIcon-512@2x-dark.png"), 1024, DARK_THEME
        )
        write_square_icon(
            os.path.join(ios_icon_dir, "AppIcon-512@2x-tinted.png"), 1024, TINTED_THEME
        )

    # iOS splash imageset: light + dark appearance variants (universal 1x/2x/3x).
    ios_splash_dir = os.path.join(assets, "Splash.imageset")
    if os.path.isdir(ios_splash_dir):
        splash_files = [
            ("splash-2732x2732-2.png", "splash-2732x2732-2-dark.png"),
            ("splash-2732x2732-1.png", "splash-2732x2732-1-dark.png"),
            ("splash-2732x2732.png", "splash-2732x2732-dark.png"),
        ]
        for light_name, dark_name in splash_files:
            write_splash(os.path.join(ios_splash_dir, light_name), 2732, 2732, LIGHT_THEME)
            write_splash(os.path.join(ios_splash_dir, dark_name), 2732, 2732, DARK_THEME)
        with open(os.path.join(ios_splash_dir, "Contents.json"), "w", encoding="utf-8") as f:
            json.dump(ios_splash_contents(), f, indent=2)
            f.write("\n")

    print("Generated Fog & Pine brand icons and light/dark splash screens.")


if __name__ == "__main__":
    main()
