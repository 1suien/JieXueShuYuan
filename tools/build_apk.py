#!/usr/bin/env python3
"""Repack the 戒学书院 APK with the new web assets and sign it.

Only `assets/www/**` is replaced; every other original entry (AndroidManifest,
resources, dex, Cordova runtime, etc.) is copied unchanged. Original META-INF
signatures are dropped and the APK is re-signed with the local debug key.
"""
import hashlib
import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / 'work' / 'base'
WWW = BASE / 'assets' / 'www'
DIST = ROOT / 'dist'
OUT_NAME = '戒学书院-1.0-阅读增强.apk'

# Original (unmodified) APK. The repository keeps a copy under reference/;
# set JX_ORIGINAL_APK to use a file elsewhere.
APK_CANDIDATES = [
    ROOT / 'reference' / '戒学书院-1.0-原版.apk',
    ROOT / '戒学书院.apk',
]
ORIG = Path(os.environ['JX_ORIGINAL_APK']) if os.environ.get('JX_ORIGINAL_APK') else next(
    (p for p in APK_CANDIDATES if p.exists()), APK_CANDIDATES[0])


def find_tool(env_name, name, *fallbacks):
    """Prefer an explicit env var, then PATH, then fallbacks used in this container."""
    val = os.environ.get(env_name)
    if val:
        return val
    found = shutil.which(name)
    if found:
        return found
    for cand in fallbacks:
        if Path(cand).exists():
            return cand
    return fallbacks[-1] if fallbacks else name


JAVA = find_tool('JX_JAVA', 'java', '/opt/toolchain/jdk17/bin/java')
KEYTOOL = find_tool('JX_KEYTOOL', 'keytool', '/opt/toolchain/jdk17/bin/keytool')
ZIPALIGN = find_tool('JX_ZIPALIGN', 'zipalign', '/opt/toolchain/usr/lib/android-sdk/build-tools/debian/zipalign')
# This container's zipalign is an Android-platform binary; its shared libraries
# were extracted from Debian packages into work/libs (no root for apt-get). A
# normal machine with Android build-tools does not need these directories.
ZIPALIGN_LIBS = [
    str(ROOT / 'work' / 'libs' / 'sysroot' / 'usr' / 'lib' / '7zip'),
    str(ROOT / 'work' / 'libs' / 'sysroot' / 'usr' / 'lib' / 'aarch64-linux-gnu' / 'android'),
    str(ROOT / 'work' / 'libs' / 'sysroot' / 'usr' / 'lib' / 'aarch64-linux-gnu'),
    str(ROOT / 'work' / 'libs' / 'sysroot' / 'usr' / 'lib'),
]
KEYSTORE = os.environ.get('JX_KEYSTORE') or os.path.expanduser('~/.android/debug.keystore')
KS_ALIAS = os.environ.get('JX_KS_ALIAS', 'androiddebugkey')
KS_PASS = os.environ.get('JX_KS_PASS', 'android')


def apksigner_cmd():
    env = os.environ.get('JX_APKSIGNER')
    if env:
        p = Path(env)
        return [JAVA, '-jar', str(p)] if p.suffix == '.jar' else [str(p)]
    jar = Path('/opt/toolchain/usr/share/java/apksigner.jar')
    if jar.exists():
        return [JAVA, '-jar', str(jar)]
    exe = shutil.which('apksigner')
    if exe:
        return [exe]
    sys.exit('找不到 apksigner：请安装 Android build-tools，或用 JX_APKSIGNER 指定 apksigner（可执行文件或 jar）')


def ensure_keystore():
    """Use the local debug keystore; generate one with keytool if absent."""
    if Path(KEYSTORE).exists():
        return
    if not (shutil.which(KEYTOOL) or Path(KEYTOOL).exists()):
        sys.exit('找不到签名密钥 %s，也找不到 keytool；请安装 JDK 或设置 JX_KEYSTORE' % KEYSTORE)
    Path(KEYSTORE).parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        KEYTOOL, '-genkeypair', '-keystore', KEYSTORE,
        '-storepass', KS_PASS, '-alias', KS_ALIAS, '-keypass', KS_PASS,
        '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
        '-dname', 'CN=Android Debug,O=Android,C=US',
    ], check=True)
    print('已生成调试签名密钥：%s（仅用于本机构建；换密钥后需卸载旧版再装）' % KEYSTORE)

TEXT_EXT = {'.html', '.htm', '.js', '.css', '.json', '.txt', '.xml', '.svg'}
STORE_EXT = {'.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2'}


def main():
    if not ORIG.is_file():
        sys.exit('找不到原版 APK：%s\n请把原版 APK 放到 reference/戒学书院-1.0-原版.apk，或用 JX_ORIGINAL_APK 指定路径' % ORIG)
    if not WWW.is_dir():
        sys.exit('缺少构建好的网页资源 %s：请先运行 python3 tools/build_site.py' % WWW)
    if not (shutil.which(ZIPALIGN) or Path(ZIPALIGN).exists()):
        sys.exit('找不到 zipalign：请安装 Android build-tools，或用 JX_ZIPALIGN 指定')
    DIST.mkdir(parents=True, exist_ok=True)
    unaligned = DIST / '_unaligned.apk'
    aligned = DIST / '_aligned.apk'
    final = DIST / OUT_NAME

    # 1. collect original entries (excluding META-INF + old web assets)
    kept = []
    with zipfile.ZipFile(ORIG) as zin:
        for info in zin.infolist():
            n = info.filename
            if n.startswith('META-INF/') or n.startswith('assets/www/'):
                continue
            kept.append((n, zin.read(n), info.compress_type))
    print(f'original non-web entries kept: {len(kept)}')

    # 2. new web assets
    new_files = []
    for root, dirs, files in os.walk(WWW):
        dirs.sort()
        for f in sorted(files):
            full = Path(root) / f
            arc = 'assets/' + full.relative_to(BASE / 'assets').as_posix()
            new_files.append((arc, full))
    print(f'new web asset files: {len(new_files)}')
    for arc, full in new_files:
        if not arc.startswith('assets/www/'):
            raise SystemExit('unexpected asset path: ' + arc)

    # 3. write unaligned APK
    seen = set()
    with zipfile.ZipFile(unaligned, 'w', allowZip64=True) as zout:
        for name, data, ctype in kept:
            if name in seen:
                continue
            seen.add(name)
            zi = zipfile.ZipInfo(name, date_time=(2020, 12, 15, 0, 0, 0))
            zi.compress_type = ctype if ctype in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED) else zipfile.ZIP_DEFLATED
            zi.external_attr = 0o100644 << 16
            zout.writestr(zi, data, compress_type=zi.compress_type, compresslevel=6)
        for arc, full in new_files:
            if arc in seen:
                raise SystemExit('duplicate entry: ' + arc)
            seen.add(arc)
            data = full.read_bytes()
            ext = full.suffix.lower()
            ctype = zipfile.ZIP_STORED if ext in STORE_EXT else zipfile.ZIP_DEFLATED
            zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 24, 0, 0, 0))
            zi.compress_type = ctype
            zi.external_attr = 0o100644 << 16
            zout.writestr(zi, data, compress_type=ctype, compresslevel=9)
    raw_size = unaligned.stat().st_size
    print(f'unaligned apk: {raw_size/1048576:.2f} MB, {len(seen)} entries')

    # 4. zipalign
    if aligned.exists():
        aligned.unlink()
    env = dict(os.environ)
    ld = [p for p in ZIPALIGN_LIBS if os.path.isdir(p)]
    if env.get('LD_LIBRARY_PATH'):
        ld.append(env['LD_LIBRARY_PATH'])
    if ld:
        env['LD_LIBRARY_PATH'] = ':'.join(ld)
    subprocess.run([ZIPALIGN, '-p', '-f', '4', str(unaligned), str(aligned)], check=True, env=env)
    print('zipalign: ok')

    # 5. sign (v1 + v2 + v3)
    ensure_keystore()
    signer = apksigner_cmd()
    if final.exists():
        final.unlink()
    subprocess.run(signer + [
        'sign',
        '--ks', KEYSTORE, '--ks-key-alias', KS_ALIAS,
        '--ks-pass', 'pass:' + KS_PASS, '--key-pass', 'pass:' + KS_PASS,
        '--v1-signing-enabled', 'true',
        '--v2-signing-enabled', 'true',
        '--v3-signing-enabled', 'true',
        '--v4-signing-enabled', 'false',
        '--out', str(final), str(aligned),
    ], check=True)
    print('apksigner sign: ok')

    # 6. verify
    subprocess.run(signer + [
        'verify', '-v', '--print-certs', str(final),
    ], check=True)

    # 7. report
    sha = hashlib.sha256(final.read_bytes()).hexdigest()
    with zipfile.ZipFile(final) as zf:
        bad = zf.testzip()
        n_entries = len(zf.infolist())
    os.chmod(final, 0o644)
    print(f'\nFINAL: {final}')
    print(f'size: {final.stat().st_size} bytes ({final.stat().st_size/1048576:.2f} MB)')
    print(f'entries: {n_entries}, zip testzip: {bad}')
    print(f'sha256: {sha}')
    idsig = final.with_name(final.name + '.idsig')
    for tmp in (unaligned, aligned, idsig):
        if tmp.exists():
            tmp.unlink()
    print('intermediate files removed')


if __name__ == '__main__':
    main()
