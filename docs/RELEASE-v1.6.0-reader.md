# 戒学书院 1.0 · 阅读增强版 v1.6.0-reader（应用内更新基线版）

本版是「启动即弹更新 + 应用内更新」的**基线版本**：每次打开软件自动检查一次更新源，发现新版本立即弹窗；弹窗主按钮「立即更新」会在软件内下载安装包、校验大小与 SHA-256，再调起系统安装器。随后发布的 **v1.6.1-reader** 是本次应用内更新的测试目标，用来验证从 v1.6.0 启动弹窗 → 应用内下载 → 系统安装 → 覆盖升级的完整流程。

> v1.5.1 及更早版本没有应用内更新能力，升级到 v1.6.0 仍需像以前一样手动下载覆盖安装。
>
> **状态更新（2026-12-25）**：本基线曾因更新源竞速问题重新构建并覆盖发布（新 SHA-256 `0e7dee57…`，旧初版 `f0aca181…` 已弃用）；**v1.6.1-reader 已发布**为应用内更新测试目标。若你安装的是旧初版，请重新下载本页的 v1.6.0 固定版本链接后再测试。

## 本次更新

- **启动即检查更新**：每次冷启动（新的 WebView 会话）自动检查一次 `docs/updates.json`；取消 6 小时节流，发现新版本立即弹窗；同一会话内翻页 / 返回不重复检查（用 `sessionStorage` 记一次）。若本机已有缓存的更新源，先按缓存立即判断并弹窗，同时后台刷新。
- **更新源优先主源**：`gh-proxy.com` / `gh-proxy.org` / GitHub raw 三路并发、先到先得；`jsDelivr @latest` 只做最后兜底（jsDelivr 任何入口都可能缓存滞后），避免把已发布的新版本误判成「没有更新」。
- **应用内更新**：
  - 新增原生 Cordova 插件 `com.miyi.htudy.UpdatePlugin`（编译进 `classes2.dex`），负责下载与调起系统安装器。
  - 下载在 App 前台进行（`HttpURLConnection`），依次尝试 `gh-proxy.com` → `gh-proxy.org` → GitHub 原链；界面显示百分比、已下载 / 总大小、剩余时间、当前线路；支持取消、失败重试；完成后校验文件大小与 SHA-256。
  - 校验通过后显示「更新已下载并校验通过」，点「打开安装器」调起系统安装器（Android 5.0+ 用 `PackageInstaller`，更老系统退回文件 URI 安装）；不会在后台悄悄下载或安装，也不会自动确认系统安装。
- **首次授权引导**：Android 8+ 首次应用内更新需要允许「安装未知应用」。弹窗提供「去系统设置」，打开开关返回软件后会自动继续下载 / 安装；系统安装界面还会再确认一次。Android 7 及以下无需该授权。若权限未开、下载失败或校验失败，可改用「浏览器下载」兜底。
- **弹窗调整**：主按钮为「立即更新」；副按钮为「浏览器下载」「稍后提醒」「忽略此版本」。「稍后提醒」改为**仅本次启动有效**（本次启动不再自动弹，下次打开会再提醒）；「忽略此版本」仍永久跳过自动弹窗（设置里手动检查仍可看到）。「自动弹窗提醒」开关保留。
- **安装包变化**：v1.0.0–v1.5.1 只替换 `assets/www`；v1.6.0 起额外新增：
  - `classes2.dex`（`UpdatePlugin` 及内部类，约 15 KB）
  - `AndroidManifest.xml` 增加 `android.permission.REQUEST_INSTALL_PACKAGES`
  - `versionCode` 10000 → **10001**，`versionName` 1.0 → **1.6.0**
  - `res/xml/config.xml` 注册 `UpdatePlugin` feature
  - 原版资源、Cordova 运行时与原始 `classes.dex` 保持不变；62 部书、1902 篇正文不变。
- **测试**：`tests/v15.mjs` 重写为 79 项（启动即弹、会话稍后、忽略、浏览器兜底、主源优先 / jsDelivr 兜底、320px 等）；新增 `tests/v16.mjs` 54 项（用 mock 原生插件验证权限引导、下载进度、校验、取消 / 重试、安装、缓存复用与 320px 布局）；其余测试全部通过。

## 如何安装与测试（v1.6.0 基线）

1. 用下方链接下载 **v1.6.0** 并覆盖安装。v1.0.0–v1.5.1 与本版签名相同，且 versionCode 升为 10001（大于旧版 10000），通常可直接覆盖，**阅读记录 / 笔记 / 划线 / 设置会保留**；若系统不允许覆盖，再卸载重装（会清空数据）。升级前建议先在「设置 → 备份与恢复」保存备份码。
2. 安装后打开（保持联网）：打开「阅读设置 → 更新推送」，应显示「当前版本 v1.6.0-reader」；v1.6.1-reader 已发布，冷启动后约 1~3 秒应自动弹出「发现新版本 v1.6.1-reader」。
3. 若自动弹窗被「稍后提醒」/「忽略此版本」抑制，请到「设置 → 检查更新」手动弹窗，再完整测试应用内更新：
   - 打开 v1.6.0（联网、保持前台）约 1 秒内应自动弹出「发现新版本 v1.6.1-reader」；若本次启动已经点过「稍后提醒」或「忽略此版本」，请到「设置 → 检查更新」手动弹窗（手动检查不受影响）。
   - 点「立即更新」：首次会弹出「允许安装未知应用」引导 → 点「去系统设置」打开开关 → 返回软件（会自动继续）。如果弹窗被关掉，可以再次点「立即更新」。
   - 下载中可看到进度、剩余时间、当前线路，可点「取消下载」；失败页可「重试下载」或「改用浏览器下载」。
   - 下载完成后点「打开安装器」→ 在系统安装界面点「更新」（系统会再确认一次）→ 覆盖安装 v1.6.1。
   - 打开新版本：设置页应显示「当前版本 v1.6.1-reader」，再次检查显示「当前已是最新版本（v1.6.1-reader）」，阅读记录 / 笔记 / 划线 / 设置应保留。
4. 其他可测试项：断网下载失败提示；权限未开时的引导；「稍后提醒」本次启动不再弹、下次启动再弹；「忽略此版本」不再自动提示；关闭「自动弹窗提醒」后启动不检查、手动仍可检查；「浏览器下载」复制链接并尝试打开系统浏览器（InAppBrowser 失败会保留已复制链接）。
5. 更完整的 v1.6.1 测试步骤见 v1.6.1-reader 的发布说明（随 v1.6.1 一起发布）。

## 下载

- **永久链接（优先，免 VPN）**：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **备用加速镜像**：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **GitHub 原链**：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **更新源（JSON）**：
  - <https://gh-proxy.com/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://gh-proxy.org/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@latest/docs/updates.json>（仅作兜底）
  - <https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
- 版本页：<https://github.com/1suien/JieXueShuYuan/releases/tag/v1.6.0-reader>
- **固定 v1.6.0（做应用内更新测试的基线安装包，不随 latest 变化）**：
  - 加速：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
  - 备用：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
  - 原链：<https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
- 带版本号 APK：<https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>

`latest/download/jiexue.apk` 始终指向最新正式版；本次对应的版本化文件名为 `JieXueShuYuan-1.6.0-reader.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，可换另一个或使用 GitHub 原链。

## 安装

- 下载 `jiexue.apk`（固定文件名，内容即 `JieXueShuYuan-1.6.0-reader.apk`）
- 大小：**48,284,959 字节**（约 46.1 MiB）
- SHA-256：`0e7dee571940716c5d5378f1da4304f459e0712cdebb25bffb7a418ab859bb93`
- 包名 `com.miyi.htudy`；versionName **1.6.0**、versionCode **10001**（minSdk 14 / targetSdk 26 未改；v1.6.0 起版本号随发布递增）
- 新增权限：`android.permission.REQUEST_INSTALL_PACKAGES`（仅用于调起系统安装器；其余权限沿用原版）
- 安装前请确认：
  - 之前装的是**原版**或**签名不同**的版本：请先卸载旧版再安装；卸载会清除旧版应用数据。
  - 之前装的是本仓库的 **v1.0.0-reader 至 v1.5.1-reader**：签名相同，本版 versionCode 升为 10001，通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（数据会清空）。
  - 覆盖升级前建议先在 **设置 → 备份与恢复** 里生成并保存一份备份码。
  - Android 8+ 首次使用应用内更新时，需要在系统设置中允许「安装未知应用」；这是 Android 系统要求，软件无法绕过，系统安装器还会再确认一次。

## 内容与实现

- v1.6.0 起不再只替换 `assets/www`：除新的站点资源外，新增 `classes2.dex`（`UpdatePlugin`）、`REQUEST_INSTALL_PACKAGES` 权限、`config.xml` 插件 feature，并把 `versionCode/versionName` 提升到 10001/1.6.0；原版 `classes.dex`、Cordova 运行时、资源与 62 部书 / 1902 篇正文保持不变。
- 构建脚本：新增 `tools/build_apk_native.py`（apktool 重建 shell + 编译 `UpdatePlugin` → `classes2.dex` + 合并 `assets/www` + zipalign + 签名）；`tools/native/` 为插件源码、Cordova 编译桩与 `version.json`。`tools/build_apk.py` 保留为 v1.0–v1.5 的历史构建脚本。
- 除更新检查 / 应用内下载外，其余功能完全离线，无广告、无统计，不上传阅读数据。

## 验证

- 无头 Chromium 回归（390×844，另做 320×640 / 820×1000 溢出检查）：
  - `e2e.mjs`：ALL PASSED
  - `edge.mjs`：ALL PASSED
  - `v11.mjs`：ALL PASSED（50 项）
  - `v12.mjs`：ALL PASSED（68 项）
  - `v13.mjs`：ALL PASSED（35 项）
  - `v14.mjs`：ALL PASSED（26 项）
  - `v15.mjs`：ALL PASSED（79 项；启动即弹 / 会话稍后 / 忽略 / 浏览器兜底 / 主源优先与 jsDelivr 兜底 / 320px）
  - `v16.mjs`：ALL PASSED（54 项；应用内更新：权限引导 / 下载进度 / 校验 / 取消 / 重试 / 安装 / 缓存复用 / 浏览器兜底 / 320px，原生插件用 mock）
- APK（构建产物）：
  - 包名 `com.miyi.htudy`，versionCode `10001`，versionName `1.6.0`；权限含 `REQUEST_INSTALL_PACKAGES`；`res/xml/config.xml` 含 `UpdatePlugin` feature；`classes2.dex` 15,472 字节；条目 1993 个。
  - `zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；签名与 v1.0.0–v1.5.1 相同（同一调试密钥）。
- **尚未在真机 / Android 模拟器上运行原生插件**：本构建环境没有 Android 设备与模拟器，`UpdatePlugin`（应用内下载、权限跳转、系统安装器、覆盖安装）只做了静态核对与 JS 端 mock 测试；真实下载 / 安装 / 覆盖升级需要在 v1.6.1 测试时由真机验证。`v1.5.1` 及更早版本的应用内更新未实现（只能浏览器下载）。
- 发布后校验（v1.6.0）：`releases/latest/download/jiexue.apk` 与两个加速镜像下载到的文件大小、SHA-256 与上表一致；`docs/updates.json` 的四个入口返回 `version=1.6.0-reader` 与上表一致（发布完成后补充实测记录）。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `jiexue.apk` = `JieXueShuYuan-1.6.0-reader.apk` | 48,284,959 字节 | `0e7dee571940716c5d5378f1da4304f459e0712cdebb25bffb7a418ab859bb93` |

## 已知限制

- **本版是应用内更新基线版**：仅新增启动弹更新与应用内更新；v1.5.1 及更早版本没有应用内更新，升级到本版需手动下载覆盖。
- **应用内更新**：下载只在 App 前台进行，切到后台或锁屏可能被系统暂停；首次需要允许「安装未知应用」，系统安装确认无法绕过；若系统安装器或厂商安全策略拦截，请改用「浏览器下载」手动安装；下载 / 校验失败页可重试或改用浏览器。原生插件与 Cordova 动态加载路径**未在真机验证**，若真机出现异常请反馈日志 / 截图。
- **更新提醒不是后台推送**：只有打开 App 后（启动自动检查，每个冷启动会话一次）或在阅读设置里手动检查时才会发现新版本并弹窗；App 未运行期间不会提醒。
- 更新源 `docs/updates.json` 优先读取 `gh-proxy.com` / `gh-proxy.org` / GitHub raw 三个主源，主源全部失败时用 `jsDelivr @latest` 兜底；镜像可用性不在本仓库控制范围内；全部失败时自动检查静默、手动检查提示失败；`@main` 分支缓存可能滞后，故不再使用（实际测试中 jsDelivr `@main` 发布后约 10 分钟仍返回 `1.5.1-reader`；v1.6.1 发布后 `@main` 与 `@latest` 也都仍返回旧版 `1.6.0` 缓存，因此仅作最后兜底、不参与主源判断）。
- 其余限制同 v1.5.0：备份码未加密需自行保存；划线 / 笔记 / 进度只存于本机 WebView；搜索为轻量索引；固定链接依赖 GitHub Release `latest` 与第三方镜像；系统文本选择菜单不能加入自定义按钮。
