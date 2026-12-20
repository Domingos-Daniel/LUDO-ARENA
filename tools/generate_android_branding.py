from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
ICON_SOURCE = ROOT / "tools/assets/ludo-arena-app-icon-source.png"
SPLASH_SOURCE = ROOT / "tools/assets/ludo-arena-splash-source.png"
BRAND = ROOT / "public/assets/brand"

NAVY = (5, 12, 27)


def save_splash(width: int, height: int, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", (width, height), "#081326").save(folder / "splash.png", optimize=True)


def make_supplied_app_icon(size: int, transparent: bool = False, inner_ratio: float = 1.0) -> Image.Image:
    """Use the full-bleed Exotic Realms crowned-die artwork cleanly across all targets."""
    source = Image.open(ICON_SOURCE).convert("RGBA")
    inner_size = max(1, int(round(size * inner_ratio)))
    resized = source.resize((inner_size, inner_size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (inner_size, inner_size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, inner_size - 1, inner_size - 1), radius=int(inner_size * 0.18), fill=255
    )
    resized.putalpha(mask)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0) if transparent else (*NAVY, 255))
    offset = ((size - inner_size) // 2, (size - inner_size) // 2)
    canvas.alpha_composite(resized, dest=offset)
    return canvas


def main() -> None:
    for name, dims in {
        "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280), "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920), "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480), "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960), "drawable-land-xxxhdpi": (1920, 1280),
    }.items():
        save_splash(*dims, RES / name)
    save_splash(480, 320, RES / "drawable")

    try:
        BRAND.mkdir(parents=True, exist_ok=True)
        if SPLASH_SOURCE.exists():
            Image.open(SPLASH_SOURCE).convert("RGB").save(
                BRAND / "ludo-arena-launch.webp", format="WEBP", quality=90, method=6
            )
        make_supplied_app_icon(512).save(BRAND / "ludo-arena-app-icon.png", optimize=True)
        make_supplied_app_icon(180).save(BRAND / "ludo-arena-touch-icon.png", optimize=True)
        master = make_supplied_app_icon(1024)
        drawable_nodpi = RES / "drawable-nodpi"
        drawable_nodpi.mkdir(parents=True, exist_ok=True)
        make_supplied_app_icon(512, transparent=True).save(drawable_nodpi / "splash_icon.png", optimize=True)
        for density, pixel_size in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
            directory = RES / f"mipmap-{density}"
            directory.mkdir(parents=True, exist_ok=True)
            icon = master.resize((pixel_size, pixel_size), Image.Resampling.LANCZOS)
            icon.save(directory / "ic_launcher.png", optimize=True)
            round_icon = ImageOps.fit(master, (pixel_size, pixel_size), centering=(0.5, 0.5))
            round_mask = Image.new("L", (pixel_size, pixel_size), 0)
            ImageDraw.Draw(round_mask).ellipse((0, 0, pixel_size - 1, pixel_size - 1), fill=255)
            round_icon.putalpha(round_mask)
            round_icon.save(directory / "ic_launcher_round.png", optimize=True)
            fg_size = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}[density]
            make_supplied_app_icon(fg_size, transparent=True, inner_ratio=0.74).save(
                directory / "ic_launcher_foreground.png", optimize=True
            )
    except OSError as exc:
        print(f"Splash backgrounds generated; keeping current app icons: {exc}")


if __name__ == "__main__":
    main()
