#!/usr/bin/env python3
"""미니앱 폴더(puzzle-dragon-rpg/)의 최신 페이지·서버·일러스트를 릴리스 패키지로 복사한다.

사용:
    python3 scripts/sync.py            # ../puzzle-dragon-rpg 에서 복사
    python3 scripts/sync.py --from D  # 다른 폴더에서 복사
그 뒤 mobile/www 를 만들려면:
    python3 mobile/scripts/build_www.py --api https://내서버주소/api
"""
import argparse
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                       # puzzle-dragon-rpg-release/
FILES = ["app.py", "index.html"]
DIRS = ["css", "js", "assets"]


def copy_from(src, dst):
    for name in FILES:
        s = os.path.join(src, name)
        if not os.path.exists(s):
            print("!! 없음:", s)
            continue
        shutil.copy2(s, os.path.join(dst, name))
        print("·", name)
    for name in DIRS:
        s, d = os.path.join(src, name), os.path.join(dst, name)
        if not os.path.isdir(s):
            continue
        if os.path.isdir(d):
            shutil.rmtree(d)
        shutil.copytree(s, d)
        n = sum(len(f) for _, _, f in os.walk(d))
        print("·", name + "/", "(%d files)" % n)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="src", default=os.path.join(os.path.dirname(ROOT), "puzzle-dragon-rpg"))
    a = ap.parse_args()
    if not os.path.isdir(a.src):
        print("원본 폴더가 없습니다:", a.src)
        return 2
    print("동기화:", a.src, "->", ROOT)
    copy_from(a.src, ROOT)
    print("완료. 다음: python3 mobile/scripts/build_www.py --api <서버>/api")
    return 0


if __name__ == "__main__":
    sys.exit(main())
