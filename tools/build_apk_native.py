#!/usr/bin/env python3
"""Build the 戒学书院 APK with the native UpdatePlugin.

Compared with tools/build_apk.py (zip-level repack of the original APK), this
script rebuilds the native shell so it can add:

  * android.permission.REQUEST_INSTALL_PACKAGES in AndroidManifest.xml
  * <feature name="UpdatePlugin"> in res/xml/config.xml
  * com.miyi.htudy.UpdatePlugin compiled to classes2.dex
  * a higher versionCode / versionName in apktool.yml

Steps:
  1. decode reference/戒学书院-1.0-原版.apk once with apktool
     (work/native/decoded), patch manifest/config/version
  2. compile tools/native/java/** against tools/native/stubs + android.jar,
     D8 it to classes2.dex
  3. apktool b decoded -> rebuild resources + classes.dex
  4. merge rebuilt shell + new assets/www + classes2.dex, zipalign, sign
     with the same debug key as tools/build_apk.py

Run tools/build_site.py first. Requires apktool, JDK, Android d8 + aapt2.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_apk as common  # reuse tool lookup / keystore / signing helpers

BASE = ROOT / 'work' / 'base'
WWW = BASE / 'assets' / 'www'
DIST = ROOT / 'dist'
NATIVE = ROOT / 'work' / 'native'
DECODED = NATIVE / 'decoded'
PLUGIN_SRC = ROOT / 'tools' / 'native'
VERSION_FILE = PLUGIN_SRC / 'version.json'
DEX_OUT = NATIVE / 'dex' / 'classes.dex'
OUT_NAME = os.environ.get('JX_OUT_NAME', common.OUT_NAME)
CORE_JS = ROOT / 'tools' / 'site' / 'core.js'
PLUGIN_CLASS = 'com.miyi.htudy.UpdatePlugin'
NEW_TIME = (2026, 12, 25, 0, 0, 0)


def find_first(env_name, name, *fallbacks):
    return common.find_tool(env_name, name, *fallbacks)


def java_tool(env_name, name, *fallbacks):
    return find_first(env_name, name, *fallbacks)


def apktool_cmd():
    exe = os.environ.get('JX_APKTOOL')
    if exe:
        return [exe]
    env_jar = os.environ.get('JX_APKTOOL_JAR')
    candidates = []
    if env_jar:
        candidates.append(Path(env_jar))
    candidates += [
        ROOT / 'work' / 'tools' / 'apktool.jar',
        Path('/tmp/apktool_2.9.3.jar'),
        Path('/opt/apktool.jar'),
    ]
    for p in candidates:
        if p.is_file():
            return [common.JAVA, '-jar', str(p)]
    found = shutil.which('apktool')
    if found:
        return [found]
    sys.exit('找不到 apktool：请安装 apktool，或设置 JX_APKTOOL / JX_APKTOOL_JAR（apktool_2.9.3.jar）')


def d8_jar():
    env = os.environ.get('JX_D8_JAR')
    if env and Path(env).is_file():
        return Path(env)
    home = os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT')
    candidates = [
        Path('/opt/android-sdk/build-tools/34.0.0/lib/d8.jar'),
        Path('/opt/toolchain/usr/lib/android-sdk/build-tools/debian/lib/d8.jar'),
    ]
    if home:
        candidates += sorted(Path(home).glob('build-tools/*/lib/d8.jar'), reverse=True)
    for p in candidates:
        if p.is_file():
            return p
    sys.exit('找不到 d8.jar：请安装 Android build-tools 34，或设置 JX_D8_JAR')


def android_jar():
    env = os.environ.get('JX_ANDROID_JAR')
    if env and Path(env).is_file():
        return Path(env)
    home = os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT')
    candidates = [Path('/opt/android-sdk/platforms/android-34/android.jar')]
    if home:
        candidates += sorted(Path(home).glob('platforms/android-*/android.jar'), reverse=True)
    for p in candidates:
        if p.is_file():
            return p
    sys.exit('找不到 android.jar：请安装 Android SDK Platform 34，或设置 JX_ANDROID_JAR')


def aapt2_cmd():
    env = os.environ.get('JX_AAPT2')
    if env:
        return [env]
    home = os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT')
    candidates = [
        Path('/opt/toolchain/aapt2-bin/aapt2'),
        Path('/opt/android-sdk/build-tools/34.0.0/aapt2'),
        Path('/opt/toolchain/usr/lib/android-sdk/build-tools/debian/aapt2'),
    ]
    if home:
        candidates += sorted(Path(home).glob('build-tools/*/aapt2'), reverse=True)
    for p in candidates:
        if p.is_file():
            return [str(p)]
    found = shutil.which('aapt2')
    return [found] if found else None


def run(cmd, **kwargs):
    print('+ ' + ' '.join(str(c) for c in cmd))
    return subprocess.run([str(c) for c in cmd], check=True, **kwargs)


def read_version(args):
    if args.version_name and args.version_code:
        name, code = args.version_name, int(args.version_code)
    else:
        data = json.loads(VERSION_FILE.read_text(encoding='utf-8'))
        name = args.version_name or data['versionName']
        code = int(args.version_code or data['versionCode'])
    m = re.search(r"JX\.APP_VERSION\s*=\s*'([^']+)'", CORE_JS.read_text(encoding='utf-8'))
    app_version = m.group(1) if m else ''
    expected = name + '-reader'
    if app_version != expected:
        sys.exit('版本不一致：tools/native/version.json 为 %s（versionCode %d），'
                 '但 tools/site/core.js 的 JX.APP_VERSION 是 %s（应为 %s）'
                 % (name, code, app_version, expected))
    return name, code


def decode_if_needed():
    apktool = apktool_cmd()
    if (DECODED / 'AndroidManifest.xml').is_file() and (DECODED / 'apktool.yml').is_file():
        return apktool
    if not common.ORIG.is_file():
        sys.exit('找不到原版 APK：%s（或用 JX_ORIGINAL_APK 指定）' % common.ORIG)
    if DECODED.exists():
        shutil.rmtree(DECODED)
    DECODED.parent.mkdir(parents=True, exist_ok=True)
    run(apktool + ['d', '-f', '-o', str(DECODED), str(common.ORIG)])
    return apktool


def patch_decoded(version_name, version_code):
    manifest = (DECODED / 'AndroidManifest.xml').read_text(encoding='utf-8')
    if 'android.permission.REQUEST_INSTALL_PACKAGES' not in manifest:
        perm = '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>'
        anchor = '<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>'
        if anchor in manifest:
            manifest = manifest.replace(anchor, anchor + '\n    ' + perm)
        else:
            manifest = manifest.replace('</manifest>', '    ' + perm + '\n</manifest>')
        (DECODED / 'AndroidManifest.xml').write_text(manifest, encoding='utf-8')
        print('manifest: added REQUEST_INSTALL_PACKAGES')

    config = (DECODED / 'res' / 'xml' / 'config.xml').read_text(encoding='utf-8')
    if 'name="UpdatePlugin"' not in config:
        feature = ('    <feature name="UpdatePlugin">\n'
                   '        <param name="android-package" value="%s" />\n'
                   '    </feature>\n' % PLUGIN_CLASS)
        config = config.replace('</widget>', feature + '</widget>')
        (DECODED / 'res' / 'xml' / 'config.xml').write_text(config, encoding='utf-8')
        print('config.xml: added UpdatePlugin feature')

    yml_path = DECODED / 'apktool.yml'
    lines = yml_path.read_text(encoding='utf-8').splitlines()
    in_version = False
    changed = False
    for i, line in enumerate(lines):
        stripped = line.strip()
        if stripped == 'versionInfo:':
            in_version = True
            continue
        if in_version:
            if line.startswith('  versionCode:'):
                lines[i] = '  versionCode: %d' % version_code
                changed = True
            elif line.startswith('  versionName:'):
                lines[i] = '  versionName: %s' % version_name
                changed = True
            elif not line.startswith('  '):
                in_version = False
    if not changed:
        sys.exit('apktool.yml 中找不到 versionInfo.versionCode/versionName')
    yml_path.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print('apktool.yml: versionCode=%d versionName=%s' % (version_code, version_name))

    # Web assets are supplied by work/base; never rebuild the 186 MB original copy.
    old_www = DECODED / 'assets' / 'www'
    if old_www.exists():
        shutil.rmtree(old_www)
    (DECODED / 'assets').mkdir(parents=True, exist_ok=True)


def compile_plugin():
    javac = java_tool('JX_JAVAC', 'javac', '/opt/toolchain/jdk17/bin/javac')
    android = android_jar()
    d8 = d8_jar()
    classes = NATIVE / 'classes'
    stubs_out = classes / 'stubs'
    plugin_out = classes / 'plugin'
    shutil.rmtree(classes, ignore_errors=True)
    shutil.rmtree(NATIVE / 'dex', ignore_errors=True)
    stubs_out.mkdir(parents=True, exist_ok=True)
    plugin_out.mkdir(parents=True, exist_ok=True)
    (NATIVE / 'dex').mkdir(parents=True, exist_ok=True)
    stub_sources = sorted(str(p) for p in (PLUGIN_SRC / 'stubs').rglob('*.java'))
    plugin_sources = sorted(str(p) for p in (PLUGIN_SRC / 'java').rglob('*.java'))
    if not plugin_sources:
        sys.exit('找不到原生插件源码：tools/native/java')
    run([javac, '-source', '8', '-target', '8', '-Xlint:-options', '-cp', android,
         '-d', stubs_out] + stub_sources)
    cp = str(android) + os.pathsep + str(stubs_out)
    run([javac, '-source', '8', '-target', '8', '-Xlint:-options', '-cp', cp,
         '-d', plugin_out] + plugin_sources)
    class_files = sorted(str(p) for p in plugin_out.rglob('*.class'))
    run([common.JAVA, '-cp', d8, 'com.android.tools.r8.D8', '--lib', android,
         '--min-api', '14', '--output', NATIVE / 'dex'] + class_files)
    if not DEX_OUT.is_file():
        sys.exit('D8 没有生成 classes.dex')
    print('plugin dex: %s (%d bytes)' % (DEX_OUT, DEX_OUT.stat().st_size))
    return DEX_OUT


def build_shell_apk(apktool):
    base_apk = NATIVE / 'base-unsigned.apk'
    if base_apk.exists():
        base_apk.unlink()
    DECODED.mkdir(parents=True, exist_ok=True)
    aapt2 = aapt2_cmd()
    cmd = apktool + ['b', str(DECODED), '-o', str(base_apk)]
    if aapt2:
        cmd += ['-a', aapt2[0]]
    run(cmd)
    if not base_apk.is_file():
        sys.exit('apktool 没有生成 %s' % base_apk)
    print('shell apk: %.2f MB' % (base_apk.stat().st_size / 1048576))
    return base_apk


def assemble(base_apk, dex):
    if not WWW.is_dir():
        sys.exit('缺少构建好的网页资源 %s：请先运行 python3 tools/build_site.py' % WWW)
    unaligned = DIST / '_unaligned.apk'
    aligned = DIST / '_aligned.apk'
    final = DIST / OUT_NAME
    DIST.mkdir(parents=True, exist_ok=True)

    kept = []
    with zipfile.ZipFile(base_apk) as zin:
        for info in zin.infolist():
            n = info.filename
            if n.startswith('META-INF/') or n.startswith('assets/www/') or n == 'classes2.dex':
                continue
            kept.append((n, zin.read(n), info.compress_type))
    print('shell entries kept: %d' % len(kept))

    new_files = []
    for root, dirs, files in os.walk(WWW):
        dirs.sort()
        for f in sorted(files):
            full = Path(root) / f
            arc = 'assets/' + full.relative_to(BASE / 'assets').as_posix()
            new_files.append((arc, full))
    print('new web asset files: %d' % len(new_files))
    for arc, full in new_files:
        if not arc.startswith('assets/www/'):
            sys.exit('unexpected asset path: ' + arc)

    seen = set()
    with zipfile.ZipFile(unaligned, 'w', allowZip64=True) as zout:
        for name, data, ctype in kept:
            if name in seen:
                continue
            seen.add(name)
            zi = zipfile.ZipInfo(name, date_time=(2020, 12, 15, 0, 0, 0))
            zi.compress_type = (ctype if ctype in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
                                else zipfile.ZIP_DEFLATED)
            zi.external_attr = 0o100644 << 16
            zout.writestr(zi, data, compress_type=zi.compress_type, compresslevel=6)

        if 'classes2.dex' in seen:
            sys.exit('duplicate entry: classes2.dex')
        seen.add('classes2.dex')
        zi = zipfile.ZipInfo('classes2.dex', date_time=NEW_TIME)
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.external_attr = 0o100644 << 16
        zout.writestr(zi, dex.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)

        for arc, full in new_files:
            if arc in seen:
                sys.exit('duplicate entry: ' + arc)
            seen.add(arc)
            data = full.read_bytes()
            ext = full.suffix.lower()
            ctype = zipfile.ZIP_STORED if ext in common.STORE_EXT else zipfile.ZIP_DEFLATED
            zi = zipfile.ZipInfo(arc, date_time=NEW_TIME)
            zi.compress_type = ctype
            zi.external_attr = 0o100644 << 16
            zout.writestr(zi, data, compress_type=ctype, compresslevel=9)
    print('unaligned apk: %.2f MB, %d entries' % (unaligned.stat().st_size / 1048576, len(seen)))

    if aligned.exists():
        aligned.unlink()
    env = dict(os.environ)
    ld = [p for p in common.ZIPALIGN_LIBS if os.path.isdir(p)]
    if env.get('LD_LIBRARY_PATH'):
        ld.append(env['LD_LIBRARY_PATH'])
    if ld:
        env['LD_LIBRARY_PATH'] = ':'.join(ld)
    run([common.ZIPALIGN, '-p', '-f', '4', unaligned, aligned], env=env)
    print('zipalign: ok')

    common.ensure_keystore()
    signer = common.apksigner_cmd()
    if final.exists():
        final.unlink()
    run(signer + [
        'sign',
        '--ks', common.KEYSTORE, '--ks-key-alias', common.KS_ALIAS,
        '--ks-pass', 'pass:' + common.KS_PASS, '--key-pass', 'pass:' + common.KS_PASS,
        '--v1-signing-enabled', 'true',
        '--v2-signing-enabled', 'true',
        '--v3-signing-enabled', 'true',
        '--v4-signing-enabled', 'false',
        '--out', final, aligned,
    ])
    print('apksigner sign: ok')
    run(signer + ['verify', '-v', '--print-certs', final])

    sha = hashlib.sha256(final.read_bytes()).hexdigest()
    with zipfile.ZipFile(final) as zf:
        bad = zf.testzip()
        names = zf.namelist()
        n_entries = len(names)
    for required in ('classes.dex', 'classes2.dex', 'assets/www/index.html', 'AndroidManifest.xml'):
        if required not in names:
            sys.exit('最终 APK 缺少必需条目：%s' % required)
    os.chmod(final, 0o644)
    print()
    print('FINAL: %s' % final)
    print('size: %d bytes (%.2f MB)' % (final.stat().st_size, final.stat().st_size / 1048576))
    print('entries: %d, zip testzip: %s' % (n_entries, bad))
    print('sha256: %s' % sha)
    print('classes2.dex: %d bytes' % (dex.stat().st_size))

    aapt2 = aapt2_cmd()
    if aapt2:
        try:
            badging = subprocess.run(aapt2 + ['dump', 'badging', str(final)],
                                     capture_output=True, text=True, check=True).stdout
            for line in badging.splitlines():
                if line.startswith(('package:', 'uses-permission:')):
                    print('  ' + line.strip())
        except Exception as exc:  # pragma: no cover - verification aid only
            print('aapt2 badging 检查跳过：%s' % exc)

    idsig = final.with_name(final.name + '.idsig')
    for tmp in (unaligned, aligned, idsig):
        if tmp.exists():
            tmp.unlink()
    print('intermediate files removed')
    return final


def main():
    parser = argparse.ArgumentParser(description='Build APK with native UpdatePlugin')
    parser.add_argument('--version-name', help='override tools/native/version.json')
    parser.add_argument('--version-code', type=int, help='override tools/native/version.json')
    args = parser.parse_args()
    version_name, version_code = read_version(args)
    apktool = decode_if_needed()
    patch_decoded(version_name, version_code)
    dex = compile_plugin()
    base_apk = build_shell_apk(apktool)
    assemble(base_apk, dex)


if __name__ == '__main__':
    main()
