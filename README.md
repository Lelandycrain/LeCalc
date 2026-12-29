# LeCal · 全功能数学工作台

在线使用（GitHub Pages）：<https://lelandycrain.github.io/LeCal/>。代码仓库：<https://github.com/Lelandycrain/LeCal>（公开）。模型权重已包含在仓库中，克隆后无需再执行下载脚本。

LeCal 是一款本地优先的数学工作台：同一套 React/TypeScript 前端既作为可安装的 Web PWA 运行，也通过 Capacitor 打包为 Android 应用。它把自然书写计算、程序员进制与位运算、符号求解、二维绘图、数学笔记、单位换算、本地语音/扫描/手写输入，以及 Markdown/LaTeX 导出与分享整合在一起。

视觉方向是“纸感数学工作室”：暖纸浅色 / 墨蓝深色、柿子橙强调、Noto Sans SC 界面字、LXGW WenKai 笔记标题与 STIX 数学排版，全部随应用自托管。

![计算页浅色桌面端](docs/screenshots/calc-light.png)

| 智解（先思路，再作答） | 求解 |
| --- | --- |
| ![智解页：一元二次方程的解题思路与作答](docs/screenshots/smart-solve.png) | ![求解页](docs/screenshots/solver.png) |
| ![绘图页](docs/screenshots/graph.png) | ![笔记页](docs/screenshots/notes.png) |
| ![手机深色计算页](docs/screenshots/calc-mobile-dark.png) | ![程序员计算器](docs/screenshots/programmer.png) |

语音面板与结果分享卡片：[voice-panel.png](docs/screenshots/voice-panel.png)、[share-sheet.png](docs/screenshots/share-sheet.png)。

## 功能

| 模块 | 已实现 |
| --- | --- |
| 计算 | MathLive 自然书写；基础/科学键盘；三角、双曲、常用与任意底数 `log_b` 对数、幂根、阶乘、π/e/i、EE、Rand、内存、角度、括号与百分号；用户自定义函数 `f(x)=…`（单/多参数、可互相调用、跨计算/求解/绘图/笔记，会提示参数个数与循环错误）；数值/复数/自由变量；实时结果、精确/近似切换、历史与回填 |
| 程序员 | HEX / DEC / OCT / BIN 四种进制同步显示与输入切换；QWORD / DWORD / WORD / BYTE（64 / 32 / 16 / 8 位）字长；补码负数显示；AND / OR / XOR / NOT / NAND / NOR 全部位运算；四种移位模式（算术、逻辑、旋转循环、带进位旋转，进位位可见且可手动切换）；+ − × ÷ MOD、括号与运算优先级；有符号除法/取模向零截断；可点击位视图；四种进制一键复制；记忆 MS / M+ / M− / MR / MC（含 Ctrl+M/P/Q/R/L 快捷键）；完整键盘输入。64 位整数用 BigInt 精确计算 |
| 求解 | 方程、不等式、不等式组、方程组、求导、不定/定积分、极限、求和/连乘、含参表达式；精确形式 + 可选复数解（默认开启）；实数根会化简、去重并按大小排序；示例与变量选择；已定义函数自动代入；结果送入绘图 |
| 智解 | 扫描（印刷体公式）或输入题目；按题型在本机生成“解题思路”（方法、编号步骤、注意事项），再显示精确/近似作答；支持示例、按变量求解、历史、分享和送入绘图。**本地规则提纲，不调用云端大模型** |
| 云端 AI（可选） | 自带 API Key，支持 DeepSeek、OpenAI、通义千问、Kimi、智谱、Gemini、Anthropic 预置和自定义 OpenAI 兼容服务；可发文字或图片，返回先思路后作答的结构化讲解。**默认不联网、不上传**；每次发送前弹出确认框，注明目标地址与内容，取消则什么都不发送；API Key 只存本机 |
| 绘图 | 显式 y=f(x) 与隐式 F(x,y)=0；Canvas 渲染；拖拽平移、滚轮/双指缩放、追踪、重置、PNG 导出；自定义函数可用；笔记内嵌小图共用采样引擎 |
| 笔记 | 文字、数学、图形、墨迹四类块；页内变量赋值按顺序代入后续公式与图形；自定义函数可用；自动重算；页面管理；撤销/重做；Markdown/LaTeX 导出 ZIP（含图像资源）；墨迹识别为新数学块并保留原笔迹 |
| 换算 | 长度、质量、温度、面积、体积、时间、速度、角度、数据量、压强、能量、功率；货币基准/缓存/手动汇率与联网更新；复制与分享 |
| 输入工具 | 自研数学键盘（含分式键、max/min，2nd 第二层提供平方、平方根、自定义求导变量 d/d□、不定积分、log_b 等）、粘贴 LaTeX/Markdown、本地语音（Whisper；Web 端约每 5 秒分段边说边识别，Android 端稳定起见采用录音后整段识别）、本地印刷公式（Pix2Text MFR；整图/自动拆分多行/手动拖拽框选并裁剪）、本地手写（CoMER/ink-on）；所有识别先进入可编辑 LaTeX 预览 |
| 导出分享 | 纯文本、LaTeX、行内/块级 Markdown；可切换美元符 / 双美元符与反斜杠括号分隔符；结果卡片 PNG；历史 Markdown/LaTeX；系统分享与下载回退 |
| 形态 | PWA 离线（应用壳预缓存、模型按需下载与管理、新版本更新提示）；深/浅/跟随系统；桌面侧栏与手机顶部标签；Android APK（内置全部离线模型） |

## 快速开始

要求 Node.js 22+、pnpm 10/11。本项目在 Node 24.22.3、pnpm 11.28.5 上开发和验证；`.node-version` 固定 Node 版本，`packageManager` 固定 pnpm 版本。

从 GitHub 克隆后完整构建（首次克隆约 250 MB，主要来自本地模型）：

    git clone https://github.com/Lelandycrain/LeCal.git
    cd LeCal
    pnpm install --frozen-lockfile
    pnpm typecheck
    pnpm test           # 66 个单元测试
    pnpm build          # dist/ + PWA service worker + model-manifest.json

本地开发与预览：

    pnpm dev            # http://127.0.0.1:5173/#/calc
    pnpm test:e2e       # Playwright；默认使用本机 Chrome
    pnpm preview        # http://127.0.0.1:4173

Playwright 配置使用系统 Chrome（channel: chrome）。没有 Chrome 时可运行 “pnpm exec playwright install chromium” 并把环境变量 PW_CHANNEL 设为已安装的浏览器通道。

## 在线使用（GitHub Pages）

在线地址：<https://lelandycrain.github.io/LeCal/>

**Android 版下载：** <https://github.com/Lelandycrain/LeCal/releases/latest>（签名 release APK；网页版左侧栏和手机顶栏也提供“下载 Android 版”入口）

- 推送到 `main` 后，[GitHub Actions](.github/workflows/deploy-pages.yml) 自动执行冻结安装、类型检查、单元测试、Web 构建并部署到 GitHub Pages；不需要保持本机在线。
- 推送 `v*` 标签或手动触发 `.github/workflows/android-release.yml`，GitHub Actions 会在云端构建签名 APK/AAB；标签构建还会把 APK 自动发布到 GitHub Release。签名密钥只存放在 Actions Secrets 中，不随仓库分发。
- 站点使用 hash 路由（`#/calc`、`#/ai` 等），部署在仓库子路径 `/LeCal/` 下。工作区数据保存在访问者浏览器的本机存储中，不上传。
- Web 首次打开时先加载数学引擎，就绪后才注册 Service Worker 并在后台预缓存应用壳，避免公网首次计算被约 145 MB 的预缓存下载拖慢。数学引擎约 8 MB，网络较慢时首次计算可能需要等待数十秒（启动上限 120 秒）；首次访问的离线资源下载量较大，请留意访问速度与 GitHub Pages 流量。
- 构建与部署记录见仓库的 Actions 页面。

## 仓库内容与复现

- 仓库包含：全部源码与测试、`pnpm-lock.yaml` 与 `package.json`、`public/` 下的图标/ONNX Runtime/三套本地模型（约 199 MB）、Android 工程源码与 Gradle Wrapper、文档与截图。
- 不包含生成物：`node_modules`、`dist`、`android/app/build`、`android/.gradle`、`android/app/src/main/assets/public`（由 `cap sync` 复制）以及调试 APK。它们都由上面的命令和下方安卓步骤重新生成。
- 模型权重已随仓库提供，正常情况下不需要执行 `scripts/download-*.ps1`；只有在需要重新下载时使用。

## 离线与模型

Web 构建会预缓存应用壳、字体、数学引擎、手写 ONNX Runtime 与小型运行时资源（约 145 MB，194 项；见 `dist/sw.js` 的 manifest）。语音、扫描和手写权重不在首次预缓存中：

- 模型包保存在 `lecal-models-v1` Cache Storage 中，首次使用对应输入工具时会自动联网读取并缓存；也可以在“设置 → 离线模型”中提前下载或清除，分别约 77.5 MB / 114 MB / 7.2 MB。
- 下载后可断网使用全部计算与识别功能；语音 Worker 与 Pix2Text 使用同一个缓存名与同一份模型清单。
- 为避免公网首次计算超时，Web 会等数学引擎启动完成后再注册 Service Worker；预缓存随后在后台进行，完成后仍可离线使用。
- 发现新的 Service Worker 时，页面底部会出现“LeCal 有新版本可用”提示；点“立即更新”后刷新，本机数据不受影响。
- Android APK 内置全部离线模型（语音 Whisper、扫描 Pix2Text、手写 CoMER），不依赖 Web Service Worker（原生端不注册 SW，避免重复缓存），也不需要联网下载模型。
- 关闭语音、扫描或手写面板时会释放对应模型内存，避免多个大模型同时常驻 Android WebView。

模型放在 `public/models`，来源、许可证据与风险见 [public/models/NOTICE.md](public/models/NOTICE.md)。下载脚本在 `scripts/download-*.ps1`，本机直连 Hugging Face / GitHub 不稳定时使用了 hf-mirror 与 ghproxy 镜像。

当前限制：

- Web 端语音约 5 秒一段“边说边识别（分段）”，不是模型级流式；Android 端使用录音后整段识别（旧 WebView 中反复分段推理会使渲染进程崩溃），首次推理可能需要数十秒；
- 扫描的自动拆分只依据横向墨迹投影，适合多行题式；并排公式、拍歪、复杂背景需要手动框选，手写照片请用“手写”输入；
- 识别在 WASM 上单线程运行，首次加载与推理耗时取决于设备；目标真机上的性能与稳定性仍需进一步验收（见验证状态）；
- “智解”的思路是按题型规则生成的本地方法提纲，不是云端大模型；它不理解中文应用题的叙述，扫描也只识别印刷体公式，需要先把题意提炼成数学表达式；需要整题图片/文字理解时可选用“云端 AI”，但必须由用户自行配置 API Key，并逐次确认发送；
- 云端 AI 尚未用真实厂商 API Key 做端到端验证（只用本地模拟接口覆盖了请求格式与确认流程）；部分厂商的浏览器端 CORS 策略、模型是否支持图片输入、不同地区网络可达性与计费以各服务商为准，可能需要填写兼容中转地址；
- CoMER 权重再分发许可尚不明确，v1.3 仍内置了手写模型；公开发布前需替换或取得授权。

## 数学约定

- 计算区百分比：加减右侧的百分数相对左值（如 200+10%=220）；求解/绘图/笔记中的 % 是 /100；
- 角度：DEG/RAD 同时影响数值与符号三角；默认 RAD，可在设置或页面切换；双曲不受影响；显式度数总是按度数解释；
- 计算优先级：函数/括号 > 阶乘 > 乘方（右结合）> 一元负号 > 乘除（隐式乘法与显式同级、左结合）> 加减；
- 内部 32 位十进制精度，默认显示 14 位有效数字（设置中可选 10/12/14），默认求解包含复数解；极大/极小值使用科学记数法；
- 旧版保存了 DEG、12 位有效数字且默认不含复数解的工作区，在升级后会一次性迁移到新默认；已经自定义过的设置、公式和笔记不受影响；
- 精确/近似由结果类型决定，能确认是有限小数时用 =，其余用 ≈；复数结果以 a+bi 展示并区分实数/复数解；
- 单字母后接括号默认按隐式乘法处理（如 x(y+1)）；只有该字母已保存为自定义函数时，才按函数调用求值。未定义的 `f(3)` 会按乘法/符号处理，不会报“未知函数”；
- 自定义函数定义（`f(x)=…`、`g(x,y)=…`）保存在本机并跨页面共用：可在计算页输入定义后按等号保存，也可从输入工具栏的“函数”面板管理。支持参数代入、函数互相调用，并可用于求导与方程求解；函数名不能与 e、i、P、C、D 冲突，参数只能是单个字母且不能使用 e/i；
- 任意底数对数用 `\log_b(x)`（键名 `log_b`）输入，例如 `\log_2(8)=3`；
- 无法符号求解时明确提示，不伪造解析结果；计算/识别全部在本机 Worker/本机执行。

## 技术架构

- React 19 + TypeScript + Vite 8 + React Router（hash 路由，适配静态托管与 Android 资产）+ Zustand
- MathLive 负责自然输入；Compute Engine 解析/数值与部分微积分；Nerdamer 负责符号化简、方程/方程组求解；KaTeX 显示静态公式
- 数值/CAS/图形采样在 src/math/math.worker.ts；用户函数在 src/math/userFunctions.ts 中做定义解析、参数替换、循环检测后再进入引擎
- 绘图是自研 Canvas 渲染与采样；隐式关系使用 marching squares
- Pix2Text-MFR（pix2text-mfr-web）做印刷公式 OCR；ink-on 的 CoMER ONNX 模型做手写；扫描裁剪/自动拆分在 src/input/scanCrop.ts
- 语音在 src/input/asr.worker.ts（Transformers.js 加载本地 Whisper，Web 端分段实时追加）
- 状态保存在 IndexedDB（设置、历史、草稿、页面、图形、自定义函数、云端 AI 配置与 API Key）；应用壳离线由 Workbox 缓存
- 云端 AI 在 `src/lib/aiSolver.ts`（OpenAI/Anthropic/Gemini 三种协议、JSON 解析与 LaTeX 修复）、`src/lib/aiImage.ts`（图片压缩）与 `src/pages/CloudAiPage.tsx`（确认与结果界面）；每次发送前必须经过确认弹窗
- 程序员计算器的纯逻辑在 `src/lib/programmer.ts`（BigInt 字长掩码、补码、进制解析与格式化、位运算、表达式优先级），界面在 `src/pages/ProgrammerPage.tsx`
- PWA 模型清单由 vite.config.ts 在构建时扫描 public/models 生成 model-manifest.json；模型按需下载逻辑在 src/lib/modelPacks.ts；更新提示在 src/app/pwaUpdate.ts

    src/
      app/         路由、壳层、主题、设置/历史/分享入口、PWA 更新检测
      components/  结果面板、复制菜单、分享、模态框、离线模型管理、更新横幅、分步思路卡片
      input/       MathField、MathKeypad、函数面板与语音/扫描/手写面板、裁剪检测
      math/        API 契约、百分比重写、用户函数、Nerdamer 适配、数学 Worker、绘图采样、分步思路生成（solutionGuide）与测试
      notes/       变量代入、内嵌图形、墨迹画布
       pages/       计算、程序员、求解、智解、云端 AI、绘图、笔记、换算
      lib/         格式导出、平台适配、模型包下载与缓存、云端 AI 客户端、图片压缩、程序员计算核心
      store/       Zustand 持久状态、提示
    public/
      models/      本地模型、NOTICE
      ort/         手写模型需要的 ONNX Runtime WASM
      icons/       PWA 图标
    android/       Capacitor 生成的安卓工程
    docs/          截图、发布与隐私说明
    tests/         Playwright 端到端测试

## 安卓构建

需要 JDK 21（AGP 9.4 的 Camera 模块要求 Java 21 工具链）、Android SDK Platform 37 与 Build-Tools 37.0.0（Gradle 还会自动补 Build-Tools 36.0.0）。在 PowerShell 中设置 `JAVA_HOME` 与 `ANDROID_HOME` 后，从仓库根目录构建：

    pnpm build
    pnpm cap:sync        # 同步 Web 构建到 Android assets（包含全部离线模型）
    $env:JAVA_HOME = "<JDK 21>"
    $env:ANDROID_HOME = "<Android SDK>"
    cd android
    .\gradlew.bat :app:assembleDebug

APK 按 versionName 命名：本机自用下载的签名发布包位于 `android/app/build/outputs/apk/release/LeCal-1.3.apk`；调试包额外带 `-debug` 后缀，位于 `android/app/build/outputs/apk/debug/LeCal-1.3-debug.apk`，不要把它当作正式安装包分发。AAB 是上架应用商店用的发布格式（当前为 `app-release.aab`），不能直接安装到手机。本项目自带的 Gradle Wrapper 指向 Gradle 9.8.2 镜像（腾讯云），因为当前网络从 services.gradle.org 跳转 GitHub 时不可达；在外部环境可以改回官方地址。

> 说明：v1.2 起 `pnpm cap:sync` 会把 `dist` 里的语音、扫描、手写模型全部复制进 Android assets，这是有意为之（个人自用，模型全部内置、离线可用），APK 约 223 MB。v1.1 尝试过的 Android 模型按需下载已撤回。

构建类型说明：

- **debug**：调试构建，带调试能力、未做 R8 优化，仅供开发测试；文件自动带 `-debug` 后缀，不要发给普通用户。
- **release**：经过 R8 压缩优化并用上传密钥签名，是给用户下载安装的 APK（`LeCal-<版本号>.apk`）。
 - **AAB**：Android App Bundle，上传给应用商店发布用；商店会按设备拆分生成 APK。它不能直接安装到手机，普通用户也不需要下载。v1.2 起重新把语音与扫描模型内置，release APK 约 223 MB、AAB 约 223 MB；项目仅个人自用，不上架应用商店。

权限：INTERNET（Web 版首次加载/按需下载离线模型、在线汇率、可选云端 AI；Android 核心计算与识别可完全离线）、RECORD_AUDIO + MODIFY_AUDIO_SETTINGS（本地录音）、CAMERA（WebView 媒体请求与扫描入口）、VIBRATE（触觉反馈）；不申请存储、通讯录或位置权限。

正式签名、AAB 构建、上架文案、隐私说明与发布检查清单见 [docs/RELEASE.md](docs/RELEASE.md) 与 [docs/PRIVACY.md](docs/PRIVACY.md)。仓库不包含生产签名密钥；`android/keystore.properties` 已在忽略列表中，示例见 `android/keystore.properties.example`。

## 验证状态

- 单元测试：`pnpm test`，66 项全部通过（数学核心、百分号/角度/复数/解方程/不等式、根的化简与排序、绘图采样、语音解析与同音字纠正、音频静音检测/归一化、格式导出、OCR 结果归一化、用户函数、扫描裁剪检测、智解思路生成、默认设置迁移、键盘模板检查、云端 AI 三种协议与 JSON 修复、程序员计算器的字长/补码/六种位运算/四种移位模式/进位/优先级）。
- 端到端：Playwright 12 项通过（计算+复制+分享+历史；求解→画图→笔记→换算；LaTeX/语音面板插入；自定义函数与任意底数对数 UI；扫描手动框选与多公式控件；设置中的离线模型包下载；智解先思路后作答与扫描入口顺序；网页 Android 下载链接与 RAD/14/复数默认值；分式、min、2nd 第二层与求和 5050 输入；云端 AI 确认前不发送、确认后请求头与结构化结果渲染；程序员计算器的进制切换、补码、位翻转、按位与与键盘输入；NAND/NOR、四种移位模式、进位位与记忆按钮）。
- PWA 离线：预缓存 194 项（约 145 MB，应用壳+数学引擎+ONNX Runtime，不含语音/扫描/手写权重）；从“设置 → 离线模型”下载三包后，断网重载仍可计算 2+3×4=14。断网扫描测试中，Pix2Text 从 `fixtures/scan-xplus1.png` 识别出 `x + 1 = 2`。
- 本地模型：Chrome 中分别验证过 Whisper、Pix2Text 与 CoMER 推理。用 Windows SAPI 合成语音在 Chrome 假麦克风中测试：最终采用 greedy 解码并加入同音字纠正后，模型输出的“2的6指方”“x的平方減5x加6等率0”分别解析为 `2^{6}`、`x^{2}-5x+6=0`，“3分之1加0.25”解析为分式；更大的 beam search 反而把“减五”识别成“簡物”，已回退。静音检测、音量归一化与 Android WebView 中的模型加载尚未在真实手机上验证；真实麦克风语音的 Web 分段识别还需要在目标设备上做人工听写验收。
- 安卓模拟器（MI 9 / Android 9 / 系统 WebView Chrome 104）：安装最终调试 APK 后通过 WebView 调试协议验证了计算 2+3×4=14、定义 `f(x)=x^2` 后 `f(3)=9`、`log_b` 键与 `log_2(8)=3`、求解页返回计算页的返回键；Pix2Text 从测试图识别出 `x + 1 = 2`（首次约 39 秒，含加载模型）；Whisper 单次识别可完成（模拟器静音环境下约 79 秒，得到“啊”等占位转写，非真实语音准确率）。**该旧 WebView（Chrome 104 / 模拟器）的渲染进程在反复/重负载 WASM 推理时出现 native crash（SIGTRAP）；因此 Android 端语音采用单次整段识别，但扫描/语音后长时间重负载的稳定性仍需在真实设备或更新 WebView 上复测。** 实体设备、相机权限弹窗，以及手写的 WebView 实测尚未完成。
- 安卓发布包：v1.3 本地 release APK 222,651,361 字节（约 212.3 MiB；`apksigner` v2 验证 CN=LeCal；包名 `app.lecal.calculator`，versionCode 4 / versionName 1.3）、AAB 223,176,472 字节（约 212.8 MiB），模型条目 24 个，覆盖 `comer`、`pix2text-mfr-1.5`、`whisper-base` 全部三类模型（v1.1 曾缩小到只剩 `comer`，v1.2 已撤回）。Gradle 旧中间目录可能报 AccessDenied：`gradlew --stop` 并删除 `android/app/build/intermediates/assets` 后重建即可。
- 自动发版：`.github/workflows/android-release.yml` 已在 GitHub Actions 上实测通过（手动 `workflow_dispatch` 只构建；`v1.1`、`v1.2`、`v1.3` 标签自动发布 Release，v1.3 标签 run 52494643252 全步骤成功）。签名密钥只存放在 Actions Secrets（`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`）。首次运行时修复了三处 CI 问题：`setup-android` 默认 `tools` 包已失效（改为 `packages: ''`）、Linux 上 `gradlew` 无可执行位（构建前 `chmod +x`）、API 37 包名应为 `platforms;android-37.0`。
- 最新发布：[v1.3](https://github.com/Lelandycrain/LeCal/releases/tag/v1.3) 附件 `LeCal-1.3.apk`（222,651,349 字节，SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`，由 CI 用 GitHub Secrets 中的密钥签名构建，全部模型内置）；[v1.2](https://github.com/Lelandycrain/LeCal/releases/tag/v1.2)、[v1.1](https://github.com/Lelandycrain/LeCal/releases/tag/v1.1)、[v1.0](https://github.com/Lelandycrain/LeCal/releases/tag/v1.0) 保留旧包。
- 线上站点：<https://lelandycrain.github.io/LeCal/> 已部署 v1.3 构建（主 JS 含 `LeCal v1.3`、`/programmer` 与 NAND 等新功能）。
- 干净克隆复现（较早的提交 0d199dd）：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm exec cap sync android` 与 Gradle `assembleDebug` 曾全部成功；该提交的树哈希为 `fe18edd7ef30f7261cd9afa539e68b5db8775c9c`。

## 尚未覆盖 / 后续

以下不在当前验证范围内，发布前应继续处理：

- 云端 AI 的真实厂商联调（当前只验证了协议格式、确认流程与模拟接口；需要用户提供 API Key 后实测，并确认各厂商 CORS 与图片模型）；
- 安卓实体设备/新版本 WebView 的完整回归（触控、相机与麦克风权限弹窗、语音/扫描/手写在 WebView 中的性能与内存稳定性）；
- 应用商店上架不在当前计划内（个人自用），v1.2 通过 GitHub Release 分发；若将来公开发布，仍需处理隐私政策联系方式与 CoMER 再分发许可；
- CoMER 权重的公开再分发许可（见 NOTICE，CoMER 是发布阻塞项；Pix2Text 为 MIT，Whisper 权重为 Apache-2.0）；
- 真正模型级的流式语音（当前 Web 为分段准实时）、扫描透视校正与并排多列自动拆分。

完整的待办与发布前清单见 [REMAINING_TASKS.md](REMAINING_TASKS.md)。
