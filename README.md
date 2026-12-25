# 戒学书院 · 阅读增强版（JieXueShuYuan Reader）

> 在原版《戒学书院》APK 的基础上重做网页界面并补齐阅读功能。v1.0.0–v1.5.1 只替换 `assets/www`；v1.6.0 起为实现应用内更新，新增原生插件 `classes2.dex`、`REQUEST_INSTALL_PACKAGES` 权限与 `versionCode/versionName` 升级（原版资源、Cordova 运行时与原始 dex 保持不动）。除可选的「更新检查」会读取版本信息外完全离线；无广告、无统计，不上传任何阅读数据。

[下载安装](#下载安装) · [本版更新](#本版更新v160-reader--应用内更新基线版) · [功能](#功能) · [截图](#截图) · [构建](#从源码构建) · [测试](#测试) · [已知限制](#已知限制) · [版权与许可](#版权与许可)

## 下载安装

- **永久下载链接（始终指向最新版，推荐收藏）**
  - 国内加速（免 VPN）：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
  - 备用加速：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
  - GitHub 原链（网络可直连 GitHub 时使用）：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- 当前版本 **v1.6.1-reader**（应用内更新测试版）：[发布说明](docs/RELEASE-v1.6.1-reader.md) · [版本页](https://github.com/1suien/JieXueShuYuan/releases/tag/v1.6.1-reader) · [带版本号 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.1-reader/JieXueShuYuan-1.6.1-reader.apk)
- 更新测试基线 **v1.6.0-reader**（已修正重发）：[发布说明](docs/RELEASE-v1.6.0-reader.md) · [固定版本 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk)（先装它，再在 App 内更新到 v1.6.1）
- 历史版本：[v1.6.0-reader](docs/RELEASE-v1.6.0-reader.md) · [v1.5.1-reader](docs/RELEASE-v1.5.1-reader.md) · [v1.5.0-reader](docs/RELEASE-v1.5.0-reader.md) · [v1.4.0-reader](docs/RELEASE-v1.4.0-reader.md) · [v1.3.0-reader](docs/RELEASE-v1.3.0-reader.md) · [v1.2.0-reader](docs/RELEASE-v1.2.0-reader.md) · [v1.1.0-reader](docs/RELEASE-v1.1.0-reader.md) · [v1.0.0-reader](docs/RELEASE-v1.0.0-reader.md)

> **关于固定链接**：`releases/latest/download/jiexue.apk` 中的 `latest` 永远指向最新一次正式发布，`jiexue.apk` 为固定文件名，收藏一次即可长期使用；每次发布都会同时上传 `jiexue.apk` 与带版本号的 `JieXueShuYuan-<版本>.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，请换另一个或使用 GitHub 原链。
>
> 浏览器直接点链接可能被当成网页打开；如在浏览器中无法下载，请长按链接 →「在浏览器打开」/ 复制到地址栏，或改用系统浏览器。
>
> **关于更新推送与应用内更新**：v1.5.0 起，App 的「阅读设置 → 更新推送」可检查更新；更新源为仓库 `docs/updates.json`，优先读取 `gh-proxy.com` / `gh-proxy.org` / GitHub raw 三个主源，`jsDelivr @latest` 仅作兜底，不依赖 GitHub 直连。v1.6.0 起，每次打开软件会自动检查一次并弹窗（不再有 6 小时间隔；同一会话内翻页不重复检查），点「立即更新」会在软件内下载安装包（自动切换免 VPN 镜像、校验大小与 SHA-256）并调起系统安装器；首次需允许「安装未知应用」，系统安装时还会再确认一次；下载或权限失败可改用「浏览器下载」。更新检查只读取版本信息，不上传阅读数据。

| 项 | 值 |
| --- | --- |
| 安装包 | `jiexue.apk`（固定文件名）= `JieXueShuYuan-1.6.1-reader.apk`（带版本号；仓库内为 `dist/戒学书院-1.0-阅读增强.apk`） |
| 大小 | 48,284,959 字节（约 46.1 MiB；原版 43,873,387 字节，增约 4.4 MB） |
| SHA-256 | `539745f026bb7b3f64c72417a54b6079eddcfa3ea5e352e75d3e5592de4ffba5` |
| 包名 / 版本 | `com.miyi.htudy` / 1.6.1（versionCode 10002；v1.6.0 为 10001，v1.6.0 起随发布递增） |
| SDK | minSdk 14，targetSdk 26（未改） |
| 权限 | 原版权限 + `android.permission.REQUEST_INSTALL_PACKAGES`（仅用于调起系统安装器） |
| 签名 | 本地调试密钥（`CN=Android Debug`），v1 + v2 + v3 校验通过 |

> **安装说明**
>
> - 之前装的是**原版**或**其他签名**的版本：必须先卸载旧版再安装（重打包签名与原版不同，Android 不会覆盖安装）；卸载会清除旧版应用数据。
> - 之前装的是本仓库 **v1.0.0-reader 至 v1.5.1-reader**：签名相同；本版 versionCode 升为 **10002**（v1.6.0 为 10001，旧版 10000），通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（会清空数据）。
- **v1.5.1 及更早版本没有应用内更新**：升级到 v1.6.0/v1.6.1 仍需手动下载覆盖；从 v1.6.0 起，后续版本可在 App 内「立即更新」。想验证应用内更新：先装 **v1.6.0-reader 修正基线**，再在 App 内更新到 **v1.6.1-reader**。首次应用内更新时，Android 8+ 会要求允许「安装未知应用」（系统设置里打开一次即可），系统安装器还会再确认一次。
> - **升级或卸载重装前，建议先在「设置 → 备份与恢复」里生成并保存一份备份码**（v1.3.0 新增）；恢复时可一键找回主题、进度、记录、笔记和划线。
> - 书签功能已在 v1.2.0 移除：旧版保存的书签不再显示，但不影响阅读记录、笔记与进度。
> - 调试签名适合侧载 / 自用；如需长期分发或上架，请用正式密钥重新签名（见[构建](#从源码构建)）。

## 本版更新（v1.6.1-reader · 应用内更新测试版）

- **本版是应用内更新的测试目标**：先安装 **v1.6.0-reader 修正基线**，打开软件应自动弹出 `v1.6.1-reader` 更新弹窗；点「立即更新」→ 首次授权「安装未知应用」→ 下载进度/校验 → 「打开安装器」→ 系统界面点「更新」；覆盖安装后阅读记录、笔记、划线与设置会保留。
- **更新源修正**（v1.6.1 与 v1.6.0 修正基线均包含）：`gh-proxy.com` / `gh-proxy.org` / GitHub raw 三个主源优先；`jsDelivr` 改用 `@latest` 且仅作最后兜底，不再参与主源抢答（其 `@main` 与 `@latest` 都可能被 CDN 缓存滞后）。v1.6.0 初版（SHA `f0aca181…`）为旧竞速逻辑，请使用 v1.6.0 修正基线（SHA `0e7dee57…`）。
- **v1.6.0 基线已重新发布**：修复更新源优先顺序并覆盖了 `v1.6.0-reader` 的安装包；版本号仍为 `1.6.0`（versionCode 10001）。本版相对基线主要提升版本号（`1.6.1` / versionCode 10002）；界面、功能、权限、原生插件与基线一致。
- **首次授权 / 稍后提醒 / 忽略 / 浏览器兜底**：首次应用内更新需允许「安装未知应用」，系统安装时还会再确认一次；下载或权限失败可改用「浏览器下载」；稍后提醒仅本次启动有效，忽略此版本永久跳过自动弹窗；设置里的「自动弹窗提醒」开关保留。
- **安装包**：新增原生插件 `classes2.dex`（`com.miyi.htudy.UpdatePlugin`）、`REQUEST_INSTALL_PACKAGES` 权限与 `config.xml` 插件注册；`versionCode` 10000 → 10001（v1.6.0）→ **10002**（本版）、`versionName` 1.0 → 1.6.0 → **1.6.1**。原版资源、Cordova 运行时与原始 `classes.dex` 不变；62 部书、1902 篇正文不变。
- **保留**：v1.5.0 的更新源 / 手动检查 / 自动弹窗开关 / 忽略此版本；v1.4.0 上一篇 / 下一篇修复；v1.3.0 备份与恢复、固定下载链接；v1.2.0 划线记笔记与去书签；v1.1.0 续读与读完标记。

### 真机测试步骤（v1.6.0 → v1.6.1）

1. 安装 **v1.6.0-reader 修正基线**（固定版本链接，不随 latest 改变）：
   - GitHub 原链：<https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
   - 免 VPN 镜像：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
   - 装好后在「阅读设置 → 更新推送」底部应显示「当前版本 v1.6.0-reader」。
2. 彻底关闭 App 后重新打开（冷启动，保持联网与前台）→ 约 1~3 秒内应自动弹出「发现新版本 戒学书院 v1.6.1-reader」。
3. 点「立即更新」→ 首次会显示「允许『安装未知应用』」引导；点「去系统设置」打开开关后返回（App 会自动继续）→ 出现下载进度（百分比、已下载/总大小、剩余时间、当前线路）→ 下载完成并校验通过 → 点「打开安装器」→ 在系统界面点「更新」。
4. 装好后回到 App，确认版本变成 `v1.6.1-reader`，并确认原有阅读记录 / 笔记 / 划线 / 设置仍在；再次冷启动不应再弹 `v1.6.1` 的更新。
5. 其他可测分支：手动「检查更新」；点「稍后提醒」后本次启动不再弹、下次冷启动再弹；点「忽略此版本」后自动弹窗不再出现（手动检查仍可看到）；「浏览器下载」应复制固定链接并打开系统浏览器；权限未开/下载失败时应能重试或改用浏览器下载。

完整说明见 [docs/RELEASE-v1.6.1-reader.md](docs/RELEASE-v1.6.1-reader.md)；v1.6.0 基线说明见 [docs/RELEASE-v1.6.0-reader.md](docs/RELEASE-v1.6.0-reader.md)。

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

**更新推送与应用内更新**
- 入口：设置（阅读页 `Aa`）→「更新推送」→「检查更新」；「自动弹窗提醒」开关控制启动自动检查与自动弹窗，默认开启
- 启动检查：Android App 内（`/android_asset/` 页面）每次冷启动自动检查一次（`sessionStorage` 记一次，本会话翻页不重复）；读取失败静默；仅当更新源版本高于当前版本时弹窗；有缓存更新源时先用缓存立即弹窗，再后台刷新
- 手动检查：主源优先读取 `docs/updates.json`（gh-proxy.com / gh-proxy.org / GitHub raw），主源全失败时用 jsDelivr @latest 兜底；显示「检查中… / 当前已是最新版本 / 发现新版本 vX / 检查失败，请检查网络后重试」
- 弹窗：版本号、发布日期、大小、更新说明、「应用内下载 · 免 VPN 镜像自动切换 · 下载后校验」提示；主按钮「立即更新」，副按钮「浏览器下载」「稍后提醒」「忽略此版本」
- 应用内更新：原生 `UpdatePlugin` 下载（多镜像自动切换、进度 / 剩余时间 / 当前线路、取消 / 重试）、校验大小与 SHA-256、调起系统安装器；下载仅在 App 前台进行；下载完成后可「稍后安装」，再次点「立即更新」可复用已校验的安装包
- 首次授权：Android 8+ 需允许「安装未知应用」；弹窗引导去系统设置，返回后自动继续；系统安装器会再确认一次；失败可改用浏览器下载
- 稍后 / 忽略：稍后提醒仅本次启动有效（下次打开会再弹）；忽略此版本永久跳过自动弹窗（手动检查 / 立即更新仍可见）；不自动在后台下载或安装
- 隐私：只请求版本 JSON；下载来自 GitHub Release / gh-proxy 镜像；不上传阅读数据；关闭自动提醒后 App 启动不自动检查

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

| 阅读设置 | 发现新版本 | 备份与恢复 |
| --- | --- | --- |
| ![阅读设置](docs/screenshots/settings.png) | ![更新弹窗](docs/screenshots/update.png) | ![备份与恢复](docs/screenshots/backup.png) |

| 允许安装未知应用 | 应用内下载 | 校验完成 |
| --- | --- | --- |
| ![授权引导](docs/screenshots/update-permission.png) | ![下载进度](docs/screenshots/update-download.png) | ![校验完成](docs/screenshots/update-ready.png) |

## 仓库结构

```text
.github/workflows/release.yml   推送 v* tag 时自动创建 / 更新 Release
docs/                           截图、版本发布说明与更新源（updates.json）
reference/                      原版 APK 留存（构建与对照用，见 reference/README.md）
tools/prepare.py                从原版 APK 解出 assets/www → extract/
tools/build_data.py             可选：重建书名/篇目数据与搜索索引（需要 jieba）
tools/build_site.py             生成新站点到 work/base/assets/www
tools/build_apk.py              历史脚本（v1.0–v1.5）：只替换 assets/www 的 zip 重打包 + zipalign + 签名 + 校验
tools/build_apk_native.py       v1.6+：apktool + javac + d8 原生重打包（含 UpdatePlugin）+ zipalign + 签名 + 校验
tools/native/                   UpdatePlugin Java 源码、Cordova 编译桩与 version.json
tools/site/                     新界面源码（index/search/bookmarks、CSS、JS、logo）
tools/data/                     已生成的 books-data.js / search-index.js
tests/                          无头 Chromium 回归测试（e2e / edge / v11–v16）
dist/戒学书院-1.0-阅读增强.apk  构建好的安装包（Release 资产来源）
```

## 从源码构建

环境：Python 3.9+、JDK 17（`java` / `javac` / `keytool`）、Android build-tools（`zipalign`、`apksigner`、`d8`）、Android SDK platform（`android.jar`）、`aapt2` 与 `apktool`（v1.6+ 原生重打包需要；v1.0–v1.5 只用 `tools/build_apk.py` 时可省）。脚本会优先用 `PATH` / Android SDK 中的工具，也支持下面的环境变量覆盖：

| 变量 | 作用 |
| --- | --- |
| `JX_ORIGINAL_APK` | 原版 APK 路径（默认 `reference/戒学书院-1.0-原版.apk`） |
| `JX_KEYSTORE` / `JX_KS_ALIAS` / `JX_KS_PASS` | 签名密钥（默认 `~/.android/debug.keystore`，别名 `androiddebugkey`，口令 `android`；不存在时用 `keytool` 自动生成调试密钥） |
| `JX_JAVA` / `JX_JAVAC` / `JX_KEYTOOL` / `JX_ZIPALIGN` / `JX_APKSIGNER` | 指定对应工具（`JX_APKSIGNER` 可为可执行文件或 jar） |
| `JX_APKTOOL` / `JX_APKTOOL_JAR` | apktool 可执行文件或 `apktool.jar`（默认 `work/tools/apktool.jar`、`/tmp/apktool_2.9.3.jar` 或 `PATH`） |
| `JX_D8_JAR` / `JX_ANDROID_JAR` / `JX_AAPT2` | `d8.jar`、`android.jar`、`aapt2`（默认从 Android SDK / build-tools 查找） |
| `JX_WWW` / `JX_SHOTS` / `JX_PLAYWRIGHT` | 测试用：站点目录、截图目录、Playwright 模块 |

```bash
# 1) 解出原版 APK 的网页资源 → extract/（首次；已有则跳过）
python3 tools/prepare.py

# 2) 生成新站点 → work/base/assets/www（1902 篇改写 + 新首页 / 搜索 / 记录 · 笔记页）
python3 tools/build_site.py

- v1.6+（含原生 `UpdatePlugin`）用 `build_apk_native.py` 构建；确保 `tools/native/version.json` 与 `tools/site/core.js` 的 `JX.APP_VERSION` 一致（如 `1.6.0` ↔ `1.6.0-reader`），也可用 `--version-name/--version-code` 临时覆盖：
```bash
# 3) 原生重打包：apktool 重建 shell + 编译 UpdatePlugin → classes2.dex + 合并站点 + 签名
python3 tools/build_apk_native.py
```

- 全流程只读 `reference/戒学书院-1.0-原版.apk` 与 `extract/`，不会改动原版 APK；首次使用 `build_apk_native.py` 会用 apktool 把原版 APK 解码到 `work/native/decoded` 并缓存，之后只重打补丁（`REQUEST_INSTALL_PACKAGES`、`UpdatePlugin` feature、`versionCode/versionName`）。
- 历史脚本：`python3 tools/build_apk.py` 仍可生成 v1.0–v1.5 形态（只替换 `assets/www`、versionCode 10000）的安装包，供对照/回退；v1.6.0 起的发布产物必须用 `build_apk_native.py`。
- 本仓库开发容器的 `aapt2` 是 x86_64 预编译二进制，脚本自动改用 `work/libs` 外的 qemu 包装器 `/opt/toolchain/aapt2-bin/aapt2`（`JX_AAPT2` 可覆盖）；普通环境安装 Android build-tools 后直接用其 `aapt2` 即可。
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
node tests/v15.mjs     # 启动即弹更新/手动检查/会话稍后/忽略/浏览器兜底/主源优先与 jsDelivr 兜底/320px 适配（79 项）
node tests/v16.mjs     # 应用内更新：权限引导/下载进度/校验/取消/重试/安装/缓存复用/浏览器兜底/320px（54 项；mock 原生插件）
```

测试脚本使用 Playwright 无头 Chromium，默认自动寻找 `playwright` 或本机已安装的路径；可用 `JX_PLAYWRIGHT` 指定。若在精简容器中运行 Chromium，需要自行补 `LD_LIBRARY_PATH` / `FONTCONFIG_*`（见 `tests/_env.mjs`）。

已通过的验证：

- `e2e.mjs`、`edge.mjs`、`v11.mjs`（50 项）、`v12.mjs`（68 项）、`v13.mjs`（35 项）、`v14.mjs`（26 项）、`v15.mjs`（79 项）、`v16.mjs`（54 项）均 ALL PASSED，无页面错误；截图见 `tests/shots/`，README 使用的截图见 `docs/screenshots/`。
- 1902 篇文章文本校验：缺失 0，文本差异 0。
- APK（v1.6.1 构建，SHA `539745f0…`）：`aapt2 dump badging` 包名/标签/权限/SDK 正确，versionName `1.6.1`、versionCode `10002`，含 `REQUEST_INSTALL_PACKAGES`；1993 个条目（含 `classes2.dex` 15,472 字节与 `UpdatePlugin` feature）；`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；解包核对已无书签按钮/页签/API，包含选区、笔记、备份与更新推送/弹窗脚本；v14 用真实点击验证了上一篇 / 下一篇在同书、跨书和续读参数下的跳转；v16 用 mock 原生插件验证了应用内更新前端流程；原生插件本身**未在真机运行**（本环境无 Android 设备/模拟器）。
- 固定链接与镜像（v1.6.0 修正版已校验）：`releases/download/v1.6.0-reader/jiexue.apk`（经 `gh-proxy.com`）下载为 48,284,959 字节、SHA-256 `0e7dee57…`；`gh-proxy.com` / `gh-proxy.org` / GitHub raw 的 `docs/updates.json` 均返回 `1.6.0-reader`。发布时 `jsDelivr @main` 曾持续返回 `1.5.1-reader`（约 10 分钟后仍不稳定），故 v1.6.0 修正版与 v1.6.1 改为「三主源优先、jsDelivr 仅兜底」。
- 真网更新流程（v1.5.1 历史）：把 App 版本临时视为 `1.5.0-reader` 时，自动检查约 1.9 秒、手动检查约 0.3 秒弹出 `v1.5.1-reader` 更新弹窗；以 `1.5.1-reader` 手动检查显示「当前已是最新版本（v1.5.1-reader）」。v1.6.0 起 App 侧改为主源优先、`jsDelivr @latest` 兜底，不再依赖 `@main` 分支缓存刷新（发布工作流仍会调用 jsDelivr purge）。

### v1.6.1 发布后校验（2026-12-25）

- 发布工作流 `Create Release #10`（`v1.6.1-reader`，2026-12-25T13:14:10Z）completed / success；Release 资产为 `jiexue.apk` 与 `JieXueShuYuan-1.6.1-reader.apk`，均 48,284,959 字节。
- 通过 `gh-proxy.com` 与 `gh-proxy.org` 下载 `releases/latest/download/jiexue.apk`：均为 48,284,959 字节、SHA-256 `539745f0…`，与 `docs/updates.json` 一致。
- 三个主源（`gh-proxy.com` / `gh-proxy.org` / GitHub raw）的 `docs/updates.json` 均返回 `1.6.1-reader`（size 48,284,959、sha256 `539745f0…`）。
- 发布后 `jsDelivr @main` 与 `@latest` 仍返回 `1.6.0-reader`（旧缓存 `f0aca181…`）；因此 jsDelivr 仅作最后兜底、不参与主源判断，App 正常使用三个主源。
- v1.6.0 固定基线仍可用：`v1.6.0-reader` 资产 SHA-256 `0e7dee57…`；先装它，再测 v1.6.1 的应用内更新。

## 已知限制

- **搜索不是全文逐字索引**：为保证体积（APK 由 43.9 MB 增至 48.3 MB，约 +4.4 MB）与加载速度，只索引了书名、标题、开头约 640 字和关键词。正文中后段且未被选为关键词的词可能搜不到；可换更常见的词或直接翻阅。命中关键词时会跳转到正文首次出现处并高亮。
- **笔记 / 划线 / 备份**：数据只保存在本机 WebView 的 localStorage 中；清除应用数据、卸载应用或换设备会丢失，除非已用「设置 → 备份与恢复」保存备份码。备份码是需自行保存的文本（不联网、不上传）；恢复为整包覆盖，不支持合并，恢复前请确认；最多 500 条笔记 / 划线，单条笔记 ≤ 2000 字，单段划线 ≤ 800 字。当前没有云同步或自动备份。备份码是**未加密**的 Base64 文本，拿到备份码的人可以读到其中的笔记、划线与阅读记录，请妥善保存。
- **划线依赖正文文本**：按字符偏移保存；本版正文未改，旧划线可正常还原。未来若修改正文内容，旧划线位置可能需要重新调整。
- **系统选择菜单不可定制**：长按选中文字后系统仍会显示“复制 / 分享 / 全选 / 网页搜索”，划线/记笔记使用页面底部自带的工具条；Chromium 自动化验证通过，但未在真机上验证触摸选区。
- **“已读完”的口径**：单篇滚动到 90% 或到文末即记为已读完；标记一旦获得会保留，回看前文不会取消。整本书的「已读完」要求所有篇目都已读完。阅读记录保存的是最近一次停留位置；把文章滚回开头并离开，记录会更新到开头。
- **建议 Android 7.0+ 或已更新系统 WebView**：界面使用 CSS 变量、Grid 等现代特性；Android 5/6 更新过 WebView 即可，Android 4.x 旧 WebView 会降级显示（内容仍可读）。
- **固定下载链接**：`releases/latest/download/jiexue.apk` 依赖 GitHub Release 的 `latest` 机制；GitHub 原链在部分网络条件下可能无法直连，`gh-proxy.com` / `gh-proxy.org` 为第三方公共镜像，其可用性不在本仓库控制范围内，失效时可换另一个或使用带版本号的 Release 链接。
- **应用内更新（v1.6.0+）**：只在 App 前台下载，切后台或锁屏可能被系统暂停；首次需要允许「安装未知应用」，系统安装确认无法绕过；若系统安装器 / 厂商安全策略拦截，请改用「浏览器下载」手动安装；下载或校验失败页可重试或改用浏览器。**原生插件 `UpdatePlugin`、Cordova 动态加载、PackageInstaller 调起安装器与覆盖安装未在真机验证**（本环境无 Android 设备/模拟器），v1.6.1 测试目标用于真机验证；若真机出现异常请反馈日志 / 截图。
- **更新提醒**：没有后台推送或系统通知，只有打开 App 后（每个冷启动会话自动检查一次）或在阅读设置里手动检查时才会发现新版本并弹窗；App 未运行期间不会提醒。更新源 `docs/updates.json` 优先读取 `gh-proxy.com`、`gh-proxy.org`、GitHub raw，主源全部失败时用 `jsDelivr @latest` 兜底；镜像可用性不在本仓库控制范围内；全部失败时自动检查静默、手动检查提示失败；`gh-proxy` / raw 主源通常为实时内容；jsDelivr 的 `@main` 与 `@latest` 都可能被 CDN 缓存滞后（v1.6.1 发布后实测仍返回旧版），因此仅作最后兜底、不参与主源判断，`@main` 已不再使用。稍后提醒仅本次启动有效、忽略此版本永久跳过自动弹窗，均保存在本机；手动检查不受二者影响。更新检查只读取版本 JSON，不上传阅读数据。动态 Cordova InAppBrowser 打开系统浏览器的路径未在真机验证（失败会保留已复制链接）。
- 未连接真机，未做真机安装测试；页面、选区 / 划线、备份 / 恢复、更新推送弹窗与**应用内更新的前端流程**（更新源与原生插件均用 Playwright mock）在 Chromium 的 390×844、320×640、820×1000 下自动化验证；**原生 UpdatePlugin、系统安装器与覆盖安装的真机端到端流程未验证**。硬件返回键沿用 Cordova WebView 默认历史返回（与原版一致）。
- 签名是本地调试密钥，适合侧载；若需长期分发/上架，建议用正式密钥重新签名（改 `JX_KEYSTORE` 即可）。换钥匙后需卸载旧版再装。
- 包名保持 `com.miyi.htudy`；v1.0.0–v1.5.1 的 `versionName` 为 1.0 / `versionCode` 10000；v1.6.0 起 `versionName` 改为 `1.6.0`、`versionCode` 10001，后续版本随发布递增（v1.6.1 → 10002），安卓清单增加 `REQUEST_INSTALL_PACKAGES`。本项目同时用发布 tag 区分版本（`v1.0.0-reader` … `v1.6.0-reader`、`v1.6.1-reader`）。

## 版权与许可

- **代码**：`tools/site/` 下的新界面代码、`tools/` 下的构建脚本、测试与文档采用 [MIT License](LICENSE)。
- **原版应用与书籍内容**：原版《戒学书院》APK、其中的书籍正文、商标与原始界面版权归原作者/权利人所有。本仓库不主张对原版应用及其内容的任何权利；`reference/` 留存原版 APK 与 Release 中的安装包仅用于备份、复现构建与阅读界面研究。如权利人认为不妥，可删除 `reference/` 与 Releases 中的安装包。
- 本仓库不提供任何书籍内容的在线分发，也不对使用者的使用方式负责；请遵守所在地法律法规。
