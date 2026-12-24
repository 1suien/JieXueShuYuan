# 戒学书院 · 阅读增强版（JieXueShuYuan Reader）

> 在原版《戒学书院》APK 的基础上重做网页界面并补齐阅读功能；Android 端（Manifest、资源、Cordova 运行时、dex）保持原样，**只替换 `assets/www`**。完全离线，无广告、无统计、无网络请求。

[下载安装](#下载安装) · [本版更新](#本版更新v120-reader) · [功能](#功能) · [截图](#截图) · [构建](#从源码构建) · [测试](#测试) · [已知限制](#已知限制) · [版权与许可](#版权与许可)

## 下载安装

- **GitHub Releases（推荐）**：[最新版本](https://github.com/1suien/JieXueShuYuan/releases/latest)
- 当前版本 **v1.2.0-reader**：[发布说明](docs/RELEASE-v1.2.0-reader.md) · [直接下载 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.2.0-reader/JieXueShuYuan-1.2.0-reader.apk)
- 历史版本：[v1.1.0-reader](docs/RELEASE-v1.1.0-reader.md) · [v1.0.0-reader](docs/RELEASE-v1.0.0-reader.md)

| 项 | 值 |
| --- | --- |
| 安装包 | `JieXueShuYuan-1.2.0-reader.apk`（仓库内为 `dist/戒学书院-1.0-阅读增强.apk`） |
| 大小 | 48,268,424 字节（约 46.0 MiB；原版 43,873,387 字节，增约 4.4 MB） |
| SHA-256 | `a51cd09725e76ba9a50e92db57927ed8747e10c0a7d18fd3058ed28dc8b94bba` |
| 包名 / 版本 | `com.miyi.htudy` / 1.0（versionCode 10000，未改） |
| SDK | minSdk 14，targetSdk 26（未改） |
| 签名 | 本地调试密钥（`CN=Android Debug`），v1 + v2 + v3 校验通过 |

> **安装说明**
>
> - 之前装的是**原版**或**其他签名**的版本：必须先卸载旧版再安装（重打包签名与原版不同，Android 不会覆盖安装）；卸载会清除旧版应用数据。
> - 之前装的是本仓库 **v1.0.0-reader / v1.1.0-reader**：签名相同、versionCode 相同，通常可以直接覆盖安装，**阅读记录 / 笔记会保留**。若系统不允许覆盖，再卸载重装（会清空数据）。
> - 书签功能已在 v1.2.0 移除：旧版保存的书签不再显示，但不影响阅读记录、笔记与进度。
> - 调试签名适合侧载 / 自用；如需长期分发或上架，请用正式密钥重新签名（见[构建](#从源码构建)）。

## 本版更新（v1.2.0-reader）

- **删除书签功能**：去掉阅读页顶部/文末的书签按钮、首页「我的书签」快捷卡和「书签」页签；首页快捷卡回到 3 个，记录页改为「阅读记录」「笔记」两个页签（默认进入阅读记录）。阅读记录、进度、续读和读完标记保留。
- **新增正文划线 + 选区记笔记**：在正文中长按选中文字后，页面底部会出现「已选 N 字 · 划线 · 记笔记 · ×」工具条。
  - 「划线」保存为正文高亮；点击高亮可打开笔记面板补写、修改或删除（删除二次确认）。
  - 「记笔记」保存划线并自动带上「划线原文」，随后可写下自己的想法。
  - 再次选中已有划线会打开已有笔记编辑，不会重复创建；笔记页统一展示引文、自写文字和「仅划线」标记。
  - 原有的按当前位置记笔记（顶部笔记按钮 / 文末「写笔记」）继续保留，位置笔记与划线笔记统一显示、计数和编辑。
- **优化**：夜间模式下次要按钮（如「从头读」）的文字对比度修复；320px 宽度下选区工具条不溢出。
- v1.1.0 的改进继续保留：阅读记录点击回到记录位置、阅读笔记、整本书「已读完」标记、首页「继续阅读」与「从头读」。

完整说明见 [docs/RELEASE-v1.2.0-reader.md](docs/RELEASE-v1.2.0-reader.md)。

## 功能

**内容**：62 部书、1902 篇文章；正文与原版逐篇比对 **0 差异**（仅移除旧版无效的 `http://#` 链接和旧页头/页脚控件）。

**首页**
- 顶部搜索 / 设置入口；继续阅读卡片（书名、篇名、已读百分比、继续读 / 从头读）
- 62 部书的网格书架，每本显示篇数；读过的书显示「在读」和进度条；整本读完显示「✓ 已读完」与完整进度条；部分读完显示「已读 N 篇」
- 「搜索全书」「阅读记录」「我的笔记」三个快捷卡，实时显示数量

**书库（分类）**
- 每本书的篇目列表；顶部按标题即时筛选；已读篇目带「已读完」标记，在读篇目显示百分比
- 已整本读完的书，标题下方显示「✓ 已读完」；每篇显示篇序号

**阅读页**
- 顶部：返回、篇名、笔记（带数量角标）、`Aa` 设置；上方细进度条
- 标题下方：所属书库（可点回书库）、预计阅读时间、字数、未读 / 已读百分比 / 已读完
- 阅读设置：日间 / 米黄 / 护眼 / 夜间四种主题；字号 15–28；行距三档（紧/标准/松）；设置全局保存
- 底部固定栏：上一篇 / 目录 / 下一篇；右下角回到顶部
- 滚动位置自动记忆：首页「继续阅读」、阅读记录、在读篇目的上一篇/下一篇会自动续读；「从头读」从开头开始
- **正文划线 & 选区记笔记**：长按选中正文文字 → 底部工具条「划线 / 记笔记」；已划线文字再次选中或点击会打开已有笔记；纯划线显示「仅划线」，可随时补写；每段划线最多 800 字
- **阅读笔记**：顶部笔记按钮或文末「写笔记」可在当前阅读位置记笔记；面板内可编辑、删除（二次确认）、点击跳转；顶部显示本篇笔记/划线数量
- 文章结束处保留原页脚寄语，并提供「写笔记」「返回书库」操作
- 搜索进入时自动高亮命中词并滚动到第一处

**全书搜索**（`html/search.html`）
- 搜索范围：书名、文章标题、开头约 640 字正文、每篇约 14 个高频关键词；支持空格分隔多关键词（AND）
- 结果分「书库」「文章」两组；文章结果显示片段并高亮命中词；最多 80 条，可继续收窄
- 热词与最近搜索；点开结果会全文高亮命中位置（若词在正文后段，定位到首次出现处）
- 正文中后段且未被选为关键词的词不逐字索引（见[已知限制](#已知限制)）

**记录 · 笔记**（`html/bookmarks.html`）
- 「阅读记录」「笔记」两个页签，统一查看、删除；阅读记录可一键清空（需二次确认）
- 每条显示书名、篇名、时间、进度；已读完的篇目带「✓ 已读完」标记
- 点击阅读记录回到记录的位置；点击笔记回到笔记所在位置
- 笔记页条目显示引用原文与自写文字；纯划线显示「仅划线 · 点开可补写笔记」；删除需二次确认
- 首页「阅读记录」「我的笔记」快捷卡分别直达对应页签

**界面**：自绘样式（无 jQuery Mobile），中文衬线正文、卡片式布局；适配 320–820px 宽度，含安全区与“减少动态效果”偏好；移除了旧版 jQuery/Mobile/lightbox/swiper 等全部旧脚本与图片（只保留 logo）。

## 截图

| 首页 | 继续阅读 | 夜间模式 |
| --- | --- | --- |
| ![首页](docs/screenshots/home.png) | ![继续阅读](docs/screenshots/home-continue.png) | ![夜间](docs/screenshots/home-night.png) |

| 书库 | 阅读页 | 米黄主题 |
| --- | --- | --- |
| ![书库](docs/screenshots/gallery.png) | ![阅读页](docs/screenshots/article.png) | ![米黄](docs/screenshots/article-sepia.png) |

| 全书搜索 | 命中高亮 | 选区操作 |
| --- | --- | --- |
| ![搜索](docs/screenshots/search.png) | ![命中](docs/screenshots/article-search.png) | ![选区](docs/screenshots/selection.png) |

| 划线并记笔记 | 笔记与划线 | 读完标记 |
| --- | --- | --- |
| ![划线记笔记](docs/screenshots/note-from-selection.png) | ![笔记](docs/screenshots/notes.png) | ![读完](docs/screenshots/done.png) |

| 阅读记录 | 笔记空态 |
| --- | --- |
| ![记录](docs/screenshots/history.png) | ![笔记空态](docs/screenshots/notes-empty.png) |

## 仓库结构

```text
.github/workflows/release.yml   推送 v* tag 时自动创建 / 更新 Release
docs/                           截图与版本发布说明
reference/                      原版 APK 留存（构建与对照用，见 reference/README.md）
tools/prepare.py                从原版 APK 解出 assets/www → extract/
tools/build_data.py             可选：重建书名/篇目数据与搜索索引（需要 jieba）
tools/build_site.py             生成新站点到 work/base/assets/www
tools/build_apk.py              重打包 + zipalign + 签名 + 校验 → dist/
tools/site/                     新界面源码（index/search/bookmarks、CSS、JS、logo）
tools/data/                     已生成的 books-data.js / search-index.js
tests/                          无头 Chromium 回归测试（e2e / edge / v11 / v12）
dist/戒学书院-1.0-阅读增强.apk  构建好的安装包（Release 资产来源）
```

## 从源码构建

环境：Python 3.9+、JDK 17（`java` / `keytool`）、Android build-tools（`zipalign`、`apksigner`）。脚本会优先用 `PATH` 中的工具，也支持下面的环境变量覆盖：

| 变量 | 作用 |
| --- | --- |
| `JX_ORIGINAL_APK` | 原版 APK 路径（默认 `reference/戒学书院-1.0-原版.apk`） |
| `JX_KEYSTORE` / `JX_KS_ALIAS` / `JX_KS_PASS` | 签名密钥（默认 `~/.android/debug.keystore`，别名 `androiddebugkey`，口令 `android`；不存在时用 `keytool` 自动生成调试密钥） |
| `JX_JAVA` / `JX_KEYTOOL` / `JX_ZIPALIGN` / `JX_APKSIGNER` | 指定对应工具（`JX_APKSIGNER` 可为可执行文件或 jar） |
| `JX_WWW` / `JX_SHOTS` / `JX_PLAYWRIGHT` | 测试用：站点目录、截图目录、Playwright 模块 |

```bash
# 1) 解出原版 APK 的网页资源 → extract/（首次；已有则跳过）
python3 tools/prepare.py

# 2) 生成新站点 → work/base/assets/www（1902 篇改写 + 新首页 / 搜索 / 记录 · 笔记页）
python3 tools/build_site.py

# 3) 重打包、对齐、签名、校验 → dist/戒学书院-1.0-阅读增强.apk
python3 tools/build_apk.py
```

- 全流程只读 `reference/戒学书院-1.0-原版.apk` 与 `extract/`，不会改动原版 APK。
- 仓库内的 `tools/data/` 已包含生成好的数据；`build_site.py` 会优先使用它。若要重建数据：`pip install jieba` → `python3 tools/build_data.py`（1902 篇全量约 2 分钟）→ 再 `build_site.py`。
- 在相同工具链下重复构建，产物 SHA-256 与 `dist/` 中一致（本机已验证）；不同版本的 `zipalign`/JDK 可能影响对齐与签名细节。
- 本仓库开发容器无 root，`zipalign` 所需的 Android 共享库从 Debian 包解压在 `work/libs/sysroot`；`build_apk.py` 会自动补 `LD_LIBRARY_PATH`。普通环境装有 Android build-tools 时不需要这一步。

## 测试

```bash
# 可选：npm i -D playwright && npx playwright install chromium
node tests/e2e.mjs     # 首页/设置/书库/阅读/滚动进度/搜索/高亮/记录/续读/超大单篇
node tests/edge.mjs    # 空搜索/无结果/热词/最近搜索/返回恢复/首末篇/字号/弹层/溢出检查
node tests/v11.mjs     # 记录续读 42%/位置笔记/整本书读完标记/320px 笔记面板（50 项）
node tests/v12.mjs     # 去书签/选区工具条/划线/引文笔记/重叠选区/持久化/回跳/删除（68 项）
```

测试脚本使用 Playwright 无头 Chromium，默认自动寻找 `playwright` 或本机已安装的路径；可用 `JX_PLAYWRIGHT` 指定。若在精简容器中运行 Chromium，需要自行补 `LD_LIBRARY_PATH` / `FONTCONFIG_*`（见 `tests/_env.mjs`）。

已通过的验证：

- `e2e.mjs`、`edge.mjs`、`v11.mjs`（50 项）、`v12.mjs`（68 项）均 ALL PASSED，无页面错误；截图见 `tests/shots/`，README 使用的截图见 `docs/screenshots/`。
- 1902 篇文章文本校验：缺失 0，文本差异 0。
- APK：`aapt2 dump badging` 包名/标签/权限/SDK 与原版一致；1992 个条目；`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；解包核对已无书签按钮/页签/API，包含选区与笔记脚本。

## 已知限制

- **搜索不是全文逐字索引**：为保证体积（APK 由 43.9 MB 增至 48.3 MB，约 +4.4 MB）与加载速度，只索引了书名、标题、开头约 640 字和关键词。正文中后段且未被选为关键词的词可能搜不到；可换更常见的词或直接翻阅。命中关键词时会跳转到正文首次出现处并高亮。
- **笔记 / 划线只保存在本机**：存在 WebView 的 localStorage 中；清除应用数据、卸载应用或换设备会丢失；当前没有导出/同步功能。单条笔记文字最多 2000 字，每段划线最多 800 字，最多保留 500 条（位置笔记与划线笔记合计）。
- **划线依赖正文文本**：按字符偏移保存；本版正文未改，旧划线可正常还原。未来若修改正文内容，旧划线位置可能需要重新调整。
- **系统选择菜单不可定制**：长按选中文字后系统仍会显示“复制 / 分享 / 全选 / 网页搜索”，划线/记笔记使用页面底部自带的工具条；Chromium 自动化验证通过，但未在真机上验证触摸选区。
- **“已读完”的口径**：单篇滚动到 90% 或到文末即记为已读完；标记一旦获得会保留，回看前文不会取消。整本书的「已读完」要求所有篇目都已读完。阅读记录保存的是最近一次停留位置；把文章滚回开头并离开，记录会更新到开头。
- **建议 Android 7.0+ 或已更新系统 WebView**：界面使用 CSS 变量、Grid 等现代特性；Android 5/6 更新过 WebView 即可，Android 4.x 旧 WebView 会降级显示（内容仍可读）。
- 未连接真机，未做真机安装测试；页面用 Chromium 在 390×844、320×640、820×1000 下验证。硬件返回键沿用 Cordova WebView 默认历史返回（与原版一致）。
- 签名是本地调试密钥，适合侧载；若需长期分发/上架，建议用正式密钥重新签名（改 `JX_KEYSTORE` 即可）。换钥匙后需卸载旧版再装。
- 包名、版本号、安卓清单与权限均未改；`versionName` 仍为 1.0。本项目用发布 tag 区分版本（如 `v1.0.0-reader`、`v1.1.0-reader`、`v1.2.0-reader`）。

## 版权与许可

- **代码**：`tools/site/` 下的新界面代码、`tools/` 下的构建脚本、测试与文档采用 [MIT License](LICENSE)。
- **原版应用与书籍内容**：原版《戒学书院》APK、其中的书籍正文、商标与原始界面版权归原作者/权利人所有。本仓库不主张对原版应用及其内容的任何权利；`reference/` 留存原版 APK 与 Release 中的安装包仅用于备份、复现构建与阅读界面研究。如权利人认为不妥，可删除 `reference/` 与 Releases 中的安装包。
- 本仓库不提供任何书籍内容的在线分发，也不对使用者的使用方式负责；请遵守所在地法律法规。
