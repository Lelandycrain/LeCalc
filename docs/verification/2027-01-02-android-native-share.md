# Android 原生分享取消与无目标路径验证（v1.50）

日期：2027-01-02。本文记录 v1.50 本地 release 构建在 Android 模拟器上的原生分享验证；不改变 v1.50 发布记录，也未修改应用生产代码。

> 后续修复（v1.51）：本记录中的“无目标时不自动复制”和由此产生的“已取消分享”行为已在 v1.51 修复，修复后复核见 [v1.51 修复验证](2027-01-02-v1.51-share-camera.md)。本记录保留修复前的原始证据。

## 环境

| 项目 | 记录 |
| --- | --- |
| 设备 | 逍遥模拟器（Microvirt）实例 1，设备名 MI 9，`adb` 地址 `127.0.0.1:21513` |
| 系统 | Android 9（SDK 28），x86_64 |
| WebView | Chrome/WebView 104.0.5112.69 |
| 应用 | 本地 release 构建 `LeCalc-1.50.apk`（versionCode 51）；本轮开始前已清空应用数据，无用户数据 |
| 显示 | 1920×1080，密度 360（约 853×480 CSS px），使用默认布局 |
| 分享目标 | `cmd package query-activities -a android.intent.action.SEND -t text/plain` 列出 20 个 Activity，来自 `com.ai.assistance.operit` 与 `com.tencent.mtt`（QQ 浏览器） |

## 1. 系统分享后取消：通过

准备：

1. 先算 `1 + 2 = 3`，打开分享面板，在纯文本格式点击“复制内容”。界面显示“已复制。切回要发送的应用，长按输入框粘贴即可。”，按钮变为“已复制”；此时剪贴板哨兵值是 `1 + 2 = 3`。
2. 清空输入并算 `5 * 6 = 30`，打开分享面板。面板显示纯文本 `5 * 6 = 30`，与剪贴板哨兵值不同，便于区分取消时是否误复制。

操作与结果：

- 点分享面板的“分享”，系统 `ChooserActivity` 打开，标题为“LeCalc 计算结果”，可见 QQ 浏览器的“保存为长图”“保存为PDF”“存云盘”等目标（截图 `share-cancel-5x6-chooser.png`）。
- 按返回键取消：应用回到分享面板，屏幕底部出现“已取消分享”提示，没有出现失败提示或“内容已复制”提示（截图 `share-cancel-5x6-toast.png`）。
- 关闭分享面板、清空输入后按系统粘贴键：表达式恢复为 `1 + 2 = 3`，而不是 `5 * 6 = 30`（截图 `share-cancel-5x6-clipboard.png`）。说明取消时没有调用复制回退，剪贴板未被覆盖。
- 结论：取消路径没有谎报成功，也没有偷偷覆盖剪贴板，提示与剪贴板状态相符。

## 2. 无分享目标：系统提示存在，但应用未自动复制

准备与操作：

1. 先确认 `com.ai.assistance.operit` 和 `com.tencent.mtt` 是当前文本分享目标；临时执行 `pm disable-user --user 0` 禁用这两个包，再查询 `ACTION_SEND`/`text/plain`，结果为 `No activities found`。
2. 在分享面板显示 `5 * 6 = 30` 时点“分享”。Android 仍启动了 `ChooserActivity`，界面显示“没有应用可执行此操作。”（截图 `share-notarget-result.png`；同一状态下的界面转储文本见 `share-notarget-window.xml`）。
3. 按返回键关闭系统界面后，LeCalc 回到分享面板并显示“已取消分享”，没有显示“分享没有完成”或“系统分享不可用，内容已复制”（截图 `share-notarget-after.png`）。
4. 再次清空输入并按系统粘贴键，表达式仍为 `1 + 2 = 3`（截图 `share-notarget-clipboard.png`）。说明无目标时也没有复制 `5 * 6 = 30`。
5. 测试后已执行 `pm enable` 恢复 `com.ai.assistance.operit` 与 `com.tencent.mtt`；查询重新列出 20 个 Activity。

原因与判断：

- Capacitor Share 9.0.3 的 Android 实现通过 `startActivityForResult` 打开系统选择器；没有目标时，系统选择器本身仍会启动并给出“没有应用可执行此操作”的提示，返回结果被插件归为取消。应用的 `shareText` 将取消映射为 `cancelled`，所以显示“已取消分享”并且不复制。
- 因此，真实无目标场景没有进入“内容已复制”的回退分支；用户能看到系统级“没有应用可执行此操作”提示，应用也没有谎报“已打开分享”。如果产品要求无目标时必须自动复制或显示另一种文案，需要额外的原生目标检测或行为调整；当前实现无法仅凭插件的返回结果区分“无目标”和“用户取消”。

## 3. 模拟插件抛出非取消失败：自动化通过

- 在 [`platform.test.ts`](../../src/lib/platform.test.ts) 中把 `@capacitor/clipboard` 的 mock 接到 `mocks.clipboardWrite`，并新增用例：`Share.share` 以 `Error('sharing unavailable')` 拒绝时，`shareText` 返回 `copied`，且 `Clipboard.write({ string: '1 + 2 = 3' })` 被调用。这覆盖了“mock Capacitor Share 抛错”后走系统剪贴板回退的 JS 路径。
- `pnpm exec vitest run src/lib/platform.test.ts`：14 项通过。
- `pnpm typecheck`：通过（退出码 0）。
- `pnpm test`：26 个测试文件、208 项全部通过。
- 说明：该用例是 JS 层 mock，不是设备上真实触发的“分享失败”。`ShareSheet.tsx` 在 `copied` 分支的提示为“系统分享不可用，内容已复制”；设备上的无目标场景实际走的是 `cancelled` 分支，因此没有在设备上观察到这句提示。

## 结论

- 取消原生分享：已实测通过；提示为“已取消分享”，剪贴板保持原值。
- 无分享目标：系统会提示“没有应用可执行此操作”，应用显示“已取消分享”且不自动复制；这是本次验证发现的行为边界。是否需要改成“无目标时自动复制/换文案”需产品决定，本轮未改生产代码。
- 当原生插件抛出非取消错误时，JS 会回退到系统剪贴板；该路径已由单元测试覆盖。

## 证据与清理

原始截图和界面 JSON 存在仓库外的 `LeCalc-private-evidence/verification-2027-01-02/`，未提交。关键文件：`share-copy-sentinel.png`、`share-cancel-5x6-chooser.png`、`share-cancel-5x6-toast.png`、`share-cancel-5x6-clipboard.png`、`share-notarget-result.png`、`share-notarget-window.xml`、`share-notarget-after.png`、`share-notarget-clipboard.png`、`share-notarget-sheet.png`。

清理：临时启用的两个分享目标包已恢复为 enabled；模拟器应用数据已清空；临时截图和界面转储已从模拟器删除；显示仍为 1920×1080、密度 360；测试结束后已关闭模拟器。未修改用户 vivo 手机。
