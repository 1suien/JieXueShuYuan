# 戒学书院 1.0 · 阅读增强版 v1.5.1-reader（更新推送验证版）

本次发布用于**验证 App 内的更新推送**：v1.5.0-reader 打开后能检查到本版本、弹出「发现新版本」弹窗，并通过「去更新」下载安装；安装 v1.5.1 后再次检查应显示「当前已是最新版本」。除内置版本号外，功能与 v1.5.0-reader 完全相同。

## 如何测试更新推送

1. 先安装 **v1.5.0-reader**（如果已经装了就跳过）：[带版本号 APK](https://github.com/1suien/JieXueShuYuan/releases/download/v1.5.0-reader/JieXueShuYuan-1.5.0-reader.apk)（免 VPN 可用 <https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/download/v1.5.0-reader/JieXueShuYuan-1.5.0-reader.apk>）。
2. 打开 v1.5.0-reader 并保持联网：
   - 如果该版本最近 6 小时内没有自动检查过，打开后约 0.5 秒会**自动弹窗**提示 `v1.5.1-reader`。
   - 如果已经检查过（6 小时节流中），进入右上角设置（阅读页为 `Aa`）→「更新推送」→「检查更新」，会立即弹窗。
3. 弹窗中可测试：
   - 「稍后提醒」：关闭弹窗，24 小时内不再为 v1.5.1 自动弹出；手动检查仍会显示。
   - 「忽略此版本」：不再自动提示 v1.5.1；手动检查仍会显示。
   - 「去更新」：复制免 VPN 下载链接并尝试打开系统浏览器。
4. 用「去更新」或手动下载 v1.5.1 并覆盖安装（阅读记录 / 笔记 / 划线 / 设置会保留）；打开后设置页应显示「当前版本 v1.5.1-reader」，再次「检查更新」应显示「当前已是最新版本（v1.5.1-reader）」。
5. 自动检查只在 Android App 内运行；浏览器预览 / 桌面环境只做手动检查。自动检查最多每 6 小时一次，App 未运行期间不会提醒（不是后台推送）。

## 本次更新

- App 内置版本号：`1.5.0-reader` → **`1.5.1-reader`**（仅此一处功能相关改动）。
- `docs/updates.json` 更新为 `1.5.1-reader`，说明改为更新推送验证步骤；发布前仍由 `release.yml` 校验 version / tag / size / sha256 与 APK 一致。
- `tests/v15.mjs` 的版本断言同步到 `1.5.1-reader`（仍为 60 项）；其余测试不变。
- v1.5.0 的更新推送（手动检查、自动弹窗、稍后提醒、忽略此版本、免 VPN 四路更新源 `docs/updates.json`、动态 Cordova InAppBrowser 打开系统浏览器、发布前 feed 校验）与更早版本的备份与恢复、划线记笔记、去书签、阅读记录续读、上一篇 / 下一篇修复、整本读完标记全部保留。

## 下载

- **永久链接（优先，免 VPN）**：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **备用加速镜像**：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **GitHub 原链**：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **更新源（JSON）**：
  - <https://gh-proxy.com/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://gh-proxy.org/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
  - <https://cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@main/docs/updates.json>
  - <https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json>
- 版本页：<https://github.com/1suien/JieXueShuYuan/releases/tag/v1.5.1-reader>

`latest/download/jiexue.apk` 始终指向最新正式版；本次对应的版本化文件名为 `JieXueShuYuan-1.5.1-reader.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，可换另一个或使用 GitHub 原链。

## 安装

- 下载 `jiexue.apk`（固定文件名，内容即 `JieXueShuYuan-1.5.1-reader.apk`）
- 大小：**48,276,616 字节**（约 46.0 MiB）
- SHA-256：`277a8a854b9321b1ae9562204658d8cc3dbf7a5adc9b0b82a424f8ecb4c97f6d`
- 安装前请确认：
  - 之前装的是**原版**或**签名不同**的版本：请先卸载旧版再安装；卸载会清除旧版应用数据。
  - 之前装的是本仓库的 **v1.0.0-reader / v1.1.0-reader / v1.2.0-reader / v1.3.0-reader / v1.4.0-reader / v1.5.0-reader**：签名相同、versionCode 相同（10000），通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（数据会清空）。
  - 覆盖升级或卸载重装前，建议先在 **设置 → 备份与恢复** 里生成并保存一份备份码。
- 包名 `com.miyi.htudy`、内部 versionName `1.0`、versionCode `10000` 沿用原版；本项目用发布 tag 区分版本。

## 内容与实现

- 仍然只替换 `assets/www`：原版 Manifest、资源、Cordova 运行时与 dex 保持原样。
- 62 部书、1902 篇正文保持原样。与 v1.5.0-reader 相比，APK 内只有 `assets/www/html/js/core.js` 的 `JX.APP_VERSION` 从 `1.5.0-reader` 改为 `1.5.1-reader`；APK 大小不变（48,276,616 字节），SHA-256 更新为下表值。其余改动为 `docs/updates.json`、`tests/v15.mjs`、README 与发布说明。
- 除可选的更新检查会读取版本 JSON 外，其余功能完全离线，无广告、无统计，不上传阅读数据。

## 验证

- 无头 Chromium 回归（390×844，另做 320×640 / 820×1000 溢出检查）：
  - `e2e.mjs`：ALL PASSED
  - `edge.mjs`：ALL PASSED
  - `v11.mjs`：ALL PASSED（50 项）
  - `v12.mjs`：ALL PASSED（68 项）
  - `v13.mjs`：ALL PASSED（35 项）
  - `v14.mjs`：ALL PASSED（26 项）
  - `v15.mjs`：ALL PASSED（60 项；版本断言已改为 1.5.1-reader）
- APK：`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；条目 1992 个；构建脚本产物 SHA-256 与本表一致。
- 发布后校验：`releases/latest/download/jiexue.apk` 与两个加速镜像下载到的文件大小、SHA-256 与本表一致；`docs/updates.json` 的四个入口返回的 `version=1.5.1-reader` 与本表一致。
- 真实更新源验证（v1.5.1 feed）：把 App 版本临时视为 `1.5.0-reader` 时，自动检查约 1.9 秒、手动检查约 0.3 秒弹窗显示 `v1.5.1-reader`；以当前 `1.5.1-reader` 手动检查显示「当前已是最新版本（v1.5.1-reader）」。四个 feed 入口（gh-proxy.com / gh-proxy.org / jsDelivr / GitHub raw）均返回 `version=1.5.1-reader` 与上表 SHA-256。
- 三路 APK 下载验证（发布后）：`gh-proxy.com` 约 12.1s、`gh-proxy.org` 约 6.0s、GitHub 直连约 6.7s，均为 48,276,616 字节，SHA-256 与上表一致。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `jiexue.apk` = `JieXueShuYuan-1.5.1-reader.apk` | 48,276,616 字节 | `277a8a854b9321b1ae9562204658d8cc3dbf7a5adc9b0b82a424f8ecb4c97f6d` |

## 已知限制

- 这是**更新推送验证版**，除版本号外没有功能改动；验证完成后可继续使用 v1.5.1 或后续版本。
- **更新提醒不是后台推送**：只有打开 App 后（自动检查，最多每 6 小时一次）或在阅读设置里手动检查时才会发现新版本并弹窗；App 未运行期间不会提醒。
- 更新检查依赖网络与第三方镜像；全部失败时自动检查静默、手动检查提示失败，不影响阅读；GitHub raw / jsDelivr 可能存在分钟级缓存。
- 不会自动下载或安装：弹窗只提醒、复制下载链接并尝试打开系统浏览器；需要你自行下载并确认安装。Android App 内动态加载 Cordova InAppBrowser 的 `_system` 路径未在真机验证（失败会保留已复制链接）。
- 其余限制同 v1.5.0：备份码需自行保存且未加密；划线 / 笔记 / 进度只存于本机 WebView；搜索为轻量索引；固定链接依赖 GitHub Release `latest` 与第三方镜像；系统文本选择菜单不能加入自定义按钮；未连接真机安装验证。
