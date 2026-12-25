# 戒学书院 · 阅读增强版（JieXueShuYuan Reader）

> 在原版《戒学书院》APK 的基础上重做网页界面并补齐阅读功能；Android 端（Manifest、资源、Cordova 运行时、dex）保持原样，**只替换 `assets/www`**。除可选的「更新检查」会读取版本信息外完全离线；无广告、无统计，不上传任何阅读数据。

[下载安装](#下载安装) · [本版更新](#本版更新v151-reader) · [功能](#功能) · [截图](#截图) · [构建](#从源码构建) · [测试](#测试) · [已知限制](#已知限制) · [版权与许可](#版权与许可)

## 下载安装

- **永久下载链接（始终指向最新版，推荐收藏）**
  - 国内加速（免 VPN）：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
  - 备用加速：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
  - GitHub 原链（网络可直连 GitHub 时使用）：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- 当前版本 **v1.5.1-reader**（更新推送验证版）：[发布说明](docs/RELEASE-v1.5.1-reader.md) · [版本页](https://github.com/1suien/JieXueShuYuan/releases/tag/v1.5.1-reader) · [带版本号 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.5.1-reader/JieXueShuYuan-1.5.1-reader.apk)
- 历史版本：[v1.5.0-reader](docs/RELEASE-v1.5.0-reader.md) · [v1.4.0-reader](docs/RELEASE-v1.4.0-reader.md) · [v1.3.0-reader](docs/RELEASE-v1.3.0-reader.md) · [v1.2.0-reader](docs/RELEASE-v1.2.0-reader.md) · [v1.1.0-reader](docs/RELEASE-v1.1.0-reader.md) · [v1.0.0-reader](docs/RELEASE-v1.0.0-reader.md)

> **关于固定链接**：`releases/latest/download/jiexue.apk` 中的 `latest` 永远指向最新一次正式发布，`jiexue.apk` 为固定文件名，收藏一次即可长期使用；每次发布都会同时上传 `jiexue.apk` 与带版本号的 `JieXueShuYuan-<版本>.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，请换另一个或使用 GitHub 原链。
>
> 浏览器直接点链接可能被当成网页打开；如在浏览器中无法下载，请长按链接 →「在浏览器打开」/ 复制到地址栏，或改用系统浏览器。
>
> **关于更新推送**：v1.5.0 起，App 的「阅读设置 → 更新推送」可检查更新；更新源为仓库 `docs/updates.json`，通过 `gh-proxy.com` / `gh-proxy.org` / jsDelivr / GitHub raw 四路读取，不依赖 GitHub 直连。更新检查只读取版本信息，不上传阅读数据。

| 项 | 值 |
| --- | --- |
| 安装包 | `jiexue.apk`（固定文件名）= `JieXueShuYuan-1.5.1-reader.apk`（带版本号；仓库内为 `dist/戒学书院-1.0-阅读增强.apk`） |
| 大小 | 48,276,616 字节（约 46.0 MiB；原版 43,873,387 字节，增约 4.4 MB） |
| SHA-256 | `277a8a854b9321b1ae9562204658d8cc3dbf7a5adc9b0b82a424f8ecb4c97f6d` |
| 包名 / 版本 | `com.miyi.htudy` / 1.0（versionCode 10000，未改） |
| SDK | minSdk 14，targetSdk 26（未改） |
| 签名 | 本地调试密钥（`CN=Android Debug`），v1 + v2 + v3 校验通过 |

> **安装说明**
>
> - 之前装的是**原版**或**其他签名**的版本：必须先卸载旧版再安装（重打包签名与原版不同，Android 不会覆盖安装）；卸载会清除旧版应用数据。
> - 之前装的是本仓库 **v1.0.0-reader / v1.1.0-reader / v1.2.0-reader / v1.3.0-reader / v1.4.0-reader / v1.5.0-reader**：签名相同、versionCode 相同，通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（会清空数据）。
> - **升级或卸载重装前，建议先在「设置 → 备份与恢复」里生成并保存一份备份码**（v1.3.0 新增）；恢复时可一键找回主题、进度、记录、笔记和划线。
> - 书签功能已在 v1.2.0 移除：旧版保存的书签不再显示，但不影响阅读记录、笔记与进度。
> - 调试签名适合侧载 / 自用；如需长期分发或上架，请用正式密钥重新签名（见[构建](#从源码构建)）。

## 本版更新（v1.5.1-reader · 更新推送验证版）

- **更新推送验证版**：相对 v1.5.0 只把 App 内置版本号从 `1.5.0-reader` 升为 `1.5.1-reader`，用于验证「v1.5.0 打开后检查更新 → 弹窗提示 v1.5.1 → 去更新下载安装 → 新版不再提示」的完整流程；功能与 v1.5.0 完全相同。
- **如何验证**：先安装 [v1.5.0-reader 的带版本号 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.5.0-reader/JieXueShuYuan-1.5.0-reader.apk)（已安装可跳过）。打开并联网：如果最近 6 小时内没有自动检查过，约 0.5 秒后会**自动弹窗**提示 `v1.5.1-reader`；如果已检查过（6 小时节流中），进入「设置 → 更新推送」点「检查更新」即可立即弹窗（手动检查不受 6 小时限制）。
- 弹窗里可测试「稍后提醒」「忽略此版本」「去更新」；用「去更新」或手动下载 v1.5.1 覆盖安装后，设置页应显示 `v1.5.1-reader`，再次检查应显示「当前已是最新版本（v1.5.1-reader）」。
- **v1.5.0 新增功能照常**：阅读设置「更新推送」、手动检查、自动弹窗提醒、稍后提醒 / 忽略此版本、免 VPN 四路更新源（`docs/updates.json`）、动态 Cordova InAppBrowser 打开系统浏览器、发布前 feed 校验等；本轮只更新了 `tests/v15.mjs` 的版本断言（仍 60 项）与 `docs/updates.json`。
- 继续保留 v1.4.0 的**上一篇 / 下一篇修复**、v1.3.0 的**备份与恢复**和**固定下载链接**；v1.2.0 的正文划线 / 选区记笔记、去书签，v1.1.0 的记录续读、位置笔记、整本读完标记也都保留。

完整说明见 [docs/RELEASE-v1.5.1-reader.md](docs/RELEASE-v1.5.1-reader.md)。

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
- 阅读设置：日间 / 米黄 / 护眼 / 夜间四种主题；字号 15–28；行距三档（紧/标准/松）；设置全局保存；面板底部提供「备份与恢复」入口（见下）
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

**备份与恢复**
- 入口：任意页面右上角设置（阅读页为 `Aa`）→「备份与恢复」→「备份」
- 生成：得到 `JX-BACKUP-1:` 开头的备份码（Base64 文本），支持一键复制；也可粘贴到任意文本框 / 备忘录保存
- 恢复：把备份码粘贴进输入框 →「恢复备份」→ 再点一次「确认覆盖并恢复」→ 页面自动刷新
- 内容：阅读设置、阅读进度与记录、笔记与划线（含引文、字符位置与阅读位置）、滚动记忆、最近搜索；不含书籍正文
- 限制：最多 500 条笔记 / 划线；单条笔记 ≤ 2000 字、单段划线 ≤ 800 字；恢复为整包覆盖，不支持合并

**更新推送**
- 入口：设置（阅读页 `Aa`）→「更新推送」→「检查更新」；「自动弹窗提醒」开关控制自动检查与自动弹窗，默认开启
- 手动检查：四个更新源并行读取 `docs/updates.json`，显示「检查中… / 当前已是最新版本 / 发现新版本 vX / 检查失败，请稍后重试」
- 自动检查：Android App 内（`/android_asset/` 页面）首次打开后约 0.5 秒检查一次，最多每 6 小时一次；读取失败静默；仅当更新源版本高于当前版本（1.5.1-reader）时弹窗
- 弹窗：版本号、发布日期、大小、更新说明、免 VPN 下载地址；「去更新」复制链接并尝试打开系统浏览器；「稍后提醒」24 小时；「忽略此版本」；不自动下载安装
- 隐私：只请求版本 JSON，不上传阅读数据；关闭自动提醒后 App 不会自动发起更新检查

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

| 阅读设置 | 更新弹窗 | 备份与恢复 |
| --- | --- | --- |
| ![阅读设置](docs/screenshots/settings.png) | ![更新弹窗](docs/screenshots/update.png) | ![备份与恢复](docs/screenshots/backup.png) |

## 仓库结构

```text
.github/workflows/release.yml   推送 v* tag 时自动创建 / 更新 Release
docs/                           截图、版本发布说明与更新源（updates.json）
reference/                      原版 APK 留存（构建与对照用，见 reference/README.md）
tools/prepare.py                从原版 APK 解出 assets/www → extract/
tools/build_data.py             可选：重建书名/篇目数据与搜索索引（需要 jieba）
tools/build_site.py             生成新站点到 work/base/assets/www
tools/build_apk.py              重打包 + zipalign + 签名 + 校验 → dist/
tools/site/                     新界面源码（index/search/bookmarks、CSS、JS、logo）
tools/data/                     已生成的 books-data.js / search-index.js
tests/                          无头 Chromium 回归测试（e2e / edge / v11 / v12 / v13 / v14 / v15）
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
node tests/v13.mjs     # 备份入口/生成备份码/清空后恢复/无效备份码拒绝/二次确认/320px（35 项）
node tests/v14.mjs     # 上一篇/下一篇真实点击、同书与跨书边界、带 ?resume=1 跳转（26 项）
node tests/v15.mjs     # 更新检查/自动弹窗/稍后提醒/忽略/多源回退/320px 适配（60 项）
```

测试脚本使用 Playwright 无头 Chromium，默认自动寻找 `playwright` 或本机已安装的路径；可用 `JX_PLAYWRIGHT` 指定。若在精简容器中运行 Chromium，需要自行补 `LD_LIBRARY_PATH` / `FONTCONFIG_*`（见 `tests/_env.mjs`）。

已通过的验证：

- `e2e.mjs`、`edge.mjs`、`v11.mjs`（50 项）、`v12.mjs`（68 项）、`v13.mjs`（35 项）、`v14.mjs`（26 项）、`v15.mjs`（60 项）均 ALL PASSED，无页面错误；截图见 `tests/shots/`，README 使用的截图见 `docs/screenshots/`。
- 1902 篇文章文本校验：缺失 0，文本差异 0。
- APK：`aapt2 dump badging` 包名/标签/权限/SDK 与原版一致；1992 个条目；`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；解包核对已无书签按钮/页签/API，包含选区、笔记、备份与更新推送/弹窗脚本；v14 用真实点击验证了上一篇 / 下一篇在同书、跨书和续读参数下的跳转。
- 固定链接与镜像（v1.5.1 发布后校验）：`releases/latest/download/jiexue.apk`、`gh-proxy.com`、`gh-proxy.org` 下载到的文件大小与 SHA-256 与上表一致；`docs/updates.json` 的四个入口返回的 `version` / `size` / `sha256` 与上表一致。
- 真网更新流程（v1.5.1）：把 App 版本临时视为 `1.5.0-reader` 时，自动检查约 1.9 秒、手动检查约 0.3 秒弹出 `v1.5.1-reader` 更新弹窗；以 `1.5.1-reader` 手动检查显示「当前已是最新版本（v1.5.1-reader）」。后续发布由 `release.yml` 自动刷新 jsDelivr 缓存。

## 已知限制

- **搜索不是全文逐字索引**：为保证体积（APK 由 43.9 MB 增至 48.3 MB，约 +4.4 MB）与加载速度，只索引了书名、标题、开头约 640 字和关键词。正文中后段且未被选为关键词的词可能搜不到；可换更常见的词或直接翻阅。命中关键词时会跳转到正文首次出现处并高亮。
- **笔记 / 划线 / 备份**：数据只保存在本机 WebView 的 localStorage 中；清除应用数据、卸载应用或换设备会丢失，除非已用「设置 → 备份与恢复」保存备份码。备份码是需自行保存的文本（不联网、不上传）；恢复为整包覆盖，不支持合并，恢复前请确认；最多 500 条笔记 / 划线，单条笔记 ≤ 2000 字，单段划线 ≤ 800 字。当前没有云同步或自动备份。备份码是**未加密**的 Base64 文本，拿到备份码的人可以读到其中的笔记、划线与阅读记录，请妥善保存。
- **划线依赖正文文本**：按字符偏移保存；本版正文未改，旧划线可正常还原。未来若修改正文内容，旧划线位置可能需要重新调整。
- **系统选择菜单不可定制**：长按选中文字后系统仍会显示“复制 / 分享 / 全选 / 网页搜索”，划线/记笔记使用页面底部自带的工具条；Chromium 自动化验证通过，但未在真机上验证触摸选区。
- **“已读完”的口径**：单篇滚动到 90% 或到文末即记为已读完；标记一旦获得会保留，回看前文不会取消。整本书的「已读完」要求所有篇目都已读完。阅读记录保存的是最近一次停留位置；把文章滚回开头并离开，记录会更新到开头。
- **建议 Android 7.0+ 或已更新系统 WebView**：界面使用 CSS 变量、Grid 等现代特性；Android 5/6 更新过 WebView 即可，Android 4.x 旧 WebView 会降级显示（内容仍可读）。
- **固定下载链接**：`releases/latest/download/jiexue.apk` 依赖 GitHub Release 的 `latest` 机制；GitHub 原链在部分网络条件下可能无法直连，`gh-proxy.com` / `gh-proxy.org` 为第三方公共镜像，其可用性不在本仓库控制范围内，失效时可换另一个或使用带版本号的 Release 链接。
- **更新推送**：没有后台推送或系统通知，只有打开 App 后（自动检查，最多每 6 小时一次）或在阅读设置里手动检查时才会发现新版本并弹窗；App 未运行期间不会提醒。更新源 `docs/updates.json` 通过 GitHub raw、jsDelivr、`gh-proxy.com`、`gh-proxy.org` 并行读取，任一入口可用即可，镜像可用性不在本仓库控制范围内；全部失败时自动检查静默、手动检查提示失败。更新弹窗只提醒并复制下载链接，**不会自动下载或安装**；忽略 / 稍后记录保存在本机。更新检查只读取版本 JSON，不上传阅读数据。动态 Cordova InAppBrowser 打开系统浏览器的路径未在真机验证（失败会保留已复制链接）。
- 未连接真机，未做真机安装测试；页面、选区/划线、备份/恢复、更新推送弹窗（更新源用 Playwright 模拟）均用 Chromium 在 390×844、320×640、820×1000 下自动化验证，真实网络与 App 内自动检查未做端到端验证。硬件返回键沿用 Cordova WebView 默认历史返回（与原版一致）。
- 签名是本地调试密钥，适合侧载；若需长期分发/上架，建议用正式密钥重新签名（改 `JX_KEYSTORE` 即可）。换钥匙后需卸载旧版再装。
- 包名、版本号、安卓清单与权限均未改；`versionName` 仍为 1.0。本项目用发布 tag 区分版本（如 `v1.0.0-reader`、`v1.1.0-reader`、`v1.2.0-reader`、`v1.3.0-reader`、`v1.4.0-reader`、`v1.5.0-reader`、`v1.5.1-reader`）。

## 版权与许可

- **代码**：`tools/site/` 下的新界面代码、`tools/` 下的构建脚本、测试与文档采用 [MIT License](LICENSE)。
- **原版应用与书籍内容**：原版《戒学书院》APK、其中的书籍正文、商标与原始界面版权归原作者/权利人所有。本仓库不主张对原版应用及其内容的任何权利；`reference/` 留存原版 APK 与 Release 中的安装包仅用于备份、复现构建与阅读界面研究。如权利人认为不妥，可删除 `reference/` 与 Releases 中的安装包。
- 本仓库不提供任何书籍内容的在线分发，也不对使用者的使用方式负责；请遵守所在地法律法规。
