# LeCalc 更新历史

最后更新：2027-01-02（v1.51）。本文件只记录各版本的功能变更，是历史记录而不是当前待办；当前未完成事项见 [docs/STATUS.md](docs/STATUS.md)，发布与验证记录见 [docs/RELEASE_HISTORY.md](docs/RELEASE_HISTORY.md)。

## 文档再收敛（2027-01-01）

- [docs/STATUS.md](docs/STATUS.md) 只保留未完成事项、阻塞和待决策；已完成功能与逐版本真机流水账移出当前状态。微信评估移到 [docs/decisions/wechat-mini-program.md](docs/decisions/wechat-mini-program.md)，仍标明尚未决定是否做 POC。
- [README.md](README.md) 与 [README.en.md](README.en.md) 不再复制验证计数和后续清单；测试与产物数据统一查 [docs/RELEASE_HISTORY.md](docs/RELEASE_HISTORY.md)，当前事项统一查状态页。
- [docs/RELEASE.md](docs/RELEASE.md) 只说明当前签名发布流程；商店文案、旧检查项和上架材料归档到 [docs/archive/store-submission.md](docs/archive/store-submission.md)，明确当前不上架。
- [docs/COLLABORATION.md](docs/COLLABORATION.md) 删除重复发布步骤与个人绝对路径；删除已无引用的 `docs/MULTI_DEVICE.md` 迁移占位页。

## 文档结构整理（2027-01-01）

- 根目录移除 `REMAINING_TASKS.md`，内容拆分为根目录 [CHANGELOG.md](CHANGELOG.md)（版本变更）、[docs/STATUS.md](docs/STATUS.md)（当前待办/限制/阻塞/待决策）与 [docs/RELEASE_HISTORY.md](docs/RELEASE_HISTORY.md)（各版本验证、CI 发布、APK/AAB 数据与线上记录）。
- `docs/MULTI_DEVICE.md` 更名为 [docs/COLLABORATION.md](docs/COLLABORATION.md)（多台电脑 Git 协作与继续开发命令）；旧路径保留迁移提示。
- [README.md](README.md) / [README.en.md](README.en.md) 收敛为项目入口、当前功能/验证摘要和文档导航；详细历史与已知限制分别链接到历史与状态文档。
- [docs/RELEASE.md](docs/RELEASE.md) 只保留发布流程、上架资料与检查清单；发布阻塞项移入 STATUS，逐版本验证与 CI 记录移入 RELEASE_HISTORY。
- 纯文档整理：未修改应用代码、版本号、APK 或 CI 行为。
## 版本记录（按新到旧）

### v1.51 第五十二轮（Android 无目标分享自动复制；相机权限拒绝提示；已发布）

- **无目标分享**：Android 原生分享文本前新增目标检测：`ShareTargetsPlugin` 通过 `PackageManager.queryIntentActivities(ACTION_SEND, MATCH_DEFAULT_ONLY)` 检查 `text/plain` 是否有接收方，`AndroidManifest.xml` 增加对应 `<queries>` 以适配 Android 11+ 包可见性。无目标时 `shareText` 直接调用原生剪贴板并返回已复制，界面显示“系统分享不可用，内容已复制”，不再打开没有应用的系统分享器后再报“已取消分享”。有目标时继续打开系统分享器；用户取消仍提示“已取消分享”，不覆盖剪贴板。
- **相机权限**：扫描公式的相机文件输入监听 `cancel` 事件，并在 Android 原生下用 `Camera.checkPermissions()` 区分权限未授予与普通取消。未授权时提示“没有获得相机权限。请在系统设置中允许 LeCalc 使用相机后重试，或改用“从相册 / 文件选择”。”；已授权但取消拍照时提示“没有选择图片。可以重试“拍照”，或改用“从相册 / 文件选择”。”。拍照和相册选择的成功路径未改。该提示依赖文件输入的 `cancel` 事件；实测 WebView 113 会派发，MEmu 的 WebView 104 不派发，旧 WebView 上可能仍无提示。
- **自动化**：`pnpm verify:all --rounds=2` 通过（`VERIFY_ALL_PASSED rounds=2 offline=true`，端口 50325）：210 项单元（26 文件）、61 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查；`pnpm audit:android` 通过（模型 9 文件、单个共享 ORT WASM）。新增 3 项原生分享回退单元测试与 1 项相机取消提示 E2E 用例。
- **模拟器复测**：v1.51 正式 release APK 在 MEmu（MI 9 / Android 9 / WebView 104）上禁用全部文本分享目标后，点分享直接提示“系统分享不可用，内容已复制”且输入框粘贴得到 `8 * 7 = 56`；恢复目标后系统分享器可打开。Android 14 AVD（WebView 113）确认有分享目标时 `<queries>` 生效并打开系统选择器；撤销相机权限后拒绝弹窗无崩溃，连续拒绝后仍会提示相机权限不足，`pm grant` 重新授权后系统相机 App 可重新打开。vivo 真机本轮未重新撤销相机权限或做全量回归。
- **本地构建（JDK 21，clean release）**：APK `LeCalc-1.51.apk` 144,218,488 字节（SHA-256 `721C82DC110C9AD37418D7F524D82629A732DC7DB4A48355F9B368EE2E8C9063`）、AAB `app-release.aab` 144,734,222 字节（SHA-256 `EE06EDD278D31655D5D176E4A2EFD984E9B0978E54DD46F11123781715F9A96A`）；versionCode 52 / versionName 1.51；`apksigner` v2 通过，证书 `CN=LeCal`；`pnpm audit:android` 通过。
- **发布**：`v1.51` tag 位于 commit `d1ccaf9`；Release workflow run `53299806309` 成功，官方附件 `LeCalc-1.51.apk` 144,218,488 字节（GitHub asset digest `sha256:4b330c8d9be57e76cfbc54e76f4141c1341fb38025cb97c513c835ba7616ba43`）；Pages workflow run `53299806004` 成功，公开站点返回 200，主 JS `assets/index-CpXrlhJl.js`。

### v1.50 第五十一轮（修复定积分键盘模板与 dx 之间缺少分隔）

- **复现**：用“微积分 → 定积分”键盘模板填入 `1`、`5`、`x^2` 后，MathLive 把单个数字指数序列化为不带花括号的 `x^2`，模板末尾直接跟 `dx`，实际得到 `\int_{1}^{5}x^2dx`；网页、微信网页与共用同一 Web 资源的 Android 端都会报“无法识别这个数学表达式”。对照验证 `\int_{1}^{5}x^{2}dx`、`\int_{1}^{5}x^2\,dx`、`\int_{1}^{5} x^2 dx` 均可算出 `124/3`（`41.333333333333`），确认是模板没有分隔符，不是引擎或数据丢失。
- **修复**：`keypadLayout.ts` 的定积分模板改为 `\int_{\placeholder{}}^{\placeholder{}}\placeholder{}\,dx`，与不定积分模板一致，在积分体和微分之间插入细空格；填充后 MathLive 实际序列化为 `\int_1^5x^2\,dx`，可正常解析和求值。原有无空格的手动输入形态未改动；本次修复覆盖键盘模板路径。
- **测试**：`pnpm verify:all --rounds=2` 通过（`VERIFY_ALL_PASSED rounds=2 offline=true`，端口 54089）：207 项单元（26 文件）、60 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查。新增 1 项单元断言检查定积分模板含 `\,dx`，1 项核心求值断言 `124/3`，以及 1 项 360px Playwright 用例：点“定积分”模板，输入 `1`、`5`、`x^2`，检查实际 LaTeX 含 `\,dx`，点等号得到 `41.333333333333` 且无错误横幅。
- **真机与浏览器复测（v1.50，2027-01-02）**：vivo Y50 5G（Android 15）原生 Android 版 v1.50（versionCode 51）用屏幕键盘点“微积分 → 定积分”，填入 `1`、`5`、`x^2` 后按等号，得到近似 `41.333333333333`、精确 `124/3`，无错误。微信内置浏览器通过“LeCalc 有新版本可用 → 立即更新”切到 v1.50，同一键盘路径同样得到 `41.333333333333`、精确 `124/3`，无错误。桌面 Chrome 的 360px Playwright 用例也覆盖了同一键盘插入与求值流程。微信内仍不能一键系统分享（平台限制），与本次积分问题无关。
- **清理**：Android 原生与微信网页的输入框、历史记录均清空（历史 0 条），临时测试文件删除，`svc power stayon` 关闭，系统自动旋转/竖屏恢复。
- **发布**：`v1.50` tag 位于 commit `b9d6f13`；Release workflow run `53269099143` 成功，官方附件 `LeCalc-1.50.apk` 144,215,152 字节（GitHub asset digest `sha256:f8b3ecd05eed151948440ddbd52f68d0b396fbc4e6eae133924de97692c027c3`；本地 clean 构建同大小、SHA-256 `31445BCA42CFF9B9133EAE4F9EB879575E7E40F9143247EADB61D193E654B5F4`）；Pages workflow run `53268078651` 成功，公开站点返回 200（主 JS `assets/index-BZEdlSWv.js`）。

### v1.49 第五十轮（修复微信分享图片丢失表达式末尾字符）

- **真机复现（v1.48，vivo Y50 5G / Android 15，微信内置浏览器）**：输入 `5\cdot3` 结果为 `15`，纯文本预览为 `5 * 3 = 15`，LaTeX 预览为 `5\cdot3 = 15`，数据完整；切到“图片卡片”后，生成的分享图却只显示“5 ·”，末尾“3”消失。同一聊天中此前另一张 `5×3` 图片正常，说明是间歇性渲染/截图问题，而非输入或结果丢失；桌面 Chrome 在相同 360px 视口下能正常生成，进一步指向微信 WebView 的布局/字体时序。
- **根因与修复**：KaTeX 0.19 会把带二元运算符的表达式拆成多个 inline-block `.katex-base`；分享卡片的 `.share-card__expression` 原先按内容收缩宽度，截图时可能早于 KaTeX 字体与布局稳定，微信 WebView 在重新嵌入字体后最后一片段落到窄容器外被裁掉。修复为公式容器占满卡片内容宽度、用 flex 的 `margin:auto` 居中、`white-space:nowrap` 防止 `.katex-base` 换行，长公式仍可横向滚动；结果行同样改为满宽/不换行。`makeImage` 在调用 html-to-image 前等待 `KaTeX_Main`/`KaTeX_Math`/`KaTeX_AMS` 字体与两帧布局（最多 2 秒）。
- **测试**：新增 Playwright 回归用例，把 80ms 的图片生成定时器延后，检查原始卡片的公式容器宽度不小于卡片内容宽度的 90%、所有 `.katex-base` 位于同一行且在容器内，随后仍生成图片。`pnpm verify:all --rounds=2` 通过（`VERIFY_ALL_PASSED rounds=2 offline=true`，端口 56959）：206 项单元（26 文件）、59 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查。另将 Vitest 单测超时统一设为 15 秒，避免冷启动重计算用例假失败。
- **真机复测（v1.49，2027-01-02）**：vivo Y50 5G（Android 15）微信内置浏览器通过页面“立即更新”加载 v1.49（菜单页脚确认）。重新输入 `5\cdot3` 得 `15`，生成的分享图完整显示“5 · 3”，末尾 3 不再丢失；用屏幕键盘重新输入截图中的 `5\times3` 也得完整“5 × 3”；同类 `2+3 = 5`、`12/4 = 3` 的分享图也都完整。测试后清空输入与历史（0 条），删除临时文件，关闭屏幕常亮；Android 端覆盖安装 v1.49（versionCode 50）。
- **发布**：`v1.49` tag 位于 commit `d7a307a`；Release workflow run `53263442488` 成功，官方附件 `LeCalc-1.49.apk` 144,215,156 字节（GitHub asset digest `sha256:3f4436e3fe1e4cf180b4dabaa422c87d38ea97cba51647059a57047c1b471075`；本地 clean 构建同大小、SHA-256 `A0D135BFB70E2019202AAB8FBB1141E74742974A82C1458771EDC53C9A14C47B`）；Pages workflow run `53262105099` 成功，公开站点返回 200（主 JS `assets/index-DTkVIiZl.js`）。

### v1.48 第四十九轮（修复手机网页版分享回退与微信内图片保存提示）

- **根因（真机复现）**：vivo Y50 5G（Android 15）的微信内置浏览器没有 `navigator.share`，结果卡片“分享”只能退回复制；v1.47 点击底部“分享”后仅弹短提示“此设备不能唤起分享，内容已复制”。剪贴板实际成功（把内容粘贴到 Chrome 地址栏核对），但界面仍保留看起来可用的“分享”按钮，用户不知道下一步；微信还拦截 `<a download>`，旧版“保存图片”只得到微信提示“可在浏览器打开此网页来下载文件”，应用却提示“图片已保存到下载”。
- **按能力显示分享入口**：新增 `canShareText()`、`canShareImageFile()`（使用 `navigator.canShare` 探测文件分享）。只在平台/浏览器真正支持时显示文本/图片“分享”；不支持时文本只保留“复制内容”，复制成功改为持久提示“已复制。回到聊天窗口，长按输入框选择‘粘贴’即可发送。”并保留“已复制”按钮状态；复制失败给出长按手动复制指引。`shareText`/`shareImage` 区分用户取消（`cancelled`）与失败，不再把取消当失败。
- **微信专用指引**：`isWeChatMobileBrowser()` 识别移动微信（不匹配桌面微信）；微信内分享面板显示“微信内请这样分享”，说明文字复制后粘贴、图片切到“图片卡片”后长按选择“转发给朋友”。图片卡片内提示“长按下方图片…转发给朋友/保存到手机”，并隐藏微信内无效的“保存图片”和“分享”按钮；其他浏览器仍保留“保存图片”。微信内图片分享失败不再落入假下载。真机发现 vivo 默认浏览器同样不支持 `navigator.share`，因此 UI 不承诺“在浏览器中打开就能系统分享”；Chrome 下方可唤起 Android 分享面板。
- **测试**：`pnpm verify:all --rounds=2` 通过（端口 51220）：206 项单元（26 文件）、58 项 Playwright × 2、中文/English 各 260 项布局（520 项）、离线/模型检查。新增 9 项平台单元测试（Web Share 成功/取消/缺失/拒绝回退复制、能力探测、微信 UA、微信图片不假下载）；新增 1 项 360px 手机视口 WeChat UA 端到端用例，验证隐藏“分享”、复制持久提示、图片长按指引与无无效按钮。另将一条包含 4 次符号积分的单元用例超时由默认 5 秒放宽到 15 秒，避免冷启动抖动导致假失败（同一用例曾在 4.2 秒通过、一次在 5.8 秒超时）。
- **真机基线（v1.47，vivo Y50 5G / Android 15，2027-01-02）**：在微信内置浏览器单击结果“分享”可打开面板；底部“分享”触发复制回退，粘贴到 Chrome 地址栏得到完整结果文本。长按图片卡片出现微信菜单“转发给朋友 / 保存到手机 / 收藏 / 搜一搜”；旧“保存图片”触发微信“可在浏览器打开此网页来下载文件”拦截。vivo Chrome 打开网页版后点“分享”能唤起 Android 系统分享面板（可见“发送给朋友”等目标），未实际发送给联系人。v1.48 的真机复测见下。

- **真机复测（v1.48，2027-01-02）**：vivo Y50 5G（Android 15）覆盖安装 v1.48（versionCode 49）；微信内置浏览器菜单页脚确认 v1.48，三重积分仍得 `0.020833333333333`（精确 `1/48`）。结果“分享”面板显示“微信内请这样分享”，不再显示无效的“分享”按钮；点“复制内容”后出现持久提示“已复制。回到聊天窗口，长按输入框选择‘粘贴’即可发送。”与“已复制”按钮，粘贴到 Chrome 地址栏得到完整文本；切到“图片卡片”只保留长按指引，长按图片仍出现“转发给朋友 / 保存到手机 / 收藏 / 搜一搜”，不再显示无效“保存图片”。Chrome 的系统分享路径保持可用（v1.47 已实测能打开 Android 分享面板，未实际发送给联系人）；从微信菜单“在浏览器中打开”默认进入 vivo 浏览器，该浏览器不支持 `navigator.share`，网页如实显示“当前浏览器不能直接调起分享”并退回复制，因此最终文案不再承诺浏览器路径一定能系统分享。
- **缓存与清理**：最终文案部署后，微信首次完整重开仍加载上一版 v1.48 缓存，第二次完整重开才显示最终文案（PWA 缓存更新仍需重开/刷新，已登记为待改进）。测试后清空微信、Chrome、vivo 浏览器中的计算输入与历史（均 0 条），删除临时文件与测试图片，关闭屏幕常亮，恢复系统自动旋转/竖屏；Android app 与网页版均为 v1.48。
- **发布**：`v1.48` tag 位于 commit `e807492`；Release workflow run `53255249585` 成功，官方附件 `LeCalc-1.48.apk` 144,214,924 字节（GitHub asset digest `sha256:35cd8bf923fc4a31ddf97cbeceafdbc62f4c32aa8c8a76c2224b56805c16f7f3`；本地 clean 构建同大小、SHA-256 `B8FCCC742CD707B6799E7A20D7C0267EC5CF87DC2CFC0A34B22CAEED0E959619`）；Pages workflow run `53254120173` 成功，公开站点返回 200（主 JS `assets/index-DCptWpPr.js`）。

### v1.47 第四十八轮（修复 OCR 微分写法导致的积分解析失败、扫描结果追加）

- **定积分/OCR 微分写法**：`stripSizeCommands` 归一化 `\operatorname{d}`、`\operatorname*{d}`、`\operatorname d`、`\mathrm d`、`\textnormal{d}`、`\text{d}`、`\mbox{d}`、`{\rm d}`、`\mathbf{d}` 等常见微分写法为 `d`（仅当后面跟变量），并清理 `\left.`/`\right.` 无形定界符。修复 `\int_1^8 x^2 \operatorname{d}x` 等合法定积分因写法差异报“无法识别这个数学表达式”的问题；三重积分中提前写的微分也能正确排序。新增单元测试覆盖 9 种微分写法（结果 `511/3`）与带这些写法的三重积分（`1/48`）。
- **扫描插入**：扫描面板的“插入”改为**替换当前数学输入**，避免连续扫描把两个公式拼成一个；手动 LaTeX 粘贴、常数和函数面板仍保持光标处插入。新增 Playwright OCR 端到端用例：已有 `2+2` 时扫描 `x+1=2`，断言旧表达式被替换；补充英文提示“已替换为识别结果，可继续修改”。
- **复现与边界**：干净输入 `\int_1^8 x^2 dx`、把用户截图中的公式区域交给本地 OCR、以及相册三重积分原图的本地 OCR 结果均可正常计算（`511/3`、`1/48`）。但从截图无法恢复浏览器内实际保存的隐藏 LaTeX；本地发现未加花括号的 `x^2` 配合 `\operatorname{d}` 等 OCR 写法会触发与截图相同的短错误，且第二次扫描会追加到旧表达式（截图二）。这两类问题已修复；若仍可复现，需要扫描面板中的 LaTeX 原文才能继续定位。
- **测试覆盖更正**：此前“全部功能、中英文、横屏与尺寸都已完整测试”的表述不准确。现有自动化是桌面 Chrome/Playwright 的 26 种视口布局矩阵和功能测试，真机验证是 Android 安装包（以及逍遥模拟器），**没有在真实手机浏览器（微信内置浏览器、厂商浏览器等）逐项验证所有功能、中英文、横屏、软键盘、文件/相机、下载/分享和 PWA 缓存更新**。本次手机网页版问题正是该缺口暴露；已把“真实手机浏览器完整回归”列回 [STATUS.md](docs/STATUS.md) 的待办。
- **验证**：`pnpm verify:all --rounds=2` 通过（`VERIFY_ALL_PASSED rounds=2 offline=true`，端口 56002）：197 项单元（26 文件）、57 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查。本地 clean 构建签名 APK `LeCalc-1.47.apk` 144,213,920 字节（SHA-256 `965965AEE12343B41746C4C4F5C31BBD277ECD3ED4EABD169ED68352FFEC8275`）、AAB 144,729,049 字节（SHA-256 `AA6FB6B244E3F5D5BB9360BCDE2D057D54E8EF6C87DD28CC15FF3985A7064CBB`）；versionCode 48 / versionName 1.47；`apksigner` v2 通过，证书 `CN=LeCal`。
- **真机安装与手机浏览器补测**：vivo Y50 5G（V2443A，Android 15，WebView 126.0.6478.71）从 v1.46 覆盖安装到 v1.47（versionCode 48），保留设备数据和设置。随后在 vivo 的**微信内置浏览器网页版**补测：菜单页脚确认 v1.47；从手机相册选择积分题图，本地 OCR 识别 `\int _ { 1}^{8} x^{2} d x` 并计算得到 `170.33333333333`（精确 `511/3`）；第二次扫描同图后仍只有一个积分并重算（替换旧表达式生效）；在设置中切到 English 再切回中文；清空测试历史、输入框和临时图片。首次 OCR 模型加载约 4 分钟（4G 微信浏览器，约 120MB，缓存后约 20 秒）。微信内置浏览器不随系统旋转，横屏/旋转和其余工作区仍待补测；详见 [STATUS.md](docs/STATUS.md)。
- **发布**：`v1.47` tag 位于 commit `3c6395b`；Release workflow run `53242195648` 成功，官方附件 `LeCalc-1.47.apk` 144,213,920 字节（SHA-256 `cd8201fa70b842e83a6af8468762b06d231aee3f90cd4cf4cce1660d10614ef2`）；Pages workflow run `53242002681` 成功，站点返回 200（主 JS `assets/index-QnDBILCM.js`）。

### v1.46 第四十七轮（更新 AI 模型预设并修正 DeepSeek 识图判断）

- **模型预设更新**：按各服务商当前官方文档更新预置和快捷项：DeepSeek `deepseek-flash` / `deepseek-v4-pro`；OpenAI `gpt-6-astra` / `gpt-6.2-sol` / `gpt-6-luna`；Qwen `qwen4-max` / `qwen3.8-max` / `qwen3.8-flash` / `qwen3.7-plus`；Kimi `kimi-k3.1-pro` / `kimi-k3` / `kimi-k3.2-flash`；智谱 `glm-5.3` / `glm-5.3-flash` / `glm-5.3-flashx`；Gemini `gemini-4-argon` / `gemini-4-neon` / `gemini-4-hydrogen`；Anthropic `claude-opus-5-5` / `claude-sonnet-5-5` / `claude-haiku-5-5`。模型 ID 仍可直接手动输入。
- **识图能力判断修复**：`deepseek-flash` 从 `unlikely` 改为 `likely`；移除“当前预设用于文字题”的 DeepSeek 提示，改为“deepseek-flash 支持图片输入；deepseek-v4-pro 请以服务商文档为准”，其他服务商也按当前多模态系列更新提示；旧文本模型仍提示 `unlikely`，未知模型保持 `unclear`（只提示、不阻止）。同步中英文文案与单元断言。
- **验证**：`pnpm verify:all --rounds=2` 通过（端口 61812）：196 项单元（26 文件）、56 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查。本地 clean 构建签名 APK `LeCalc-1.46.apk` 144,213,588 字节（SHA-256 `F962D963232717F2AFB7353D08C4DC6DE5F98CED7DE267180BA613EF55409235`）、AAB 144,728,685 字节（SHA-256 `1A117071EF52EF51B0B65C1544968C6DDCED45E3E264B4FD1DE5CFEE81CDA766`）；versionCode 47 / versionName 1.46；`apksigner` v2 通过，证书 `CN=LeCal`。
- **真机识图实测（2027-01-02，vivo Y50 5G / V2443A / Android 15 / WebView 126.0.6478.71）**：从 v1.45 覆盖升级到 v1.46（versionCode 47），保留设备上的中文界面、已有数据和 DeepSeek API Key。DeepSeek 设置页的常用模型显示 `deepseek-flash`、`deepseek-v4-pro`，提示为“模型名看起来支持图片输入 deepseek-flash 支持图片输入；deepseek-v4-pro 请以服务商文档为准”。用设备相册中的两张题图通过应用真实发送给 `deepseek-flash`：带中文题干的对称方程组（x+y+z=3、x²+y²+z²=5、x³+y³+z³=9）与三重积分题均被识别并返回结构化解答；v1.46 再次复测中文题干题图成功。本轮共向 DeepSeek 发起 3 次图片请求（v1.45 2 次、v1.46 1 次），使用设备上的用户 API Key。
- **逍遥模拟器大屏验证**：本机 Microvirt 逍遥模拟器（MI 9 / Android 9 / SDK 28 / WebView 104.0.5112.69 / x86_64）临时设置 1600×2160、密度 240（约 1067×1440 CSS px），安装 v1.46 后验证计算（左侧栏+计算卡）、笔记（页面列表+编辑器）与云端 AI（配置分栏）的平板布局，模型快捷项和提示正确显示；随后恢复物理分辨率 1920×1080、密度 360。该验证覆盖大屏响应式布局，不等同于实体平板/新版本 WebView 的硬件验收。
- **设备清理**：本轮测试产生的 3 条 AI 历史已清空，测试截图/临时文件已从 vivo 与模拟器删除；vivo 的 `svc power stayon` 已关闭，API Key 保留。
- **发布**：`v1.46` tag 位于 commit `8eaa44b`；Release workflow run `53170446376` 成功，官方附件 `LeCalc-1.46.apk` 144,213,588 字节（SHA-256 `d13448893c8ead8eb7ce55ba1062e23834cb77766cb422cc64d38b74d9a84689`）；Pages workflow run `53170215202` 成功，站点返回 200（主 JS `assets/index-DoD68Xfb.js`）。

### v1.45 第四十六轮（真机缺陷修复：文件导出、分享文本、英文界面）

- **Android 文件导出**：`src/lib/platform.ts` 新增 `exportFile`：原生端先把 Blob 写入公共 Documents，失败则写 Cache 并交给系统分享，只有实际写入/分享成功才返回成功；Web 保留浏览器下载。数据表格 CSV、绘图 PNG、笔记 Markdown/LaTeX ZIP 全部改用该函数，并按 `saved/shared/downloaded/failed` 给出对应提示；补齐相关英文文案。
- **分享表达式**：`inputTextFromLatex` 改为只展开隐式乘法的部分规范化解析，保留算术结构与关系，历史 `inputPlain` 保存原始表达式（`2 + 2` 不再变成 `4`），`5×3`、`1÷3`、`x^2+1` 等也保持原式。新增 `plainInputForHistoryEntry`，从 `inputLatex` 重算历史（含旧版本保存的条目）的纯文本输入；历史卡片、结果分享的纯文本/卡片以及历史纯文本导出统一使用。新增 8 项单元测试：表达式文本 1 项、分享格式 3 项、原生导出 4 项。
- **英文界面与窄屏**：补全 Statistics / Matrices & vectors / Data table 菜单副标题的英文键；Notes 页数显示 `1 page` / `N pages`，History 条目数显示 `1 entry` / `N entries`；≤430px 英文科学键盘分类栏改为单行横向滚动，360px 下长标签不再重叠。Playwright 英文用例增加 360px 分类栏几何断言、英文菜单副标题、历史单数与 Notes 单复数断言。
- **版本与文档**：版本升至 v1.45（versionCode 46）；同步 UI 版本、README / README.en 的版本与测试计数（195 单元、26 文件、56 项端到端）。
- **验证**：`pnpm verify:all --rounds=2` 通过（`VERIFY_ALL_PASSED rounds=2 offline=true`，端口 64589）：架构、typecheck、195 项单元（26 文件）、构建、56 项 Playwright × 2、中文/English 各 260 项布局（共 520 项）、离线/模型检查。本地 JDK 21 clean 构建签名 APK `LeCalc-1.45.apk` 144,213,252 字节（SHA-256 `2551ADDC7A854587C411FA31A28C1CB7196C5D09DB2A5253CD2BB0B09D5305F2`）、AAB 144,728,397 字节（SHA-256 `E6BB2259DD37AA184382F4EDE7EB655EEF0FB1FBF417A825B8868F390086B799`）；`apksigner` v2 通过，证书 `CN=LeCal`。
- **真机（vivo Y50 5G / V2443A / Android 15 / WebView 126.0.6478.71）**：从 v1.44 覆盖安装到 v1.45（versionCode 46），English 设置与原有数据保留。Export CSV 实际写入 `Documents/lecalc-table.csv`（47 字节、UTF-8 BOM）并提示 “Saved to Documents.”；Graph PNG 实际写入 `Documents/lecalc-graph.png`（33,020 字节，PNG 签名）；Notes 实际写入 `Documents/第一页笔记-md.zip`（349 字节）；历史 `2 + 2 = 4` 的应用内 Plain Text 与 Android 系统分享预览均显示 `2 + 2 = 4`；英文菜单副标题无混排、360px 英文分类栏单行无重叠、Notes 显示 `1 page`、History 显示 `1 entry`。测试历史与导出文件已清理，设备上的 API Key 保留。
- **发布**：`v1.45` tag 位于 commit `28a0bf9`；Release workflow run `53159702661` 成功，官方附件 `LeCalc-1.45.apk` 144,213,252 字节（SHA-256 `05382e1e06772d916c5ac8ce8c453d67124c592f8f49c8d640db3302f26fa5d0`）；Pages workflow run `53159444599` 成功，站点返回 200（主 JS `assets/index-BeIiJXuv.js`）。

### v1.44 第四十五轮（移除 CoMER 手写模型与模型分发清理）

- **许可与分发**：按用户决定立即停止公开分发 CoMER。上游 CoMER 没有 LICENSE，ink-on 的 Apache-2.0 是否覆盖由 checkpoint 转换的 INT8 权重未获确认；本轮从 `main` 历史移除 `public/models/comer/`，下架 44 个旧 tag、44 个 Release/APK、74 个 Actions 构建产物并删除 Pages 站点，仓库暂时设为 private。复开后发现 GitHub 仍保留旧提交对象，遂将旧仓库改名并私有归档，同名重建只含清洗后历史的公开仓库；旧历史只保留在仓库外 bundle 与私有归档中，详见 [CoMER 移除决定](docs/decisions/comer-removal.md)。
- **功能与数据**：移除“手写”输入入口、手写面板/引擎、模型设置包、笔记“识别为数学块”动作、`ink-on` 依赖及相关翻译和测试；笔记保留徒手墨迹画布、撤销/清空、旧墨迹块显示和导出，不改变 ink 数据结构。
- **缓存与构建**：Web 启动时清理 `lecalc-models-v1` 中旧的 `models/comer/` 条目；模型清单只剩 `scan`（8 个文件，约 114 MB）。`pnpm cap:sync` 先清空生成的 Android Web assets 再同步；APK 审计和发布 workflow 遇到 `models/comer` 会失败。版本升至 v1.44（versionCode 45）。
- **文档**：新增 CoMER 移除决策；更新 NOTICE、PRIVACY、RELEASE、COLLABORATION、STATUS、README 中英文，以及旧模型描述的当前分发说明；历史版本记录保留不改写。
- **验证**：`pnpm verify:all --rounds=2` 通过（typecheck、架构、187 项单元、56 项 Playwright × 2、中文/English 各 260 项布局、真实断网扫描、旧 CoMER 缓存清理与预览/审计）；本地 JDK 21 构建签名 APK `LeCalc-1.44.apk` 141,892,256 字节（SHA-256 `3A1008F120433DF6C9B091FA09D7B240ACBF25ABC10643220E04A03E14042F4C`）、AAB 142,407,390 字节（SHA-256 `75365ED818FADF37FC6B43E813E99C0375A1A2AF3211798195F4B6A98B11761A`）；APK/AAB 均不含 CoMER，`apksigner` v2 通过，签名证书沿用 `CN=LeCal`。
- **真机与发布**：vivo Y50 5G（Android 15 / WebView 126.0.6478.71）从已安装 v1.43 覆盖升级到 v1.44 通过：历史 `5+8=13` 和旧墨迹块保留，手写入口/模型包消失，设置仅显示扫描模型；相册选图 OCR `x+1=2`、边缘检测回退提示、插入公式、手机横屏双栏、分享图片预览并保存到 Documents 均通过。云端 AI（未配置 API Key）、相机拍照/权限、平板等剩余项见 [STATUS.md](docs/STATUS.md)。隐私说明已填写发布者 Lelandycrain、联系邮箱和公开链接；正式 `v1.44` Release 由 Actions run `53145972714` 发布（附件 141,892,256 字节，SHA-256 `302518f1e7657c30ae47db9c78f8b2201fa8da7260d4f6e8486ff2985adc4d45`），Pages run `53145640379` 成功。

### v1.43 第四十四轮（多尺寸适配、全功能自测与文档校准）

- **正确性自测**：修复计算页从历史回填表达式后仍保留上一条结果的问题（外部输入变化会清除旧结果/错误，重新求值）；Playwright 新增历史回填旧结果清理、全部 10 个工作区默认渲染无 page error/KaTeX 错误、求解页 11 个示例逐个精确结果三条回归。
- **多尺寸适配**：`check-layouts.mjs` 扩展到 26 种视口（新增 667×375、740×360 横屏，900×700、1023×768 平板横栏，1180×820、1194×834、1366×1024、1920×1080），中英文各 260 项共 520 项；断言计算器键盘完整可见、横屏 640–1023px 双栏布局、语言确实生效，并忽略横向滚动容器内的误报。CSS 为高度 ≤860px 的平板/笔记本启用紧凑计算键盘，英文横屏科学分类不换行挤压键盘，窄横屏程序员页隐藏输入进制提示以消除顶部溢出。
- **离线验证**：`check-offline.mjs` 扩展到统计回归与概率分布、矩阵乘法/逆、向量点积、数据表格公式/扩行/CSV 导出、科学工具复数、历史与设置；加强程序员结果（0x8）、换算结果（200）与绘图追踪断言，并检查全流程无 KaTeX/page error。
- **文档校准**：README/README.en 修正数据表格当前功能与 200×26 上限、测试数（188 单元/57 端到端）、布局矩阵（26×10×2=520）、离线验证范围、Node.js 22.12+、签名密钥存放、横屏双栏宽度范围、构建/发版示例版本、APK 体积与遗留状态表；RELEASE 更新当前版本与真机待确认清单；MULTI_DEVICE 修正签名密钥说明。第 4 项文件/章节重组在 v1.43 发布后另行完成（见本文件顶部“文档结构整理”）。
- **验证**：单元 188 项；Playwright 57 项 × 3 轮；布局 520 项；扩展离线检查通过。详见下方验证结果。

### v1.42 第四十三轮（引擎内部名称显示修复）

- **实现**：新增 `src/core/math/engineOutput.ts`，统一清洗 Compute Engine 的内部符号与 LaTeX：解析入口把 `x_upright`、`y_bold` 等样式变量还原为 `x`、`y`（扫描/绘图与自定义函数解析同步）；精确值 LaTeX 使用标准 `i`、`e`，不再出现 `\imaginaryI`、`\exponentialE`；`\gamma` 显示为 γ 而不是 `EulerGamma`；单方程、方程组、不等式结果与变量列表使用普通变量名；`ResultDisplay`、复制/分享、历史回填与 Markdown/LaTeX/纯文本导出，以及旧版本保存的历史/笔记结果都在输出/显示边界清洗。
- **测试**：单元 188 项（25 个文件；新增名称清洗模块、复数 `3+11i`、`e^{2}`、γ、正体变量计算与方程组/不等式/变量选择、旧历史导出清洗）；Playwright 54 项（复数精确值无 KaTeX 错误、正体变量方程组变量列表为 x/y/z）。全量验证、截图与构建见下方。

### v1.41 第四十二轮（扫描自动边缘检测）

- **实现**：`scanCrop.ts` 新增 `detectDocumentQuad`（Otsu 阈值、内部连通域、凸四边形校验）；图片载入后自动检测并显示提示，失败回退默认四角；四角工具增加“重新检测边缘”，扫描与云端 AI 题目图片共用。
- **测试**：单元 178 项（合成亮纸/暗背景检测与均匀图回退）；Playwright 53 项（扫描面板断言自动检测/回退提示）。

### v1.40 第四十一轮（数据表格动态扩行扩列）

- **实现**：数据表格支持 45×5 以上，最大 200 行 × 26 列（A–Z）；新增“添加 10 行”“添加 1 列”，行列表头、公式解析/求值、引用偏移、选区/CSV、撤销/重做按实际尺寸工作；越界引用仍为 #REF!；清空/示例仍重置为 45×5。
- **测试**：单元 177 项（动态扩行扩列后的公式求值、列标签）；Playwright 53 项（添加行/列、在 F1 计算、A55、刷新保留、330 个单元格）。

### v1.39 第四十轮（数据表格 CSV 文件导入/导出）

- **实现**：批量粘贴弹窗增加文件选择，接受 UTF-8 CSV/TSV/TXT 并限制 1 MB，读入现有文本框预览；`serializeTableRange` 增加分隔符参数并正确处理 CSV 引号；工具栏新增“导出 CSV”（已用区域、UTF-8 BOM、下载 `lecalc-table.csv`）。
- **测试**：单元 176 项（CSV 引号/往返）；Playwright 52 项（CSV 文件导入与下载内容/BOM）。全量验证、截图与构建见下方。

### v1.38 第三十九轮（数据表格撤销/重做）

- **实现**：新增纯快照模块 `dataTableHistory.ts`（50 步上限、redo 在新编辑后清空）；数据表格工具栏增加撤销/重做，连续编辑同一单元格合并一步；快捷键 Ctrl/Cmd+Z、Ctrl/Cmd+Y、Ctrl/Cmd+Shift+Z（输入框内不拦截）；会话内有效、不持久化。
- **测试**：单元 175 项（历史上限/redo 清空）；Playwright 51 项（编辑、批量粘贴、清空后的撤销/重做）。全量验证、截图与构建见下方。

### v1.37 第三十八轮（数据表格范围选区）

- **实现**：`DataTableState` 增加持久化 `selection`；数据表格支持 Shift+单击或“范围选择”开关扩展范围，范围高亮；复制选区为 TSV、清空选区；保留既有单格和批量粘贴。
- **测试**：单元 174 项（选区归一化/范围清空）；Playwright 50 项（选区复制与清空）。

### v1.36 第三十七轮（云端 AI 厂商能力提示）

- **实现**：AI 厂商预设新增图片输入说明；新增按模型名的图片能力判断（likely/unclear/unlikely，提示但不阻止）；设置区和带图片的发送确认框显示提示；HTTP 400/404/422 的图片/视觉不支持错误给出更换视觉模型或仅发文字的说明。
- **测试**：单元 173 项（新增能力判断与错误映射）；Playwright 仍为 49 项（扩展云端 AI 设置提示断言）。全量验证、截图与构建见下方。

### v1.35 第三十六轮（主计算器复数回归与 i^i 修复）

- **修复**：`specialNodeFailure` 的幂节点检查改用完整复数零判定，不再把纯虚数的实部 0 当成 0；`i^i` 现由主计算器求值（约 0.207879576351），`0^0` 仍报域错误。
- **测试**：单元 172 项（主计算器新增复函数/复幂回归：i^i、i^2、2^i、i^{1/2}、(1+i)^{1+i}、ln(-1)、sin/cos/tan(i)、sqrt(-1)、0^0；三角函数使用 RAD）；Playwright 49 项（新增计算页通过 LaTeX 面板输入 i^i 并核对结果）。
- 不新增复数工具函数模式。全量验证、截图与构建见下方。

### v1.34 第三十五轮（科学常数不确定度与来源）

- **数据/API**：`ScientificConstant` 增加 `exact`、`uncertainty`、`source`；36 项常数补齐 NIST CODATA 2022 的精确标记与绝对标准不确定度；天文单位和光年来源标为 IAU 2012。
- **界面**：卡片显示“精确值”或 `± 不确定度` 与来源；弹窗增加 NIST CODATA 2022 链接；插入时仍只插入 SI 数值。
- **测试**：单元 171 项（科学常数新增元数据校验）；Playwright 48 项（常数用例增加精确值/± 断言，English 增加 Exact value 断言）。全量验证、截图与构建见下方。

### v1.33 第三十四轮（工程记数显示格式）

- **用户要求**：按修订计划开始 v1.33–v1.41 全量小版本；v1.33 为数值结果增加可切换的显示格式。
- **实现**：设置新增“数值显示格式”（自动/科学/工程，默认自动）；`formatNumber`/`formatComplex` 支持可选 `NumberNotation`，自动模式保持原规则；科学模式始终为 `m×10^n`（1≤|m|<10），工程模式使用 3 的倍数指数（指数为 0 时保持普通写法）。`MathSuccess` 增加数值部分与数值字面量标记，仅用于显示层。`ResultDisplay`、函数表格、数据表格网格按设置重写屏幕显示；复制、分享、历史和导出仍使用原有文本；分数、根式、符号和不等式解集不改写。
- **界面/翻译**：设置中加入三段选择器和说明，新增“数值显示格式/自动/科学/工程”的英文翻译。
- **测试**：单元 170 项（`math.test.ts` 新增显示格式测试）；Playwright 48 项（新增数字显示格式用例：计算页工程显示、表格工程/科学显示、刷新后保留；English 设置检查新分组）。全量验证、截图、Android 构建与发布数据见下方。

### v1.32 第三十三轮（数据表格公式与 TSV/CSV 批量粘贴）

- **用户要求**：开始处理此前保留的剩余任务；已批准本批完成 v1.31（复数与常数库）和 v1.32（数据表格）。表格仍保持 45×5，不扩行扩列。
- **公式函数**：`src/core/math/dataTable.ts` 的聚合函数增加 `PRODUCT`（空范围按乘法单位元返回 1）与 `MEDIAN`（空范围报“范围中没有可计算的数值。”）；数值函数增加 `POWER`（2 个参数）、`SIGN`、`FLOOR`、`CEIL`、`LN`、`LOG`（以 10 为底）、`EXP`。沿用现有范围参数、参数个数、定义域（对数真数须大于 0）与非有限结果错误；`POWER` 与对数函数等标量函数不接受范围参数。
- **批量粘贴**：新增 `parseTableText`（自动识别 TSV/CSV、UTF-8 BOM 与 CRLF、引号字段、`""` 转义、引号内换行与制表符、引号格式错误）、`planTablePaste`（从选中格开始，按 45×5 截断，统计来源/落地区域、截断行/列/单元格、覆盖非空单元格数量；公式相对引用按粘贴起点偏移；不改存储结构，失败时不产生新表格）与 `usedTableBounds` / `serializeTableRange`（已用区域从最左上到最右下非空单元格，含中间空格；含制表符/换行/引号的字段加引号）。
- **表格界面**：编辑区新增“批量粘贴”（弹窗：文本域、粘贴起点、格式识别、粘贴区域、将粘贴行×列、覆盖/截断统计、错误提示；确认前不改表）和“复制已用区域”（写 TSV 到剪贴板，空表时禁用）；新增成功/失败状态提示；公式提示同步列出新增函数；中文与英文词典加入新标签、提示、错误和状态文案。
- **测试**：单元 169 项（24 个测试文件；数据表格新增 PRODUCT/MEDIAN/POWER/SIGN/FLOOR/CEIL/LN/LOG/EXP 结果、空范围、参数与定义域错误；TSV/CSV 引号解析、批量粘贴公式偏移/覆盖/截断、已用区域与带引号序列化）。Playwright 47 项（新增批量粘贴用例：清空后从 B2 粘贴 TSV、公式偏移、复制已用区域与剪贴板内容、CSV 识别与覆盖统计、非法引号不改表、E45 截断；English 用例增加新按钮/弹窗/提示与公式函数提示断言）；布局仍为 18×10×2=360 项；全量验证与发布见下方。

### v1.31 第三十二轮（复数工具升级、科学常数库 CODATA 2022）

- **用户要求**：开始处理此前保留的剩余任务；已批准分两批完成：v1.31 复数工具与科学常数库，v1.32 数据表格公式与批量粘贴/导出。
- **复数核心**：`src/core/math/complexNumbers.ts` 运算符增加 `^`（整数乘方）；新增 `complexConjugate`、`complexReciprocal`、`complexPower`（快速幂，指数须为整数且绝对值不超过 1000，处理 0^0、0 的负次幂与非有限结果）和按 DEG/RAD 输出的 `formatComplexPolar`；`complexArithmetic` 继续负责四则运算。
- **复数工具**：算术模式运算下拉增加“乘方（整数指数）”；选中后 B 字段切换为“指数 n（整数）”，并校验虚部为 0；直角/极坐标/算术三种模式统一显示直角形式、极坐标形式、共轭、倒数 1/z、模与辐角；倒数为零时该行显示“无定义（z = 0）”，不使整次计算失败；填入示例在乘方模式下为 A `1+i`、B `2`。
- **科学常数库**：按 NIST CODATA 2022 官方完整表（<https://physics.nist.gov/cuu/Constants/Table/allascii.txt>）核对并更新现有 24 项；原子质量常数、真空介电常数、真空磁导率、电子/质子/中子质量、玻尔半径、玻尔磁子、里德伯常量采用 2022 调整值。新增 12 项：精细结构常数、哈特里能量、康普顿波长、经典电子半径、核磁子、电导量子、冯·克利青常数、磁通量子、约瑟夫森常数、电子荷质比、汤姆孙截面、理想气体摩尔体积；总数 36（基本 11、电磁与原子 21、天文与地球 4）。面板提示与数据注释改为 CODATA 2022；天文单位与光年保留 IAU 精确定义。
- **文案/翻译**：更新复数工具提示，新增乘方标签/指数占位、共轭、倒数、无定义、乘方错误、CODATA 2022 提示、12 个新常数名称与“无量纲”的英文翻译；移除旧复数提示与 CODATA 2018 提示键。
- **测试**：单元 165 项（24 个测试文件；新增复数共轭/倒数/整数乘方/极坐标格式 2 项、复数工具乘方与零倒数调度 1 项、CODATA 2022 值与 36 项搜索 1 项）；Playwright 46 项（扩展复数用例：乘方、非法指数、共轭/倒数/极坐标行；常数库用例：36 项、CODATA 2022、精细结构常数搜索与插入；English 用例补新标签与常数弹窗）；布局仍为 18×10×2=360 项；全量验证与发布见下方。

### v1.30 第三十一轮（笔记键盘跟随活动块、云端 AI 扫描式图片裁剪）

- **用户反馈**：笔记变长后键盘仍固定在页首，编辑靠后的块时看不到内容；云端 AI 的题目图片只做直接上传，整屏图容易识别困难，要求采用计算界面扫描面板的版式，带四角透视等。
- **笔记键盘**：键盘面板从工具栏下方移到当前活动数学块/图形表达式之后；新增 `activeBlockId` 与 `MathField.onActivate`，指针或焦点激活都会更新，切换块时键盘自动移动；打开时 `scrollIntoView` 回活动块，确保编辑内容在视野内；无活动块时提示先插入数学块，删除活动块时自动收起键盘。
- **云端 AI 题目图片**：`ScanPanel` 新增 `mode="question"`，复用扫描面板的拍照/相册/文件/桌面截屏/粘贴、图像舞台与四角透视；题目模式不加载 Pix2Text、不做 OCR，提供整图/拖动选区裁剪/四角透视裁剪预览，点“使用这张图片”后回到云端 AI 预览并压缩；`CloudAiPage` 的图片栏只保留“添加题目图片/更换题目图片”入口，打开该面板。公式扫描模式保持原样。
- **文案/翻译**：新增或更新题目裁剪、预览、四角透视、数学键盘跟随等英文翻译；移除被替换的旧“大段中文……”提示和旧校验文案。
- **测试**：单元 161 项；Playwright 46 项（笔记键盘测试扩展为添加多个数学块、验证键盘位于活动块之后并在切换后移动；云端 AI 图片测试改为扫描式面板截屏→选区裁剪→四角透视→使用图片→发送）；布局 18×10×2=360 项；全量验证与发布见下方。

### v1.29 第三十轮（残留清理、云端 AI 输入 A 与笔记数学键盘）

- **用户要求**：按此前排查的清单清理残留文案（包括云端 AI 使用约定中的“智解”）；云端 AI 选 A——文字优先，并补充截屏/粘贴图片等输入；另外修复笔记工作区无法调出键盘输入。
- **残留清理**：云端 AI 两处“智解”改为“求解”并更新英文 `Smart Solve`；手机历史入口副标题与历史抽屉空状态改为只描述计算/程序员/求解/云端 AI；隐私说明同步名称、历史来源与新增图片输入并更新日期；工具页页眉、科学页独立页头与 README 截图替代文字统一为“科学与数学/科学计算”；设置中的“AI 解题”统一为“云端 AI”；应用关于、`index.html` 与 PWA 描述补充当前工作区；移除 README 中“原智解”旧称；清理 34 条旧翻译键并新增/更新 18 条英文翻译（包括 RndFix/随机整数/多语句寄存器/运算验证/进制转换/已删除绘图历史与旧版 About 等）。历史日志中的旧名保留。
- **云端 AI（A 方案）**：输入区改为文字题干优先（大标签、160 字高多行输入、大段中文提示、实时字数）；图片区拆出“从相册 / 文件选择”“拍照”“截屏取题”（桌面能力检测）和“粘贴图片”，并提供页面级 Ctrl+V 图片粘贴；所有图片仍在本机压缩到最长边 1600 像素、经发送确认后直接交给视觉模型，不经过本地公式 OCR；手机说明指向系统截图→相册路径；未改 API 协议。
- **笔记数学键盘**：`MathInputTools` 增加可控的键盘回调；笔记工具栏“键盘”现在可打开/收起应用内 `MathKeypad`（含科学分类、关系与 2nd），默认聚焦当前数学编辑器并自动滚动到键盘；笔记数学块与图形表达式改用 `MathField` 默认注册，便于键盘正确路由；支持“收起键盘”按钮、390 px 宽度无横向溢出。
- **测试**：单元 161 项（无新增单测）；Playwright 46 项（新增笔记键盘 1 项、云端 AI 文本优先+截屏+粘贴图片+直接发送 1 项，并扩展历史提示/旧名断言）；布局 18×10×2=360 项；全量验证与发布见下方。

### v1.28 第二十九轮（历史来源收敛、README 顺序与双语版）

- **用户要求**：工作区变更后更新哪些来源应记入历史；检查 README 截图与功能说明是否按新顺序更新（云端 AI 位置曾不对），并增加可随时切换语言的英文 README。
- **历史来源**：`HISTORY_WORKSPACES` 收敛为 `calc`、`programmer`、`solve`、`ai`（与侧栏相对顺序一致）；历史筛选项由该常量生成（全部、计算、程序员、求解、云端 AI）；移除从未写入记录的绘图类型、筛选与回填分支。绘图/统计/矩阵与向量/数据表格/工具/笔记在各自工作区即时求值并保存输入或结果，不写入全局历史；换算页原有说明保持一致。
- **README**：功能表按工作区顺序重排为计算→程序员→求解→绘图→统计→矩阵与向量→数据表格→工具→笔记→云端 AI；截图画廊按同一顺序（云端 AI 位于笔记之后、手机端之前）；新增“工作区与导航”章节说明工具合并、侧栏滚动/固定页脚与历史策略；修正单元/端到端/预缓存等旧计数。
- **英文 README**：新增 `README.en.md`，完整对应功能表、截图顺序、工作区/历史策略、快速开始、验证、离线、架构与 Android 构建；两个 README 页首页尾互链（简体中文 / English）。
- **其他修正**：README 功能表中工具/历史/形态说明更新，移除对 19 项换算与进制转换的旧描述；版本号升至 v1.28。
- **测试**：单元 161 项（新增历史来源顺序/标签 1 项）；Playwright 44 项（历史筛选断言更新为当前顺序）；布局 18×10×2=360 项；全量验证与发布见下方。

### v1.27 第二十八轮（工具合并、功能精简与导航整理）

- **用户反馈**：工作区增多后左侧版本号被挤出；建议合并“换算”与“科学工具”为“工具”；多数卡西欧新增功能鸡肋，要求指出并精简；工作区顺序按逻辑整理。
- **侧栏**：`.rail-nav` 内部滚动（可见滚动条、`min-height: 0`、稳定滚动条槽），`.side-rail` 裁剪溢出，`.rail-footer` 固定底部；下载、历史、设置与版本号始终可见。新增 Playwright 用例覆盖 1280×720 与 900×650 的滚动、末项可达与页脚/版本可见。
- **工具合并**：新增 `src/pages/ToolsPage.tsx`（`/tools`，页签“换算/科学与数学”），`ConvertPage` 与 `ScienceToolsPage` 支持 `embedded` 并保持各自状态；旧 `/convert` 重定向到 `/tools`；移除换算中重复的进制转换（核心 `convertBaseValue`、UI 与测试一并移除）；换算 18 项 + 科学与数学 7 项。
- **功能裁剪**：移除 RndFix、随机整数、多语句/A–F 变量寄存器、运算验证（工具、状态/类型、核心函数、UI、单测、端到端断言一并清理；回退 dataTable 的变量表达式扩展）；保留度分秒、极坐标、循环小数、质因数分解、工程记数、余数与复数。
- **导航顺序**：计算 → 程序员 → 求解 → 绘图 → 统计 → 矩阵与向量 → 数据表格 → 工具 → 笔记 → 云端 AI。
- **测试**：单元 160 项（24 文件）；Playwright 44 项（含新增侧栏用例）；布局 18×10×2=360 项；全量验证与发布见下方。

### v1.26 第二十七轮（P4b-2：运算验证、多语句/寄存器与复数）

- **用户要求**：完成 P4 剩余项：运算验证、多语句/A–F 变量寄存器、独立复数入口。
- **核心**：`src/core/math/dataTable.ts` 表达式求值扩展 A–F 变量（`evaluateNumericExpression`；变量模式下 E 为寄存器 E，PI 仍为常数）；`src/core/math/scienceTools.ts` 新增 `verifyRelation`（=、≠、<、≤、>、≥，相对容差；支持 A–F 寄存器）、`executeStatements`（换行/分号分隔，`A=表达式` 与 `表达式→A`，其余语句求值，故障返回语句号且不提交寄存器）、复数模式调度；新增 `src/core/math/complexNumbers.ts`（解析 `3+4i`/`-i`/`3+i`、格式化、四则运算、极坐标→直角、模与辐角）。
- **科学工具工作区扩展**：工具列表增至 11 个；新增“运算验证”（关系式输入与左式/右式/成立结果）、“多语句/寄存器”（多行输入、执行语句、清零寄存器、当前寄存器、结果与 A–F 行、故障语句号）、“复数”（直角形式/极坐标形式/四则运算；直角与极坐标互转、四则结果、模与辐角按 DEG/RAD）。
- **测试**：单元 170 项（24 文件，新增 12 项：dataTable 变量表达式 2 项、scienceTools 验证/语句/复数调度 6 项、complexNumbers 4 项）；Playwright 43 项（新增验证/语句/复数 1 项并扩展 English）；布局仍为 18×11×2=396 项；全量验证与发布见下方。
- **后续**：P4 完成，卡西欧功能差距 P1–P4 计划项全部补齐；保持按需继续扩展。

### v1.25 第二十六轮（P4b-1：科学工具）

- **用户要求**：继续 P4，先补齐零散高频科学计算便利功能。
- **工作区**：新增 `/tools` 导航、`src/pages/ScienceToolsPage.tsx`、`src/styles/science.css`；工具选择（度分秒、极坐标、循环小数、质因数分解、工程记数、RndFix、余数、随机整数）与所有输入、模式保存在本机（`scienceTools` 状态）并通过默认值合并兼容旧状态。
- **核心**：`src/core/math/scienceTools.ts`：度分秒 ↔ 十进制度（解析 12°34′56″、12 34 56、12.5 等，处理秒进位）、极坐标 ↔ 直角坐标（DEG/RAD）、循环小数 ↔ 分数（括号循环节、约分、长除法标出循环节）、质因数分解（1–10¹² 试除）、工程记数（指数取 3 的倍数并处理系数进位）、RndFix（小数位/有效数字）、整数商与余数（商向零截断）、随机整数（含端点，可注入随机源）；统一调度并输出结果行。
- **界面**：工具标签、模式分段、动态输入/示例、结果行/错误、随机整数生成按钮与禁用态；窄屏单列、标签与模式换行。
- **测试**：单元 158 项（23 文件，新增 12 项）；Playwright 42 项（新增科学工具 1 项并扩展 English）；布局 18×11×2=396 项；全量验证与发布见下方。
- **后续**：P4b 剩余项为运算验证、多语句/A–F 变量寄存器、独立复数入口。

### v1.24 第二十五轮（P4a：数据表格）

- **用户要求**：按既定顺序继续，先完成 P4 中工程量最大的数据表格，再做零散便利功能。
- **工作区**：新增 `/table` 导航、`src/pages/DataTablePage.tsx`、`src/styles/table.css`；45×5 网格、选中格编辑栏、复制/粘贴/清空/示例；数据、选中格与内部剪贴板保存本机（`DataTableState`，合并时规范化 45×5 并夹取选中索引）。
- **核心**：`src/core/math/dataTable.ts`：词法/递归下降解析（`+ − * / ^`、括号、一元符号、数字、单元格引用、`PI`/`E`、函数与范围）、聚合函数 SUM/AVERAGE/MIN/MAX/COUNT、标量函数 ABS/SQRT/ROUND/MOD、依赖递归求值+记忆化、直接/间接/自循环检测与错误传播、空白与绝对引用处理、相对引用复制偏移与 `#REF!`、45×5 规范化与更新辅助。
- **网格**：每格按钮显示计算结果与错误标记；选中后在编辑栏显示原始公式；错误详情、已填/错误计数；公式示例提示。
- **测试**：单元 146 项（22 文件，新增 10 项：结构/规范化、公式优先级、函数与范围、链式/前向/绝对引用、循环引用、错误、空范围、复制偏移与粘贴求值）；Playwright 41 项（新增数据表格 1 项并扩展 English）；布局 18×10×2=360 项；全量验证与发布见下方。
- **后续**：数据表格已完成；继续 P4b（度分秒、极坐标/直角坐标、循环小数、质因数分解、工程记数、RndFix、余数、随机整数、运算验证、多语句/变量寄存器、独立复数入口等零散便利功能）。

### v1.23 第二十四轮（P3：矩阵与向量）

- **用户要求**：按既定顺序继续，完成 P3——矩阵/向量工作区。
- **工作区**：新增 `/matrix` 导航与 `src/pages/MatrixPage.tsx`、`src/styles/matrix.css`；“矩阵/向量”页签、运算类型、维数、矩阵/向量文本与标量保存在本机存储（`MatrixState`，旧状态合并默认值）；英文词典补齐界面与核心错误。
- **矩阵核心**：`src/core/math/matrix.ts`：解析（换行或分号分行、空格/逗号分列、行号错误、最多 4×4），加减/乘法/标量/转置、1–4 阶行列式（部分选主元高斯消元）、求逆（Gauss–Jordan，奇异/非方阵报错）与单位矩阵，LaTeX `pmatrix` 输出。
- **向量核心**：`src/core/math/vector.ts`：2D/3D 解析与维数校验，加减/数乘、数量积、叉积（仅 3D）、模长、单位向量（零向量报错）、夹角（弧度；界面按角度设置显示 RAD/DEG）。
- **界面**：双栏卡片、矩阵/向量输入预览、KaTeX 矩阵结果、错误提示、填入示例/清空；窄屏单列、页签换行。
- **测试**：单元 136 项（21 文件，新增 15 项）、Playwright 40 项（新增矩阵与向量 2 项，并扩展 English 用例）、布局 18×9×2=324 项；全量验证与发布结果见下方验证章节。
- **后续**：P3 已完成；按顺序进入 P4（数据表格及零散高频功能）。

### v1.22 第二十三轮（P2：统计与回归、概率分布）

- **用户要求**：按既定顺序继续，完成 P2——独立统计页、7 类回归与概率分布。
- **统计工作区**：新增 `/stats` 导航项与页面（`src/pages/StatsPage.tsx`、`src/styles/stats.css`）；“数据与回归 / 概率分布”页签、数据类型、频数开关、数据文本、回归类型与分布参数保存在本机存储（`StatsState`，合并旧状态时补默认值）；英文词典补齐统计页与核心校验文案。
- **数据与回归**：纯核心 `src/core/math/statistics.ts`：解析单变量列表、双变量、可选频数行（上限 160 / 80 / 53）；描述统计（总数=权重和、总和、平方和、均值、总体/样本方差与标准差、min/Q1/中位数/Q3/max，双变量另给样本协方差与相关系数）；7 类回归（线性、二次、对数、指数 `a·e^(bx)`、指数 `a·b^x`、乘方、逆），加权拟合，R² 在原始 y 上计算并返回 LaTeX 方程；解析/回归错误含行号。
- **概率分布**：纯核心 `src/core/math/distributions.ts`：二项 PMF/CDF、正态 PDF/区间 CDF/分位数、泊松 PMF/CDF；Lanczos lgamma、级数/连分式 erf、Acklam 反正态分位数 + Halley 细化、正则化不完全 Beta/Gamma（累计泊松用上不完全 Gamma 直接计算）；离散 x 最多 45 个，参数与定义域有中文错误说明。
- **界面**：双栏卡片：左侧数据/参数，右侧表格、公式与结果；错误提示、填入示例与清空按钮；窄屏单列并允许分段按钮换行。
- **测试**：单元 121 项（19 文件，新增 11 项）、Playwright 38 项（新增统计与分布 2 项，并扩展 English 用例）、布局矩阵 18×8×2=288 项；全量验证与发布结果见下方验证章节。
- **后续**：P2 已完成；按顺序进入 P3（矩阵/向量），再 P4（数据表格及杂项）。

### v1.21 第二十二轮（P1：函数表格、比例式与科学常数库）

- **用户要求**：按已列顺序继续补功能差；本轮先完成 P1（函数表格、比例式、科学常数库）。
- **函数表格**：新增纯核心 `src/core/math/functionTable.ts`（生成 x 序列、调用已定义单参数函数、单函数最多 45 行/双函数最多 30 行、失败单元格保留“—”与错误说明）；Math Worker/客户端新增 `table` 动作；绘图页新增“坐标图 / 函数表格”分段切换，表格视图可选最多两个单参数函数、填起始 x/结束 x/步长，支持空状态直接打开函数面板定义 f/g。
- **比例式**：新增 `src/core/math/ratio.ts`，支持 A:B=X:D 与 A:B=C:X 求 X（仅零除数非法）；求解页侧栏新增“比例式”卡片，输入三个已知项即时计算，含错误提示。
- **科学常数库**：新增 24 个 CODATA 2018 参考常数（基本/电磁与原子/天文与地球），纯模块提供分类、搜索和 LaTeX 数值转换；输入工具栏新增“常数”入口，弹窗可搜索、筛选分类、点击后把 SI 数值插入当前公式（不携带单位）；英文词典补齐所有名称与提示。
- **验证**：单元测试 110 项（17 文件）、端到端 36 项（新增函数表格、空表定义函数、比例式、常数库 4 项）；全量验证与发布结果见下方验证章节。
- **后续**：P1 已完成；按顺序进入 P2（统计与 7 类回归、概率分布），再 P3（矩阵/向量）与 P4（数据表格及零散项）。

### v1.20 第二十一轮（多行方程组、键区重排与 fx-999CN CW II 差距评估）

- **用户反馈**：方程组不止两行时如何继续添加；常数行语义不准确并要求重排数字键；e 与变量 e、i/∞/° 如何归类；要求对照京东上的卡西欧计算器看缺口。
- **多行方程组**：求解输入区新增“添加方程行”按钮，光标位于 cases 的某行内时执行 MathLive `addRowAfter`，在当前行后插入空行并聚焦；保留 Ctrl/Cmd+Enter。`MathEditorHandle.press` 返回命令是否生效；普通 Enter 继续提交。`normalizeEquationSystemLatex` 清空编辑器占位符行，避免新加的空行令求解失败；不静默删除有实际内容的行。
- **键区重排**：移除“常数”常驻行；数字键上方新增六列工具行 AC、退格、%、分式、π、e，其中 AC/退格相邻、%/分式相邻；下方为五列 7 8 9 ÷ ( / 4 5 6 × ) / 1 2 3 − ± / 0 . , + =。移除旧 `constantKeys`，新增 `numericConstantKeys`（π/e）；页面宽度 ≤430px 时分类标签改为每行四列的网格，避免出现孤立的单个标签，320px 仍无横向溢出。
- **e / i / ∞ / °**：e 固定为自然常数（欧拉数），不再同时作为变量；变量页仍为 24 个字母并排除 e、i，函数名/参数继续禁止 e、i，π/e 键增加明确 title。新增“符号”分类集中放 i（虚数单位）、∞（无穷）、°（度），不再放在“常数”标题下，也不混入希腊字母层。
- **差距评估**：商品页确认是卡西欧 **fx-999CN CW II**。其 12 个应用中，LeCalc 已覆盖/强化计算、方程（自由形式）、不等式、进制和单位换算，并把函数面板键盘、方程组加行加入本轮；缺独立统计/回归、分布、数据表格、函数表格、矩阵、向量、比例，以及若干杂项函数/格式。详细对照和优先级见下方“功能差距”章节；本轮不实现这些大型新功能。
- **版本/测试**：`versionCode 21`、`versionName 1.20`、`package.json` 1.20.0；单元测试 100 项（14 个文件），端到端 32 项；全量验证、Android 构建与 CI/Release 结果见下方验证章节。

### v1.19 第二十轮（函数面板输入、常驻常数与方程组模板）

- **用户反馈**：方程组大括号如何用键盘输入；自定义函数面板没有输入工具；如何键盘输入 g(x)、f(x²)、[f(x)]² 等组合；π、e 等常用常数要像卡西欧科学计算器一样方便。
- **函数面板键盘**：在 `FunctionPanel` 内嵌现有 `MathKeypad`（三角/对数/幂根/微积分/函数/变量分类、2nd、数字键与常数行）；草稿输入框改为 `autoRegister` 且 `allowSoftKeyboard={false}`，用 `onPointerDownCapture`/`onFocusCapture` 将本地键盘路由到草稿。`MathField` 新增 `onEditorReady` 暴露编辑器句柄。
- **插入调用不串框**：`MathInputTools` 打开函数面板前记录当前页面编辑器并作为 `insertTarget` 传入；函数面板的“插入调用”始终写入该页面输入框，关闭时恢复其标题活动状态。`Modal` 仅当焦点仍在弹窗内/页面无焦点时恢复触发按钮，以免抢走刚聚焦的输入框；同时改用 onClose ref，避免父级重渲染时 effect 反复重跑。
- **常驻常数行**：`keypadLayout` 新增 `constantKeys`（π、e、i、∞、°），`MathKeypad` 在科学分类下始终显示一行常数；变量普通层移出 e、i（24 个字母），2nd 只保留 11 个希腊字母；删除跨层重复键并更新英文与 aria。
- **方程组模板**：求解输入框下新增“插入方程组模板”按钮，插入 `\begin{cases}\placeholder{}\\ \placeholder{}\end{cases}`（两行占位，Tab 切换），并提示也可用逗号分隔；增加英文翻译与响应式样式。
- **键盘输入结论**：物理键盘在 MathLive 输入框内可直接键入 `g(x)`、`f(x^2)`、`[f(x)]^2`（会自动规范为 `\left\lbrack … \right\rbrack`），实测代入 f(x)=x+1、g(x)=2x 时 g(3)=6、f(3²)=10、[f(3)]²=16、f(g(2))=5；屏幕键盘用“函数→f(x)”“变量”“幂根→x²”补全，`(f(x))^2` 与 `[f(x)]²` 等价。
- **版本/测试**：`versionCode 20`、`versionName 1.19`、`package.json` 1.19.0；新增 3 项 Playwright（函数面板键盘、常驻常数、方程组模板），合计 32 项端到端。

### v1.18 第十九轮（桌面截屏/粘贴、方程组 OCR 修复与多函数补强）

- **用户反馈**：希望增加截图输入（网页截屏/剪贴板或 Android 跨应用截屏选择区域）；三元方程组扫描 OCR 出现乱码并报“无法识别这个数学表达式”；询问多个函数、f(x²)、[f(x)]² 等组合输入。
- **范围决定**：按估算建议只做 Phase 1；Android 原生一键跨应用截屏（MediaProjection + 前台服务 + 悬浮按钮）留待单独确认，本轮不新增 Android 权限。分享仍只保留系统分享。
- **桌面截屏/粘贴**：新增 `src/lib/screenCapture.ts`，封装 `getDisplayMedia` 单帧捕获、释放 MediaStream/视频对象、剪贴板图片读取与能力检测；扫描面板新增“截屏取题”“粘贴图片”按钮和 `paste` 监听；截图/粘贴后复用现有裁剪、自动拆分、四角透视与 OCR 流程。不支持 `getDisplayMedia` 的平台隐藏截屏按钮并提示使用系统截图→相册（Android WebView 不依赖网页截屏）；图片全程本机处理。
- **方程组归一化**：新增 `src/core/math/equationSystems.ts`，把整段 aligned/array/cases 中所有行均为关系式的系统转换为 cases，清理 `&`、空组、`\displaystyle` 和关系符两侧空格；矩阵不转换。`parseInput` 在解析前调用，用户直接输入 aligned/array 方程组也可求解；OCR 归一化额外启用“丢弃无关系行”过滤，仅当至少两行关系式时删除标题/乱码行，避免误删矩阵。
- **方程组 UI**：求解约定修正“逗号或逗号”为“花括号/cases/逗号分隔”；新增与用户截图相同的“三元方程组”示例（x+y+z=3、x²+y²+z²=5、x³+y³+z³=9）；增加英文翻译。
- **验证结论**：当前 solver 本来就支持该三元方程组（cases、aligned、逗号分隔均返回 6 个排列）；本次修复集中在 OCR 多行环境和标题/乱码行。真实 OCR 测试中，深色小图仍可能完全无法识别（模型限制），因此保留“可疑结果”警告/重试与手工编辑；浅色清晰图的 OCR 归一化由单元测试覆盖。
- **多函数**：确认并实测当前已支持多个函数分别保存及 f(x²)、[f(x)]²、g(f(x))、f(3)+g(4) 等组合；新增单元测试（含多函数定义、函数体嵌套、括号幂、嵌套调用）与 UI 回归；函数面板增加一行组合示例帮助，不改变函数表/持久化格式。
- **版本/测试**：`versionCode 19`、`versionName 1.18`、`package.json` 1.18.0；单元测试 99 项（14 文件）、端到端 29 项 × 2 轮、布局 252 项、离线测试全部通过（verify:all base 端口 38265）；README 与发布文档已更新。Android 本地包 147,617,763 字节（v1.17 基础 +2,576 字节 / 约 2.5 KiB），模型和字体未变。
- **CI/Release**：`v1.18` 标签（commit `eee3cae`，由本地 `09b3ad0` 经 GitHub API 同步）run 52940550498 全步骤成功，发布 [Release v1.18](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.18)；附件 `LeCalc-1.18.apk` 147,617,755 字节，SHA-256 `B67CC199D0BA1DF4009957AC9E65E472AEE6C66DC9423741146F5D365AAA58DF`（本地 clean 147,617,763 字节，仅差 8 字节）；Pages run 52940532843 成功，线上主 JS `assets/index-CPOowNcK.js` 含 `LeCalc v1.18`、截屏/粘贴与三元方程组示例。

### v1.17 第十八轮（顶层分层、核心抽取与安全 APK 精简）

- **用户决定**：分享只保留系统分享，不再新增微信/朋友圈/QQ 直达接口；上一条分享建议已结案。微信小程序版本评估已记入“现在仍未完成 / 需要继续处理”的 P3 和“待决策”小节，本轮不写小程序代码。
- **设计原则**：按“稳定领域核心 / 平台适配 / UI”分层，按变化原因而不是按页面划分；纯数学与业务计算保持无状态函数/不可变类型；平台能力留给适配器，不为了 OOP 制造空类。目标是不改 UI 样式、不改持久化、不降低性能地提高复用度，同时独立进行有实测依据的 APK 减包。
- **核心抽取**：新增 `src/core`。纯模块迁移到 `src/core/math`（evaluate/errors/format/graph/iteratedIntegrals/mathjson/percent/solutionGuide/trace/types/userFunctions 及其测试）、`src/core/domain`（programmer/convertTools/formats 及测试）、`src/core/input`（latexText/scanCrop/handwritingGeometry 及测试）、`src/core/notes`（variables）；Web Worker 客户端/worker 留在 `src/math`，平台/UI 文件留在原处。
- **模型与 AI**：领域类型从 store 移到 `src/core/model/app.ts`；store 重新导出类型以保持现有页面导入，formats 不再反向依赖 store。AI 拆为 `src/core/ai/{types,config,protocol}.ts`（预设、默认配置、请求体、响应/JSON/SSE 解析、测试请求）与 `src/lib/aiSolver.ts` 的 fetch/SSE 传输门面；页面与测试 API 保持兼容。
- **去重与简化**：数学键盘布局/分类数据抽到 `src/core/input/keypadLayout.ts`（React 组件仍负责渲染和事件）；历史来源标签收拢为 `HISTORY_SOURCE_LABEL` 单一来源；`src/store/appStore.ts` 不再定义领域模型类型；新增 `scripts/check-architecture.mjs` 检查 core 不导入 React/Capacitor/Zustand/DOM/浏览器存储，并接入 `verify:all` 和 PR CI。
- **APK 安全减包（已做）**：
  - ORT 统一到 1.31.1（`pnpm-workspace.yaml` override），消除 `@huggingface/transformers` 传递的 ORT 1.22 重复运行时；扫描 `MfrRecognizer.load` 与手写引擎都显式指向 `public/ort`，Vite 插件删除默认输出的重复 hashed wasm；删除未使用的非 JSEP `ort-wasm-simd-threaded.{mjs,wasm}`。
  - 移除未使用的 `@capacitor/status-bar` 依赖；`@capacitor/camera` 虽未在源码导入，但为避免没有真机验证就影响 WebView `<input capture>` 拍照，**本轮保留**，待真机确认后再决定。
  - 没有删除模型、没有改字体、没有改 CSS/JSX 结构、没有改持久化 schema；PWA 预缓存从 188 项降为 184 项。
- **验证**：`pnpm architecture:check` 通过；`pnpm verify:all --rounds=2` 全部通过（见下方 v1.17 验证记录）；扫描和手写真实离线测试仍通过。Android release APK/AAB 本地 clean 构建已完成（见下）；CI/Release 也已通过（见下）。
- **Android 本地构建**：clean 重建 `LeCalc-1.17.apk` 147,615,187 字节（约 140.8 MiB，SHA-256 `D707E44DA244D4805868439F086E13F7D67D72E8A448BDB1BC130EE41227AA7F`）；`app-release.aab` 148,130,868 字节（约 141.3 MiB，SHA-256 `D9F36085225D7F9979A51C593753E53AB3B2B14B06057A7884BC0E766F521813`）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 通过；`aapt2` 确认 package `app.lecalc.calculator`、application-label `LeCalc`、versionCode 18 / versionName 1.17；权限仍为 INTERNET / CAMERA / VIBRATE（相机插件未移除）。相对 v1.16 的 163,569,824 字节，APK 减少 15,954,637 字节（约 15.2 MiB / 9.8%）；审计脚本确认 `ORT_WASM_COUNT 1`。
- **CI/Release**：`v1.17` 标签（commit `9207d74`）run 52925481012 全步骤成功，发布 [Release v1.17](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.17)；GitHub 附件 `LeCalc-1.17.apk` 147,615,179 字节，SHA-256 `702D0195D9C0A572A64C269016777C68FA5B4C165AE8CE4754D65CE167059EC3`（本地 clean 147,615,187 字节，仅差 8 字节；比 v1.16 减少 15,954,637 字节 / 9.8%）；Pages run 52925471082 成功，线上主 JS `assets/index-CdKuBvE8.js` 含 `LeCalc v1.17`、`deepseek-flash` 和纯核心/ORT 去重构建。

### v1.16 第十七轮（AI 默认预设、OCR 识别可靠性与分享接口评估）

- **用户反馈**：上一条回复的文档链接打不开（路径中的斜杠/盘符格式问题）；AI 配置除 Key 外应预设为截图所示；扫描公式仍可能识别出错（截图中把三重积分识别成 θ/10 的乱码）；希望分享增加微信、朋友圈、QQ、链接等，先说推荐并等待确认。
- **文档链接**：上一条回复使用了 `/E:/...` 形式，Windows 绝对路径应以盘符开头或使用 `file:///E:/...`。本轮最终回复改用标准 `file:///` URI（空格百分号编码）并提供文件卡片；仓库内 README 的相对链接未改动。
- **AI 预设**：DeepSeek 预设的接口地址改为 `https://api.deepseek.com`，新增 `defaultModel: deepseek-flash`，并让 `DEFAULT_AI_SETTINGS` 直接使用同一预设；常用模型仍为 `deepseek-chat`、`deepseek-reasoner`。切换预设时 DeepSeek 自动回填模型；`apiKey` 仍为空并只存本机。`PERSIST_VERSION` 升到 3：只有仍为旧版未改动默认（provider=deepseek、protocol=openai、baseUrl=`https://api.deepseek.com/v1`、model 为空）的状态会迁移为新的 baseUrl/model，保留已有 Key，不改动用户主动选择的模型。
- **OCR 可靠性**：用截图预览区域提取公式图片并在桌面 Chrome 跑真实 Pix2Text MFR；原始、紧裁、缩放到 2400px、低对比度+模糊、轻微旋转、方形留白等 10 种输入均正确识别出原三重积分（其中方形留白返回 `aligned/array` 包装，确认需要清理包装）。因此截图中的失败未能在本机复现，不能宣称是确定性 bug；它说明模型在部分设备/输入下会不稳定。
- **OCR 改进**：`normalizeRecognizedLatex` 清理单行 `aligned/array`（含 `boxed`、`hline`、空 `hspace` 行）包装，真实多行矩阵保留；新增 `recognizedLatexQuality`、`isUncertainRecognizedLatex`、`chooseBetterRecognizedLatex` 检测截断/悬空运算符/空组/环境残留等可疑结构。首次结果可疑时，用同一裁剪的灰度+百分位对比度增强图自动再识别一次并选择质量更高的候选；仍可疑则在结果下方显示核对警告（中英文），已识别结果也可按“重试”。OCR 仍是辅助输入，复杂/低质量图片不保证 100% 正确，界面保留手工修改 LaTeX。
- **OCR 本地验证**：真实推理中 raw 与 core-square 输出都被清理为干净的三重积分 LaTeX；ink-square（留白+紧裁）输出 `\frac{积分}{}` 空分母，属于可疑结果，验证了质量判断路径；对应 UI 警告/重试将在最终浏览器回归中检查。
- **分享接口评估（仅建议，未改代码）**：Android 原生系统分享已能列出微信、微博、钉钉、DeepSeek 等已安装应用（Capacitor Share + FileProvider），这是通用且无需审核的路径；微信/朋友圈/QQ 的直达按钮需接入对应开放平台 SDK、AppID 和签名/应用审核（朋友圈只能通过微信 SDK，Web 端还需公众号 JS-SDK 与后端签名）。建议保留系统分享为主，优先加“复制链接/复制文本”，如确有 AppID 再考虑微信/朋友圈/QQ 直达；不建议硬编码豆包、智谱清言、DeepSeek、问小爱、滴答清单等非通用分享目标。等待用户确认后再实施。
- **版本**：`versionCode 17`、`versionName 1.16`、`package.json` 1.16.0；页脚与关于文字更新为 LeCalc v1.16；英文 About 增加 v1.16 条目。
- **测试**：单元 93 项（13 文件，新增 AI 预设默认、旧 AI 默认迁移、OCR 包装清理/质量选择等）；Playwright 新增 DeepSeek 默认预设 UI 用例；端到端 27 项 × 2 轮、中文/English 各 126 项布局、离线全部通过；最终 `verify:all --rounds=2` 通过（base 端口 23836）；README 截图已按 v1.16 复拍；Android 已 clean 构建，CI/Release 见下。
- **Android 本地构建**：clean 重建 `LeCalc-1.16.apk` 163,569,824 字节（约 156.0 MiB，SHA-256 `00DE06F8DF911E5F2FC113A82F3E152E260A56F7D9308E9BC8B116327FF9821B`）；`app-release.aab` 164,093,435 字节（约 156.5 MiB，SHA-256 `FA57965EC0F14B36B200594DFA14E5890CD9AAB160720228197B6B5EE5A4C854`）；模型 12 项，签名/包名/版本/应用名/权限核验通过。
- **CI/Release**：`v1.16` 标签（commit `481e00a`）run 52910861320 全步骤成功，发布 [Release v1.16](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.16)；GitHub 附件 `LeCalc-1.16.apk` 163,569,816 字节，SHA-256 `4D9C3C652AD66F498CBE4CDE2ED866B7713F1BC39B4FE323F829FF57322D25BF`（本地 clean 163,569,824 字节，仅差 8 字节）；Pages run 52910849462 成功，线上主 JS `assets/index-BY66FPol.js` 含 `LeCalc v1.16`、`deepseek-flash` 与 OCR 核对警告。

### v1.15 第十六轮（三重积分、分享图片加速、多尺寸、英文、自动化验证与多机协作）

- **用户反馈**：README 截图顺序/颜色不统一；网页分享图片慢；`∫₀¹ dx ∫₀^((1-x)/2) dy ∫₀^(1-x-2y) z dz` 得 `1/4(1-x)(-x-2y+1)^2`；希望 DSH 自动多轮验证、离线实测、多尺寸/横屏/平板适配、英文版和多电脑 Git 协作。
- **三重积分根因与修复**：MathLive 把“积分号后立即写微分”的 `∫ dx ∫ dy ∫ z dz` 解析成三个 Integrate 的 Multiply（`z` 积分有被积函数，`x/y` 积分为空），Nerdamer 只把它当乘积化简。新增 `src/math/iteratedIntegrals.ts`：识别 Multiply 内 ≥2 个 Integrate、至多一个非空被积函数、按源码中微分出现顺序排序，并重建嵌套 Integrate MathJSON；纯乘积（所有积分都有被积函数）不处理。`parseInput` 在解析后接入规范化。UI 与数学库均验证原式得 `1/48` / 约 `0.0208333333`；标准嵌套记号仍正确；普通积分乘积仍为乘积。
- **分享图片性能**：瓶颈是 html-to-image 为整个分享卡片嵌入 Noto Sans SC、LXGW WenKai 等字体（约 8.5 秒）。修复：`.share-card` 内界面字体改用系统字体、仅保留公式所需 KaTeX 字体嵌入；去掉 `cacheBust:true`；默认倍率 1.5，保留 1.25 与 skipFonts 回退。实测冷启动约 8.6s → 1.2–2.0s（不同次运行），公式渲染清晰且无缺字。
- **README 截图规范**：截图脚本按侧栏标签顺序捕获：计算 → 程序员 → 求解 → 云端 AI → 绘图 → 笔记 → 换算；桌面与手机全部强制 `colorScheme: light`/浅色主题；新增 `cloud-ai.png`、`calc-mobile.png`（浅色 390×844），删除原来的手机深色截图；分享弹窗等待实际图片生成后截图；README 图库按同一顺序排列。
- **多尺寸适配**：桌面/平板侧栏断点从 1024 改为 `min-width:768px 和 min-height:600px`；手机一屏布局限定 `max-width:767px` 或横屏高度 ≤599px；768–1023px 侧栏宽 208px；横屏手机使用紧凑顶栏并允许页面滚动；≥640px 宽横屏手机的计算器改为左输入/结果、右键盘，程序员页改为左控制区、右键盘；所有按键保持至少约 32–40px 高。`scripts/check-layouts.mjs` 覆盖 18 种视口 × 7 个工作区，并在中文、English 两种语言下各跑 126 项（共 252 项），全部无横向溢出/无过小按键/导航模式正确。窄屏英文修正：≤420px 隐藏顶栏文字品牌（保留 Logo）、隐藏程序员输入模式标签；≤350px 所有语言隐藏顶栏文字品牌并压缩导航；新增顶栏导航与程序员首行 scrollWidth 检测，防止与菜单重叠或溢出卡片。
- **英文界面**：新增 `src/i18n/language.ts`（localStorage 语言偏好）、`src/i18n/dom.ts`（英文时安装 MutationObserver 文本/属性翻译层，按词典翻译可见文案、提示和 aria-label/title/placeholder；用户内容容器和 `textarea`/公式/代码跳过）。`src/i18n/en.json` 由多批翻译合并，共 1656 条。设置页新增“语言（Language）”中文/English 切换并刷新页面；英文模式下新建笔记默认标题/示例文本为英文；用户已有笔记、公式和 AI 内容不被自动翻译。英文模式测试：2+3×4=14、侧栏/设置切换、A11y 标签、扫描/手写/LaTeX/函数面板无中文残留（关于 LeCalc 的版本段落外的默认 UI 残留为 0）。
- **自动化验证（DSH 子进程）**：新增 `scripts/verify-all.mjs` 与 `package.json` 的 `verify:all`，自动寻找空闲端口、启动隔离 Vite preview，依次以子进程运行 typecheck、unit、build、N 轮完整 Playwright、`check-layouts`、`check-offline`（约 128MB 模型下载）。`playwright.config.ts` 支持 `BASE_URL` 用于隔离端口。`check-offline.mjs` 扩展为：真实注册 Service Worker、下载两包模型、断网重载、验证计算/OCR/手写推理/程序员/求解/绘图/笔记/换算/云端 AI 设置页；求解断言兼容 Unicode 负号。
- **多机协作**：新增 `docs/MULTI_DEVICE.md`（新电脑克隆、每日 pull/push、分支/PR、冲突、发布密钥不入库、生成目录不共享）和 README 链接；新增 `.github/workflows/ci.yml` 对 Pull Request/手动触发运行 typecheck/unit/build。`playwright.config.ts` 的 webServer 在外部 BASE_URL 下不再启动。
- **版本/截图**：`versionCode 16`、`versionName 1.15`、`package.json` 1.15.0；页面/设置页脚为 LeCalc v1.15；全部 README 截图按 v1.15、浅色、标签页顺序重拍。
- **测试**：单元 88 项（13 文件）；端到端 26 项 × 2 轮（新增三重积分 UI 与英文切换）；布局矩阵中文/English 各 126 项（共 252）全部通过；扩展离线测试全部 PASS。
- **Android 本地构建**：clean 重建 `LeCalc-1.15.apk` 163,568,288 字节（约 156.0 MiB，SHA-256 `41016F788E22A9895F690A24A9185B5BC895FEEBB42961A9235DC9C7D230E6D3`）；`app-release.aab` 164,091,894 字节（约 156.5 MiB，SHA-256 `69BFA8567EE1AA8B3EB4E712C19B02C102E11B89EEE0049AA45B3BF2492137D8`）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过（沿用原上传密钥）；`aapt2` 确认 package `app.lecalc.calculator`、application-label `LeCalc`、versionCode 16 / versionName 1.15，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- **CI/Release**：`v1.15` 标签（commit `3cbd7ff`）run 52896881967 全步骤成功，发布 [Release v1.15](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.15)；GitHub 附件 `LeCalc-1.15.apk` 163,568,280 字节，SHA-256 `B12A0B6A61ED7798F7AB9B13CEFA4BB3C68A40C2E15ABB80F2AFD09F7E0C4888`（本地 clean 163,568,288 字节，仅差 8 字节）；Pages run 52896763096 成功，线上主 JS `assets/index-CC9IDQmV.js` 含 `LeCalc v1.15`。较早的 `aca373e` 构建在发现窄屏英文布局问题后于发布前取消，未产生 Release。

### v1.14 第十五轮（全工程更名 LeCalc：源码、包名、发布物、仓库与工作区）

- **更名范围**：仓库内所有受版本控制的文本文件从旧名称统一替换为 **LeCalc**（含大小写形式）；覆盖界面品牌、页面标题、分享/导出文字、OCR 与手写下载文件名、`package.json` 名称、PWA manifest 名称与运行时缓存名、Capacitor appId/appName、Android 字符串资源与 Gradle 包名/APK 产物名、Java 包目录、工作流 artifact/Release 名称、脚本绝对路径、测试、README/发布/隐私文档。CoMER 权重二进制内偶然出现的字母不改（非命名）；旧存储键仅保留在一次性迁移代码与迁移测试中。
- **Android 新身份**：`namespace` / `applicationId` 改为 **`app.lecalc.calculator`**；`MainActivity` 与 Java 包目录同步迁移到 `app/lecalc/calculator`；`strings.xml` 的 app_name/title_activity_main 为 LeCalc，package_name/custom_url_scheme 为新包名；`capacitor.config.ts` 的 appId/appName 同步。新包名在系统中是独立应用，不能覆盖安装 v1.13 及更早版本；旧版与数据保留但不会自动迁移。签名继续使用原上传密钥，证书 DN 与密钥别名未更换。
- **APK/AAB 名称**：Gradle outputFileName 改为 `LeCalc-<versionName>[-debug].apk`；CI artifact 名为 `LeCalc-Android`；Release 标题与上传文件名均由工作流生成 LeCalc。AppRelease 下载链接改为新仓库。
- **Web 数据迁移**：IndexedDB 数据库/状态 key 与 localStorage fallback 改为新名称；首次读取时若新状态不存在，从旧数据库/旧 key 读取一次并写入新 key，同时将旧记录中的旧品牌文字替换为 LeCalc。新增 e2e：先在旧库写入带旧品牌的笔记，打开笔记页后标题变为 LeCalc 且笔记仍存在。旧模型缓存/汇率缓存不做复制，Web 端可能需要重新下载离线模型（路径/命名同时变化）。
- **GitHub**：仓库已改名并设置新 Pages 地址为 <https://lelandycrain.github.io/LeCalc/>；14 个历史 Release 的标题与正文改为 LeCalc，14 个 APK 附件改名为 `LeCalc-<版本>.apk`（v1.13 先手动验证，其余批量完成）。本地 git remote 已指向新仓库；构建同步脚本 repo/User-Agent 同步更新。
- **验证**：`pnpm typecheck` 通过；单元 87 项（13 文件）通过；`pnpm build` 通过；Playwright 24 项全部通过（在 v1.13 的 23 项基础上新增旧数据迁移用例）。Chrome 检查品牌、截图与下载文件名均为 LeCalc。
- **版本/截图**：`versionCode 15`、`versionName 1.14`、`package.json` 1.14.0；版本页脚 LeCalc v1.14；全部截图按 v1.14 重拍（已确认计算页显示 LeCalc 与 v1.14）。
- **Android 本地构建**：先清理生成 assets 并 `cap:sync`，后 `gradlew clean :app:assembleRelease :app:bundleRelease` 成功。`LeCalc-1.14.apk` 163,520,024 字节（约 155.9 MiB，SHA-256 `FEAE9BFC1B416AE99140BE47A84A613AA7301B49869166066B29AB96DD0642B6`）；`app-release.aab` 164,043,644 字节（SHA-256 `E2314C3B3744BF478A8759EBB1449812AC4794EF24B9D1FD5CAB995FC5E06886`）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 package `app.lecalc.calculator`、application-label `LeCalc`、versionCode 15 / versionName 1.14，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- **CI/Release**：`v1.14` 标签 run 52879585525 全步骤成功并发布 [Release v1.14](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.14)；附件 `LeCalc-1.14.apk` 163,520,016 字节（约 155.9 MiB），SHA-256 `A2BC82AD2F5BEFA3CBB0D702548B6849526D4C2C3A6E76BC6D8B61AD2FF3588E`（本地 163,520,024 字节，仅差 8 字节）。Pages 部署成功（commit `01807d0`）；线上主 JS `assets/index-BgtoBTde.js` 验证含 `LeCalc v1.14` 与“换算与计算工具”；旧在线地址不再提供页面（404）。
- **工作区/本地目录**：已将工程内容整体迁入 `E:\workspace\DeepSeek harness workspace\LeCalc`，并更新 DSH `workspace.json` 中的工作区标题和环境 path 为 LeCalc。当前 DSH 进程仍持有旧名称空目录的句柄并重新创建了它；重启 DSH 后当前会话使用 LeCalc，旧空目录即可删除。

### v1.13 第十四轮（修复全屏手写识别变差：笔迹坐标等比映射）

- **用户反馈**：Android 全屏手写时，公式 `x² − 6x − 7` 容易识别成 `x^2 - 5 > -7`，询问是否全屏改动导致。
- **根因确认**：**是全屏改动的副作用，但不是“全屏”本身必然识别差。** `HandwritingPanel` 的逻辑画布固定为 `W=720, H=300`，而 `toPoint` 始终把横向指针位置映射到 0–720、纵向映射到 0–300。Web 弹窗 12:5/2:1 时比例偏差较小；Android 全屏后画布变为竖长形（如 390×约 700 CSS px，宽高比约 0.56），屏幕上的 100 CSS px 横向距离变成约 185 逻辑单位，而相同的 100 CSS px 纵向距离只有约 43 逻辑单位，笔迹在送入模型前被横向拉伸约 4 倍、纵向压扁。`ink-on` 的 `renderStrokes` 与 `scaleToFit` 只做整体等比缩放/留白，不会纠正应用层已经产生的形变，因此 CoMER 把 `6x` 误认成 `5 >` 等。Web 弹窗的 2:1 画布相对 720:300 也存在 20% 的纵向压缩。
- **修复**：
  - 新增 `src/input/handwritingGeometry.ts`：`HANDWRITING_LOGICAL_WIDTH = 720`，`clientToHandwritingPoint` 的 x、y 都使用 `720 / rect.width` 这一个比例尺（纵向不再除以画布高度后映射到固定 300），逻辑高度由 `720 * rect.height / rect.width` 动态得到；带 0 尺寸保护与边界夹取。
  - `HandwritingPanel` 改用该映射；画布位图按实际 CSS 尺寸 × devicePixelRatio（上限 3）设置，并用同一个 scale 绘制 x/y，笔宽也随 scale 等比缩放，避免旧方案中横竖笔宽不一致及位图被 CSS 拉伸；新增 `ResizeObserver`，在键盘、预览、旋转、窗口尺寸变化后按新尺寸重绘。
  - 不修改 CoMER 权重、`handwritingEngine.ts` 或 ink-on 的预处理；修复位于坐标采集与显示层。
- **测试**：新增 `src/input/handwritingGeometry.test.ts` 3 项（390×700 高画布上等长横竖屏幕位移映射为等长逻辑位移；同一 CSS 宽、不同高度的画布上笔迹形状一致；满幅/越界夹取与逻辑高度）；新增 Playwright 用例通过注入 `window.androidBridge` 模拟 Android 原生环境，在 390×844 下打开手写，断言 `handwriting-modal--full`、竖长画布、位图宽高比与显示宽高比一致。总数 87 单元（13 文件）/ 23 e2e。
- **版本**：`versionCode 14`、`versionName 1.13`、`package.json` 1.13.0；侧栏/设置/菜单 `LeCalc v1.13`。
- **截图/文档**：README、`docs/RELEASE.md`、`public/models/NOTICE.md` 更新；全部截图按 v1.13 重拍（版本页脚与页面内容一致）。
- **Android 本地构建**：清理生成 assets 后重建 `LeCalc-1.13.apk` 163,519,832 字节（约 155.9 MiB），`app-release.aab` 164,043,422 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 14 / versionName 1.13，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- **CI/Release**：`v1.13` 标签 run 52726404718 全步骤成功并发布 [Release v1.13](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.13)；附件 `LeCalc-1.13.apk` 163,519,824 字节（约 155.9 MiB），SHA-256 `2FBE2794533F8E26F2577C69781C4632596031791276803D0872638638CAA96B`（本地 163,519,832 字节，仅差 8 字节）。Pages 部署成功（commit `2a0b9ee`）；线上主 JS `assets/index-CgmHFv6f.js` 验证含 `LeCalc v1.13` 与“换算与计算工具”。

### v1.12 第十三轮（汇率默认、分享图片保存与分享修复）

- **汇率默认**：在 `ConvertPage.selectCategory` 中对货币类工具设置 `fromId = 'CNY'`、`toId = 'CNY'`，即选择“汇率转换”后默认从人民币到人民币；其他单位工具仍使用各自前两个默认单位。
- **分享图片修复**：
  - ShareSheet 在“图片卡片”页签预览生成后的 PNG（`share-card-image`，可直接长按/右键保存），不再只显示 DOM 卡片；切换到图片页签后自动生成并缓存 data URL，点击保存/分享直接使用缓存，避免 `toPng` 耗时导致 Web Share 用户激活失效。
  - `toPng` 增加三级回退：默认（嵌入字图、cacheBust）→ `skipFonts: true` → 较低倍率 `1.5` + `skipFonts`，提高 Android WebView/部分浏览器生成成功率。
  - **Android 保存图片**：原来用浏览器 `<a download>`（Android WebView 静默无效）。新增 `saveImageFile`：先 `Filesystem.writeFile` 到 `Directory.Documents/lecalc-result.png`；失败（Android 10 及以下公共目录权限等）回退写入 Cache 后调用系统分享（用户可保存到相册/文件）；再失败提示长按/右键保存。保存/分享成功与否按真实结果给 toast。
  - **Android 分享图片**：`shareImage` 原生分支失败时不再落入 Web `<a download>` 并误报“已保存到下载”，改为返回失败；取消分享返回失败提示。
  - **Web 分享图片**：优先 `navigator.share({ files })`；分享被用户取消返回失败；浏览器不支持/失败时回退下载并明确提示“当前浏览器不能直接分享图片，已改为下载”；下载/生成失败提示可长按或右键图片保存。
  - CSS：新增 `.share-card-image`（最大宽 520px、圆角/阴影）；修复 share-note 在生成中/失败时的状态提示；图片生成中禁用保存/分享按钮。
- **测试**：e2e 的分享用例新增：图片卡片生成后 `.share-card-image` 出现且 src 为 `data:image/png`；保存图片触发下载；在屏蔽 `navigator.share/canShare` 后点击分享仍能回退下载 `lecalc-result.png`。换算页用例新增选择汇率转换后 `#convert-from`/`#convert-to` 均为 `CNY`、结果显示 1。总数仍为 84 单元 / 22 e2e。
- **版本**：`versionCode 13`、`versionName 1.12`、`package.json` 1.12.0；侧栏/设置/菜单 `LeCalc v1.12`。
- **文档/截图**：README 新增“分享图片”说明，更新验证与真机待确认项；截图按 v1.12 重拍；`docs/RELEASE.md`、`public/models/NOTICE.md` 更新。

### v1.11 第十二轮（程序员铺满、小数点、复制菜单、换算工具补全）

- **程序员页右侧空白根因**：`.programmer-layout` 基础样式带 `align-items: start`；改成纵向 flex 后，该属性让 `.programmer-card` 按内容宽度（320px）收缩而不是铺满整行。修复为在 ≤1023px 下给 `.programmer-layout` 设置 `align-items: stretch`，并给 `.programmer-card` `align-self: stretch; width: 100%`。实测 393×854 与 360×800 下 DEC/HEX 卡片宽度都等于页面宽度（365/332 CSS px），不再有右侧空白。结论：**可以自适应尺寸**，之前是 flex 对齐属性导致，不是屏幕尺寸限制。
- **小数点位置**：计算键盘“小数点”与“逗号”交换位置，小数点现在紧跟在 `0` 后面（底行 `0 . a/b =`），逗号移到上一行 `1 2 3 , +`；aria-label 保持不变。
- **复制格式菜单**：根因有两处——① `.calc-result` 在 `.calculator-card > *` 的 z-index:1 堆叠上下文中，`.copy-menu__popover` 的 z-index:32 被后方 `.keypad-wrap` 盖住，点不到；② popover 使用 `right: 0`，而复制按钮在结果左侧，手机上 274px 宽菜单向左延伸到屏幕外（x=-168）。修复：`.calculator-card > .calc-result { z-index: 25; }` 使其高于键盘；`.copy-menu__popover` 改为 `left: 0; right: auto; width: min(274px, calc(100vw - 24px))`。e2e 验证 390×844 下菜单在屏幕内且“纯文本”项可点击、可读剪贴板。
- **换算页功能补全**：新增 `src/lib/convertTools.ts` 与 `ConvertToolPanel.tsx`，换算页顶部改为 19 个工具卡片网格（3 列手机 / 5 列桌面），保留原有 13 类单位换算，并新增：
  - **个税计算**：税前月薪、五险一金/月、专项附加扣除/月；按年度综合所得税率表（3%–45%，速算扣除数）平均到月估算，输出每月个税、税后月收入、全年个税、年应纳税所得额、适用税率与实际税负；起征点 5000 元/月，未考虑年终奖等。
  - **房贷计算**：贷款金额（万元）、年利率、年限、等额本息/等额本金；输出月供或首月/末月月供、每月递减、总利息、还款总额、还款月数。
  - **称呼计算**：关系链输入（支持“爸爸的哥哥”、别名与快捷示例），解析为基础的父/母/兄弟姐妹/子女/配偶步骤，查常见称谓表（伯父、叔叔、姑妈、舅舅、姨妈、堂/表兄弟姐妹、侄子/外甥、公婆/岳父母、姑父/舅妈/姨父、嫂子/姐夫/弟媳/妹夫、儿媳/女婿、孙辈等）；未收录关系给出提示与关系链，不编造称谓；地区叫法不同有说明。
  - **大写数字**：输入金额，转为人民币财务大写（如 1234.56 → 壹仟贰佰叁拾肆元伍角陆分），处理零、万/亿分组、角分与“整”，最多 12 位整数和 2 位小数。
  - **BMI 计算**：身高/体重，按中国成人标准（<18.5 偏瘦、18.5–23.9 正常、24–27.9 超重、≥28 肥胖）给出 BMI、分类与健康体重范围。
  - **进制转换**：2/8/10/16 任意输入，BigInt 精确转换并同时输出四种进制；支持负数、0b/0o/0x 前缀与最多 128 位，仅整数。
  - 选择生活工具时隐藏旧单位说明侧栏（`.convert-layout--single`），单位换算仍保留原复制/分享与汇率面板。
- **测试**：新增 `src/lib/convertTools.test.ts` 6 项（大写数字、BMI、进制、个税、房贷、称呼）；Playwright 新增 2 项（复制菜单在屏幕内可点击、换算页 19 个工具与六类计算器），mobile 用例新增键盘宽度铺满、DEC/HEX 宽度、小数点紧跟 0 的断言；总数 84 单元 / 22 e2e。
- **版本**：`versionCode 12`、`versionName 1.11`、`package.json` 1.11.0；侧栏/设置/菜单 `LeCalc v1.11`。
- **截图/文档**：全部截图按 v1.11 重拍（含换算工具网格）；README、`docs/RELEASE.md`、`public/models/NOTICE.md`、`REMAINING_TASKS.md` 更新。

### v1.10 第十一轮（移除基础/科学切换、手机键盘自适应撑满）

- **去掉计算模式切换**：`CalculatePage` 删除“基础 / 科学”分段按钮、页面标题头部与相关 `calcMode`/`setCalcMode` 读取/写入；`MathKeypad` 始终 `showScience`；store 中的 `calcMode`/`setCalcMode` 字段、初始值、持久化与接口一并移除（旧持久化数据多余字段会被忽略）。默认即科学键盘。
- **修复手机底部大片空白**：根因是 `.workspace-content > .page { flex:0 0 auto; }` 的更高特异性覆盖了 `.page--calc/.page--programmer { flex:1 1 auto }`，导致卡片未拉伸，键盘不随屏幕高度伸展。新增 `.workspace-content > .page.page--calc, .workspace-content > .page.page--programmer { flex:1 1 auto; min-height:0; }`。
- **自适应排版**：手机端 `.page--calc .keypad-wrap` 成为纵向 flex 并 `flex:1`，`.page--calc .keypad` 使用 `flex:1; grid-auto-rows:minmax(0,1fr)`，数字键按可用高度均分伸展；程序员 `.prog-keypad-wrap` 同理 `flex:1`，`.prog-keys` 使用 `grid-auto-rows:minmax(0,1fr)`，A–F/数字键随高度伸展。科学函数键、标签、结果区保持相对稳定；无结果时键更高、有结果时自动让出空间。
- **实测**：Chrome 模拟 393×854、390×844、360×800、320×700 下，计算页（空/有结果）与程序员页：`workspace-content.scrollHeight == clientHeight`，卡片底边接近视口底部（390 宽：计算空状态键高约 91px、有结果约 69px；程序员键高约 64px；360 宽：约 76/55/57px；320×700 有结果键约 38px 且仍完整显示）；不再出现底部空白。页面高度大于此范围的手机将得到更高的键位。
- **测试**：mobile e2e 断言移除模式按钮（无“基础/科学”按钮），并新增卡片撑满视口断言（390×844、360×800）；其余测试仍通过。78 项单元 / 20 项 e2e。
- **版本**：`versionCode 11`、`versionName 1.10`、`package.json` 1.10.0；侧栏/设置/菜单 `LeCalc v1.10`。
- **截图**：按 v1.10 重拍（手机计算/程序员页撑满屏幕、无 mode 切换）。
- **文档**：README 功能表、形态、记忆说明、验证状态同步；`docs/RELEASE.md`、`public/models/NOTICE.md` 更新。

### v1.9 第十轮（合并求解、云端 AI 独立、手机菜单与手写全屏）

- **求解 / 智解合并**：核查发现两页共用同一本机 `solve` 引擎、示例、历史与绘图；智解仅多了本地规则思路与扫描入口。合并后保留 `SolverPage` 并删除 `SmartSolvePage.tsx`；示例合并（新增一元一次方程、分式方程）；求解成功后仍显示精确/近似结果，结果下方提供“查看解题思路（本地规则）/收起解题思路”展开按钮，默认折叠；扫描仍由输入工具栏的“扫描输入”（`MathInputTools` → `ScanPanel`）提供；`/ai` 重定向到 `/solve`。历史 `workspace:'solve'` 无需迁移。
- **云端 AI 独立**：新增 `/cloud-ai` 顶级路由与侧栏/菜单导航项“云端 AI”；`/ai/cloud` 重定向到 `/cloud-ai`；移除云端 AI 页的“返回本地智解”；历史回填改为导航 `/cloud-ai`。
- **导航与一屏显示**：桌面侧栏保留全部 7 个工作区；手机顶栏只显示“计算、程序员”两个主标签和“菜单”按钮，菜单抽屉包含求解、云端 AI、绘图、笔记、换算、下载 Android 版、历史记录、设置；每页 eyebrow/副标题隐藏，h1 缩为紧凑标题（`.page-header` 全局收紧）。≤1023px 使用固定 100dvh 壳层，内容区 `workspace-content` 独立滚动；计算页与程序员页填充剩余高度。
- **计算页一屏**：手机隐藏页头介绍、提示与脚注；科学键盘/结果区/按键高度压缩（键高 `clamp(38px,5.4vh,46px)`、科学键 34px、结果区内边距减小）；390×844 与 360×800 下科学模式且有结果时 `workspace-content.scrollHeight == clientHeight`（无页面级纵向滚动）。
- **程序员页一屏**：手机隐藏页头与底部说明；字长/进制/表达式/记忆/位运算/移位/逐位/键盘压缩排版；位视图、计算历史、运算约定移入“工具”抽屉（`打开程序员工具`），桌面仍显示右侧卡片；顶栏按钮与字长按钮在 360px 宽不换行。390×844 与 360×800 下主计算器一屏无页面滚动。
- **手写全屏**：新增 `Modal` 的 `layerClassName` 支持；`HandwritingPanel` 在 `isNative()` 时使用 `handwriting-modal--full`（100dvh 应用内全屏，保留系统状态栏/导航栏），画布 flex 占满主体，识别结果在底部预览区（空结果隐藏），隐藏简介与提示；Web 使用 `handwriting-modal--web`，modal 从 lg 放大到 xl，画布纵横比从 12:5 调整为 2:1；`@media` 小屏仍可滚动。
- **测试**：单元 78 项（未变，11 文件）；Playwright 从 18 增至 20 项：原智解用例改为“合并后的求解页显示结果、展开/收起本地思路、工具栏扫描”；云端 AI 直接访问 `/cloud-ai`；新增“手机壳只保留计算/程序员+菜单、390×844/360×800 一屏无滚动、程序员工具抽屉”；新增“Web 手写弹窗放大画布”。
- **截图**：删除 `smart-solve.png`，`solver.png` 展示展开后的解题思路；截图脚本改为在手机菜单中进入设置；全部截图按 v1.9 重拍（计算/程序员手机端一屏、菜单、求解思路）。
- **文档**：README 功能表/形态/页面列表/验证状态、`docs/RELEASE.md`、`docs/PRIVACY.md`（手写全屏无数据变化，如需要）、`public/models/NOTICE.md` 更新。
- **版本**：`versionCode 10`、`versionName 1.9`、`package.json` 1.9.0；侧栏/设置/菜单 `LeCalc v1.9`。

### v1.8 第九轮（数学键盘重新分类与排版）

- **旧键盘问题**：分类“三角 / 对数”“幂 / 微积分”“变量 / 希腊”混装（三角类里塞入 π/e、平方/乘方/根/倒数/阶乘，幂/微积分里塞入取整、数论、组合、函数定义、随机数）；同一按键在普通层/2nd 层/不同分类重复（π、e、x!、log_b、x²/√/1/x/|x|/∛/ʸ√x 等）；变量里的 `i` 同时有“变量 i”和“虚数单位 i”两个键；关系页与底部键盘重复“=”和“,”。
- **新分类（7 类）**：三角、对数、幂根、微积分、函数、变量，以及仅求解/绘图显示的关系。
  - **三角**：普通层 10 键（sin/cos/tan/cot/sec/csc + sinh/cosh/tanh/coth）；2nd 层 10 键（对应反三角与反双曲，使用 `\operatorname{arccot/arcsec/arccsc/arcsinh/arccosh/arctanh/arccoth}`，经 Compute Engine+Nerdamer 验证可求值）。
  - **对数**：ln、log、log_b、eˣ、10ˣ、2ˣ、EE（7 键）。
  - **幂根**：x²、x³、xʸ、√、∛、ʸ√x、1/x、|x|（8 键，4×2）。
  - **微积分**：d/dx、d/d□、∫ 不定、∫ 定、lim、Σ、Π（7 键，4+3）。
  - **函数**：max、min、gcd、lcm、P、C、⌊x⌋、⌈x⌉、x!、f(x)=、f(x)、Rand（12 键，4×3）。
  - **变量**：普通层 25 个拉丁字母（a–z，去掉会与虚数重复的 i；e 按自然常数处理）；2nd 层 15 键（11 个希腊字母 + π、i、∞、°）。变量分类下有“2nd：希腊字母与常数”的提示。
  - **关系**：求解/智解含“=”（底部是“求解”按钮）；绘图不含“=”（底部已有等号），两类都不再放与底部重复的逗号。
- **2nd 逻辑**：只在有第二层的分类（三角、变量）显示 2nd 按钮；切到没有第二层的分类时自动复位 2nd；切换到的有第二层的分类沿用当前层，避免布局悄悄错位。
- **排版**：科学键从固定 5 列改为 flex 换行 + 按分类 3/4/5 列（最后一行居中），去掉 `science-grid--many` 的滚动限制；分类标签缩短为两字词（对数、幂根、函数、变量），窄屏（绘图侧栏）自动换行，不再横向滚动隐藏；按钮标签与 aria 去重。
- **测试**：`mathKeypad.test.ts` 扩为 4 项：无控制字符、所有分类/两层按键的 ID/aria/LaTeX 均唯一、分类内容与 2nd 反函数/变量常数集、反函数命令写法检查；e2e 键盘用例改为验证新分类、2nd 反函数、变量 2nd 希腊/常数、切分类复位与旧重复项消失。
- **版本**：`versionCode 9`、`versionName 1.8`、`package.json` 1.8.0；侧栏/设置 `LeCalc v1.8`。
- **文档**：README 功能表、技术架构、测试说明与截图按 v1.8 更新。

### v1.7 第八轮（修复函数下标/上标被误插乘号）

- **问题现象**：输入 `log_8(8)`（MathLive 序列化为无花括号的 `\log_8(8)`）或 `\sin^2(x)` 时，界面显示“无法识别这个数学表达式。”，详情是 `["Error","unexpected-command",["LatexString","\\times"]]`。
- **根因**：`src/math/percent.ts` 的 `insertExplicitMultiplication` 为了修正 Compute Engine 隐式乘法优先级，会在任意数字后紧跟 `(` / 字母 / 函数命令时插入 `\times`。无花括号的函数下标/上标（`\log_8(`、`\sin^2(`、`\log_2\sin`）末尾数字被误判为独立数值因子，变成 `\log_8\times (8)` / `\sin^2\times (x)`，参数被拆掉后引擎报 `\times` 无法识别。带花括号的 `\log_{8}(8)`、`\sin^{2}(x)` 不受影响，所以此前的测试（使用带花括号写法）没有暴露问题。
- **修复**：新增 `FUNCTION_SCRIPT` 与 `digitBelongsToFunctionScript`：识别数字是否是函数命令（sin/cos/tan/log/ln/exp/sinh/arcsin/…/int/sum/prod/lim/operatorname 等）的（可叠加的）下标/上标末尾；是则保留原样，不插入 `\times`。独立数字后的乘法（`2(3+4)`、`2^{2}(3)`、`(2)(3)`、`6\div2(1+2)`）仍按原约定补全。Compute Engine 本身能正确解析 `\log_8(8)`、`\sin^2(x)`、`\log_2\sin(30)`、`\log_2^2(8)`。
- **类似排查与错误信息**：检查了 `insertExplicitMultiplication` 的三条数字规则（`(`、函数命令、字母）以及 `percent.ts`、`latexText.ts` 等相关 LaTeX 规范化；受影响的同类输入包括 `\log_2(8)`、`\log_8(8)`、`\sin^2(x)`、`\cos^2(x)`、`\log_2\sin(30)`、`\log_2 x`、`\log_2^2(8)` 等，均由同一修复覆盖。另移除 `evaluate.ts` 解析失败/求值错误时向用户界面透传的原始 MathJSON 详情（`unexpected-command`、`LatexString` 等），只保留中文错误提示。`\sqrt[3](8)` 是 LaTeX 语法本身不合法（立方根应为 `\sqrt[3]{8}`），仍提示无法识别，但不再显示内部详情。
- **测试**：`math.test.ts` 新增 3 项（函数脚标不被误乘、独立数字仍补乘、错误详情不外泄）；Playwright 新增“unbraced function scripts parse without spurious multiplication”，覆盖 `\log_8(8)`、`\log_2(8)`、`\log_2 8`、`\log_2^2(8)`、`\sin^2` 以及无效输入不显示原始详情。
- **版本**：`versionCode 8`、`versionName 1.7`、`package.json` 1.7.0；侧栏/设置 `LeCalc v1.7`。

### v1.6 第七轮（绘图追踪全部曲线、键盘固定区块、历史分栏对齐）

- **绘图追踪覆盖全部曲线**：新增纯函数 `src/math/trace.ts` 的 `traceCurveAtX`——显式函数在相邻采样点间线性插值（遇到空值断点不连线），隐式关系对所有 marching-squares 线段求交并按 y 排序、去重、最多 8 个；绘图页对每条可见曲线绘制追踪标记，并用画布左上角的 HTML 读数卡（`graph-trace`）列出每条曲线的表达式与全部 y 值（KaTeX 渲染标签），不再只显示第一条。追踪模式下鼠标悬停/触摸即可更新 traceX；隐藏曲线不显示标记与读数。
- **绘图键盘固定在独立区块**：`MathKeypad` 从“绘制列表”卡片移出为独立 `.graph-keypad` 卡片；桌面端左侧栏 `.graph-side-column` 使用粘性定位（sticky），表达式列表改为固定高度、内部滚动（`height: clamp(210px, 23vh, 320px)`），增加/删除曲线不再推动键盘位置；移动端按“画布 → 表达式 → 独立键盘”顺序堆叠。
- **历史分栏顺序与工作区一致**：筛选顺序改为“全部、计算、程序员、求解、云端 AI、绘图”，与侧栏工作区顺序（计算、程序员、求解、智解、绘图）对应；云端 AI 归在“智解”之后、“绘图”之前。
- **记忆寄存器设计评估（未新增按钮）**：计算页（基础/科学共用）与程序员页（按进制/字长的多槽记忆）保留记忆；求解/智解输出多解、区间或表达式，绘图使用追踪读数，笔记用变量赋值，换算为单次结果，均没有单一可累加的当前值，因此不添加通用 M 寄存器，避免跨工作区隐式状态与进制/角度歧义。README 技术架构已记录该设计判断。
- **测试**：新增 `src/math/trace.test.ts` 3 项（显式插值/空值断点/越界、隐式多交点排序去重、交点上限与退化线段）；端到端新增“绘图追踪读取全部可见曲线”，并在键盘用例断言键盘位于独立区块、添加曲线后键盘位置稳定，在历史用例断言分栏顺序。
- **文档与截图**：README 功能表/技术架构/验证状态更新；`scripts/capture-screenshots.mjs` 的绘图截图会开启追踪并显示两条曲线的读数；截图按 v1.6 重拍。
- **版本**：`versionCode 7`、`versionName 1.6`、`package.json` 1.6.0；侧栏/设置 `LeCalc v1.6`。

### v1.5 第六轮（修复计算记忆、统一历史与绘图键盘）

- **计算页内存寄存器修复**：`.calc-topline` 提高层级（z-index: 5），解决内存浮层被下方 MathLive 输入框遮住导致 MC/MR/M+/M− 点不到的问题；新增 **MS** 按钮（内存浮层改为 5 列）；修复空内存按 M− 仍存正数的问题（现在存入负数）；`parseFiniteNumber` 改为严格数值正则，支持科学记数法（e/E）并继续接受 `×10^`；无内存时 MC/MR 禁用。
- **全局历史整合**：`HistoryEntry.workspace` 扩展 `programmer | ai` 并新增可选 `programmer` / `ai` 数据字段；`HistoryDrawer` 新增“程序员”“云端 AI”筛选项、标签与自定义条目渲染，支持复制、回填；程序员回填会切换到对应进制/字长并把结果载入程序员页；云端 AI 回填题目文字（图片不存入历史）；AI 历史写入 `addHistory`；程序员本地历史改为从全局 history 派生，不再重复存储；新增 `clearHistoryWorkspace`。格式化导出支持新工作区（Markdown/LaTeX/纯文本）。
- **绘图页键盘**：`MathField` 不再设置 `autoRegister={false}`，绘图表达式注册到活动编辑器；绘图侧栏加入完整 `MathKeypad`（科学函数、关系符号、2nd），点击表达式后用键盘输入；“键盘输入”工具按钮可重新聚焦活动表达式。
- **文档**：README 功能表新增“历史”行，更新计算内存、绘图键盘、测试数量（70 unit / 16 e2e）、待办与 CoMER 个人使用说明；`docs/RELEASE.md`、`docs/PRIVACY.md`、`public/models/NOTICE.md` 同步；截图按 v1.5 重拍（绘图页含键盘）。
- **版本**：`versionCode 6`、`versionName 1.5`、`package.json` 1.5.0；侧栏/设置 `LeCalc v1.5`。

### v1.4 第五轮（移除语音、补齐程序员/云端 AI/扫描）

- **彻底移除语音输入**（按用户决定）：删除 `VoicePanel.tsx`、`speech.ts`、`asr.worker.ts`、`speechAudio.ts`、`speechParser.ts` 及对应测试；删除 `public/models/whisper-base`（77.5 MB）、`scripts/download-whisper.ps1`、`docs/screenshots/voice-panel.png`；移除 `@huggingface/transformers` 依赖；从 `AndroidManifest.xml` 移除 `RECORD_AUDIO`、`MODIFY_AUDIO_SETTINGS`；输入工具栏不再有语音按钮。离线模型包变为 2 个（扫描、手写）；Android 资产中已删除残留的 `whisper-base`。
- **程序员计算器进一步对齐 Windows**：记忆改为多槽列表（MS 保存新条目、M+/M− 修改最新一条、MR 读取最新一条、MC 清空全部；点击记忆值打开列表，可逐条读取/删除）；新增计算历史（按“=”后记录，可点击回填、清空）；新增“左移 1 位 / 右移 1 位”即时单步移位；N/O 快捷键分别对应 NAND/NOR；进制、字长、移位模式、进位、记忆和历史通过 `src/store/appStore.ts` 的 `programmer` 状态持久化（刷新页面保留）。
- **云端 AI 增强**：`src/lib/aiSolver.ts` 新增 `testAiConnection()`（仅发送“请回复 OK”，不发送题目）、SSE 流式输出 `askAiStream()`（OpenAI 兼容 / Anthropic / Gemini）、HTTP 401/402/403/404/429/5xx 与超时/CORS 友好提示；`AiSettingsSection` 新增“测试连接”与常用模型建议（可编辑输入）；`CloudAiPage` 支持流式预览与“停止生成”。
- **扫描增强**：`detectFormulaRegions` 在横向行切分基础上按纵向墨迹间隙拆出并排分栏；新增四角透视校正（`ScanQuad`、`isConvexQuad`、`quadBounds`、`warpQuadPixels` 单应性变换+双线性采样）；`ScanPanel` 新增“四角透视 / 透视裁剪并识别”模式，可拖动四个角，先校正为矩形再交给 OCR。
- **README/文档/截图**：README 功能表、离线模型、安卓构建、权限、验证状态与待办同步；全部截图重拍（移除语音面板截图，程序页新增历史/逐位/多槽记忆等展示）；`docs/RELEASE.md`、`docs/PRIVACY.md`、`public/models/NOTICE.md`、`REMAINING_TASKS.md` 同步更新。NOTICE 增加 CoMER 作者与许可联系方式（Wenqi Zhao、Liangcai Gao，北京大学王选计算机研究所；ink-on 作者 Kim Seung-dae）。
- **版本**：`versionCode 5`、`versionName 1.4`、`package.json` 1.4.0；侧栏/设置 `LeCalc v1.4`。
- **单元/端到端**：69 项单元测试（10 个文件）与 13 项 Playwright 测试全部通过；离线脚本复测通过（2 个模型包、断网计算 14、OCR `x + 1 = 2`）。
- **Android 本地构建**：清理生成 assets 并重新构建后 `LeCalc-1.4.apk` 163,509,536 字节（约 155.9 MiB），AAB 164,033,128 字节（约 156.4 MiB），模型条目 12 个（仅 `comer`、`pix2text-mfr-1.5`），权限只剩 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER…），签名验证通过。v1.3 的 222.6 MB 降到约 163.5 MB；清理前的本地构建 170,341,109 字节是旧 Web 资源残留。

### v1.3 第四轮（对齐 Windows 程序员计算器）

- **补齐位运算**：新增 NAND（与非）、NOR（或非），连同原有 AND、OR、XOR、NOT；NAND 与 AND 同优先级，NOR 与 OR 同优先级。
- **四种移位模式**：算术移位、逻辑移位、旋转循环、带进位旋转；页面上的“移位”下拉框切换。旋转按字长取模，带进位旋转按字长 + 1 取模（与 CPU 的 RCL/RCR 一样把进位位当作额外一位）。
- **进位位可见**：带进位旋转时在移位行显示“进位 0/1”按钮，可点击切换；清除或切换字长会把进位归零（Windows 隐藏该位，LeCalc 显示出来便于复现）。
- **记忆功能**：MS 存入当前值、M+ / M− 累加或累减、MR 读回、MC 清空，记忆栏显示当前值并随输入进制/字长更新；Ctrl+M / Ctrl+P / Ctrl+Q / Ctrl+R / Ctrl+L 快捷键（对应 Windows 计算器的记忆快捷键）。
- **界面调整**：位运算六个按钮独立成行；键位底行改为整行宽“=”；帮助卡补充位运算、移位模式、优先级与记忆说明；截图脚本改为展示 `F0A5 XOR 3FF = F35A`（WORD 16 位、带进位旋转模式、记忆 F35A）。
- **版本**：`versionCode 4`、`versionName 1.3`、`package.json` 1.3.0；侧栏/设置显示 `LeCalc v1.3`。

### v1.2 第三轮（个人自用）

- **程序员计算器**：新增 `/programmer` 页面与侧栏/顶栏“程序员”导航。支持 HEX / DEC / OCT / BIN 同步显示与切换输入进制、QWORD / DWORD / WORD / BYTE（64/32/16/8 位）字长、补码负数显示、按位与/或/异或/取反、左移/算术右移、+ − × ÷ MOD、括号与 C 风格优先级、有符号除法/取模、可点击位视图、四种进制复制、键盘输入（0–9、A–F、运算符、括号、< >、Enter、Backspace、Esc）。纯逻辑在 `src/lib/programmer.ts`，含 6 项单元测试；UI 在 `src/pages/ProgrammerPage.tsx`，样式在 `src/styles/programmer.css`。
- **Android 模型重新内置（撤回 v1.1 的按需下载）**：按用户决定（GitHub 下载不稳定，个人自用不介意包大）恢复 `pnpm cap:sync` 为原始 `cap sync android`，删除 `scripts/strip-android-models.mjs`；`src/lib/platform.ts`、`modelPacks.ts`、`VoicePanel`、`ScanPanel`、`HandwritingPanel`、`ModelPacksSection`、`SettingsModal` 均恢复使用本机 assets 模型与“Android 版已内置全部模型”的提示。APK/AAB 回到约 223 MB。
- **不上架小米应用商店**：按用户决定仅个人自用，继续通过 GitHub Release 分发签名 APK；不再准备商店上架材料。
- **README 图文同步**：功能表新增“程序员”、形态/快速开始/离线与模型/安卓构建/验证状态全部更新；`scripts/capture-screenshots.mjs` 新增程序员页截图并重拍全部截图（导航新增“程序员”），README 截图表格加入 `docs/screenshots/programmer.png`。
- **版本**：`versionCode 3`、`versionName 1.2`、`package.json` 1.2.0；侧栏/设置显示 `LeCalc v1.2`。

### v1.1 第二轮

- **语音精度**：新增音频预处理 `src/input/speechAudio.ts`（去除首尾静音、峰值归一化、静音/过短片段拒识并提示“没有检测到清晰的语音”）；转写文本新增繁简转换与数学同音字纠正（“指方/纸方/此方 → 次方”“等率/等与 → 等于”“份之 → 分之”等）；`getUserMedia` 关闭回声消除/降噪、启用自动增益。`beam search` 试过会降低二次式识别，已回退。
- **模型按需下载（Android，v1.2 已按用户要求撤回）**：APK 只内置手写 CoMER（约 7.2 MB），语音 Whisper 与扫描 Pix2Text 改为首次使用时从 GitHub Pages 下载并缓存到 `lecalc-models-v1`；新增 `scripts/strip-android-models.mjs` 并接到 `pnpm cap:sync`，`src/lib/platform.ts` 新增 `modelAssetUrl()`。重新构建 release APK 约 57 MB、AAB 约 58 MB（此前 222.6/223.1 MB），模型条目只剩 `comer`。
- **云端 AI（BYOK）**：新增 `/ai/cloud` 页面与 `src/lib/aiSolver.ts`，支持 OpenAI 兼容、Anthropic、Gemini 三种协议与 DeepSeek/OpenAI/通义千问/Kimi/智谱预置；支持图片（压缩到 1600px 内）与文字输入；先思路后作答的结构化渲染；**每次发送前必须确认**，注明目标地址与内容；API Key 只存本机状态，换服务商会清空 key；设置页可配置。
- **自动安卓发版**：新增 `.github/workflows/android-release.yml`（push `v*` 标签或手动触发；类型检查、单测、Web 构建、`pnpm cap:sync`、签名 APK/AAB、校验签名、上传 artifact、标签构建自动发布 GitHub Release）。签名密钥已配置为仓库 Actions Secrets，未写入仓库。
- **版本**：`versionCode 2`、`versionName 1.1`、`package.json` 1.1.0；侧栏/设置显示 `LeCalc v1.1`。

- **用户自定义函数**：`f(x)=…`（含多参数、互相调用）可在计算页按等号保存，也可在“函数”面板管理；对计算、求解、绘图、笔记与内嵌图形生效；有参数个数、重复参数、循环定义错误提示；已补测试与 UI 验证。
- **任意底数对数**：新增 `log_b` 键（第一层与 2nd 都有），可输入 `\log_2(8)=3`；已补单元与 UI 测试。
- **扫描裁剪 / 多公式**：新增 `src/input/scanCrop.ts` 自动检测多行公式（墨迹投影），支持手动拖拽框选、逐条裁剪识别、逐条编辑与插入；识别前自动放大裁剪区并限制尺寸；已补纯函数测试与 UI 测试。
- **语音实时转写**：Web 端改为约每 5 秒分段边说边识别、追加到转写框，最后一段在停止时补齐；Worker 请求串行化；Android 端因旧 WebView 重负载稳定性采用录音后整段识别。
- **PWA 模型按需下载 / 瘦身**：Web 首次预缓存从约 344 MB 降到约 145 MB（194 项，不含模型权重）。新增构建时生成的 `model-manifest.json`、设置中的“离线模型”管理（语音/扫描/手写分别下载、补齐、清除、进度、状态）、“设置 → 离线模型”和运行时缓存 `lecalc-models-v1`。Whisper Worker 与 Pix2Text 共享该缓存；扫描显式使用 WASM 提供方。
- **PWA 更新提示**：应用能检测等待中的新 Service Worker，底部显示“LeCalc 有新版本可用”，点击立即更新会跳过等待并刷新；首次安装不误报。
- **内存释放**：关闭语音/扫描/手写面板时释放对应 Worker/模型会话，避免多个大模型同时常驻 WebView。
- **安卓**：新增可选的正式签名配置（`android/keystore.properties`，已被忽略），新增 [docs/RELEASE.md](docs/RELEASE.md)、[docs/PRIVACY.md](docs/PRIVACY.md) 和 `android/keystore.properties.example`；重新构建调试 APK。
- **模型许可**：更新 [public/models/NOTICE.md](public/models/NOTICE.md)：Whisper 权重为 Apache-2.0（OpenAI 代码库 MIT），Pix2Text 模型为 MIT，CoMER 权重仍不明确（ink-on 仓库 Apache-2.0 但没有公开确认权重许可）；列出 SHA-256 与证据链接。

- **GitHub Pages 公网发布**：启用 GitHub Pages（workflow 构建），新增 `.github/workflows/deploy-pages.yml`；推送到 `main` 后自动类型检查、测试、构建并部署到 <https://lelandycrain.github.io/LeCalc/>。为公网首开做了两项处理：Service Worker 等数学引擎就绪后再注册，避免 145 MB 预缓存抢带宽；数学引擎启动上限从 30 秒提高到 120 秒，以适应慢网首次下载约 8 MB 的引擎。APK 命名区分为发布包 `LeCalc-<versionName>.apk`（当前 `LeCalc-1.0.apk`）与调试包 `LeCalc-<versionName>-debug.apk`，避免把调试包装给普通用户；README 全部页面截图已用当前界面重拍，并新增“智解”截图。
- **“智解”模块**：新增 `/ai` 页面与导航入口。支持扫描印刷体公式或输入题目；按题型在本机生成“解题思路”（方法、编号步骤、注意事项），再显示精确/近似答案；支持示例、按变量求解、历史、分享与送入绘图。当前为本地规则提纲 + 本机求解器，**不调用云端大模型**。
- **输入与答案规范化（2026-12-29）**：默认改为 RAD、14 位有效数字、默认包含复数解（旧默认工作区一次性迁移）；键盘新增分式键、max/min，2nd 在“幂 / 微积分”提供平方、平方根、自定义求导变量 d/d□、不定积分、log_b 等第二层；修复 `\right` 少转义导致输入框出现 “ight”/回车字符的问题；实数根统一化简、去重并按大小排序；网页端侧栏和手机顶栏新增 Android 下载入口，指向 GitHub Releases。
