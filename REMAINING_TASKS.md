# LeCal 剩余任务与发布准备

更新时间：2026-12-29（第四轮：v1.3）。

- 仓库：<https://github.com/Lelandycrain/LeCal>（public，main 分支）
- 工作目录：`E:\workspace\DeepSeek harness workspace\LeCal`

## 本轮已完成（2026-12-29）

### v1.3 第四轮（对齐 Windows 程序员计算器）

- **补齐位运算**：新增 NAND（与非）、NOR（或非），连同原有 AND、OR、XOR、NOT；NAND 与 AND 同优先级，NOR 与 OR 同优先级。
- **四种移位模式**：算术移位、逻辑移位、旋转循环、带进位旋转；页面上的“移位”下拉框切换。旋转按字长取模，带进位旋转按字长 + 1 取模（与 CPU 的 RCL/RCR 一样把进位位当作额外一位）。
- **进位位可见**：带进位旋转时在移位行显示“进位 0/1”按钮，可点击切换；清除或切换字长会把进位归零（Windows 隐藏该位，LeCal 显示出来便于复现）。
- **记忆功能**：MS 存入当前值、M+ / M− 累加或累减、MR 读回、MC 清空，记忆栏显示当前值并随输入进制/字长更新；Ctrl+M / Ctrl+P / Ctrl+Q / Ctrl+R / Ctrl+L 快捷键（对应 Windows 计算器的记忆快捷键）。
- **界面调整**：位运算六个按钮独立成行；键位底行改为整行宽“=”；帮助卡补充位运算、移位模式、优先级与记忆说明；截图脚本改为展示 `F0A5 XOR 3FF = F35A`（WORD 16 位、带进位旋转模式、记忆 F35A）。
- **版本**：`versionCode 4`、`versionName 1.3`、`package.json` 1.3.0；侧栏/设置显示 `LeCal v1.3`。

### v1.2 第三轮（个人自用）

- **程序员计算器**：新增 `/programmer` 页面与侧栏/顶栏“程序员”导航。支持 HEX / DEC / OCT / BIN 同步显示与切换输入进制、QWORD / DWORD / WORD / BYTE（64/32/16/8 位）字长、补码负数显示、按位与/或/异或/取反、左移/算术右移、+ − × ÷ MOD、括号与 C 风格优先级、有符号除法/取模、可点击位视图、四种进制复制、键盘输入（0–9、A–F、运算符、括号、< >、Enter、Backspace、Esc）。纯逻辑在 `src/lib/programmer.ts`，含 6 项单元测试；UI 在 `src/pages/ProgrammerPage.tsx`，样式在 `src/styles/programmer.css`。
- **Android 模型重新内置（撤回 v1.1 的按需下载）**：按用户决定（GitHub 下载不稳定，个人自用不介意包大）恢复 `pnpm cap:sync` 为原始 `cap sync android`，删除 `scripts/strip-android-models.mjs`；`src/lib/platform.ts`、`modelPacks.ts`、`VoicePanel`、`ScanPanel`、`HandwritingPanel`、`ModelPacksSection`、`SettingsModal` 均恢复使用本机 assets 模型与“Android 版已内置全部模型”的提示。APK/AAB 回到约 223 MB。
- **不上架小米应用商店**：按用户决定仅个人自用，继续通过 GitHub Release 分发签名 APK；不再准备商店上架材料。
- **README 图文同步**：功能表新增“程序员”、形态/快速开始/离线与模型/安卓构建/验证状态全部更新；`scripts/capture-screenshots.mjs` 新增程序员页截图并重拍全部截图（导航新增“程序员”），README 截图表格加入 `docs/screenshots/programmer.png`。
- **版本**：`versionCode 3`、`versionName 1.2`、`package.json` 1.2.0；侧栏/设置显示 `LeCal v1.2`。

### v1.1 第二轮

- **语音精度**：新增音频预处理 `src/input/speechAudio.ts`（去除首尾静音、峰值归一化、静音/过短片段拒识并提示“没有检测到清晰的语音”）；转写文本新增繁简转换与数学同音字纠正（“指方/纸方/此方 → 次方”“等率/等与 → 等于”“份之 → 分之”等）；`getUserMedia` 关闭回声消除/降噪、启用自动增益。`beam search` 试过会降低二次式识别，已回退。
- **模型按需下载（Android，v1.2 已按用户要求撤回）**：APK 只内置手写 CoMER（约 7.2 MB），语音 Whisper 与扫描 Pix2Text 改为首次使用时从 GitHub Pages 下载并缓存到 `lecal-models-v1`；新增 `scripts/strip-android-models.mjs` 并接到 `pnpm cap:sync`，`src/lib/platform.ts` 新增 `modelAssetUrl()`。重新构建 release APK 约 57 MB、AAB 约 58 MB（此前 222.6/223.1 MB），模型条目只剩 `comer`。
- **云端 AI（BYOK）**：新增 `/ai/cloud` 页面与 `src/lib/aiSolver.ts`，支持 OpenAI 兼容、Anthropic、Gemini 三种协议与 DeepSeek/OpenAI/通义千问/Kimi/智谱预置；支持图片（压缩到 1600px 内）与文字输入；先思路后作答的结构化渲染；**每次发送前必须确认**，注明目标地址与内容；API Key 只存本机状态，换服务商会清空 key；设置页可配置。
- **自动安卓发版**：新增 `.github/workflows/android-release.yml`（push `v*` 标签或手动触发；类型检查、单测、Web 构建、`pnpm cap:sync`、签名 APK/AAB、校验签名、上传 artifact、标签构建自动发布 GitHub Release）。签名密钥已配置为仓库 Actions Secrets，未写入仓库。
- **版本**：`versionCode 2`、`versionName 1.1`、`package.json` 1.1.0；侧栏/设置显示 `LeCal v1.1`。

- **用户自定义函数**：`f(x)=…`（含多参数、互相调用）可在计算页按等号保存，也可在“函数”面板管理；对计算、求解、绘图、笔记与内嵌图形生效；有参数个数、重复参数、循环定义错误提示；已补测试与 UI 验证。
- **任意底数对数**：新增 `log_b` 键（第一层与 2nd 都有），可输入 `\log_2(8)=3`；已补单元与 UI 测试。
- **扫描裁剪 / 多公式**：新增 `src/input/scanCrop.ts` 自动检测多行公式（墨迹投影），支持手动拖拽框选、逐条裁剪识别、逐条编辑与插入；识别前自动放大裁剪区并限制尺寸；已补纯函数测试与 UI 测试。
- **语音实时转写**：Web 端改为约每 5 秒分段边说边识别、追加到转写框，最后一段在停止时补齐；Worker 请求串行化；Android 端因旧 WebView 重负载稳定性采用录音后整段识别。
- **PWA 模型按需下载 / 瘦身**：Web 首次预缓存从约 344 MB 降到约 145 MB（194 项，不含模型权重）。新增构建时生成的 `model-manifest.json`、设置中的“离线模型”管理（语音/扫描/手写分别下载、补齐、清除、进度、状态）、“设置 → 离线模型”和运行时缓存 `lecal-models-v1`。Whisper Worker 与 Pix2Text 共享该缓存；扫描显式使用 WASM 提供方。
- **PWA 更新提示**：应用能检测等待中的新 Service Worker，底部显示“LeCal 有新版本可用”，点击立即更新会跳过等待并刷新；首次安装不误报。
- **内存释放**：关闭语音/扫描/手写面板时释放对应 Worker/模型会话，避免多个大模型同时常驻 WebView。
- **安卓**：新增可选的正式签名配置（`android/keystore.properties`，已被忽略），新增 [docs/RELEASE.md](docs/RELEASE.md)、[docs/PRIVACY.md](docs/PRIVACY.md) 和 `android/keystore.properties.example`；重新构建调试 APK。
- **模型许可**：更新 [public/models/NOTICE.md](public/models/NOTICE.md)：Whisper 权重为 Apache-2.0（OpenAI 代码库 MIT），Pix2Text 模型为 MIT，CoMER 权重仍不明确（ink-on 仓库 Apache-2.0 但没有公开确认权重许可）；列出 SHA-256 与证据链接。

- **GitHub Pages 公网发布**：启用 GitHub Pages（workflow 构建），新增 `.github/workflows/deploy-pages.yml`；推送到 `main` 后自动类型检查、测试、构建并部署到 <https://lelandycrain.github.io/LeCal/>。为公网首开做了两项处理：Service Worker 等数学引擎就绪后再注册，避免 145 MB 预缓存抢带宽；数学引擎启动上限从 30 秒提高到 120 秒，以适应慢网首次下载约 8 MB 的引擎。APK 命名区分为发布包 `LeCal-<versionName>.apk`（当前 `LeCal-1.0.apk`）与调试包 `LeCal-<versionName>-debug.apk`，避免把调试包装给普通用户；README 全部页面截图已用当前界面重拍，并新增“智解”截图。
- **“智解”模块**：新增 `/ai` 页面与导航入口。支持扫描印刷体公式或输入题目；按题型在本机生成“解题思路”（方法、编号步骤、注意事项），再显示精确/近似答案；支持示例、按变量求解、历史、分享与送入绘图。当前为本地规则提纲 + 本机求解器，**不调用云端大模型**。
- **输入与答案规范化（2026-12-29）**：默认改为 RAD、14 位有效数字、默认包含复数解（旧默认工作区一次性迁移）；键盘新增分式键、max/min，2nd 在“幂 / 微积分”提供平方、平方根、自定义求导变量 d/d□、不定积分、log_b 等第二层；修复 `\right` 少转义导致输入框出现 “ight”/回车字符的问题；实数根统一化简、去重并按大小排序；网页端侧栏和手机顶栏新增 Android 下载入口，指向 GitHub Releases。

## 现在仍未完成 / 需要继续处理

| 优先级 | 任务 | 说明 |
| --- | --- | --- |
| P0 | 安卓实体设备 / 新 WebView 回归 | 模拟器（Android 9 / WebView Chrome 104）上已验证基本 UI、返回键、`f(x)`、`log_b`、OCR（识别出 `x + 1 = 2`）和 Whisper 单次识别；但**反复/重负载 WASM 推理曾导致渲染进程 native crash（SIGTRAP）**，最终 APK 稳定性、手写 WebView、相机权限弹窗与真实麦克风权限弹窗需要在真机或新 WebView 复测。若真机也复现，需进一步降低模型内存或替换运行时。 |
| P0 | CoMER 权重再分发许可 | 仍无明确答复；GitHub Pages 已公开提供包含该权重的 Web 资源，再分发风险仍在。公开发布前取得书面许可或替换为许可明确的模型；Pix2Text（MIT）/Whisper（Apache-2.0）保留许可与版权文本。 |
| — | 正式签名与分发（个人自用） | 上传密钥已备份并配置 GitHub Actions Secrets；`android-release.yml` 已验证。按用户决定**不上架应用商店**（小米应用商店暂不接受个人开发者账号，需要企业主体），仅通过 GitHub Release 分发签名 APK。v1.3 已发布：[Release v1.3](https://github.com/Lelandycrain/LeCal/releases/tag/v1.3) 附件 `LeCal-1.3.apk`（222,651,349 字节，SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`）；模型全部内置，APK/AAB 约 223 MB。 |
| P1 | 真实语音与手写验收 | Web 分段语音需要真实语音人工验收；已用 Windows SAPI 合成语音在 Chrome 假麦克风中验证：greedy 转写经同音字纠正后“2的6次方”“x的平方减5x加6等于0”与分式均可解析；beam search 引入新错字（“减五”→“簡物”）已回退。静音检测、音量归一化与 Android WebView 内的模型加载未在真机验证（v1.2 已把模型重新内置，不再有远端模型下载）；Android 手写在 WebView 中尚未实测；麦克风权限弹窗在当前模拟器上未能复现（权限自动为已授予）。 |
| P2 | 模型级流式、扫描增强 | 当前 Web 语音是约 5 秒分段准实时，不是模型级流式；扫描自动拆分只按横向墨迹投影，并排/透视/手写照片仍需手动裁剪。 |
| P2 | CI 与 Release | Web 部署由 `.github/workflows/deploy-pages.yml` 自动完成；`.github/workflows/android-release.yml` 已完成 APK/AAB 自动构建与标签发版验证（v1.1/v1.2/v1.3）。v1.3 标签 run 52494643252 全步骤成功并发布 [Release v1.3](https://github.com/Lelandycrain/LeCal/releases/tag/v1.3)（`LeCal-1.3.apk` 222,651,349 字节，SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`）。`pnpm cap:sync` 不再剥离模型，CI 会把三套模型全部打进 APK/AAB。 |
| P1 | 云端 AI 真实验证 | 已实现 BYOK（OpenAI 兼容 / Anthropic / Gemini）、图片与文字输入、发送前逐次确认；只用本地模拟接口验证了请求格式与确认流程，未用真实厂商 Key 联调。需确认各厂商浏览器 CORS、图片模型与计费；若 CORS 受限需提供兼容中转地址。 |

## 本轮验证结果

### v1.3 第四轮

- `pnpm typecheck`、`pnpm test`：66 项全部通过（12 个测试文件）；`programmer.test.ts` 8 项，新增 NAND/NOR、四种移位模式、进位旋转、进位参与表达式与错误提示的覆盖。
- Playwright：12 项全部通过；新增“NAND/NOR、算术/逻辑/旋转/带进位旋转、进位位与 MS/M+/M−/MR/MC”用例。
- README/截图：全部截图按 v1.3 重拍，程序员页截图展示六种位运算、记忆、带进位旋转与进位位。
- Android 本地构建：`pnpm cap:sync` 后含三套模型；`assembleRelease`/`bundleRelease` 成功。`LeCal-1.3.apk` 222,651,361 字节（约 212.3 MiB），`app-release.aab` 223,176,472 字节（约 212.8 MiB），24 个模型条目；`apksigner` v2 CN=LeCal，`aapt2` 确认包名 `app.lecal.calculator`、versionCode 4 / versionName 1.3。
- CI 与发布：`v1.3` 标签 run 52494643252 全步骤成功并发布 [Release v1.3](https://github.com/Lelandycrain/LeCal/releases/tag/v1.3)；附件 `LeCal-1.3.apk` 222,651,349 字节，GitHub 报告 SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`。Pages 部署成功，线上主 JS 含 `LeCal v1.3`、`/programmer` 与 NAND。

### v1.2 第三轮

- `pnpm typecheck`、`pnpm test`：64 项全部通过（12 个测试文件）；新增 `src/lib/programmer.test.ts` 6 项，覆盖 8/64 位掩码与补码、四种进制解析/格式化、位运算与算术右移、有符号除法/取模、表达式优先级与错误提示。
- Playwright：11 项全部通过；新增“程序员计算器进制切换、8 位补码、位翻转、按位与与键盘输入”用例。
- 截图：`scripts/capture-screenshots.mjs` 重拍全部 README 截图（导航含“程序员”，页脚 `LeCal v1.2`），新增 `docs/screenshots/programmer.png`（WORD 16 位、`F0A5 XOR 3FF = F35A`、DEC -3238、OCT 171532、BIN 1111 0011 0101 1010）。
- Android 本地构建：`pnpm cap:sync` 后 assets 含 `comer`（7.6 MB）、`pix2text-mfr-1.5`（119.7 MB）、`whisper-base`（81.3 MB）；`assembleRelease`/`bundleRelease` 成功。`LeCal-1.2.apk` 222,649,781 字节（约 212.3 MiB），`app-release.aab` 223,174,885 字节（约 212.8 MiB），24 个模型条目；`apksigner` v2 验证 CN=LeCal，`aapt2` 确认包名 `app.lecal.calculator`、versionCode 3 / versionName 1.2。
- 云端 AI / 语音 / 手写真机行为未在本轮重新验证（与 v1.1 相同）。
- CI 与发布：`v1.2` 标签 run 52486961927 全步骤成功（类型检查、单测、Web 构建、cap sync、JDK/SDK、签名、Gradle、apksigner、artifact、GitHub Release），发布 [Release v1.2](https://github.com/Lelandycrain/LeCal/releases/tag/v1.2)；附件 `LeCal-1.2.apk` 222,649,769 字节，GitHub 报告 SHA-256 `730030D92D38ECF0BFB3FA50076D6ED34FCCE1B69746FEEA8F6A6CBDC35599AB`。Pages 部署成功，线上主 JS 已含 `LeCal v1.2` 与 `/programmer`。

### v1.1 第二轮

- `pnpm test`：58 项全部通过（11 个测试文件）；新增 `speechAudio.test.ts`（2 项）、`aiSolver.test.ts`（6 项）、语音同音字与幂次解析用例。
- Playwright：10 项通过，新增“云端 AI 确认前不发送、确认后请求头与结构化结果渲染”用例。
- Android 清理重建：`pnpm cap:sync` 后模型只剩 `comer`（`NOTICE.md` + 3 文件）；v1.1 release APK 57.2 MB（`LeCal-1.1.apk`，versionCode 2 / versionName 1.1，apksigner v2 CN=LeCal）、AAB 57.7 MB。Gradle 旧中间目录曾报 AccessDenied，`gradlew --stop` 并删除 `android/app/build/intermediates/assets` 后重建成功。
- 语音合成测试：Windows SAPI 生成的三段语音经 Chrome 假麦克风 → Whisper 识别。greedy 输出分别为“2的6指方”“x的平方減5x加6等率0”“3分之1加0.25”，经繁简转换与同音字纠正后解析为 `2^{6}`、`x^{2}-5x+6=0` 与 `\frac{1}{3}+0.25`；更大的 beam search 反而把“减五”识别成“簡物”，已回退为 greedy。静音检测与音量归一化的最终版本未在真机验证。
- 云端 AI：只用本地 mock 接口验证；未用真实 API Key。
- 自动发版：`android-release.yml` 已实跑通过。手动触发的 run 52474620987 全步骤成功（SDK、签名、Gradle、apksigner、上传 artifact），Release 步骤按条件跳过；`v1.1` 标签 run 52475269633 全步骤成功并创建 [Release v1.1](https://github.com/Lelandycrain/LeCal/releases/tag/v1.1)，附件 `LeCal-1.1.apk` 59,930,270 字节，GitHub 报告 SHA-256 `FB4D79590DFEA26EDCC9A5794DB03D72110358A80D937D270D0DB9BF6F55CEE9`。首轮修复：`setup-android` 默认 `tools` 包失效、`gradlew` 无可执行位、SDK 包名应为 `platforms;android-37.0`。
- 在线站点：<https://lelandycrain.github.io/LeCal/> 已部署 v1.1 构建（确认主 JS 含 `LeCal v1.1` 与 `/ai/cloud` 路由）。

### v1.0 及之前


- `pnpm test`：50 项全部通过（9 个测试文件，v1.0 时）；新增默认设置迁移、实数根规范化、键盘模板完整性测试。
- Playwright：9 项通过，均在最终 Web 构建上运行；包括“智解”、RAD/14/复数默认值、Android 下载链接、分式键、min、2nd 第二层、自定义求导变量与求和 5050 的回归检查。
- GitHub Release：[v1.0](https://github.com/Lelandycrain/LeCal/releases/tag/v1.0) 已上传签名 `LeCal-1.0.apk`（222,635,293 字节，SHA-256 `762F10B6D2B81301F4AF09ABAB3EA57C89B52B6F2FD11612F28A22EC65CA0C71`），与本地构建一致；网页端下载入口指向 `releases/latest`。
- PWA 离线（最终构建复测）：预缓存 194 项、约 145 MB（不含模型权重）；Service Worker 在数学引擎就绪后注册成功；在设置中下载三套离线模型后，断网重载计算 `2+3×4=14` 通过；断网扫描识别 `fixtures/scan-xplus1.png` 得到 `x + 1 = 2`（约 14 秒，含模型加载）。旧的离线脚本 `scripts/check-offline.mjs` 已更新为按需下载模型并做断网扫描。
- 安卓模拟器（MI 9 / Android 9 / WebView Chrome 104）：功能 smoke 通过（计算 14、`f(3)=9`、`log_2(8)=3`、求解→返回计算）；OCR 识别出 `x + 1 = 2`；Whisper 单次识别完成（模拟器静音，约 79 秒）；重负载 WASM 推理崩溃问题见上。
- 最终 APK：调试包 `android/app/build/outputs/apk/debug/LeCal-1.0-debug.apk`（241,063,456 字节）；签名发布包 `android/app/build/outputs/apk/release/LeCal-1.0.apk`（222,635,293 字节，SHA-256 `762F10B6D2B81301F4AF09ABAB3EA57C89B52B6F2FD11612F28A22EC65CA0C71`）；签名 AAB `android/app/build/outputs/bundle/release/app-release.aab`（223,160,402 字节）。release APK 通过 apksigner v2 校验，AAB 已通过签名/证书检查（CN=LeCal）。

## 继续开发命令

    cd "E:\workspace\DeepSeek harness workspace\LeCal"
    pnpm install --frozen-lockfile
    pnpm dev

- Web：`pnpm typecheck` → `pnpm test` → `pnpm build`；PNG 截图/离线检查脚本在 `scripts/`。
- 安卓：`pnpm build` → `pnpm cap:sync`（包含全部离线模型，约 223 MB）→ 在 `android` 运行 `.\gradlew.bat :app:assembleDebug`（输出 `LeCal-1.3-debug.apk`）。自动发版：推送 `v1.3` 标签触发 `.github/workflows/android-release.yml`，或在该 workflow 上手动 `workflow_dispatch` 只构建不上传 Release。
- 本机工具链在 `%LOCALAPPDATA%\lecal-toolchain`（JDK 21、Android SDK Platform 37、Build-Tools 37.0.0）。
- 远端认证使用 Git Credential Manager（QQ 浏览器 GitHub 登录），不要把凭据写入仓库；本机推送如遇 GitHub 网络错误，检查 Clash 代理并重试。
