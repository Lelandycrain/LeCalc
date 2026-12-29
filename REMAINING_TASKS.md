# LeCal 剩余任务与发布准备

更新时间：2026-12-29 上午。

- 仓库：<https://github.com/Lelandycrain/LeCal>（public，main 分支）
- 工作目录：`E:\workspace\DeepSeek harness workspace\LeCal`

## 本轮已完成（2026-12-29）

- **用户自定义函数**：`f(x)=…`（含多参数、互相调用）可在计算页按等号保存，也可在“函数”面板管理；对计算、求解、绘图、笔记与内嵌图形生效；有参数个数、重复参数、循环定义错误提示；已补测试与 UI 验证。
- **任意底数对数**：新增 `log_b` 键（第一层与 2nd 都有），可输入 `\log_2(8)=3`；已补单元与 UI 测试。
- **扫描裁剪 / 多公式**：新增 `src/input/scanCrop.ts` 自动检测多行公式（墨迹投影），支持手动拖拽框选、逐条裁剪识别、逐条编辑与插入；识别前自动放大裁剪区并限制尺寸；已补纯函数测试与 UI 测试。
- **语音实时转写**：Web 端改为约每 5 秒分段边说边识别、追加到转写框，最后一段在停止时补齐；Worker 请求串行化；Android 端因旧 WebView 重负载稳定性采用录音后整段识别。
- **PWA 模型按需下载 / 瘦身**：Web 首次预缓存从约 344 MB 降到约 145 MB（194 项，不含模型权重）。新增构建时生成的 `model-manifest.json`、设置中的“离线模型”管理（语音/扫描/手写分别下载、补齐、清除、进度、状态）、“设置 → 离线模型”和运行时缓存 `lecal-models-v1`。Whisper Worker 与 Pix2Text 共享该缓存；扫描显式使用 WASM 提供方。
- **PWA 更新提示**：应用能检测等待中的新 Service Worker，底部显示“LeCal 有新版本可用”，点击立即更新会跳过等待并刷新；首次安装不误报。
- **内存释放**：关闭语音/扫描/手写面板时释放对应 Worker/模型会话，避免多个大模型同时常驻 WebView。
- **安卓**：新增可选的正式签名配置（`android/keystore.properties`，已被忽略），新增 [docs/RELEASE.md](docs/RELEASE.md)、[docs/PRIVACY.md](docs/PRIVACY.md) 和 `android/keystore.properties.example`；重新构建调试 APK。
- **模型许可**：更新 [public/models/NOTICE.md](public/models/NOTICE.md)：Whisper 权重为 Apache-2.0（OpenAI 代码库 MIT），Pix2Text 模型为 MIT，CoMER 权重仍不明确（ink-on 仓库 Apache-2.0 但没有公开确认权重许可）；列出 SHA-256 与证据链接。

## 现在仍未完成 / 需要继续处理

| 优先级 | 任务 | 说明 |
| --- | --- | --- |
| P0 | 安卓实体设备 / 新 WebView 回归 | 模拟器（Android 9 / WebView Chrome 104）上已验证基本 UI、返回键、`f(x)`、`log_b`、OCR（识别出 `x + 1 = 2`）和 Whisper 单次识别；但**反复/重负载 WASM 推理曾导致渲染进程 native crash（SIGTRAP）**，最终 APK 稳定性、手写 WebView、相机权限弹窗与真实麦克风权限弹窗需要在真机或新 WebView 复测。若真机也复现，需进一步降低模型内存或替换运行时。 |
| P0 | CoMER 权重再分发许可 | 仍无明确答复；公开发布前取得书面许可或替换为许可明确的模型。Pix2Text/Whisper 保留许可与版权文本。 |
| P1 | 正式签名与上架 | 本机已生成独立上传密钥（在仓库外，请立即备份，丢失后无法为同包名应用发版），`android/keystore.properties` 已配置且被 Git 忽略；已成功构建并校验签名的 release AAB/APK（约 223 MB/222.6 MB）。剩余：评估 AAB 是否超过 Play 200 MB 压缩下载限制（可能需要 Play Asset Delivery 或模型按需下载）、准备商店资料并上传；CoMER 许可未解决前不要公开发布。 |
| P1 | 真实语音与手写验收 | Web 分段语音需要真实语音人工验收；Android 手写在 WebView 中尚未实测；麦克风权限弹窗在当前模拟器上未能复现（权限自动为已授予）。 |
| P2 | 模型级流式、扫描增强 | 当前 Web 语音是约 5 秒分段准实时，不是模型级流式；扫描自动拆分只按横向墨迹投影，并排/透视/手写照片仍需手动裁剪。 |
| P2 | CI 与 Release | 可选：增加 GitHub Actions、把 APK 上传 GitHub Release；尚未做。 |

## 本轮验证结果

- `pnpm test`：40 项全部通过（6 个测试文件）。
- Playwright：6 项通过，均在最终 Web 构建上运行。
- PWA 离线：预缓存 194 项、约 145 MB（不含模型权重）；在设置中下载三套离线模型后，断网重载计算 `2+3×4=14` 通过；断网扫描识别 `fixtures/scan-xplus1.png` 得到 `x + 1 = 2`（约 14 秒，含模型加载）。旧的离线脚本 `scripts/check-offline.mjs` 已更新为按需下载模型并做断网扫描。
- 安卓模拟器（MI 9 / Android 9 / WebView Chrome 104）：功能 smoke 通过（计算 14、`f(3)=9`、`log_2(8)=3`、求解→返回计算）；OCR 识别出 `x + 1 = 2`；Whisper 单次识别完成（模拟器静音，约 79 秒）；重负载 WASM 推理崩溃问题见上。
- 最近一次调试 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`（构建于 2026-12-29）。大小与签名信息以最终构建文件为准。

## 继续开发命令

    cd "E:\workspace\DeepSeek harness workspace\LeCal"
    pnpm install --frozen-lockfile
    pnpm dev

- Web：`pnpm typecheck` → `pnpm test` → `pnpm build`；PNG 截图/离线检查脚本在 `scripts/`。
- 安卓：`pnpm build` → `pnpm exec cap sync android` → 在 `android` 运行 `.\gradlew.bat :app:assembleDebug`。
- 本机工具链在 `%LOCALAPPDATA%\lecal-toolchain`（JDK 21、Android SDK Platform 37、Build-Tools 37.0.0）。
- 远端认证使用 Git Credential Manager（QQ 浏览器 GitHub 登录），不要把凭据写入仓库；本机推送如遇 GitHub 网络错误，检查 Clash 代理并重试。
