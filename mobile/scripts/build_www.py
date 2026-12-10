#!/usr/bin/env python3
"""Capacitor webDir(www) 생성 — 릴리스 루트의 페이지·CSS·JS·일러스트를 복사하고
서버 주소(config.js)를 주입한다.

사용:
    python3 mobile/scripts/build_www.py --api https://arcana.example.com/api
    python3 mobile/scripts/build_www.py                 # 기본값(예시 주소)
"""
import argparse
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MOBILE = os.path.dirname(HERE)
ROOT = os.path.dirname(MOBILE)
WWW = os.path.join(MOBILE, "www")
FILES = ["index.html"]
DIRS = ["css", "js", "assets"]
DEFAULT_API = "https://arcana-saga.onrender.com/api"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", default=DEFAULT_API, help="독립 서버의 API 주소 (…/api)")
    a = ap.parse_args()

    if os.path.isdir(WWW):
        shutil.rmtree(WWW)
    os.makedirs(WWW)

    for name in FILES:
        src = os.path.join(ROOT, name)
        if not os.path.exists(src):
            print("!! 없음:", src)
            return 2
        shutil.copy2(src, os.path.join(WWW, name))
    for name in DIRS:
        src = os.path.join(ROOT, name)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(WWW, name))

    # index.html 에 config.js 를 먼저 물린다 (game.js 보다 앞)
    idx = os.path.join(WWW, "index.html")
    html = open(idx, encoding="utf-8").read()
    if 'src="config.js"' not in html:
        html = html.replace('<script src="js/game.js" defer></script>',
                            '<script src="config.js"></script>\n<script src="js/game.js" defer></script>')
        open(idx, "w", encoding="utf-8").write(html)

    # 서버 주소 주입
    cfg = (
        "/* 빌드 시 생성 — 독립 서버 API 주소 */\n"
        "window.API_BASE = %r;\n" % a.api
    )
    open(os.path.join(WWW, "config.js"), "w", encoding="utf-8").write(cfg)

    total = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(WWW) for f in fs)
    print("www 생성 완료:", WWW)
    print("  API:", a.api)
    print("  용량: %.1f MB / %d files" % (total / 1048576.0,
          sum(len(fs) for _, _, fs in os.walk(WWW))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
