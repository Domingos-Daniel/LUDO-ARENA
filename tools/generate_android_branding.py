from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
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
    folder.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", (width, height), "#081326").save(folder / "splash.png", optimize=True)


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
    master = make_supplied_app_icon(1024)
    foreground = make_supplied_app_icon(432, transparent=True)
    drawable_nodpi = RES / "drawable-nodpi"
    drawable_nodpi.mkdir(parents=True, exist_ok=True)
    make_supplied_app_icon(512, transparent=True).save(drawable_nodpi / "splash_icon.png", optimize=True)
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
