# 戒学书院 1.0 · 阅读增强版 v1.6.1-reader（应用内更新测试版）

> 这是「启动即弹更新 + 应用内更新」的**测试版本**：从 **v1.6.0-reader 修正基线**启动后，应自动弹出本版本更新；点「立即更新」走完应用内下载 → 校验 → 系统安装 → 覆盖升级。安装前请先看下方「真机测试步骤」。

本版相对 v1.6.0 基线只提升版本号，并同步修正更新源优先顺序（v1.6.0 基线也已重新构建发布，两者代码一致）；其余功能、权限、原生插件与基线相同。

## 本版说明

- **只提升版本号**：`JX.APP_VERSION` 1.6.0 → 1.6.1，`versionCode` 10001 → 10002，`versionName` 1.6.0 → 1.6.1；原生插件、权限、界面与功能沿用 v1.6.0 基线。
- **更新源修正**（v1.6.1 与 v1.6.0 修正基线同步包含）：
  - 优先 `gh-proxy.com` / `gh-proxy.org` / GitHub raw 三个主源，谁先返回合法更新信息就用谁；
  - `jsDelivr` 改用 `@latest` 且只在主源全部失败时兜底；不再使用可能长时间陈旧的 `@main` 分支缓存（v1.6.0 发布时 `@main` 曾持续返回 `1.5.1-reader`；v1.6.1 发布后 `@main` 与 `@latest` 也都仍返回旧缓存 `1.6.0-reader`，会让「先到先得」的旧逻辑误判「没有更新」）。
- **v1.6.0 基线已修正重发**：`v1.6.0-reader` 的 tag 与资产已用修复后代码重新构建并覆盖发布（新 SHA-256 `0e7dee57…`；初版 `f0aca181…` 含旧竞速逻辑，**请勿用于测试**）。
- **数据保留**：v1.6.0 与 v1.6.1 使用同一调试签名，versionCode 递增，覆盖安装后阅读记录、笔记、划线、设置都会保留。升级前建议先在「设置 → 备份与恢复」保存备份码。

## 真机测试步骤（v1.6.0 → v1.6.1）

1. 安装 **v1.6.0-reader 修正基线**（固定版本链接，不随 latest 改变；不要用初版 `f0aca181…`）：
   - GitHub 原链：<https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
   - 免 VPN 镜像：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.0-reader/JieXueShuYuan-1.6.0-reader.apk>
   - 装好后打开「阅读设置 → 更新推送」，底部应显示「当前版本 v1.6.0-reader」。
2. 彻底关闭 App 后重新打开（冷启动，保持联网与前台）→ 约 1~3 秒内应自动弹出「发现新版本 戒学书院 v1.6.1-reader」。
3. 点「立即更新」：
   - 首次会出现「允许『安装未知应用』」引导 → 点「去系统设置」→ 打开「允许来自此来源的应用」→ 返回软件（应自动继续下载）。
   - 出现「正在下载更新」：检查百分比、已下载 / 总大小、剩余时间、当前线路；可点「取消下载」（取消后可重新点「立即更新」；若同一安装包已缓存并通过校验，会直接进入「更新已下载并校验通过」页）。
   - 下载完成并校验通过 → 点「打开安装器」→ 系统界面点「更新」→ 安装完成后回到 App。
4. 预期结果：
   - 「阅读设置」显示「当前版本 v1.6.1-reader」，再次手动检查显示「当前已是最新版本（v1.6.1-reader）」；再次冷启动不再弹 `v1.6.1` 的更新。
   - 原来的阅读记录、笔记、划线、设置仍在；首页「继续阅读」、已读完标记正常。
5. 其他测试分支（可选）：
   - 「稍后提醒」：本次启动不再自动弹；彻底结束后下次冷启动会重新弹。
   - 「忽略此版本」：自动弹窗不再出现；到「设置 → 检查更新」手动检查仍可看到 `v1.6.1`。
   - 「浏览器下载」：应复制固定下载链接并尝试打开系统浏览器；失败时提示可手动粘贴链接。
   - 断网 / 弱网：下载失败页可「重试下载」或「改用浏览器下载」；自动检查失败保持静默，手动检查失败有提示。
   - 关闭「自动弹窗提醒」：启动不再自动检查；手动检查仍可用。
   - Android 7 及以下：不需要「安装未知应用」权限，直接进下载 / 安装流程。
6. 如果「去系统设置」没有打开对应页面（个别定制系统），请手动到系统设置 → 应用 → 戒学书院 → 安装未知应用，或直接改用「浏览器下载」安装。

## 通过标准

- v1.6.0 冷启动能自动弹出 v1.6.1 更新弹窗（不被 jsDelivr 旧缓存影响）。
- 应用内下载完成、SHA-256 校验通过、能调起系统安装器并完成覆盖安装。
- 升级后版本号为 v1.6.1-reader，阅读数据保留。
- 任一失败分支都能看到提示并重试或改用浏览器下载，不出现白屏 / 卡死。

## 发布信息

| 项 | 值 |
| --- | --- |
| 版本 | `1.6.1-reader`（App 内显示 v1.6.1-reader；Android versionName 1.6.1 / versionCode 10002） |
| 安装包 | `jiexue.apk`（固定文件名）= `JieXueShuYuan-1.6.1-reader.apk`（仓库内为 `dist/戒学书院-1.0-阅读增强.apk`） |
| 大小 | 48,284,959 字节（约 46.05 MB） |
| SHA-256 | `539745f026bb7b3f64c72417a54b6079eddcfa3ea5e352e75d3e5592de4ffba5` |
| 签名 | 本地调试密钥（与 v1.6.0 及更早版本相同），v1 + v2 + v3 |
| 权限 | 原版权限 + `android.permission.REQUEST_INSTALL_PACKAGES`（安装未知应用） |
| 包名 | `com.miyi.htudy`（未改） |

### 下载（v1.6.1 本版）

- 固定链接（`latest`，本版发布后指向本版）：
  - GitHub 原链：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
  - 免 VPN 镜像：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk> · <https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- 带版本号（v1.6.1 固定）：
  - <https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.1-reader/JieXueShuYuan-1.6.1-reader.apk>
  - <https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/download/v1.6.1-reader/JieXueShuYuan-1.6.1-reader.apk>
- 更新检查源：`docs/updates.json`（三个主源 + `jsDelivr @latest` 兜底）。

## 更新源说明（为什么改用 @latest 兜底）

v1.6.0 发布后观察到 `cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@main/docs/updates.json` 的多个边缘节点长时间仍返回 `1.5.1-reader`；v1.6.1 发布后实测 `@main` 与 `@latest` 也仍返回旧缓存（`1.6.0-reader`、旧 SHA `f0aca181…`）。说明 jsDelivr 各入口都可能缓存滞后，不能参与「先到先得」。旧实现四路并行会让陈旧 jsDelivr 抢先返回并抑制真正的新版本，导致启动弹窗失效。v1.6.0 修正版与 v1.6.1 都改为：

1. 三主源（`gh-proxy.com`、`gh-proxy.org`、GitHub raw）谁先返回合法 feed 就用谁；
2. 只有三个主源全部失败（或超时）时才采用 `jsDelivr @latest` 的结果；即使兜底先返回，也不会抢先完成主源判断。

### v1.6.1 发布后校验（2026-12-25）

- 发布工作流 `Create Release #10`（`v1.6.1-reader`，2026-12-25T13:14:10Z）completed / success；Release 资产 `jiexue.apk`、`JieXueShuYuan-1.6.1-reader.apk` 均 48,284,959 字节。
- 经 `gh-proxy.com`、`gh-proxy.org` 下载 `releases/latest/download/jiexue.apk`：48,284,959 字节、SHA-256 `539745f0…`，与 `docs/updates.json` 一致。
- `gh-proxy.com` / `gh-proxy.org` / GitHub raw 主源均返回 `1.6.1-reader`（size 48,284,959、sha `539745f0…`）；`jsDelivr @main` / `@latest` 发布后仍为旧缓存 `1.6.0-reader`（`f0aca181…`），仅兜底、不影响主源。
- v1.6.0 固定基线资产 SHA-256 `0e7dee57…` 仍可从 `releases/download/v1.6.0-reader/` 下载。

## 已验证 / 未验证

- **已验证（本环境，无 Android 设备）**：`tests/v15.mjs` 79 项、`tests/v16.mjs` 54 项与 e2e / edge / v11–v14 全量回归通过；原生 APK 包名、versionName `1.6.1` / versionCode `10002`、权限、`classes2.dex` 15,472 字节、`UpdatePlugin` feature、`zipalign`、`apksigner` v1/v2/v3 校验通过；v1.6.0 修正版 release 资产与 `docs/updates.json` 已核对一致。
- **未验证**：真机上的应用内下载、权限页跳转、系统安装器、覆盖安装与数据保留（本环境无 Android 真机 / 模拟器）。这正是 v1.6.1 的测试目的；若真机出现异常，请记录操作步骤 + 截图，能提供 `adb logcat` 中 `UpdatePlugin` / `PackageInstaller` 相关日志更好。
- 已知限制：下载仅在前台进行；系统安装确认无法绕过；个别厂商系统可能拦截未知来源安装（改用浏览器下载即可）；v1.6.0 初版含旧竞速逻辑，不适用于本次测试。
