"""
Convert raw EZGIF JPG frames in frontend/public/frames-source/ into optimized
WebP image sequences for desktop (1280px wide) and mobile (800px wide).

Usage (from repository root):
    pip install pillow
    python scripts/convert_frames.py
"""

from pathlib import Path
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT_DIR / "frontend" / "public" / "frames-source"
DESKTOP_DIR = ROOT_DIR / "frontend" / "public" / "frames"
MOBILE_DIR = ROOT_DIR / "frontend" / "public" / "frames-mobile"

DESKTOP_WIDTH = 1280
MOBILE_WIDTH = 800
WEBP_QUALITY = 75


def convert_all_frames() -> None:
    if not SOURCE_DIR.exists():
        raise FileNotFoundError(
            f"Source directory not found: {SOURCE_DIR}\n"
            "Place ezgif-frame-001.jpg .. ezgif-frame-300.jpg inside it first."
        )

    source_files = sorted(SOURCE_DIR.glob("ezgif-frame-*.jpg"))
    if not source_files:
        raise FileNotFoundError(f"No ezgif-frame-*.jpg files found in {SOURCE_DIR}")

    DESKTOP_DIR.mkdir(parents=True, exist_ok=True)
    MOBILE_DIR.mkdir(parents=True, exist_ok=True)

    total = len(source_files)
    print(f"Converting {total} frames to WebP (quality={WEBP_QUALITY})...")

    for index, src_path in enumerate(source_files, start=1):
        out_name = f"frame-{index:03d}.webp"
        desktop_path = DESKTOP_DIR / out_name
        mobile_path = MOBILE_DIR / out_name

        with Image.open(src_path) as img:
            rgb_img = img.convert("RGB")
            orig_w, orig_h = rgb_img.size

            # Desktop frame (1280px wide)
            if orig_w != DESKTOP_WIDTH:
                desktop_h = round(orig_h * (DESKTOP_WIDTH / orig_w))
                desktop_img = rgb_img.resize(
                    (DESKTOP_WIDTH, desktop_h), Image.Resampling.LANCZOS
                )
            else:
                desktop_img = rgb_img
            desktop_img.save(desktop_path, "WEBP", quality=WEBP_QUALITY, method=4)

            # Mobile frame (800px wide)
            mobile_h = round(orig_h * (MOBILE_WIDTH / orig_w))
            mobile_img = rgb_img.resize(
                (MOBILE_WIDTH, mobile_h), Image.Resampling.LANCZOS
            )
            mobile_img.save(mobile_path, "WEBP", quality=WEBP_QUALITY, method=4)

        if index % 50 == 0 or index == total:
            print(f"  Converted {index}/{total} ({out_name})")

    print("Done! Desktop and mobile WebP sequences are ready.")


if __name__ == "__main__":
    convert_all_frames()
