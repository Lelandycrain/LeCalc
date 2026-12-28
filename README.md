# LeCal · 全功能数学工作台

代码仓库：<https://github.com/Lelandycrain/LeCal>（公开）。模型权重已包含在仓库中，克隆后无需再执行下载脚本。

LeCal 是一款本地优先的数学工作台：同一套 React/TypeScript 前端既作为可安装的 Web PWA 运行，也通过 Capacitor 打包为 Android 应用。它把自然书写计算、符号求解、二维绘图、数学笔记、单位换算、本地语音/扫描/手写输入，以及 Markdown/LaTeX 导出与分享整合在一起。

视觉方向是“纸感数学工作室”：暖纸浅色 / 墨蓝深色、柿子橙强调、Noto Sans SC 界面字、LXGW WenKai 笔记标题与 STIX 数学排版，全部随应用自托管。

![计算页浅色桌面端](docs/screenshots/calc-light.png)

| 求解 | 绘图 |
| --- | --- |
| ![求解页](docs/screenshots/solver.png) | ![绘图页](docs/screenshots/graph.png) |
| ![笔记页](docs/screenshots/notes.png) | ![手机深色计算页](docs/screenshots/calc-mobile-dark.png) |

语音面板与结果分享卡片：[voice-panel.png](docs/screenshots/voice-panel.png)、[share-sheet.png](docs/screenshots/share-sheet.png)。

## 功能

| 模块 | 已实现 |
| --- | --- |
| 计算 | MathLive 自然书写；基础/科学键盘；三角、双曲、对数、幂根、阶乘、π/e/i、EE、Rand、内存、角度、括号与百分号；数值/复数/自由变量；实时结果、精确/近似切换、历史与回填 |
| 求解 | 方程、不等式、不等式组、方程组、求导、不定/定积分、极限、求和/连乘、含参表达式；精确形式 + 可选复数解；示例与变量选择；结果送入绘图 |
| 绘图 | 显式 y=f(x) 与隐式 F(x,y)=0；Canvas 渲染；拖拽平移、滚轮/双指缩放、追踪、重置、PNG 导出；笔记内嵌小图共用采样引擎 |
| 笔记 | 文字、数学、图形、墨迹四类块；页内变量赋值按顺序代入后续公式与图形；自动重算；页面管理；撤销/重做；Markdown/LaTeX 导出 ZIP（含图像资源）；墨迹识别为新数学块并保留原笔迹 |
| 换算 | 长度、质量、温度、面积、体积、时间、速度、角度、数据量、压强、能量、功率；货币基准/缓存/手动汇率与联网更新；复制与分享 |
| 输入工具 | 自研数学键盘、粘贴 LaTeX/Markdown、本地语音（Whisper）、本地印刷公式（Pix2Text MFR）、本地手写（CoMER/ink-on）；所有识别先进入可编辑 LaTeX 预览 |
| 导出分享 | 纯文本、LaTeX、行内/块级 Markdown；可切换美元符 / 双美元符与反斜杠括号分隔符；结果卡片 PNG；历史 Markdown/LaTeX；系统分享与下载回退 |
| 形态 | PWA 离线；深/浅/跟随系统；桌面侧栏与手机顶部标签；Android APK |

## 快速开始

要求 Node.js 22+、pnpm 10/11。本项目在 Node 24.22.3、pnpm 11.28.5 上开发和验证；`.node-version` 固定 Node 版本，`packageManager` 固定 pnpm 版本。

从 GitHub 克隆后完整构建（首次克隆约 250 MB，主要来自本地模型）：

    git clone https://github.com/Lelandycrain/LeCal.git
    cd LeCal
    pnpm install --frozen-lockfile
    pnpm typecheck
    pnpm test           # 27 个单元测试
    pnpm build          # dist/ + PWA service worker

本地开发与预览：

    pnpm dev            # http://127.0.0.1:5173/#/calc
    pnpm test:e2e       # Playwright；默认使用本机 Chrome
    pnpm preview        # http://127.0.0.1:4173

Playwright 配置使用系统 Chrome（channel: chrome）。没有 Chrome 时可运行 “pnpm exec playwright install chromium” 并把环境变量 PW_CHANNEL 设为已安装的浏览器通道。

## 仓库内容与复现

- 仓库包含：全部源码与测试、`pnpm-lock.yaml` 与 `package.json`、`public/` 下的图标/ONNX Runtime/三套本地模型（约 199 MB）、Android 工程源码与 Gradle Wrapper、文档与截图。
- 不包含生成物：`node_modules`、`dist`、`android/app/build`、`android/.gradle`、`android/app/src/main/assets/public`（由 `cap sync` 复制）以及调试 APK。它们都由上面的命令和下方安卓步骤重新生成。
- 模型权重已随仓库提供，正常情况下不需要执行 `scripts/download-*.ps1`；只有在需要重新下载时使用。

## 离线与模型

Web 构建会把应用壳、字体、数学引擎、ONNX Runtime、三个模型全部放进 Workbox 预缓存（约 344 MB；见 dist/sw.js 的 manifest）。这意味着：

- 第一次在线加载需要下载这些资源，随后 Service Worker 安装完毕即可断网使用全部计算与识别功能；
- 在浏览器 DevTools 的 Cache Storage 中可以看到模型文件被预缓存；
- Android APK 直接内置同一份资源，不依赖 Web Service Worker（原生端已禁用 SW 注册，避免重复缓存）。

模型放在 public/models，来源、大小与许可说明见 [public/models/NOTICE.md](public/models/NOTICE.md)。下载脚本在 scripts/download-*.ps1；本机直连 Hugging Face / GitHub 不稳定时使用了 hf-mirror 与 ghproxy 镜像，脚本已记录实际地址。

当前限制：

- 语音是“录音 → 本机 Whisper 识别 → 可编辑转写与公式预览”，不是实时流式识别；
- 扫描一次处理一张图片中的单条公式，没有自动裁剪、多公式检测或手写照片识别；
- CoMER 权重的再分发许可尚不明确，公开发布前需替换或取得授权；
- 首次加载任一识别模型需要数秒到数十秒，WASM 单线程推理；安卓真机表现尚待在目标设备验证。

## 数学约定

- 计算区百分比：加减右侧的百分数相对左值（如 200+10%=220）；求解/绘图/笔记中的 % 是 /100；
- 角度：DEG/RAD 同时影响数值与符号三角；双曲不受影响；显式度数总是按度数解释；
- 计算优先级：函数/括号 > 阶乘 > 乘方（右结合）> 一元负号 > 乘除（隐式乘法与显式同级、左结合）> 加减；
- 内部 32 位十进制精度，默认显示 12 位有效数字（设置中可选 10/12/14）；极大/极小值使用科学记数法；
- 精确/近似由结果类型决定，能确认是有限小数时用 =，其余用 ≈；复数结果以 a+bi 展示并区分实数/复数解；
- 无法符号求解时明确提示，不伪造解析结果；计算/识别全部在 Worker/本机执行。

## 技术架构

- React 19 + TypeScript + Vite 8 + React Router (hash 路由，适配静态托管与 Android 资产) + Zustand
- MathLive 负责自然输入；Compute Engine 解析/数值与部分微积分；Nerdamer 负责符号化简、方程/方程组求解；KaTeX 显示静态公式
- 数值/CAS/图形采样在 src/math/math.worker.ts；语音在 src/input/asr.worker.ts（Transformers.js 加载本地 Whisper）
- 绘图是自研 Canvas 渲染与采样；隐式关系使用 marching squares
- Pix2Text-MFR（pix2text-mfr-web）做印刷公式 OCR；ink-on 的 CoMER ONNX 模型做手写
- 状态保存在 IndexedDB（设置、历史、草稿、页面、图形）；应用壳离线由 Workbox 缓存

    src/
      app/         路由、壳层、主题、设置/历史/分享入口
      components/  结果面板、复制菜单、分享、模态框、公式
      input/       MathField、MathKeypad、MathInputTools 与语音/扫描/手写面板、语音解析器
      math/        API 契约、百分比重写、Nerdamer 适配、数学 Worker、绘图采样与测试
      notes/       变量代入、内嵌图形、墨迹画布
      pages/       计算、求解、绘图、笔记、换算
      lib/         格式导出（Markdown/LaTeX/ZIP）、平台适配（剪贴板/分享/振动）
      store/       Zustand 持久状态、提示
    public/
      models/      本地模型、NOTICE
      ort/         手写模型需要的 ONNX Runtime WASM
      icons/       PWA 图标
    android/       Capacitor 生成的安卓工程
    tests/         Playwright 端到端测试

## 安卓构建

需要 JDK 21（AGP 9.4 的 Camera 模块要求 Java 21 工具链）、Android SDK Platform 37 与 Build-Tools 37.0.0（Gradle 还会自动补 Build-Tools 36.0.0）。在 PowerShell 中设置 `JAVA_HOME` 与 `ANDROID_HOME` 后，从仓库根目录构建：

    pnpm build
    pnpm exec cap sync android
    $env:JAVA_HOME = "<JDK 21>"
    $env:ANDROID_HOME = "<Android SDK>"
    cd android
    .\gradlew.bat :app:assembleDebug

生成的调试 APK 位于 android/app/build/outputs/apk/debug/app-debug.apk。本项目自带的 Gradle Wrapper 指向 Gradle 9.8.2 镜像（腾讯云），因为当前网络从 services.gradle.org 跳转 GitHub 时不可达；在外部环境可以改回官方地址。

权限：INTERNET（最初加载/在线汇率，核心与模型均离线）、RECORD_AUDIO + MODIFY_AUDIO_SETTINGS（本地录音）、CAMERA（WebView 媒体请求与扫描入口）；不申请存储、通讯录或位置权限。

## 验证状态

- 单元测试：pnpm test，27 项全部通过（数学核心、百分号/角度/复数/解方程/不等式、绘图采样、语音解析、格式导出、OCR 结果归一化）。
- 端到端：Playwright 3 项通过（计算+复制+分享+历史；求解→画图→笔记→换算；LaTeX/语音面板插入），最终构建上重新运行通过。
- PWA 离线：首次加载完成 Service Worker 预缓存（208 项、约 344 MB，包含 Whisper / Pix2Text / CoMER 模型）后，断网重载仍可计算 2+3×4=14；缓存检查确认三类模型均已进入 Cache Storage。
- 本地模型：在 Chrome 中分别验证 Whisper 空白音频推理、Pix2Text 从测试图片识别出公式、CoMER 从手写笔画识别出公式；识别结果均经过可编辑预览。扫描与手写模型是在 Vite 开发服务器下完成推理验证的，最终离线资源打包通过上述 PWA 缓存检查间接确认。
- 安卓：调试 APK 构建成功，大小 238,210,051 字节（约 227 MB）；包名为 app.lecal.calculator，minSdk 26、targetSdk 37；v2 签名校验通过；APK 内已核对包含 Whisper、Pix2Text、CoMER 模型文件与 PWA 图标；清单权限为 INTERNET、RECORD_AUDIO、MODIFY_AUDIO_SETTINGS、CAMERA、VIBRATE。尚未在模拟器或实体安卓设备上安装操作，触控、麦克风权限弹窗和 WebView 识别性能留待真机验证。
- 干净克隆复现：在独立临时目录克隆提交 `0d199dd` 后，`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`（27 项）、`pnpm build`、`pnpm exec cap sync android` 与 Gradle `assembleDebug` 全部成功；APK 为 238,210,035 字节，同样包含三套模型资源；克隆的 Git 树哈希与源仓库一致（`fe18edd…`）。

## 尚未覆盖 / 后续

以下项目不在当前实现中，需在后续迭代补齐，而不是假装已有：

- 用户自定义函数 f(x)=… 的求值与对应键位（当前自由变量、方程与表达式均可用，但未知函数会报错）；
- 任意底数 log_b 的独立键盘入口（可用换底公式 ln(x)/ln(b) 输入）；
- 录音的实时流式转写、扫描图片的自动裁剪/多公式拆分；
- 仿真器/真机上的完整安卓自动化回归与正式签名上架包（当前为调试 APK）；
- CoMER 权重和 Pix2Text 模型权重的公开再分发许可核对。

完整的待办、发布前事项和下一轮优先级见 [REMAINING_TASKS.md](REMAINING_TASKS.md)。
