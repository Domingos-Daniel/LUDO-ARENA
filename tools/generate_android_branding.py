from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
ART = ROOT / "public/assets/arena/exotic_realms_arena.png"
BRAND = ROOT / "public/assets/brand"

NAVY = (5, 12, 27)
GOLD = (241, 193, 79)
PALE_GOLD = (255, 232, 166)
PURPLE = (112, 66, 189)
COLORS = [(234, 63, 90), (49, 145, 249), (63, 196, 130), (250, 185, 52)]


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

    # Crown silhouette, with a strong central point and sculpted gold band.
    crown_w = s * 0.37
    crown_h = s * 0.25
    left = c - crown_w / 2
    top = c - crown_h * 0.24
    points = [
        (left, top + crown_h*0.14), (left+crown_w*0.22, top+crown_h*0.56),
        (left+crown_w*0.31, top+crown_h*0.02), (c, top+crown_h*0.34),
        (left+crown_w*0.69, top+crown_h*0.02), (left+crown_w*0.78, top+crown_h*0.56),
        (left+crown_w, top+crown_h*0.14), (left+crown_w*0.89, top+crown_h),
        (left+crown_w*0.11, top+crown_h),
    ]
    points = [(int(x), int(y)) for x, y in points]
    draw.polygon(points, fill=(235, 181, 58, 255), outline=(255, 233, 173, 255))
    draw.rounded_rectangle((left+crown_w*0.12, top+crown_h*0.75, left+crown_w*0.88, top+crown_h*0.96), radius=4*scale, fill=(255, 218, 114, 255), outline=(147, 93, 30, 255), width=2*scale)
    for x, color in [(left+crown_w*0.12, COLORS[0]), (c, (188, 230, 255)), (left+crown_w*0.88, COLORS[3])]:
        r = 5*scale
        draw.ellipse((x-r, top+crown_h*0.89-r, x+r, top+crown_h*0.89+r), fill=(*color, 255), outline=(255, 242, 196, 255), width=2*scale)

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

    folder.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(folder / "splash.png", optimize=True)


def ImageEnhanceBrightness(image: Image.Image, factor: float) -> Image.Image:
    from PIL import ImageEnhance
    return ImageEnhance.Brightness(image).enhance(factor)


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    (BRAND / "ludo-arena-mark.svg").write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><radialGradient id="b"><stop stop-color="#172f53"/><stop offset="1" stop-color="#071326"/></radialGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff0b4"/><stop offset=".5" stop-color="#e9b94e"/><stop offset="1" stop-color="#99621e"/></linearGradient></defs><circle cx="64" cy="64" r="60" fill="url(#b)" stroke="#f1c14f" stroke-width="3"/><circle cx="64" cy="64" r="48" fill="none" stroke="#d7b977" stroke-opacity=".8"/><g stroke="#fff0b4" stroke-width="1.5"><path fill="#ea3f5a" d="m64 14 8 12-8 12-8-12z"/><path fill="#318ff9" d="m114 64-12 8-12-8 12-8z"/><path fill="#3fc482" d="m64 114-8-12 8-12 8 12z"/><path fill="#fab934" d="m14 64 12-8 12 8-12 8z"/></g><path fill="url(#g)" stroke="#fff0b4" stroke-width="2" d="m43 68 4-22 12 11 5-23 7 23 12-11 4 22-5 18H48z"/><path fill="#fce29a" d="M48 76h32v8H48z"/><circle cx="64" cy="57" r="3" fill="#7ed6ff"/></svg>''', encoding="utf-8")

    master = make_mark(1024)
    foreground = make_mark(432, transparent=True)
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
