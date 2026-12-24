#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the 戒学书院 reading-enhanced web assets into work/base/assets/www.

Reads original article pages from extract/assets/www/html, keeps their body
content, and writes new shells (reader UI, themes, progress, search, bookmarks).
All article metadata comes from the generated books-data.js.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXTRACT = ROOT / 'extract' / 'assets' / 'www'
BASE = ROOT / 'work' / 'base' / 'assets' / 'www'
SITE = ROOT / 'tools' / 'site'
DATA = ROOT / 'tools' / 'data'

SPRITE_MARK = '<!--SPRITE-->'
CONTENT_RE = re.compile(
    r'<div[^>]*data-role="content"[^>]*>(.*?)<div[^>]*data-role="controlgroup"',
    re.S | re.I,
)
EARLY_SCRIPT = (
    "<script>(function(){try{var s=JSON.parse(localStorage.getItem('jx:settings')||'{}');"
    "var t=s.theme||'day';var c={day:'#f6f3ec',sepia:'#efe4cf',green:'#e5eee1',night:'#101214'};"
    "document.documentElement.setAttribute('data-theme',t);"
    "if(s.fontSize)document.documentElement.style.setProperty('--read-size',s.fontSize+'px');"
    "if(s.lineHeight)document.documentElement.style.setProperty('--read-lh',s.lineHeight);"
    "var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',c[t]||c.day);"
    "}catch(e){}})();</script>"
)

ARTICLE_QUOTE = '至戒靠德，唯德动天，保持警惕，做好实战。'


def esc(s):
    return (str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;').replace("'", '&#39;'))


def sprite(names=None):
    lines = (SITE / 'icons.html').read_text(encoding='utf-8').splitlines()
    head = next(l for l in lines if l.strip().startswith('<svg'))
    syms = [l for l in lines if '<symbol id=' in l]
    if names is not None:
        syms = [l for l in syms if re.search(r'<symbol id="i-([a-z-]+)"', l).group(1) in names]
    return head + '\n' + '\n'.join(syms) + '\n</svg>'


def load_data():
    """Ensure tools/data has the generated data JS; return parsed books dict."""
    DATA.mkdir(parents=True, exist_ok=True)
    for name in ('books-data.js', 'search-index.js'):
        src = BASE / 'html' / 'js' / name
        dst = DATA / name
        if src.exists():
            shutil.copy2(src, dst)
        elif not dst.exists():
            sys.exit('missing generated data file: %s' % src)
    raw = (DATA / 'books-data.js').read_text(encoding='utf-8')
    return json.loads(raw[raw.index('{'):raw.rindex('}') + 1])


def article_shell(u, title, code, content):
    return f'''<!doctype html>
<html lang="zh-CN" data-theme="day">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f6f3ec">
<meta name="format-detection" content="telephone=no">
<title>{esc(title)} · 戒学书院</title>
{EARLY_SCRIPT}
<link rel="stylesheet" href="../css/jx.css">
</head>
<body class="jx-article" data-u="{esc(u)}">
{sprite(['back', 'bookmark', 'note', 'home', 'list', 'top', 'chevron'])}

<header class="jx-topbar jx-topbar--article">
  <button type="button" class="jx-icon-btn" id="btnBack" aria-label="返回">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" xlink:href="#i-back"></use></svg>
  </button>
  <div class="jx-topbar-title" id="topTitle"></div>
  <button type="button" class="jx-icon-btn jx-note-btn" id="btnNotes" aria-label="笔记">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-note" xlink:href="#i-note"></use></svg>
    <span class="jx-note-badge" id="noteBadge" hidden></span>
  </button>
  <button type="button" class="jx-icon-btn" id="btnBm" aria-label="加入书签" aria-pressed="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bookmark" xlink:href="#i-bookmark"></use></svg>
  </button>
  <button type="button" class="jx-icon-btn jx-aa" data-open-settings aria-label="阅读设置">Aa</button>
  <div class="jx-progress" aria-hidden="true"><i id="progressBar"></i></div>
</header>

<main class="jx-read">
  <div class="jx-read-meta" id="readMeta"></div>
  <article class="jx-article-body" id="articleBody">
{content}
  </article>
  <div class="jx-article-end">
    <div class="jx-quote">{ARTICLE_QUOTE}</div>
    <div class="jx-end-actions">
      <button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="endBmBtn"></button>
      <button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="endNoteBtn">
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-note" xlink:href="#i-note"></use></svg><span>写笔记</span>
      </button>
      <a class="jx-btn jx-btn--ghost jx-btn--sm" id="endHome" href="../../index.html#Gallery{esc(code)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-home" xlink:href="#i-home"></use></svg><span>返回书库</span>
      </a>
    </div>
  </div>
</main>

<nav class="jx-bottombar" aria-label="文章导航">
  <a class="jx-bb-btn" id="btnPrev" href="#">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" xlink:href="#i-back"></use></svg><span>上一篇</span>
  </a>
  <a class="jx-bb-btn jx-bb-btn--center" id="btnToc" href="../../index.html#Gallery{esc(code)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-list" xlink:href="#i-list"></use></svg><span>目录</span>
  </a>
  <a class="jx-bb-btn" id="btnNext" href="#">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chevron" xlink:href="#i-chevron"></use></svg><span>下一篇</span>
  </a>
</nav>

<button type="button" class="jx-to-top" id="btnTop" aria-label="回到顶部">
  <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-top" xlink:href="#i-top"></use></svg>
</button>

<script src="../js/books-data.js"></script>
<script src="../js/core.js"></script>
<script src="../js/reader.js"></script>
</body>
</html>
'''


def main():
    if not (EXTRACT / 'html').is_dir():
        sys.exit('缺少 extract/assets/www：请先运行 python3 tools/prepare.py（从原版 APK 解出原始网页资源）')
    data = load_data()
    books = data['books']

    # 1. clean old web assets, install new css/js + data
    for sub in ('html/css', 'html/js', 'html/img'):
        d = BASE / sub
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)
    for name in ('core.js', 'home.js', 'search.js', 'bookmarks.js', 'reader.js'):
        shutil.copy2(SITE / name, BASE / 'html' / 'js' / name)
    for name in ('books-data.js', 'search-index.js'):
        shutil.copy2(DATA / name, BASE / 'html' / 'js' / name)
    shutil.copy2(SITE / 'jx.css', BASE / 'html' / 'css' / 'jx.css')
    shutil.copy2(SITE / 'logo.png', BASE / 'img' / 'logo.png')
    img_dir = BASE / 'html' / 'img'
    img_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SITE / 'logo.png', img_dir / 'logo.png')

    full_sprite = sprite()
    full = (SITE / 'icons.html').read_text(encoding='utf-8')

    # 2. shell pages
    for src_name, dst in (
        ('index.html', BASE / 'index.html'),
        ('search.html', BASE / 'html' / 'search.html'),
        ('bookmarks.html', BASE / 'html' / 'bookmarks.html'),
    ):
        html = (SITE / src_name).read_text(encoding='utf-8')
        html = html.replace(SPRITE_MARK, full if src_name == 'index.html' else full_sprite)
        dst.write_text(html, encoding='utf-8')

    # 3. article pages
    ok = 0
    bad = []
    total_out = 0
    for b in books:
        code, name, articles = b[0], b[1], b[2]
        for title, u in articles:
            src = EXTRACT / 'html' / u
            if not src.exists():
                bad.append((u, 'missing original'))
                continue
            raw = src.read_text(encoding='utf-8', errors='replace')
            m = CONTENT_RE.search(raw)
            if not m:
                bad.append((u, 'content not found'))
                continue
            content = m.group(1).strip()
            html = article_shell(u, title, code, content)
            dst = BASE / 'html' / u
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(html, encoding='utf-8')
            ok += 1
            total_out += len(html.encode('utf-8'))

    print('articles rewritten: %d / %d (bad: %d)' % (ok, data.get('total', 1902), len(bad)))
    if bad:
        print('BAD:', bad[:20])
        sys.exit(1)
    print('article bytes written: %.1f MB' % (total_out / 1048576.0))
    print('index.html: %d B' % (BASE / 'index.html').stat().st_size)
    print('css files:', sorted(p.name for p in (BASE / 'html' / 'css').iterdir()))
    print('js files:', sorted(p.name for p in (BASE / 'html' / 'js').iterdir()))


if __name__ == '__main__':
    main()
