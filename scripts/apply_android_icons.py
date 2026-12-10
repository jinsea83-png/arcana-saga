#!/usr/bin/env python3
"""아르카나 사가 — 안드로이드 런처 아이콘 생성.

`assets/app-icon.png`(1:1 마스터)를 안드로이드 리소스 밀도별로 리사이즈해
`android/app/src/main/res/mipmap-*` 의 Capacitor 기본 아이콘을 덮어쓴다.

- ic_launcher.png            : 레거시(정사각) 아이콘
- ic_launcher_round.png      : 원형 마스크 아이콘
- ic_launcher_foreground.png : 적응형(adaptive) 아이콘 전경 — 안전 영역 안에 축소 배치
- mipmap-anydpi-v26/*.xml    : 배경(단색) + 전경 조합으로 다시 씀
- values/ic_launcher_background.xml : 아이콘 모서리에서 뽑은 어두운 색

사용:
    python3 scripts/apply_android_icons.py                 # mobile/android 기준 자동 탐색
    python3 scripts/apply_android_icons.py --res <res 경로>
"""
import argparse
import os
import sys

try:
    from PIL import Image, ImageDraw
except ImportError:  # pragma: no cover
    print("!! Pillow 가 필요합니다: python3 -m pip install pillow")
    sys.exit(3)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "assets", "app-icon.png")

# 밀도별 런처 아이콘 크기(px)
DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}
# 적응형 전경 캔버스 = 108dp
FOREGROUND = {k: int(round(v * 108 / 48)) for k, v in DENSITIES.items()}
FOREGROUND_SCALE = 0.70          # 안전 영역(중앙 66~72/108)에 맞춘 축소 비율


def master():
    img = Image.open(SRC).convert("RGBA")
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    img = img.crop((left, top, left + side, top + side))
    return img.resize((1024, 1024), Image.LANCZOS)


def corner_color(img):
    """모서리 4곳 평균색 — 적응형 배경색으로 쓴다."""
    px = img.convert("RGB")
    pts = [(4, 4), (1019, 4), (4, 1019), (1019, 1019), (512, 6), (6, 512)]
    r = g = b = 0
    for x, y in pts:
        c = px.getpixel((x, y))
        r += c[0]
        g += c[1]
        b += c[2]
    n = len(pts)
    return (r // n, g // n, b // n)


def rounded(img, radius_ratio=0.22):
    side = img.size[0]
    mask = Image.new("L", (side * 4, side * 4), 0)
    d = ImageDraw.Draw(mask)
    r = int(side * 4 * radius_ratio)
    d.rounded_rectangle([0, 0, side * 4 - 1, side * 4 - 1], radius=r, fill=255)
    mask = mask.resize((side, side), Image.LANCZOS)
    out = img.copy()
    out.putalpha(mask)
    return out


def circle(img):
    side = img.size[0]
    mask = Image.new("L", (side * 4, side * 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, side * 4 - 1, side * 4 - 1], fill=255)
    mask = mask.resize((side, side), Image.LANCZOS)
    out = img.copy()
    out.putalpha(mask)
    return out


def foreground(m, size):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    art = int(round(size * FOREGROUND_SCALE))
    small = m.resize((art, art), Image.LANCZOS)
    # 전경 사각 테두리가 보이지 않도록 모서리를 둥글게 깎아 얹는다
    small = rounded(small, 0.20)
    off = (size - art) // 2
    canvas.paste(small, (off, off), small)
    return canvas


ADAPTIVE_XML = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
"""


def find_res():
    for cand in (os.path.join(ROOT, "mobile", "android", "app", "src", "main", "res"),
                 os.path.join(ROOT, "android", "app", "src", "main", "res")):
        if os.path.isdir(cand):
            return cand
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--res", default=None, help="android res 디렉터리")
    ap.add_argument("--src", default=SRC)
    a = ap.parse_args()
    res = a.res or find_res()
    if not res or not os.path.isdir(res):
        print("!! android res 디렉터리를 찾지 못했습니다 (--res 로 지정하세요)")
        return 2
    if not os.path.exists(a.src):
        print("!! 아이콘 원본이 없습니다:", a.src)
        return 2

    m = master()
    bg = corner_color(m)
    written = 0
    for dens, size in DENSITIES.items():
        d = os.path.join(res, "mipmap-" + dens)
        os.makedirs(d, exist_ok=True)
        icon = m.resize((size, size), Image.LANCZOS)
        icon.save(os.path.join(d, "ic_launcher.png"), "PNG", optimize=True)
        rounded(icon).save(os.path.join(d, "ic_launcher_round.png"), "PNG", optimize=True)
        foreground(m, FOREGROUND[dens]).save(
            os.path.join(d, "ic_launcher_foreground.png"), "PNG", optimize=True)
        written += 3

    anydpi = os.path.join(res, "mipmap-anydpi-v26")
    os.makedirs(anydpi, exist_ok=True)
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        with open(os.path.join(anydpi, name), "w", encoding="utf-8") as f:
            f.write(ADAPTIVE_XML)
        written += 1

    values = os.path.join(res, "values")
    os.makedirs(values, exist_ok=True)
    with open(os.path.join(values, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n'
                '<resources>\n'
                '    <color name="ic_launcher_background">#%02X%02X%02X</color>\n'
                '</resources>\n' % bg)
    written += 1

    print("아이콘 적용 완료: %d개 파일 · res=%s · 배경색=#%02X%02X%02X" % ((written, res) + bg))
    for dens, size in DENSITIES.items():
        print("  mipmap-%-8s launcher %dpx · foreground %dpx" % (dens, size, FOREGROUND[dens]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
