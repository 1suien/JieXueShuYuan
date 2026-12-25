# 戒学书院 1.0 · 阅读增强版 v1.5.0-reader

本次更新：阅读设置新增**更新推送**（免 VPN 检查更新）；发现新版本时**自动弹窗提醒**，可稍后提醒、忽略此版本或手动检查。继续保留此前的备份与恢复、划线记笔记、阅读记录续读与整本读完标记。

## 本次更新

### 新增：更新推送（免 VPN）与自动弹窗提醒

- **入口**：任意页面右上角设置（阅读页为 `Aa`）→「更新推送」→「检查更新」；同一面板提供「自动弹窗提醒」开关（默认开启）。
- **更新源**：仓库 `main` 分支的 `docs/updates.json`，包含版本号、APK 大小与 SHA-256、更新说明与免 VPN 下载地址。App 会并行尝试 `gh-proxy.com`、`gh-proxy.org`、jsDelivr、GitHub raw 四个入口，取最先返回的有效响应；单个入口超时 5 秒左右，全部失败才判定失败。
- **手动检查**：点击「检查更新」后按钮变为「检查中…」，随后显示「当前已是最新版本」/「发现新版本」或错误提示。手动检查不受「忽略此版本」「稍后提醒」限制，始终会请求更新源。
- **自动检查**：Android App 内（`/android_asset/` 页面）首次打开后约 0.5 秒自动检查一次，最多每 6 小时一次；发现更新源版本高于当前 `JX.APP_VERSION`（1.5.0-reader）且未被忽略、不在稍后提醒期时自动弹窗。自动检查失败静默，不打扰阅读。浏览器预览 / 桌面环境只做手动检查，不自动发起请求。
- **弹窗**：显示「发现新版本」、版本号、发布日期、大小、更新说明与免 VPN 下载地址；按钮「去更新」「稍后提醒」「忽略此版本」。
  - 「去更新」：复制免 VPN 下载链接并尝试打开系统浏览器；Android App 内会动态加载原版 Cordova 的 InAppBrowser 插件并以 `_system` 打开，若加载失败则保留已复制的链接、不把当前页面导航走；普通浏览器中尝试 `window.open`。**不会自动下载，也不会自动安装**，需要你下载后手动确认安装。
  - 「稍后提醒」：关闭弹窗，24 小时内不再为同一版本自动弹出。
  - 「忽略此版本」：该版本不再自动提示；后续更新的版本仍会提示；手动检查仍会显示。
  - 这些选择只保存在本机；恢复备份不会覆盖它们。
- **隐私**：更新检查只读取公开的版本 JSON，不上传页码、笔记、设备标识或任何阅读数据；关闭「自动弹窗提醒」后 App 不会自动发起更新检查。除更新检查外，没有新增任何联网行为。
- **发布校验**：`release.yml` 会在打包发布前校验 `docs/updates.json` 的 `version` / `tag` / `size` / `sha256` 与当前 tag 和 APK 一致，不一致则中止发布，避免推送错误的更新信息。
- **兼容**：v1.4.0 的上一篇 / 下一篇修复、v1.3.0 的备份与恢复与固定下载链接、v1.2.0 的正文划线 / 选区记笔记 / 去书签、v1.1.0 的记录续读 / 位置笔记 / 整本读完标记全部保留。

### 测试

- 新增 `tests/v15.mjs`（60 项）：版本比较、手动检查（有更新 / 无更新 / 全部源失败）、多源回退、自动弹窗、自动检查 6 小时节流、开启/关闭「自动弹窗提醒」、忽略此版本、稍后提醒、复制与打开链接钩子、320px 弹窗与设置页适配。
- 全量回归：`e2e.mjs`、`edge.mjs`、`v11.mjs`（50 项）、`v12.mjs`（68 项）、`v13.mjs`（35 项）、`v14.mjs`（26 项）、`v15.mjs`（60 项）均通过，无页面错误。

## 下载

- **永久链接（优先，免 VPN）**：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **备用加速镜像**：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **GitHub 原链**：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **更新源（JSON）**：`docs/updates.json`，三个免 VPN 镜像与原始地址：
  - <https://gh-proxy.com/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://gh-proxy.org/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@main/docs/updates.json>
  - <https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
- 版本页：<https://github.com/1suien/JieXueShuYuan/releases/tag/v1.5.0-reader>

`latest/download/jiexue.apk` 始终指向最新正式版；本次对应的版本化文件名为 `JieXueShuYuan-1.5.0-reader.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，可换另一个或使用 GitHub 原链。

## 安装

- 下载 `jiexue.apk`（固定文件名，内容即 `JieXueShuYuan-1.5.0-reader.apk`）
- 大小：**48,276,616 字节**（约 46.0 MiB）
- SHA-256：`47ce2afe04629d477708b53eb36f1a6942a5839c4015e6ebe11036a2ebfb34e1`
- 安装前请确认：
  - 之前装的是**原版**或**签名不同**的版本：请先卸载旧版再安装；卸载会清除旧版应用数据。
  - 之前装的是本仓库的 **v1.0.0-reader / v1.1.0-reader / v1.2.0-reader / v1.3.0-reader / v1.4.0-reader**：签名相同、versionCode 相同（10000），通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（数据会清空）。
  - 覆盖升级或卸载重装前，建议先在 **设置 → 备份与恢复** 里生成并保存一份备份码。
- 包名 `com.miyi.htudy`、内部 versionName `1.0`、versionCode `10000` 沿用原版；本项目用发布 tag 区分版本。

## 内容与实现

- 仍然只替换 `assets/www`：原版 Manifest、资源、Cordova 运行时与 dex 保持原样；除可选的更新检查会读取版本 JSON 外，其余功能完全离线，无广告、无统计，不上传阅读数据。
- 62 部书、1902 篇正文保持原样。与 v1.4.0 相比，主要变化在 `tools/site/core.js`（更新检查 / 弹窗 / 设置项）、`tools/site/jx.css`（更新开关与弹窗样式）、`tools/site/icons.html`（新增下载箭头图标）及 `.github/workflows/release.yml`（发布前校验更新源）；`reader.js`、`home.js`、`bookmarks.js` 未改。
- APK 由 v1.4.0 的 48,272,520 字节增至 48,276,616 字节（+4,096 字节），SHA-256 更新为下表值。

## 验证

- 无头 Chromium 回归（390×844，另做 320×640 / 820×1000 溢出检查）：
  - `e2e.mjs`：ALL PASSED
  - `edge.mjs`：ALL PASSED
  - `v11.mjs`：ALL PASSED（50 项）
  - `v12.mjs`：ALL PASSED（68 项）
  - `v13.mjs`：ALL PASSED（35 项）
  - `v14.mjs`：ALL PASSED（26 项）
  - `v15.mjs`：ALL PASSED（60 项；更新源用 Playwright 路由模拟，四个入口都走 mock）
- APK：`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；条目 1992 个；构建脚本产物 SHA-256 与本表一致。
- 发布后校验：`releases/latest/download/jiexue.apk` 与两个加速镜像下载到的文件大小、SHA-256 与本表一致；`docs/updates.json` 的四个入口返回的 `version` / `size` / `sha256` 与本表一致。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `jiexue.apk` = `JieXueShuYuan-1.5.0-reader.apk` | 48,276,616 字节 | `47ce2afe04629d477708b53eb36f1a6942a5839c4015e6ebe11036a2ebfb34e1` |

## 已知限制

- **更新提醒不是后台推送**：本 App 没有常驻后台或系统通知通道；只有打开 App 后（自动检查）或在阅读设置里手动检查时才会发现新版本并弹窗。App 未运行期间不会提醒。
- **更新检查依赖网络与第三方镜像**：`docs/updates.json` 通过 GitHub raw、jsDelivr、`gh-proxy.com`、`gh-proxy.org` 读取，任一入口可用即可；第三方镜像可用性不在本仓库控制范围内。全部失败时自动检查静默、手动检查提示失败，不影响阅读；GitHub raw / jsDelivr 也可能存在分钟级缓存，刚发布后可能稍晚才看到新版本。
- **不会自动下载或安装**：弹窗只负责提醒、复制下载链接与尝试打开系统浏览器；需要你自行下载并确认安装。Android App 内用动态加载原版 Cordova InAppBrowser 的 `_system` 尝试打开浏览器，此路径未在真机上验证；失败时会提示链接已复制，不会导航当前页面。自动化测试覆盖了手动检查、自动检查、稍后/忽略、多源回退与 320px 适配，但更新源是 Playwright 模拟的，未对真实网络/真实 Android WebView 做端到端验证。
- 「稍后提醒」24 小时与「忽略此版本」只保存在本机，恢复备份不会覆盖；忽略后手动检查仍会提示该版本。
- 之前版本的既有说明仍然适用：备份码需自行保存且**未加密**；划线/笔记/进度只存于本机 WebView 的 localStorage；搜索仍是轻量索引；固定下载链接依赖 GitHub Release 的 `latest` 机制与第三方加速镜像；系统文本选择菜单不能加入自定义按钮，划线/记笔记使用页面底部工具条；未连接真机安装验证。
