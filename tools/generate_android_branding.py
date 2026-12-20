from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
ART = ROOT / "tools/assets/ludo-arena-splash-source.png"
ICON_SOURCE = ROOT / "tools/assets/ludo-arena-app-icon-source.png"
BRAND = ROOT / "public/assets/brand"

NAVY = (5, 12, 27)
GOLD = (241, 193, 79)
def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        Path("C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def save_splash(width: int, height: int, folder: Path) -> None:
    source = Image.open(ART).convert("RGB")
    target_ratio = width / height
    source_ratio = source.width / source.height
    if target_ratio > source_ratio * 1.18:
        # Preserve the supplied vertical composition on landscape launchers;
        # use a dark, softened crop only as the side fill.
        background = ImageOps.fit(source, (width, height), centering=(0.5, 0.43))
        background = ImageOps.colorize(ImageOps.grayscale(background), black="#10151c", white="#353c44")
        image = background.filter(ImageFilter.GaussianBlur(max(6, width // 48))).convert("RGBA")
        foreground = ImageOps.contain(source, (max(1, int(width * 0.62)), height), Image.Resampling.LANCZOS)
        x = (width - foreground.width) // 2
        image.alpha_composite(foreground.convert("RGBA"), (x, (height - foreground.height) // 2))
    else:
        image = ImageOps.fit(source, (width, height), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5)).convert("RGBA")

    folder.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(folder / "splash.png", optimize=True)


def make_supplied_app_icon(size: int, transparent: bool = False) -> Image.Image:
    """Use the user's crowned-die board art, with its white outer canvas removed."""
    source = Image.open(ICON_SOURCE).convert("RGBA")
    # The rounded board in the supplied square artwork occupies this centered area.
    source = source.crop((82, 82, 942, 942)).resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=int(size * 0.18), fill=255
    )
    source.putalpha(mask)
    if transparent:
        return source
    background = Image.new("RGBA", (size, size), (*NAVY, 255))
    background.alpha_composite(source)
    return background


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    make_supplied_app_icon(512).save(BRAND / "ludo-arena-app-icon.png", optimize=True)
    make_supplied_app_icon(180).save(BRAND / "ludo-arena-touch-icon.png", optimize=True)
    Image.open(ART).convert("RGB").save(
        BRAND / "ludo-arena-launch.webp", format="WEBP", quality=87, method=6
    )

    master = make_supplied_app_icon(1024)
    foreground = make_supplied_app_icon(432, transparent=True)
    drawable_nodpi = RES / "drawable-nodpi"
    drawable_nodpi.mkdir(parents=True, exist_ok=True)
    make_supplied_app_icon(512, transparent=True).save(drawable_nodpi / "splash_icon.png", optimize=True)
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
