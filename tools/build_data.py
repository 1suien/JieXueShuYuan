#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extract book structure from the original index.html and build search data.
Reads extract/assets/www (pristine original, prepared by tools/prepare.py) and
writes JS data into work/base/assets/www/html/js/.
"""
import argparse, json, os, re, html, sys, time, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'extract', 'assets', 'www')
OUT = os.path.join(ROOT, 'work', 'base', 'assets', 'www', 'html', 'js')
os.makedirs(OUT, exist_ok=True)

DOMAIN_WORDS = '''戒色 手淫 意淫 邪淫 遗精 滑精 梦遗 心魔 断念 戒友 戒油子 戒为良药 戒色吧 前列腺炎 前列腺 阳痿 早泄 肾虚 肾气 精气 精液 戒断反应 破戒 连续破戒 慎独 修心 观心 觉察 黄源 黄片 情色 色情 诱惑 欲望 多巴胺 内啡肽 成瘾 性瘾 意恶 暗漏 频遗 固肾功 站桩 打坐 冥想 行善 孝顺 忏悔 感恩 养生 恢复 晨勃 勃起 睾丸 会阴 精索静脉曲张 尿频 尿急 尿等待 神经症 焦虑症 抑郁症 强迫症 社恐 失眠 脱发 白发 痤疮 痘痘 黑眼圈 记忆力 注意力 脑力 戒色文章 戒色方法 戒色体系 实战 口诀 白骨观 不净观 念起即断 念起不随 念起即觉 觉之即无 戒色十规 戒色七部曲 飞翔 戒者录 戒者笔记 戒海明灯 寿康宝鉴 欲海回狂 欲海慈航 以戒为师 戒学三字经 戒色德训 戒色金牌体系 终极净化 精戒门 戒友谈 问答录 伤精 养精 治疗性瘾 跳出色情陷阱 阴律无情 保富法 因果 报应 福报 阴德 德行 孝道 邪念 杂念 妄念 恶念 淫念 欲念 断念口诀 观心断念 觉察断念 念头 戒断 戒除 戒掉 戒断症状 康复 调理 锻炼 运动 跑步 早睡 早起 作息 睡眠 熬夜 久坐 饮食 素食 吃素 放生 念佛 诵经 持咒 拜忏 礼佛 学佛 佛法 佛教 传统文化 弟子规 了凡四训 圣贤 道德 伦理 贞操 贞节 婚姻 夫妻 家庭 子女 胎教 优生 节欲 禁欲 纵欲 性行为 性教育 性心理 手淫无害论 无害论 适度无害 控制遗精 提肛 缩肛 深蹲 八段锦 五禽戏 太极 中医 西医 医院 医生 药物 治疗 复发 反复 症状 病情 疾病 病症 精索 附睾 阴茎 龟头 包皮 肾亏 肾精 精子 不举 尿不尽 尿黄 尿痛 腰酸 腰痛 耳鸣 头晕 头痛 乏力 疲劳 精神不振 注意力不集中 记忆力下降 反应迟钝 思维迟钝 焦虑 抑郁 社恐 强迫 神经衰弱 植物神经 内分泌 激素 肾上腺 雄激素 睾酮 荷尔蒙 父母 妻子 丈夫 女子 男子 男女 夫妻 儿子 女儿 父亲 母亲 兄弟 姐妹 家庭 事业 学业 学生 老师 同学 朋友 社会 国家 法律 道德 犯罪 法律 强奸 猥亵 嫖娼 卖淫 妓女 嫖客 婚外情 婚外恋 出轨 离婚 堕胎 流产 不孕 不育 梅毒 艾滋 性病 疾病 健康 长寿 富贵 功名 科举 官运 命运 风水 算命 面相 手相 文昌 阴骘 阴德 阳德 积德 积善 善报 恶报 现世报 来世 轮回 地狱 天堂 极乐 往生 净土 佛菩萨 观音 地藏 弥陀 阿弥陀佛 药师佛 因果报应 善恶 罪业 业障 消业 忏悔 发愿 行善积德 戒杀 放生 吃素 念佛 诵经 打坐 禅修 内观 四念处 不净观 白骨观 安那般那 呼吸 观呼吸 冥想 正念 觉察 当下 临在 心魔 邪念 淫念 欲念 念头 想法 冲动 怂恿 侥幸 借口 贪恋 贪念 执着 妄想 分别 执着 嗔恨 嫉妒 傲慢 怀疑 懈怠 懒惰 拖延 逃避 放纵 沉迷 上瘾 依赖 空虚 无聊 寂寞 孤独 压抑 郁闷 烦躁 易怒 暴躁 情绪 心态 心理 思想 精神 身体 健康 症状 恢复 调理 养生 锻炼 早睡 早起 作息 饮食 熬夜 久坐 运动'''.split()

STOPWORDS = set('''我们 你们 他们 她们 它们 自己 这个 那个 这些 那些 这样 那样 这种 那种 这里 那里 这么 那么 一个 一些 一种 一样 一直 一定 一切 一起 一下 一点 没有 因为 所以 但是 可是 不过 然后 如果 虽然 而且 并且 或者 还是 就是 只是 只有 只要 不是 不能 不要 不会 能够 应该 需要 知道 觉得 认为 看到 听到 告诉 时候 现在 以前 以后 之前 之后 当时 今天 明天 昨天 每天 很多 许多 非常 特别 十分 比较 更加 已经 曾经 正在 还有 其实 确实 当然 也许 大概 怎样 哪里 哪个 多少 几个 一次 两种 三个 第一 第二 第三 第四 第五 各种 任何 所有 全部 部分 开始 结束 下来 上去 起来 出来 过来 回来 进去 出去 下去 上来 有时 有人 有些 有点 人们 别人 大家 人家 东西 事情 问题 方面 情况 地方 时间 过程 结果 原因 内容 回答 答案 建议 提醒 希望 祝福 感谢 加油 努力 坚持 成功 失败 幸福 快乐 痛苦 开心 难过 害怕 担心 紧张 压力 情绪 刺激 快感 舒服 享受 满足 需求 习惯 行为 动作 程度 水平 能力 力量 作用 影响 效果 意义 价值 目的 目标 计划 安排 步骤 阶段 时期 年龄 岁数 年代 月份 日期 小时 分钟 秒钟 星期 周末 今年 去年 明年 小时候 年轻 目前 如今 过去 未来 将来 最后 最终 首先 其次 另外 此外 总之 综上 因此 于是 然而 尽管 即使 假如 要是 除非 无论 不管 由于 为了 以便 以免 以及 甚至 尤其 极其 相当 越来越 多么 容易 如此 必须 不可 后来 关于 学会 不断 那时 变得 彻底 研究 失败 痛苦 害怕 担心 紧张 情绪 习惯 动作 效果 感觉 身体 心理 思想 精神 生活 工作 学习 文章 经验 方式 方法 行为 力量 能力 水平 程度 作用 影响 意义 价值 方面 问题 情况 东西 事情 时间 过程 结果 原因 内容 回答 答案 建议 提醒 希望 祝福 感谢 努力 坚持 成功 幸福 快乐 开心 难过 压力 刺激 快感 舒服 享受 满足 需求 步骤 阶段 时期 年龄 年代 月份 日期 小时 分钟 那么 这里 那里 如此 后来 关于 现在 当时 今天 明天 昨天 每天 以前 以后 之前 之后 很多 许多 非常 特别 十分 比较 更加 已经 曾经 正在 还有 其实 确实 当然 也许 大概 怎样 哪里 哪个 多少 几个 一次 两种 三个 各种 任何 所有 全部 部分 开始 结束 一下 一直 一定 一样 一般 一边 一面 有时 有人 有些 有点 人们 别人 大家 人家 可以 可能 应该 需要 知道 觉得 认为 看到 听到 告诉 时候 这个 那个 这些 那些 这样 那样 这种 那种 我们 你们 他们 她们 它们 自己 因为 所以 但是 可是 不过 然后 如果 虽然 而且 并且 或者 还是 就是 只是 只有 只要 不是 不能 不要 不会 能够 以及 甚至 尤其 极其 相当 越来越 多么 不用 不必 无须 无需 不得 不应 不该 无法 未能 尚未 未曾 也许 或许 大概 大约 左右 上下 至少 起码 至多 最多 不过 仅仅 只是 只有 才 便是 而是 并非 并不 并未 未免 难免 不妨 千万 万万 究竟 到底 终于 总算 还是 或者 或是 以及 连同 并且 况且 何况 以至于 以至 以致 进而 从而 因此 所以 因而 故而 故此 于是 那么 则 便 只是 不过 但 但是 可是 然而 却 倒 反而 偏偏 唯独 唯有 只有 除了 除非 无论 不管 任凭 即使 哪怕 纵然 纵使 固然 虽然 尽管 例如 比如 譬如 诸如 所谓 因为 所以 由于 鉴于 至于 关于 对于 针对 按照 根据 通过 经过 随着 沿着 朝着 向着 为了 免得 省得 好在 幸亏 多亏 别说 何况 况且 尚且 乃至 以至 以致 进而 从而 然后 接着 于是 后来 从此 从此以后 从此之后 与此同时 与此同时 同时 一旦 万一 如果 要是 假如 假使 倘若 若是 只要 只有 除非 无论 不管 尽管 虽然 即使 哪怕 纵然 纵使 固然 诚然 当然 果然 居然 竟然 幸亏 多亏 好在 恰巧 恰好 正好 偏偏 难道 究竟 到底 毕竟 终究 终归 未尝 未必 不必 不用 无须 无需 不可 不能 不得 不应 不该 不要 别 莫 勿 没有 没 不曾 未曾 曾经 已经 早已 早就 刚刚 刚才 正在 将要 快要 就要 马上 立刻 立即 顿时 随即 随后 接着 然后 后来 从此 以后 以前 之前 之后 以来 当时 那时 这时 此时 同时 现在 如今 目前 今天 昨天 明天 每天 天天 常常 经常 往往 时常 有时 偶尔 向来 从来 一直 始终 总是 老是 再三 屡次 再次 重新 也 还 仍然 依然 依旧 照样 同样 一起 一同 共同 互相 相互 彼此 各自 分别 逐个 一一 陆续 纷纷 接连 连续 不断 反复 一再 越来越 越 愈发 更加 更 尤其 特别 格外 十分 非常 很 挺 太 极其 极为 相当 比较 较为 较 稍微 略微 几乎 简直 差不多 大约 大概 也许 或许 可能 恐怕 大约 左右 上下 至少 起码 至多 最多 不过 仅仅 只 只是 只有 才 就是 便是 而是 不是 并非 并不是 并不 并未 未曾 未免 难免 不妨 可以 能够 能 会 要 想 愿意 肯 敢 应该 应当 该 必须 需要 得 值得 配 不许 不准 禁止 严禁 切忌 务必 一定要 千万 万万 究竟 到底 终于 总算 还是 或者 或 或是 以及 及 和 与 跟 同 连同 并且 并 且 而且 而 况 况且 何况 甚至 以至于 以至 以致 进而 从而 于是 因此 所以 因而 故而 故此 那么 则 就 便 才 只是 不过 但 但是 可是 然而 却 倒 反而 偏偏 唯独 唯有 只有 除了 除非 无论 不管 任凭 即使 哪怕 纵然 纵使 固然 虽然 尽管 即使如此 话虽如此 于是 终于 起来 下来 上来 出来 过来 回来 进去 出去 下去 上来 一下 一直 一定 一样 一般 一边 一面 有时 有些 有点 有人 有些 这个 那个 这些 那些 这样 那样 这种 那种 这里 那里 这么 那么 哪些 哪里 哪个 谁 什么 怎么 怎样 为什么 为何 如何 多少 几 个 们 的 了 着 过 是 在 有 和 与 及 或 而 但 却 也 都 就 才 只 又 再 还 很 更 最 太 非常 十分 特别 尤其 已经 曾经 正在 将 将要 快要 就要 马上 立刻 立即 顿时 随即 随后 接着 然后 后来 从此 以后 以前 之前 之后 以来 当时 那时 这时 此时 同时 现在 如今 目前 今天 昨天 明天 每天 天天 常常 经常 往往 时常 有时 偶尔 向来 从来 一直 始终 总是 老是 再三 屡次 再次 重新'''.split())
STOPWORDS |= set('''方得 要么 此言 这是 是因为 之时 之中 之一 以上 以下 其中 其他 其它 此刻 那天 那日 有时候 有的人 有些人 众人 严谨 译文 杀害 了解 理解 明白 发现 出现 发生 产生 形成 成为 作为 进行 开展 完成 达到 实现 提高 增加 减少 改变 改善 解决 处理 面对 应对 继续 停止 保持 放弃 选择 决定 尝试 练习 训练 接受 克服 战胜 摆脱 远离 避免 预防 控制 管理 调节 调整 培养 建立 养成'''.split())

def norm(s):
    s = s.replace('\u3000', ' ').replace('\xa0', ' ')
    s = re.sub(r'\s+', ' ', s)
    return s.strip()

def parse_books():
    s = open(os.path.join(SRC, 'index.html'), encoding='utf-8-sig').read()
    pages = re.findall(r'<div[^>]*id="(Gallery\d{3})"[^>]*>(.*?)(?=<div[^>]*data-role="page"|$)', s, re.S)
    books = []
    for gid, block in pages:
        m = re.search(r'<h1>(.*?)</h1>', block, re.S)
        name = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip() if m else ''
        links = re.findall(r'<a[^>]*href="([^"]+)"[^>]*rel="external"[^>]*>(.*?)</a>', block, re.S)
        items = []
        for h, t in links:
            if 'html\\' not in h:
                continue
            u = h.replace('\\', '/')
            u = u[len('html/'):] if u.startswith('html/') else u
            title = html.unescape(re.sub(r'<[^>]+>', '', t)).strip()
            items.append([title, u])
        books.append([gid[7:], name, items])
    return books

def extract_paras(u):
    p = os.path.join(SRC, 'html', u)
    s = open(p, encoding='latin-1').read()
    m = re.search(r'<div[^>]*data-role="content"[^>]*>(.*?)<div[^>]*data-role="controlgroup"', s, re.S)
    if not m:
        raise RuntimeError('no content block: ' + p)
    block = m.group(1)
    out = []
    for x in re.findall(r'<p[^>]*>(.*?)</p>', block, re.S):
        x = re.sub(r'<[^>]+>', '', x)
        x = html.unescape(x)
        x = norm(x)
        out.append(x)
    return out

def make_excerpt(flat, n):
    if len(flat) <= n:
        return flat
    cut = flat[:n]
    # try to end at a sentence boundary
    best = max(cut.rfind('。'), cut.rfind('！'), cut.rfind('？'), cut.rfind('；'), cut.rfind('，'))
    if best >= n * 0.55:
        cut = cut[:best + 1]
    return cut.rstrip() + '…'

def main():
    if not os.path.isfile(os.path.join(SRC, 'index.html')):
        sys.exit('缺少 extract/assets/www：请先运行 python3 tools/prepare.py（从原版 APK 解出原始网页资源）')
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--excerpt', type=int, default=640)
    ap.add_argument('--tags', type=int, default=14)
    ap.add_argument('--dump', action='store_true')
    args = ap.parse_args()

    import jieba
    jieba.setLogLevel(60)
    jieba.initialize()
    for w in DOMAIN_WORDS:
        if len(w) >= 2:
            jieba.add_word(w, freq=200000)
    domain = set(DOMAIN_WORDS)
    freq = jieba.dt.FREQ
    tt = time.time()

    books = parse_books()
    total = sum(len(b[2]) for b in books)
    print(f'books={len(books)} total={total}', flush=True)
    books_data = {'v': 1, 'total': total, 'books': books}
    with open(os.path.join(OUT, 'books-data.js'), 'w', encoding='utf-8') as f:
        f.write('window.JX_BOOKS=' + json.dumps(books_data, ensure_ascii=False, separators=(',', ':')) + ';\n')

    items = []
    snippet_count = 0
    n_tags_total = 0
    n = 0
    for gid, gname, its in books:
        for title, u in its:
            n += 1
            if args.limit and n > args.limit:
                break
            paras = extract_paras(u)
            title_p = next((x for x in paras if x), '')
            body = [x for x in paras if x][1:]
            flat = norm(' '.join(body))
            excerpt = make_excerpt(flat, args.excerpt)

            cnt = {}
            for w in jieba.lcut(flat):
                w = w.strip()
                if len(w) < 2 or len(w) > 6 or w in STOPWORDS:
                    continue
                if not re.search(r'[\u4e00-\u9fffA-Za-z]', w):
                    continue
                if re.fullmatch(r'[0-9A-Za-z]+', w):
                    continue
                if re.fullmatch(r'[0-9零〇一二三四五六七八九十百千万亿两]+[年月日岁次]?', w):
                    continue
                if w not in domain and freq.get(w, 0) > 5000:
                    continue
                cnt[w] = cnt.get(w, 0) + 1
            # only repeated words; short texts fully covered by the excerpt get no tags
            if len(flat) <= len(excerpt):
                ranked = []
            else:
                repeated = [(w, c) for w, c in cnt.items() if c >= 2]
                ranked = sorted(repeated, key=lambda kv: (-kv[1], -len(kv[0]), kv[0]))[:args.tags]
            kws = []
            for w, c in ranked:
                pos = flat.find(w)
                if pos >= 0 and pos < len(excerpt) - len(w):
                    kws.append([w])
                elif pos >= 0:
                    a = max(0, pos - 24)
                    b = min(len(flat), pos + len(w) + 30)
                    snip = flat[a:b].strip()
                    kws.append([w, snip])
                    snippet_count += 1
                else:
                    kws.append([w])
            n_tags_total += len(kws)
            items.append([u, excerpt, kws])
        if args.limit and n > args.limit:
            break
    data = {'v': 1, 'n': len(items), 'items': items}
    js = 'window.JX_SEARCH_INDEX=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    with open(os.path.join(OUT, 'search-index.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    stats = {
        'books': len(books), 'total': total, 'indexed': len(items),
        'index_chars': len(js), 'index_utf8': len(js.encode('utf-8')),
        'index_deflate9': len(zlib.compress(js.encode('utf-8'), 9)),
        'books_chars': os.path.getsize(os.path.join(OUT, 'books-data.js')),
        'excerpt_chars': sum(len(x[1]) for x in items),
        'tags': n_tags_total, 'snippets': snippet_count,
        'excerpt_limit': args.excerpt, 'tag_limit': args.tags,
        'seconds': round(time.time() - tt, 1),
    }
    print(json.dumps(stats, ensure_ascii=False, indent=1), flush=True)
    if args.dump:
        for u, ex, kws in items[:5]:
            print(u, ex[:80], kws)

if __name__ == '__main__':
    main()
