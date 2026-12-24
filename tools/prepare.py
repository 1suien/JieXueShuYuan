#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extract the original 戒学书院 APK's web assets into extract/.

The build only needs `assets/www` from the unmodified APK. `build_data.py` and
`build_site.py` read it from `extract/assets/www`; `build_apk.py` still reads
the full original APK (default: reference/戒学书院-1.0-原版.apk).

Usage:
    python3 tools/prepare.py
    python3 tools/prepare.py --apk /path/to/original.apk --force
"""
import argparse
import os
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXTRACT = ROOT / 'extract'
TARGET = EXTRACT / 'assets' / 'www'
CANDIDATES = [
    ROOT / 'reference' / '戒学书院-1.0-原版.apk',
    ROOT / '戒学书院.apk',
]


def find_apk(arg):
    if arg:
        return Path(arg)
    env = os.environ.get('JX_ORIGINAL_APK')
    if env:
        return Path(env)
    for p in CANDIDATES:
        if p.exists():
            return p
    return None


def main():
    ap = argparse.ArgumentParser(description='解压原版 APK 中的 assets/www 到 extract/')
    ap.add_argument('--apk', help='原版 APK 路径（默认 reference/戒学书院-1.0-原版.apk）')
    ap.add_argument('--force', action='store_true', help='清空 extract/ 后重新解压')
    args = ap.parse_args()

    apk = find_apk(args.apk)
    if apk is None or not apk.is_file():
        sys.exit('找不到原版 APK：请放到 reference/戒学书院-1.0-原版.apk，或用 --apk / JX_ORIGINAL_APK 指定')

    if TARGET.exists() and not args.force:
        print('extract/assets/www 已存在，跳过（加 --force 重新解压）')
        return

    if args.force and EXTRACT.exists():
        shutil.rmtree(EXTRACT)

    count = 0
    with zipfile.ZipFile(apk) as zf:
        for info in zf.infolist():
            name = info.filename
            if not name.startswith('assets/www/') or info.is_dir():
                continue
            out = EXTRACT / name
            out.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, open(out, 'wb') as dst:
                shutil.copyfileobj(src, dst)
            count += 1

    print('已解压 %d 个文件 -> %s' % (count, TARGET))
    print('下一步：python3 tools/build_site.py')


if __name__ == '__main__':
    main()
