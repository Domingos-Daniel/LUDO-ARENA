#!/usr/bin/env python3
"""Packages a lean, itch.io-ready dist build with index.html at the ZIP root."""

import os
import re
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT_ZIP = ROOT / "ludo-arena-itch.zip"
OUT_DIR = ROOT / "dist-itch"

# Runtime asset allowlist matching every file fetched or rendered by the built app.
KEEP_PATTERNS = [
    r"^index\.html$",
    r"^playgama-bridge\.js$",
    r"^playgama-bridge-config\.json$",
    r"^assets/[^/]+\.(js|css)$",
    r"^assets/fonts/.+\.woff2$",
    r"^assets/brand/(ludo-arena-app-icon\.png|ludo-arena-touch-icon\.png|ludo-arena-launch\.webp)$",
    r"^assets/aistudio/image_87f26214\.webp$",
    r"^assets/sprites/guardians/[^/]+-(atlas\.webp|atlas\.json)$",
    r"^assets/sprites/guardians/[^/]+_idle\.png$",
    r"^assets/sprites/showcase/[^/]+\.webp$",
    r"^assets/sprites/fatalities/portraits/[^/]+-face\.png$",
    r"^assets/sprites/fatalities/nobase/phoenix-nobase-strip\.png$",
    r"^assets/audio/.+\.(ogg|mp3)$",
]
COMPILED = [re.compile(p) for p in KEEP_PATTERNS]


def should_keep(rel_posix: str) -> bool:
    return any(rx.match(rel_posix) for rx in COMPILED)


def main() -> None:
    if not (DIST / "index.html").is_file():
        raise SystemExit("dist/index.html not found. Run npm run build first.")

    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()

    kept_bytes = 0
    kept_files = 0
    raw_dist_bytes = 0

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(DIST.rglob("*")):
            if not path.is_file():
                continue
            size = path.stat().st_size
            raw_dist_bytes += size
            rel = path.relative_to(DIST).as_posix()
            if not should_keep(rel):
                continue
            dest = OUT_DIR / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, dest)
            zf.write(path, arcname=rel)
            kept_bytes += size
            kept_files += 1

    zip_bytes = OUT_ZIP.stat().st_size
    print(f"Raw dist/:       {raw_dist_bytes / 1048576:.2f} MB")
    print(f"Itch dist-itch/: {kept_bytes / 1048576:.2f} MB ({kept_files} files)")
    print(f"ZIP archive:     {OUT_ZIP.name} = {zip_bytes / 1048576:.2f} MB")
    assert kept_bytes < 20 * 1048576, f"Itch bundle exceeds 20 MB: {kept_bytes / 1048576:.2f} MB"
    with zipfile.ZipFile(OUT_ZIP, "r") as zf:
        assert "index.html" in zf.namelist(), "index.html missing from ZIP root!"


if __name__ == "__main__":
    main()
