# 戒学书院 1.0 · 阅读增强版 v1.4.0-reader

本次更新：修复阅读页「上一篇 / 下一篇」在**同一本书内**跳到错误路径（`ERR_FILE_NOT_FOUND`）的问题，并新增真实点击跳转的回归测试。

## 本次更新

### 修复：上一篇 / 下一篇报 `ERR_FILE_NOT_FOUND`

- 现象：在《戒为良药》打开「卷首篇：我的戒色经验谈」（`html/004/001.html`）后点「下一篇」，会跳到 `file:///android_asset/www/html/004/004/002.html` 并弹出 `Application Error: net::ERR_FILE_NOT_FOUND`；点「上一篇」则跳到 `html/004/004/000.html`。
- 原因：阅读页生成上一篇 / 下一篇链接时，对“同一本书”的目标没有加 `../`，而目标本身已经包含书籍目录 `004/`，于是相对路径重复了一层目录。跨书目标因为加了 `../`，所以表现正常。
- 修复：上一篇 / 下一篇现在统一生成 `../<书名目录>/<篇名>.html`；同书、跨书，以及带 `?resume=1`（在读篇目续读）的链接都指向正确页面。
- 同时更新了 `e2e.mjs` 中原先按旧行为写的 href 断言，并新增 `tests/v14.mjs`（26 项）实际点击按钮验证：同书下一篇 / 上一篇、跨书边界、全书第一篇 / 最后一篇、带续读参数跳转与进度恢复。
- 这是 v1.0.0-reader 起就存在的链接问题；此前测试只检查了 href 字符串，没有真正点击，因此没有被发现。如果你之前一直用「继续阅读」或从书库打开文章，这个 bug 不会出现；从文末「上一篇 / 下一篇」翻页时才会触发。

### 保留 v1.3.0 的能力

- 阅读设置里的**备份与恢复**（主题 / 字号 / 行距、进度与记录、笔记与划线、滚动记忆、最近搜索；`JX-BACKUP-1:` 文本备份码；不含书籍正文，不联网）。
- **固定下载链接**：每个 Release 同时上传 `jiexue.apk` 与带版本号的安装包；`releases/latest/download/jiexue.apk` 永远指向最新正式版。README 顶部提供免 VPN 的加速入口。
- v1.2.0 起的正文划线 / 选区记笔记、去书签功能；v1.1.0 起的记录续读、位置笔记、整本读完标记。

## 下载

- **永久链接（优先，免 VPN）**：<https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **备用加速镜像**：<https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- **GitHub 原链**：<https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk>
- 版本页：<https://github.com/1suien/JieXueShuYuan/releases/tag/v1.4.0-reader>

`latest/download/jiexue.apk` 始终指向最新正式版；本次对应的版本化文件名为 `JieXueShuYuan-1.4.0-reader.apk`。`gh-proxy.com` / `gh-proxy.org` 是第三方公共加速代理，不在本仓库控制范围内；若某个入口失效，可换另一个或使用 GitHub 原链。

## 安装

- 下载 `jiexue.apk`（固定文件名，内容即 `JieXueShuYuan-1.4.0-reader.apk`）
- 大小：**48,272,520 字节**（约 46.0 MiB）
- SHA-256：`d4b539c03af9736575b5e350733ce31555f247f866972d462ae79e1c146d3682`
- 安装前请确认：
  - 之前装的是**原版**或**签名不同**的版本：请先卸载旧版再安装；卸载会清除旧版应用数据。
  - 之前装的是本仓库的 **v1.0.0-reader / v1.1.0-reader / v1.2.0-reader / v1.3.0-reader**：签名相同、versionCode 相同（10000），通常可以直接覆盖安装，**阅读记录 / 笔记 / 划线 / 设置会保留**。若系统不允许覆盖，再卸载重装（数据会清空）。
  - 覆盖升级或卸载重装前，建议先在 **设置 → 备份与恢复** 里生成并保存一份备份码。
- 包名 `com.miyi.htudy`、内部 versionName `1.0`、versionCode `10000` 沿用原版；本项目用发布 tag 区分版本。

## 内容与实现

- 仍然只替换 `assets/www`：原版 Manifest、资源、Cordova 运行时与 dex 保持原样；完全离线，无网络请求。
- 62 部书、1902 篇正文保持原样；与 v1.3.0 相比只改了阅读页脚本中上一篇 / 下一篇的路径拼接，以及测试与说明文档。
- APK 大小与 v1.3.0 相同（48,272,520 字节），仅 `assets/www/html/js/reader.js` 内容变化，因此 SHA-256 更新为下表值。

## 验证

- 无头 Chromium 回归（390×844，另做 320×640 / 820×1000 溢出检查）：
  - `e2e.mjs`：ALL PASSED（已更新上一篇 / 下一篇 href 断言）
  - `edge.mjs`：ALL PASSED
  - `v11.mjs`：ALL PASSED（50 项）
  - `v12.mjs`：ALL PASSED（68 项）
  - `v13.mjs`：ALL PASSED（35 项）
  - `v14.mjs`：ALL PASSED（26 项，首次用真实点击验证：`004/001 → 004/002 → 004/001`、`004/145 → 005/000 → 004/145`、`001/000 → 002/000`、全书最后一篇、带 `?resume=1` 跳转并恢复位置）
- APK：`zipalign -c -p -v 4` 通过；`apksigner verify` v1/v2/v3 通过；条目 1992 个；构建脚本产物 SHA-256 与本表一致。
- 发布后校验：`releases/latest/download/jiexue.apk` 与两个加速镜像链接下载到的文件大小、SHA-256 与本表一致。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `jiexue.apk` = `JieXueShuYuan-1.4.0-reader.apk` | 48,272,520 字节 | `d4b539c03af9736575b5e350733ce31555f247f866972d462ae79e1c146d3682` |

## 已知限制

- 备份码需要用户自行复制保存，当前不做云同步 / 自动备份；清除应用数据、卸载应用或换设备会丢失本机数据，除非已保存备份码。备份码是**未加密**的 Base64 文本，拿到备份码的人可以读到其中的笔记、划线与阅读记录，请妥善保管。
- 恢复备份会用备份内容覆盖本机的设置、进度、记录、笔记和划线，不支持合并；恢复后页面会刷新。
- 划线与笔记保存于本机 WebView 的 localStorage；备份码包含引文与字符偏移，正文未改动时恢复后高亮可还原。
- 系统的文本选择菜单无法加入自定义按钮，划线 / 记笔记使用页面底部工具条；Chromium 自动化验证通过，但未在真机上验证触摸选区。
- 阅读记录保存的是最近一次停留位置；把文章滚动回开头后离开，记录会更新为开头。「已读完」标记一旦获得会保持。
- 搜索仍为「书名 + 标题 + 开头约 640 字 + 关键词」的轻量索引，并非全文逐字索引。
- 固定下载链接依赖 GitHub Release 的 `latest` 机制与第三方加速镜像；GitHub 原链在部分网络环境下可能需要代理，镜像服务的可用性不在本仓库控制范围内。
- 未在真机上安装验证；界面在 Chromium 390×844、320×640、820×1000 下检查。
