from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
ART = ROOT / "tools/assets/ludo-arena-splash-source.webp"
BRAND = ROOT / "public/assets/brand"

NAVY = (5, 12, 27)
GOLD = (241, 193, 79)
PALE_GOLD = (255, 232, 166)
PURPLE = (112, 66, 189)
COLORS = [(234, 63, 90), (49, 145, 249), (63, 196, 130), (250, 185, 52)]


def draw_die(draw: ImageDraw.ImageDraw, cx: float, cy: float, unit: float, outline_width: int) -> None:
    """Small jeweled 3D die that stays legible at Android splash-icon scale."""
    x = unit * 0.44
    top = [(cx, cy - unit * 0.43), (cx + x, cy - unit * 0.20), (cx, cy + unit * 0.04), (cx - x, cy - unit * 0.20)]
    left = [(cx - x, cy - unit * 0.20), (cx, cy + unit * 0.04), (cx, cy + unit * 0.48), (cx - x, cy + unit * 0.24)]
    right = [(cx, cy + unit * 0.04), (cx + x, cy - unit * 0.20), (cx + x, cy + unit * 0.24), (cx, cy + unit * 0.48)]
    edge = (255, 232, 166, 255)
    draw.polygon(left, fill=(20, 44, 75, 255), outline=edge, width=outline_width)
    draw.polygon(right, fill=(10, 25, 49, 255), outline=edge, width=outline_width)
    draw.polygon(top, fill=(68, 91, 126, 255), outline=edge, width=outline_width)
    pip = max(3, int(unit * 0.055))
    for rx, ry in [(-0.20, -0.20), (0.20, -0.20), (0, -0.08)]:
        px, py = cx + unit * rx, cy + unit * ry
        draw.ellipse((px-pip, py-pip, px+pip, py+pip), fill=(255, 211, 91, 255), outline=(255, 247, 211, 255), width=max(1, outline_width // 2))
    for rx, ry in [(-0.30, -0.08), (-0.30, 0.12)]:
        px, py = cx + unit * rx, cy + unit * ry
        draw.ellipse((px-pip, py-pip, px+pip, py+pip), fill=(255, 211, 91, 255), outline=(255, 247, 211, 255), width=max(1, outline_width // 2))
    px, py = cx + unit * 0.22, cy + unit * 0.02
    draw.ellipse((px-pip, py-pip, px+pip, py+pip), fill=(255, 211, 91, 255), outline=(255, 247, 211, 255), width=max(1, outline_width // 2))


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        Path("C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def make_mark(size: int, transparent: bool = False) -> Image.Image:
    scale = 3
    s = size * scale
    image = Image.new("RGBA", (s, s), (0, 0, 0, 0) if transparent else (*NAVY, 255))
    draw = ImageDraw.Draw(image, "RGBA")
    c = s / 2
    if not transparent:
        for radius in range(s // 2, 0, -2):
            mix = radius / (s / 2)
            color = (int(8 + 8 * mix), int(19 + 13 * mix), int(42 + 22 * mix), 255)
            draw.ellipse((c-radius, c-radius, c+radius, c+radius), fill=color)
        for i in range(24):
            x = ((i * 137) % s)
            y = ((i * 239) % s)
            draw.ellipse((x, y, x + scale, y + scale), fill=(224, 235, 255, 92))

    outer = s * 0.405
    inner = s * 0.335
    draw.ellipse((c-outer, c-outer, c+outer, c+outer), fill=(7, 17, 36, 245), outline=GOLD, width=5*scale)
    draw.ellipse((c-inner, c-inner, c+inner, c+inner), fill=(15, 31, 57, 255), outline=(255, 226, 148, 220), width=2*scale)
    draw.ellipse((c-inner*0.72, c-inner*0.72, c+inner*0.72, c+inner*0.72), fill=(17, 28, 52, 255), outline=(152, 112, 232, 210), width=2*scale)

    # Four elemental jewels form a subtle Ludo cross around the royal crown.
    jewel_r = s * 0.071
    jewel_distance = s * 0.255
    for index, color in enumerate(COLORS):
        angle = (-90 + index * 90) * 3.1415926535 / 180
        x = c + jewel_distance * __import__("math").cos(angle)
        y = c + jewel_distance * __import__("math").sin(angle)
        points = [(x, y-jewel_r), (x+jewel_r*0.72, y), (x, y+jewel_r), (x-jewel_r*0.72, y)]
        points = [(int(px), int(py)) for px, py in points]
        draw.polygon(points, fill=(*color, 255), outline=PALE_GOLD)
        draw.line((x-jewel_r*0.38, y, x, y-jewel_r*0.38), fill=(255, 255, 255, 190), width=2*scale)

    draw_die(draw, c, c + s * 0.015, s * 0.54, 2 * scale)

    if not transparent:
        draw.arc((s*0.14, s*0.14, s*0.86, s*0.86), start=198, end=342, fill=(172, 201, 255, 150), width=2*scale)
    return image.resize((size, size), Image.Resampling.LANCZOS)


def save_splash(width: int, height: int, folder: Path) -> None:
    image = Image.new("RGB", (width, height), NAVY)
    pixels = image.load()
    for y in range(height):
        t = y / max(1, height - 1)
        color = (int(4 + 7*t), int(10 + 8*t), int(24 + 20*t))
        for x in range(width):
            pixels[x, y] = color

    art = Image.open(ART).convert("RGB")
    art.thumbnail((width, int(height * 0.42)), Image.Resampling.LANCZOS)
    art = ImageEnhanceBrightness(art, 0.67)
    y = int(height * 0.49)
    x = (width - art.width) // 2
    art_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    mask = Image.new("L", art.size, 170)
    art_layer.paste(art.convert("RGBA"), (x, y), mask)
    image = Image.alpha_composite(image.convert("RGBA"), art_layer)
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay, "RGBA")
    for yy in range(height):
        edge = max(0.0, (yy / height - 0.44) / 0.56)
        alpha = int(min(190, edge * 170))
        od.line((0, yy, width, yy), fill=(3, 8, 19, alpha))
    image = Image.alpha_composite(image, overlay)

    mark_size = int(width * 0.31)
    mark = make_mark(mark_size)
    image.alpha_composite(mark, ((width-mark_size)//2, int(height*0.15)))
    draw = ImageDraw.Draw(image, "RGBA")
    title = "LUDO ARENA"
    title_font = font(max(32, int(width*0.105)), True)
    sub_font = font(max(14, int(width*0.034)), True)
    def centered(text: str, y_pos: int, selected_font: ImageFont.FreeTypeFont, fill: tuple, spacing: int = 0):
        bbox = draw.textbbox((0, 0), text, font=selected_font, stroke_width=0)
        draw.text(((width-(bbox[2]-bbox[0]))/2, y_pos), text, font=selected_font, fill=fill, stroke_width=1, stroke_fill=(3,8,19,210))
    centered(title, int(height*0.36), title_font, (255, 235, 190, 255))
    centered("BATALHA DOS SEIS GUARDIÕES", int(height*0.425), sub_font, (205, 218, 241, 235))
    draw.rounded_rectangle((width*0.29, height*0.455, width*0.71, height*0.458), radius=4, fill=(*GOLD, 210))
    die_size = min(width * 0.32, height * 0.185)
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow, "RGBA")
    glow_r = die_size * 0.72
    gd.ellipse((width/2-glow_r, height*0.705-glow_r, width/2+glow_r, height*0.705+glow_r), fill=(67, 130, 255, 75))
    glow = glow.filter(ImageFilter.GaussianBlur(max(8, int(width * 0.035))))
    image = Image.alpha_composite(image, glow)
    die_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw_die(ImageDraw.Draw(die_layer, "RGBA"), width / 2, height * 0.70, die_size, max(2, width // 260))
    image = Image.alpha_composite(image, die_layer)

    folder.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(folder / "splash.png", optimize=True)


def ImageEnhanceBrightness(image: Image.Image, factor: float) -> Image.Image:
    from PIL import ImageEnhance
    return ImageEnhance.Brightness(image).enhance(factor)


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    (BRAND / "ludo-arena-mark.svg").write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><radialGradient id="b"><stop stop-color="#172f53"/><stop offset="1" stop-color="#071326"/></radialGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff0b4"/><stop offset=".5" stop-color="#e9b94e"/><stop offset="1" stop-color="#99621e"/></linearGradient></defs><circle cx="64" cy="64" r="60" fill="url(#b)" stroke="#f1c14f" stroke-width="3"/><circle cx="64" cy="64" r="48" fill="none" stroke="#d7b977" stroke-opacity=".8"/><g stroke="#fff0b4" stroke-width="1.5"><path fill="#ea3f5a" d="m64 14 8 12-8 12-8-12z"/><path fill="#318ff9" d="m114 64-12 8-12-8 12-8z"/><path fill="#3fc482" d="m64 114-8-12 8-12 8 12z"/><path fill="#fab934" d="m14 64 12-8 12 8-12 8z"/></g><path fill="#263d5f" stroke="#fff0b4" stroke-width="2" d="m64 39 24 13v29L64 94 40 81V52z"/><path fill="#526b91" stroke="#fff0b4" stroke-width="1.5" d="m64 39 24 13-24 13-24-13z"/><path fill="#172b49" stroke="#fff0b4" stroke-width="1.5" d="m64 65 24-13v29L64 94z"/><g fill="#ffd35b"><circle cx="64" cy="48" r="3"/><circle cx="53" cy="55" r="3"/><circle cx="75" cy="55" r="3"/><circle cx="54" cy="66" r="3"/><circle cx="54" cy="78" r="3"/><circle cx="75" cy="69" r="3"/></g></svg>''', encoding="utf-8")

    master = make_mark(1024)
    foreground = make_mark(432, transparent=True)
    drawable_nodpi = RES / "drawable-nodpi"
    drawable_nodpi.mkdir(parents=True, exist_ok=True)
    make_mark(512).save(drawable_nodpi / "splash_icon.png", optimize=True)
    branding = Image.new("RGBA", (720, 140), (0, 0, 0, 0))
    brand_draw = ImageDraw.Draw(branding, "RGBA")
    brand_font = font(64, True)
    brand_text = "LUDO  ARENA"
    brand_box = brand_draw.textbbox((0, 0), brand_text, font=brand_font, stroke_width=0)
    brand_draw.text(((720 - (brand_box[2]-brand_box[0]))/2, 28), brand_text, font=brand_font, fill=(255, 235, 190, 255), stroke_width=2, stroke_fill=(4, 10, 24, 255))
    brand_draw.rounded_rectangle((220, 112, 500, 118), radius=4, fill=(*GOLD, 230))
    branding.save(drawable_nodpi / "splash_branding.png", optimize=True)
    for density, pixel_size in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
        directory = RES / f"mipmap-{density}"
        directory.mkdir(parents=True, exist_ok=True)
        icon = master.resize((pixel_size, pixel_size), Image.Resampling.LANCZOS)
        icon.save(directory / "ic_launcher.png", optimize=True)
        icon.save(directory / "ic_launcher_round.png", optimize=True)
        fg_size = {"mdpi":108,"hdpi":162,"xhdpi":216,"xxhdpi":324,"xxxhdpi":432}[density]
        foreground.resize((fg_size, fg_size), Image.Resampling.LANCZOS).save(directory / "ic_launcher_foreground.png", optimize=True)

    for name, dims in {
        "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280), "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920), "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480), "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960), "drawable-land-xxxhdpi": (1920, 1280),
    }.items():
        save_splash(*dims, RES / name)
    save_splash(480, 320, RES / "drawable")


if __name__ == "__main__":
    main()
