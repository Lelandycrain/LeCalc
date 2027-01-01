# LeCalc · 全功能数学工作台

**语言 / Languages：** 简体中文 | [English](README.en.md)

在线使用（GitHub Pages）：<https://lelandycrain.github.io/LeCalc/>。代码仓库：<https://github.com/Lelandycrain/LeCalc>（公开）。模型权重已包含在仓库中，克隆后无需再执行下载脚本。

LeCalc 是一款本地优先的数学工作台：同一套 React/TypeScript 前端既作为可安装的 Web PWA 运行，也通过 Capacitor 打包为 Android 应用。它把自然书写计算、程序员进制与位运算、符号求解、二维绘图、统计与回归、矩阵与向量、数据表格、换算与科学工具、数学笔记、本地扫描/手写输入、可选的云端 AI，以及 Markdown/LaTeX 导出与分享整合在一起，工作区也按这个顺序排列。README 提供简体中文与英文两个版本（`README.md` / `README.en.md`），页首与页尾都可以切换。

> **v1.14 更名说明**：项目、应用名称、仓库与发布物已统一改为 **LeCalc**，Android 包名改为 `app.lecalc.calculator`，APK 改为 `LeCalc-<版本号>.apk`，仓库与在线地址改为 `/LeCalc/`。由于 Android 包名变更，v1.14 在系统中是新的应用身份：不能覆盖安装 v1.13 及更早版本，旧版与其数据会保留但不会自动迁移；v1.14 的 Web 端会在首次启动时把旧名称下的笔记、历史与设置迁移到新存储（含旧记录中的品牌文字）。签名继续使用原上传密钥，其证书显示名没有更换。

视觉方向是“纸感数学工作室”：暖纸浅色 / 墨蓝深色、柿子橙强调、Noto Sans SC 界面字、LXGW WenKai 笔记标题与 STIX 数学排版，全部随应用自托管。

## 工作区与导航

桌面侧栏与手机菜单中的工作区固定为：**计算 → 程序员 → 求解 → 绘图 → 统计 → 矩阵与向量 → 数据表格 → 工具 → 笔记 → 云端 AI**。桌面侧栏的工作区列表独立滚动，底部的“下载 Android 版 / 历史记录 / 设置 / 版本号”始终固定可见；手机端仍为“计算、程序员”两个主标签加菜单。

- **工具**：原“换算”与“科学工具”合并为一个工作区，内含“换算”（18 项）与“科学与数学”（7 项）两个页签；旧地址 `/convert` 自动跳到 `/tools`，页签选择与各自输入在本机保留。RndFix、随机整数、多语句 / A–F 寄存器、运算验证与换算中重复的进制转换已移除；进制转换统一由“程序员”提供。
- **历史**：只记录有明确提交动作并产生结果的来源：计算、程序员、求解、云端 AI；筛选顺序与侧栏一致（全部、计算、程序员、求解、云端 AI）。绘图、统计、矩阵与向量、数据表格、工具与笔记在各自工作区内即时求值并保存输入或结果，不写入全局历史；换算页签也明确提示这一点。

以下截图按左侧工作区标签顺序排列（计算 → 程序员 → 求解 → 绘图 → 统计 → 矩阵与向量 → 数据表格 → 工具 → 笔记 → 云端 AI），全部使用统一的浅色主题；最后的手机端截图同样为浅色。

| 计算 | 程序员 |
| --- | --- |
| ![计算页浅色桌面端](docs/screenshots/calc-light.png) | ![程序员计算器](docs/screenshots/programmer.png) |
| 求解（含可展开的本地解题思路） | 绘图 |
| ![求解页](docs/screenshots/solver.png) | ![绘图页](docs/screenshots/graph.png) |
| 统计 · 数据与回归 | 统计 · 概率分布 |
| ![统计页数据与回归](docs/screenshots/stats.png) | ![统计页概率分布](docs/screenshots/stats-distribution.png) |
| 矩阵与向量 · 矩阵 | 矩阵与向量 · 向量 |
| ![矩阵与向量页矩阵运算](docs/screenshots/matrix.png) | ![矩阵与向量页向量运算](docs/screenshots/matrix-vector.png) |
| 数据表格 · 编辑 | 数据表格 · 选中公式 |
| ![数据表格编辑公式](docs/screenshots/table.png) | ![数据表格选中公式](docs/screenshots/table-selected.png) |
| 工具 · 换算 | 工具 · 科学与数学（度分秒） |
| ![工具换算页](docs/screenshots/convert.png) | ![工具科学与数学页](docs/screenshots/tools.png) |
| 工具 · 极坐标 | 工具 · 复数 |
| ![工具极坐标](docs/screenshots/tools-polar.png) | ![工具复数](docs/screenshots/tools-complex.png) |
| 笔记 | 云端 AI |
| ![笔记页](docs/screenshots/notes.png) | ![云端 AI 页](docs/screenshots/cloud-ai.png) |
| 手机端（390×844，浅色） | |
| ![手机端计算页](docs/screenshots/calc-mobile.png) | |

结果分享卡片：[share-sheet.png](docs/screenshots/share-sheet.png)。

## 功能

| 模块 | 已实现 |
| --- | --- |
| 计算 | MathLive 自然书写；始终显示数学键盘（不再有基础/科学切换；科学键分三角、对数、幂根、微积分、函数、变量、符号七类；π、e 位于六列运算工具行，i、∞、° 收在“符号”页；2nd 在三角切换反函数、在变量切换希腊字母，分类、工具行与 2nd 不重复按键）；三角/双曲、常用与任意底数 `log_b` 对数、指数、幂根、阶乘、π/e/i、EE、Rand、内存、角度、括号与百分号；用户自定义函数 `f(x)=…`（单/多参数、可互相调用、跨计算/求解/绘图/笔记，会提示参数个数与循环错误；可分别保存多个函数并组合如 `f(x^2)`、`[f(x)]^2`、`g(f(x))`；函数面板内置数学键盘，可直接触控输入、保存，插入调用后回到页面输入框）；数值/复数/自由变量（e 恒为自然常数，变量页不含 e/i，函数名和参数也禁止 e/i）；实时结果、精确/近似切换、历史与回填；数值显示格式可设为自动/科学/工程（只改变屏幕显示，复制与历史保持原文本）；内存寄存器 MS / M+ / M− / MR / MC（浮层可点击、空内存 M− 得负数、支持科学记数法）；小数点键紧跟在 0 后；复制格式菜单在结果面板上层展开，可直接选择格式；LaTeX 函数下标/上标（如 `\log_8(8)`、`\sin^2(x)`）也能正确解析；支持多重积分及“积分号后立刻写微分”的迭代写法（如 `∫₀¹ dx ∫₀^((1-x)/2) dy ∫₀^(1-x-2y) z dz = 1/48`） |
| 程序员 | HEX / DEC / OCT / BIN 四种进制同步显示与输入切换；QWORD / DWORD / WORD / BYTE（64 / 32 / 16 / 8 位）字长；补码负数显示；AND / OR / XOR / NOT / NAND / NOR 全部位运算；四种移位模式（算术、逻辑、旋转循环、带进位旋转，进位位可见且可手动切换）；`<<` / `>>` 接移位数之外，另有“左移 1 位 / 右移 1 位”的即时单步移位；+ − × ÷ MOD、括号与运算优先级；有符号除法/取模向零截断；可点击位视图；四种进制一键复制；多槽记忆（MS、M+、M−、MR、MC，记忆列表可逐条读取/删除）与计算历史；进制、字长、移位模式、进位、记忆和历史刷新后保留；Ctrl+M/P/Q/R/L 快捷键、N/O = NAND/NOR；64 位整数用 BigInt 精确计算 |
| 求解 | 方程、不等式、不等式组、方程组、求导、不定/定积分、极限、求和/连乘、含参表达式；精确形式 + 可选复数解（默认开启）；实数根会化简、去重并按大小排序；示例与变量选择；已定义函数自动代入；支持扫描（印刷体公式）输入，多行 OCR 方程组会过滤标题/乱码行并整理为 `cases`；提供“三元方程组”示例；输入区可一键插入方程组 cases 模板（默认两行；用“添加方程行”或 Ctrl/⌘+Enter 继续加行，空占位行自动忽略，按 Tab 切换占位），多重积分会按嵌套积分正确计算（也支持提前写微分的记号）；侧栏提供比例式工具（A:B = X:D 或 A:B = C:X，输入三个已知项求 X）；结果送入绘图；结果下方可按需展开“解题思路”（方法、编号步骤、注意事项，**本地规则提纲，不调用云端大模型**）。原独立的本地分步求解页已合并到本工作区 |
| 绘图 | 显式 y=f(x) 与隐式 F(x,y)=0；Canvas 渲染；拖拽平移、滚轮/双指缩放、追踪、重置、PNG 导出；自定义函数可用；笔记内嵌小图共用采样引擎；提供屏幕数学键盘（含科学函数、关系符号与 2nd），点击表达式后可键盘输入，"键盘"工具按钮可重新聚焦活动表达式；键盘固定在独立区块（不随曲线列表移动），表达式列表内部滚动；追踪同时显示所有可见曲线在该 x 处的标记与读数（显式函数插值、隐式关系求全部交点），移动指针即可更新；提供“坐标图 / 函数表格”切换：表格用最多两个已定义单参数函数，按起始 x、结束 x、步长生成数值表（单函数最多 45 行，双函数最多 30 行），并可在表格视图打开函数面板 |
| 统计 | 独立工作区 `/stats`（手机在菜单中）；“数据与回归”支持单变量/双变量与可选频数（单变量最多 160 个 x，带频数 80 行；双变量 80 行，带频数 53 行），输出总数、总和、平方和、均值、总体/样本方差与标准差、最小值、四分位数、中位数、最大值，双变量另给样本协方差与相关系数；回归支持线性、二次、对数、指数 `a·e^(bx)`、指数 `a·b^x`、乘方、逆 7 类，含加权拟合、方程、系数与决定系数 R²；“概率分布”支持二项分布（PMF/CDF）、正态分布（密度/区间概率/分位数）、泊松分布（PMF/CDF），离散 x 最多 45 个；数据、回归类型、分布类型与参数随本机存储保留 |
| 矩阵与向量 | 独立工作区 `/matrix`（手机在菜单中）；“矩阵”支持 A±B、A×B、kA、Aᵀ、det(A)、A⁻¹ 与 n 阶单位矩阵（1–4 阶，矩阵最多 4×4；每行一行，空格/逗号分列，换行或分号分行，错误提示行号）；“向量”支持 2D/3D 的 A±B、kA、数量积、叉积（仅 3D）、模长、单位向量与夹角（按角度设置以 RAD/DEG 显示）；结果用 KaTeX 矩阵排版；输入、页签与运算随本机存储保留 |
| 数据表格 | 独立工作区 `/table`（手机在菜单中）；初始 45 行 × 5 列（A–E），可用“添加 10 行 / 添加 1 列”扩展至最多 200 行 × 26 列（A–Z），清空/示例仍重置为 45×5；网格显示计算结果、上方编辑栏编辑原始数字或公式；支持 `+ − * / ^`、括号、相对/绝对引用（`$` 锁定行或列）与 `SUM`/`AVERAGE`/`MIN`/`MAX`/`COUNT`/`PRODUCT`/`MEDIAN`/`ABS`/`SQRT`/`ROUND`/`MOD`/`POWER`/`SIGN`/`FLOOR`/`CEIL`/`LN`/`LOG`/`EXP`（LOG 以 10 为底）；依赖求值与循环引用检测、错误提示；复制公式后粘贴到其他单元格时自动调整相对引用（越界为 `#REF!`）；“批量粘贴”支持 TSV/CSV 自动识别、引号字段与公式，按粘贴起点偏移公式引用并预览覆盖/截断数量，超出行列的数据不写入；“复制已用区域”输出 TSV，也可“导出 CSV”（UTF-8 BOM，已用区域）；支持范围选择、复制选区/清空选区与 50 步会话内撤销/重做；CSV/TSV 文件可导入预览（≤1 MB）；选中格、数据与内部剪贴板随本机存储保留 |
| 工具 | 独立工作区 `/tools`（手机在菜单中），含两个页签：**换算**（18 项）——汇率（默认人民币→人民币）、长度、重量、面积、体积、时间、速度、温度、角度、数据量、压强、能量、功率换算，个税计算（年度综合所得平均到月估算，可填五险一金与专项附加扣除），房贷计算（等额本息/等额本金，月供、总利息、还款总额），称呼计算、大写数字、BMI 计算；进制转换已移除（由“程序员”统一提供）；旧 `/convert` 自动跳到 `/tools`；**科学与数学**（7 项）——度分秒 ↔ 十进制度、极坐标 ↔ 直角坐标（DEG/RAD）、循环小数 ↔ 分数、质因数分解（1–1000000000000）、工程记数、整数商与余数、复数（直角/极坐标形式、四则运算、整数乘方、共轭、倒数与统一的极坐标显示）；工具选择、输入与页签随本机存储保留；换算支持复制与分享 |
| 笔记 | 文字、数学、图形、墨迹四类块；页内变量赋值按顺序代入后续公式与图形；自定义函数可用；自动重算；页面管理；撤销/重做；Markdown/LaTeX 导出 ZIP（含图像资源）；墨迹识别为新数学块并保留原笔迹；数学块与图形表达式可点工具栏“键盘”调出应用内数学键盘，键盘显示在当前活动块下方并随所切换的块移动 |
| 云端 AI（可选·独立工作区） | 独立导航项 `/cloud-ai`（手机在菜单中）；自带 API Key，支持 DeepSeek、OpenAI、通义千问、Kimi、智谱、Gemini、Anthropic 预置和自定义 OpenAI 兼容服务，附常用模型建议可自由填写；DeepSeek 预设默认填入 `https://api.deepseek.com` 与 `deepseek-flash`，只需填写 API Key（旧版未改动的空模型 `/v1` 预设会自动迁移）；支持输入或粘贴大段中文题干；题目图片通过扫描式面板添加（拍照、相册/文件、桌面截屏或粘贴），可拖动裁剪或用四角透视拉正后直接发送给支持视觉的模型，不经过本地公式 OCR。返回先思路后作答的结构化讲解；支持**流式输出与停止生成**、一键测试连接（只发送“回复 OK”）。**默认不联网、不上传**；每次发送前弹出确认框，注明目标地址与内容；API Key 只存本机 |
| 输入工具 | 自研数学键盘（含分式键；AC 与退格、% 与分式相邻；科学键按三角、对数、幂根、微积分、函数、变量、符号分类；π、e 位于六列运算工具行，i/∞/° 收在符号页，2nd 在三角切换反函数、在变量切换希腊字母，求解/绘图另有关系分类；所有分类、工具行与两层按键无重复；函数面板内置同一数学键盘，可触控填写并保存）、粘贴 LaTeX/Markdown、本地印刷公式（Pix2Text MFR；整图 / 自动拆分多行与并排分栏 / 手动拖拽框选并裁剪 / 四角透视校正；若识别结果出现截断或残缺等可疑结构，会用灰度/归一化对比度图自动再识别一次并选择更完整结果，仍可疑时提示对照原图核对并提供“重试”）、本地手写（CoMER/ink-on；Android 端进入手写后应用内全屏，Web 端弹窗与画布放大；全屏/弹窗均按画布实际尺寸等比映射笔迹坐标，横向与纵向使用同一比例尺，全屏高画布不再压扁字形）；科学常数库（36 个 CODATA 2022 常数，分基本常数、电磁与原子、天文与地球；可按名称、符号、单位搜索并插入 SI 数值，卡片显示精确值或绝对标准不确定度与来源）。所有识别先进入可编辑 LaTeX 预览。桌面 Chrome/Edge 的公式扫描与云端 AI 题目图片面板都支持“截屏取题”和“粘贴图片”（Ctrl+V，图片先在本机处理；云端 AI 仅在确认后发送）；Android 云端 AI 面板可用“拍照”或从相册/文件选择，系统截图后也可从相册选择，原生一键跨应用截屏待后续。语音输入已在 v1.4 移除 |
| 历史 | 全局历史抽屉（侧栏/顶栏“历史记录”）只记录明确提交后的结果：计算、程序员、求解、云端 AI；来源筛选顺序与侧栏工作区顺序一致（全部、计算、程序员、求解、云端 AI）；可按来源筛选、回填、删除、清空，程序员与云端 AI 记录支持复制；程序员/AI 历史随本机存储保留。绘图、统计、矩阵与向量、数据表格、工具与笔记在各自工作区内即时求值并保留输入/结果，不进入全局历史，避免逐键输入或临时比较刷屏；绘图曲线仍保留在本机的绘图工作区，也可从计算或求解页送入绘图。 |
| 导出分享 | 纯文本、LaTeX、行内/块级 Markdown；可切换美元符 / 双美元符与反斜杠括号分隔符；结果卡片 PNG；历史 Markdown/LaTeX；系统分享与下载回退 |
| 分享图片 | 结果卡片生成 PNG 并显示图片预览；Android 端“保存图片”写入 Documents（失败时打开系统分享缓存文件），网页端支持 Web Share 文件分享、下载回退与长按/右键保存；分享卡片界面字体使用系统字体，仅嵌入公式所需的 KaTeX 字体，图片生成从约 8.5 秒降到约 1.2–2 秒，并保留低倍率/不嵌入字体的重试方案 |
| 形态 | PWA 离线（应用壳预缓存、模型按需下载与管理、新版本更新提示）；深/浅/跟随系统；桌面侧栏按上述工作区顺序保留全部工作区，工作区列表独立滚动、底部下载/历史/设置/版本号固定可见；手机顶部只保留“计算、程序员”两个主标签 + 菜单（求解、绘图、统计、矩阵与向量、数据表格、工具、笔记、云端 AI、下载、历史、设置收进菜单）；页面标题/介绍已收束，手机端计算页与程序员页撑满可用高度、不出现大片空白（键盘随屏幕高度自适应伸展；320×700–393×854 验证）；平板/大屏（宽度 ≥768px 且高度 ≥600px）自动切换为侧栏布局；横屏（高度 ≤599px、宽度 ≤1023px）使用紧凑顶栏并允许滚动，宽度 640–1023px 时计算器与程序员页改为左右双栏，高度 ≤860px 的平板/笔记本横屏自动使用紧凑键盘以保证计算器键盘完整可见；极窄屏为保证导航/输入栏不溢出，会在 ≤420px 英文界面隐藏顶栏文字品牌、在 ≤350px 所有界面只保留 Logo，并在手机程序员页隐藏输入进制提示（当前进制仍由高亮行显示）；Android APK（内置扫描与手写离线模型，无语音模型；手写全屏且笔迹坐标等比） |
| 界面语言 | 中文 / English；在“设置 → 语言”切换并自动刷新页面；英文界面覆盖导航、计算页、程序员、求解、云端 AI、绘图、笔记、工具、统计、矩阵与向量、数据表格、设置、历史、分享、扫描/手写/LaTeX/函数面板和常见提示；用户笔记、公式、AI 回答等用户内容不会被自动翻译 |
| 自动化验证 | `pnpm verify:all` 自动启动独立预览服务器并依次运行类型检查、单元测试、构建、多轮 Playwright、中文/English 各 26 种手机/平板/横屏的布局矩阵以及真实断网 PWA/模型测试；支持 `--rounds=N`、`--skip-offline`，使用 `PW_CHANNEL` 选择 Chrome 通道；也可由 DSH/脚本以子进程方式运行 |
| 多设备协作 | 通过 GitHub 同一 `main` 及分支/PR 同步公司电脑与家里电脑；签名密钥不随仓库分发：CI 从 GitHub Actions Secrets 读取，本机另有位于仓库外的上传密钥（见 docs/RELEASE.md）；详见 [多台电脑协作](docs/MULTI_DEVICE.md) |

## 快速开始

要求 Node.js 22.12+、pnpm 10/11。本项目在 Node 24.22.3、pnpm 11.28.5 上开发和验证；`.node-version` 固定 Node 版本，`packageManager` 固定 pnpm 版本。

从 GitHub 克隆后完整构建（首次克隆约 250 MB，主要来自本地模型）：

    git clone https://github.com/Lelandycrain/LeCalc.git
    cd LeCalc
    pnpm install --frozen-lockfile
    pnpm typecheck
    pnpm test           # 188 个单元测试
    pnpm build          # dist/ + PWA service worker + model-manifest.json

本地开发与预览：

    pnpm dev            # http://127.0.0.1:5173/#/calc
    pnpm test:e2e       # Playwright；默认使用本机 Chrome
    pnpm preview        # http://127.0.0.1:4173
    pnpm verify:all --rounds=1 --skip-offline  # 快速自动化验证
    pnpm verify:all     # 完整验证：2 轮浏览器功能 + 响应式矩阵 + 真实断网/模型测试

Playwright 配置使用系统 Chrome（channel: chrome）。没有 Chrome 时可运行 “pnpm exec playwright install chromium” 并把环境变量 PW_CHANNEL 设为已安装的浏览器通道。

多台电脑（例如公司 + 家里）的拉取、分支、发布和冲突处理见 [多台电脑协作](docs/MULTI_DEVICE.md)。

## 自动化验证（DSH 子进程 / 命令行）

`pnpm verify:all` 会自己寻找空闲端口、启动隔离的预览服务器，并用独立的子进程依次执行：

1. `pnpm architecture:check`：检查 `src/core` 不依赖 React/Capacitor/DOM/浏览器存储
2. `pnpm typecheck`
3. `pnpm test`（当前 188 项）
4. `pnpm build`，随后断言 `dist` 中只有共享的单个 ORT WASM、没有 Vite 重复输出的 wasm
5. Playwright 功能测试，默认连续跑 **2 轮**（可用 `--rounds=N` 调整）
6. `scripts/check-layouts.mjs`：中文、English 各跑一次，26 种手机/平板/横屏尺寸 × 10 个工作区 × 2 种语言 = 520 项布局检查
7. `scripts/check-offline.mjs`：真实注册 Service Worker、下载两套模型、切入断网后重载，再验证计算、OCR、手写、程序员、求解、绘图（画布与追踪）、笔记、换算、统计（回归与分布）、矩阵/向量、数据表格（公式、扩行、CSV 导出）、科学工具（复数）、历史、设置模型包和云端 AI 页面

可用参数：`--rounds=N` 调整功能测试轮数；`--skip-offline` 跳过会下载约 128 MB 模型的离线测试；`PW_CHANNEL` 选择浏览器通道（默认 `chrome`）。任何一步失败都会以非零状态退出并打印失败步骤，不会发布或安装任何东西。因此 DSH 可以直接开子进程跑这套验证，不需要逐项手工点测；三重积分、英文切换、分享图片、布局和离线能力都纳入自动化。

## 离线能力（实际验证范围）

| 能力 | Web PWA | Android APK |
| --- | --- | --- |
| 计算 / 程序员 / 求解 / 绘图（含追踪）/ 统计（回归与分布）/ 矩阵与向量（乘法、逆、点积）/ 数据表格（公式、扩行、CSV 导出）/ 笔记 / 工具（换算与科学·复数） | 首次联网加载并缓存应用壳后离线可用；内置汇率在断网时使用缓存或基准值 | APK 内置应用壳与模型，离线可用 |
| 印刷公式扫描（Pix2Text） | 需要先在“设置 → 离线模型”下载扫描模型包（约 114 MB），之后断网可用 | APK 已内置模型，无需下载 |
| 手写识别（CoMER） | 需要先下载手写模型包（约 7.2 MB），之后断网可用 | APK 已内置模型，无需下载 |
| 云端 AI | **不属于离线功能**：设置页离线仍可打开，但发送讲解需要连接你配置的第三方 API | 同左 |
| 在线汇率更新 | 需要网络；断网自动退回缓存/内置基准 | 同左 |

验证以真实断网（`context.setOffline(true)` 后重载）为准，脚本会自动下载两套模型并检查 Service Worker、Cache Storage、OCR、手写推理和上述本地工作区（含统计、矩阵与向量、数据表格、工具·科学与数学、历史与设置）。Android 真机飞行模式本次未在实体设备上复测；APK 中模型已通过构建产物检查确认内置。具体运行方式和日志以 `scripts/check-offline.mjs` 为准。


## 在线使用（GitHub Pages）

在线地址：<https://lelandycrain.github.io/LeCalc/>

**Android 版下载：** <https://github.com/Lelandycrain/LeCalc/releases/latest>（签名 release APK；网页版左侧栏和手机菜单也提供“下载 Android 版”入口）

- 推送到 `main` 后，[GitHub Actions](.github/workflows/deploy-pages.yml) 自动执行冻结安装、类型检查、单元测试、Web 构建并部署到 GitHub Pages；不需要保持本机在线。
- 推送 `v*` 标签或手动触发 `.github/workflows/android-release.yml`，GitHub Actions 会在云端构建签名 APK/AAB；标签构建还会把 APK 自动发布到 GitHub Release。签名密钥不随仓库分发：CI 从 Actions Secrets 读取，本机另有位于仓库外的上传密钥与已忽略的 android/keystore.properties（见 docs/RELEASE.md）。
- 站点使用 hash 路由（`#/calc`、`#/solve`、`#/tools`、`#/cloud-ai` 等），部署在仓库子路径 `/LeCalc/` 下。工作区数据保存在访问者浏览器的本机存储中，不上传。
- Web 首次打开时先加载数学引擎，就绪后才注册 Service Worker 并在后台预缓存应用壳，避免公网首次计算被后台预缓存下载拖慢。数学引擎约 8 MB，网络较慢时首次计算可能需要等待数十秒（启动上限 120 秒）；首次访问的离线资源下载量较大，请留意访问速度与 GitHub Pages 流量。
- 构建与部署记录见仓库的 Actions 页面。

## 仓库内容与复现

- 仓库包含：全部源码与测试、`pnpm-lock.yaml` 与 `package.json`、`public/` 下的图标/ONNX Runtime/两套本地模型（扫描 Pix2Text、手写 CoMER，约 121 MB）、Android 工程源码与 Gradle Wrapper、文档与截图。
- 不包含生成物：`node_modules`、`dist`、`android/app/build`、`android/.gradle`、`android/app/src/main/assets/public`（由 `cap sync` 复制）以及调试 APK。它们都由上面的命令和下方安卓步骤重新生成。
- 模型权重已随仓库提供，正常情况下不需要执行 `scripts/download-*.ps1`；只有在需要重新下载时使用。

## 离线与模型

Web 构建会预缓存应用壳、字体、数学引擎、手写 ONNX Runtime 与小型运行时资源（约 56 MB，构建清单 188 项；见 `dist/sw.js` 的 manifest）。扫描和手写权重不在首次预缓存中：

- 模型包保存在 `lecalc-models-v1` Cache Storage 中，首次使用对应输入工具时会自动联网读取并缓存；也可以在“设置 → 离线模型”中提前下载或清除，分别约 114 MB（扫描）和 7.2 MB（手写）。
- 下载后可断网使用全部计算与识别功能；扫描（Pix2Text）与手写（CoMER）使用同一个缓存名与同一份模型清单。
- 为避免公网首次计算超时，Web 会等数学引擎启动完成后再注册 Service Worker；预缓存随后在后台进行，完成后仍可离线使用。
- 发现新的 Service Worker 时，页面底部会出现“LeCalc 有新版本可用”提示；点“立即更新”后刷新，本机数据不受影响。
- Android APK 内置扫描（Pix2Text）与手写（CoMER）离线模型，不依赖 Web Service Worker（原生端不注册 SW，避免重复缓存），也不需要联网下载模型；v1.4 起已移除语音输入与 Whisper 模型。
- 关闭扫描或手写面板时会释放对应模型内存，避免大模型同时常驻 Android WebView。

模型放在 `public/models`，来源、许可证据与风险见 [public/models/NOTICE.md](public/models/NOTICE.md)。下载脚本在 `scripts/download-*.ps1`，本机直连 Hugging Face / GitHub 不稳定时使用了 hf-mirror 与 ghproxy 镜像。

当前限制：

- 语音输入已在 v1.4 按用户要求完全移除（界面、麦克风权限、Whisper 模型与相关代码/测试均已删除）；
- 扫描的自动拆分依据横向与纵向墨迹投影，支持多行和并排分栏；拍歪可用四角透视校正，复杂背景或手写照片仍建议手动框选/用“手写”输入；
- 识别在 WASM 上单线程运行，首次加载与推理耗时取决于设备；目标真机上的性能与稳定性仍需进一步验收（见验证状态）；
- 求解页可展开的“解题思路”是按题型规则生成的本地方法提纲，不是云端大模型；它不理解中文应用题的叙述，扫描也只识别印刷体公式，需要先把题意提炼成数学表达式；需要整题图片/文字理解时可选用独立的“云端 AI”工作区，但必须由用户自行配置 API Key，并逐次确认发送；
- 云端 AI 的测试连接、常用模型建议、流式输出与停止生成已由本地模拟测试覆盖；用户已在真机完成真实服务验证。部分厂商的浏览器端 CORS 策略、图片输入支持、地区网络与计费仍以各服务商为准，必要时可填写兼容中转地址；
- CoMER 权重再分发许可尚不明确，当前版本仍内置了手写模型；公开发布前需替换或取得授权。**若仓库与 Release 保持公开，仍属于公开分发**；只有把仓库改为私有、下架含权重的公开 Release/网页并仅在本机自用，通常才不再涉及再分发许可（个人使用例外是否适用仍需按当地法律判断，不等于作者许可）。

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
- 纯数学核心位于 `src/core/math`（evaluate / format / graph / trace / userFunctions / solutionGuide 等）；Worker 适配在 `src/math/math.worker.ts`，客户端在 `src/math/client.ts`；用户函数在 `src/core/math/userFunctions.ts` 中做定义解析、参数替换、循环检测后再进入引擎
- 数学键盘的按键数据集中在 `src/core/input/keypadLayout.ts`，React 组件在 `src/input/MathKeypad.tsx`：三角（六个三角 + 四个双曲，2nd 为对应反函数）、对数 / 指数、幂 / 根、微积分、函数 / 其他、变量 / 常数（2nd 为希腊字母与 π/e/i/∞/°）、关系（仅求解/绘图；求解页含等号，绘图页用底部等号避免重复）；按内容量使用 3/4/5 列，末行居中；`scienceKeyGroups` 供单元测试检查无重复 ID/aria/LaTeX 与控制字符
- 绘图是自研 Canvas 渲染与采样；隐式关系使用 marching squares；追踪读数由 `src/core/math/trace.ts` 对所有可见曲线做显式插值或隐式线段求交（隐式关系可给出多个 y），绘图页的键盘位于独立 `.graph-keypad` 区块，表达式列表固定高度并在内部滚动
- Pix2Text-MFR（pix2text-mfr-web）做印刷公式 OCR；ink-on 的 CoMER ONNX 模型做手写；扫描裁剪、并排分栏与四角透视（单应性变换 + 双线性采样）在 src/core/input/scanCrop.ts
- 记忆寄存器只保留在合理的位置：计算页（科学键盘共用同一个 M 寄存器）与程序员页（按进制/字长的多槽记忆）。求解通常输出多解、区间或表达式，绘图用追踪读数，笔记用 `x = …` 变量赋值，换算是一次性结果——它们没有单一可累加的“当前值”，因此不设通用 M 寄存器，避免跨工作区的隐式状态和进制/角度歧义
- LaTeX 预处理（`src/core/math/percent.ts`）补全隐式乘法时会识别函数命令的下标/上标：`\log_8(8)`、`\log_2\sin(30)`、`\sin^2(x)` 等不会在参数前误插 `\times`；独立数字后的乘法（如 `2(3+4)`、`2^{2}(3)`、`6\div2(1+2)`）仍按左到右约定补全。解析失败只显示中文提示，不向用户暴露引擎的 MathJSON 错误详情
- 语音输入已在 v1.4 移除（对应 Worker、模型、解析器与麦克风权限均已删除）
- 状态保存在 IndexedDB（设置、全局历史（含程序员与云端 AI 记录）、草稿、页面、图形、自定义函数、程序员偏好/记忆与云端 AI 配置与 API Key）；应用壳离线由 Workbox 缓存
- 云端 AI 的纯协议在 `src/core/ai`（服务商预设、请求体、响应/SSE/JSON 解析与 LaTeX 修复），网络与流式传输门面在 `src/lib/aiSolver.ts`（OpenAI/Anthropic/Gemini 三种协议、测试连接），`src/lib/aiImage.ts`（图片压缩）与 `src/pages/CloudAiPage.tsx`（确认、流式预览、停止与结果界面）；每次发送题目内容前必须经过确认弹窗
- 程序员计算器的纯逻辑在 `src/core/domain/programmer.ts`（BigInt 字长掩码、补码、进制解析与格式化、位运算、移位模式、表达式优先级），界面在 `src/pages/ProgrammerPage.tsx`；进制、字长、移位模式、进位与多槽记忆持久化在 `src/store/appStore.ts` 的 `programmer` 状态中，计算历史写入全局 `history`（workspace: 'programmer'），历史抽屉可筛选并回填。云端 AI 成功回答也会写入全局历史（workspace: 'ai'）
- 核心分层：`src/core/{model,math,domain,input,ai}` 只放纯 TypeScript/纯数据，不依赖 React、DOM、Capacitor、Zustand、IndexedDB 或 Store（`scripts/check-architecture.mjs` 检查，已接入 `verify:all` 和 PR CI）；`src/lib/platform.ts`、`src/lib/modelPacks.ts`、OCR/手写引擎、MathLive/KaTeX 与页面组件留在平台/UI 层。架构检查已接入验证流程；当前为 188 项单元测试（25 个文件）与 57 项端到端测试。
- Android 资源审计：ORT 统一到 1.31.1 的 JSEP 运行时，扫描与手写共用 `public/ort` 的单一 WASM；Vite 不再额外输出 hashed WASM。`scripts/audit-android-bundle.mjs` 用于检查 APK 中的模型/字体/ORT 体积，并断言只有一个共享 ORT WASM。
- PWA 模型清单由 vite.config.ts 在构建时扫描 public/models 生成 model-manifest.json；模型按需下载逻辑在 src/lib/modelPacks.ts；更新提示在 src/app/pwaUpdate.ts

    src/
      core/        纯领域核心（model/math/domain/input/ai）：不依赖 React、DOM、Capacitor 或存储
      app/         路由、壳层、主题、设置/历史/分享入口、PWA 更新检测
      components/  结果面板、复制菜单、分享、模态框、离线模型管理、更新横幅、分步思路卡片
      input/       MathField、MathKeypad、函数面板、扫描/手写面板、OCR/手写运行时适配
      math/        Web Worker 与客户端（核心计算在 core/math）
      notes/       变量代入（core/notes）、内嵌图形、墨迹画布
      pages/       计算、程序员、求解（含可展开本地思路）、绘图、统计、矩阵与向量、数据表格、工具、笔记、云端 AI
      lib/         平台适配、模型包下载与缓存、云端 AI 传输、图片压缩、格式/程序员/换算核心（core）
      store/       Zustand 持久状态、提示
    public/
      models/      本地模型、NOTICE
      ort/         手写模型需要的 ONNX Runtime WASM
      icons/       PWA 图标
    android/       Capacitor 生成的安卓工程
    docs/          截图、发布与隐私说明、多机协作指南
    tests/         Playwright 端到端测试

## 安卓构建

需要 JDK 21（AGP 9.4 的 Camera 模块要求 Java 21 工具链）、Android SDK Platform 37 与 Build-Tools 37.0.0（Gradle 还会自动补 Build-Tools 36.0.0）。在 PowerShell 中设置 `JAVA_HOME` 与 `ANDROID_HOME` 后，从仓库根目录构建：

    pnpm build
    pnpm cap:sync        # 同步 Web 构建到 Android assets（含扫描、手写模型）
    $env:JAVA_HOME = "<JDK 21>"
    $env:ANDROID_HOME = "<Android SDK>"
    cd android
    .\gradlew.bat :app:assembleDebug

APK 按 versionName 命名：本机自用下载的签名发布包位于 `android/app/build/outputs/apk/release/LeCalc-<versionName>.apk`（当前 v1.43 为 `LeCalc-1.43.apk`）；调试包额外带 `-debug` 后缀，位于 `android/app/build/outputs/apk/debug/LeCalc-<versionName>-debug.apk`（当前为 `LeCalc-1.43-debug.apk`），不要把它当作正式安装包分发。AAB 是上架应用商店用的发布格式（当前为 `app-release.aab`），不能直接安装到手机。本项目自带的 Gradle Wrapper 指向 Gradle 9.8.2 镜像（腾讯云），因为当前网络从 services.gradle.org 跳转 GitHub 时不可达；在外部环境可以改回官方地址。

> 说明：`pnpm cap:sync` 会把 `dist` 里的扫描、手写模型复制进 Android assets（语音输入与 Whisper 模型已在 v1.4 移除）；`cap sync` 不会删除旧资产，升级后请确认 `android/app/src/main/assets/public/models` 里只有 `pix2text-mfr-1.5` 与 `comer`，如残留旧目录请删除整个生成目录 `android/app/src/main/assets/public` 后重新同步。v1.1 尝试过的 Android 模型按需下载已撤回。

构建类型说明：

- **debug**：调试构建，带调试能力、未做 R8 优化，仅供开发测试；文件自动带 `-debug` 后缀，不要发给普通用户。
- **release**：经过 R8 压缩优化并用上传密钥签名，是给用户下载安装的 APK（`LeCalc-<版本号>.apk`）。
 - **AAB**：Android App Bundle，上传给应用商店发布用；商店会按设备拆分生成 APK。它不能直接安装到手机，普通用户也不需要下载。v1.4 起只内置扫描与手写模型（语音输入已移除），release APK 约 140.8 MiB、AAB 约 141.3 MiB，比 v1.3 的 212.3 MiB 小约 71.5 MiB；项目仅个人自用，不上架应用商店。

权限：INTERNET（Web 版首次加载/按需下载离线模型、在线汇率、可选云端 AI；Android 核心计算与识别可完全离线）、CAMERA（WebView 媒体请求与扫描入口）、VIBRATE（触觉反馈）；v1.4 起已移除 RECORD_AUDIO 与 MODIFY_AUDIO_SETTINGS，不申请麦克风、存储、通讯录或位置权限。

正式签名、AAB 构建、上架文案、隐私说明与发布检查清单见 [docs/RELEASE.md](docs/RELEASE.md) 与 [docs/PRIVACY.md](docs/PRIVACY.md)。仓库不包含生产签名密钥；`android/keystore.properties` 已在忽略列表中，示例见 `android/keystore.properties.example`。

## 验证状态

- 单元测试：`pnpm test`，188 项全部通过（25 个测试文件；数学核心、百分比/角度/复数/解方程/不等式、根的化简与排序、绘图采样、绘图追踪（显式插值、空值断点、隐式多交点去重与上限）、格式导出（含程序员/云端 AI 历史导出）、OCR 结果归一化（aligned/array/boxed 包装清理、可疑结果判断与候选选择、多行方程组过滤标题/乱码行并转为 cases、空占位行清理）、用户函数（含多函数组合 f(x²)、[f(x)]²、g(f(x))、函数定义嵌套）、函数下标/上标与隐式乘法（`\log_8(8)`、`\log_2^2(8)`、`\sin^2(x)` 不被误插 `\times`，原始错误详情不外泄）、扫描裁剪/并排分栏/四角透视变换、解题思路生成、默认设置迁移、旧版 DeepSeek 预设迁移、AI 默认预设（`https://api.deepseek.com` / `deepseek-flash`）与模型建议、键盘分类与唯一性（三角函数/反函数、变量/希腊字母、π/e 工具常量、i/∞/° 符号、无重复 ID/aria/LaTeX、无控制字符）、函数表格（45/30 行上限、正负步长、参数数量与单元格错误）、比例式、科学常数搜索/换算（CODATA 2022、36 项）、云端 AI 三种协议/SSE 流式/测试连接/JSON 修复、程序员计算器的字长/补码/六种位运算/四种移位模式/进位/优先级、换算页生活工具（人民币大写、BMI、个税、房贷、称呼关系）、手写坐标等比映射（高画布下横纵距离一致、形状不随画布宽高比变化、边界夹取）、迭代积分（提前微分的三重积分、标准嵌套写法与普通积分乘积区分）、统计描述（加权频数、四分位、总体/样本方差）、7 类回归（加权拟合、非法定义域与不稳定设计）、统计/回归数据解析（单变量列表、频数行、列数错误与行号、数量上限）、二项/正态/泊松分布（PMF/CDF、正态分位数、参数与定义域校验）、矩阵（解析与行号、加减/乘法/标量/转置、1–4 阶行列式、求逆与奇异/非方阵、单位矩阵、LaTeX）、向量（解析与维数、加减/数乘、数量积、叉积、模长、单位向量、夹角与零向量校验）、数据表格（45×5 结构、公式解析与优先级、聚合/标量函数与范围（含 PRODUCT/MEDIAN/POWER/SIGN/FLOOR/CEIL/LN/LOG/EXP 与定义域）、链式/前向/绝对引用、空白、循环引用与错误传播、复制时相对/绝对引用偏移与 #REF!、TSV/CSV 引号解析、批量粘贴的公式偏移/覆盖/截断统计、已用区域与带引号 TSV 序列化）、科学工具（度分秒解析与进位、极坐标 ↔ 直角坐标、循环小数 ↔ 分数/循环节、质因数分解、工程记数进位、截断商余）与复数（解析/格式化/四则/整数乘方/共轭/倒数/极坐标/模与辐角）与历史来源顺序/标签（v1.28））。
- 端到端：Playwright 57 项通过（计算+复制+分享+历史；求解→绘图→笔记→工具·换算；LaTeX 面板插入；自定义函数与任意底数对数 UI；无花括号的函数下标/上标（`\log_8(8)`、`\log_2 8`、`\log_2^2(8)`、`\sin^2`）正确求值且原始引擎错误不外泄；扫描框选与四角透视控件；设置中的离线模型包下载（2 包）；合并后的求解页先显示结果、可展开/收起本地解题思路并通过输入工具栏扫描；网页 Android 下载链接与 RAD/14/复数默认值；分式、min、新的分类键盘、2nd 第二层切换（三角↔反函数、变量↔希腊字母、切到无第二层分类时复位）与求和 5050 输入；云端 AI 确认前不发送、确认后结构化结果渲染并写入历史；程序员计算器的进制切换、补码、位翻转、按位与与键盘输入；NAND/NOR、四种移位模式、进位位与记忆按钮；多槽记忆/历史/偏好刷新后保留、记忆列表读取与即时单步移位；计算页记忆 MS/M+/M−/MR/MC；绘图页屏幕数学键盘、独立键盘区块位置稳定与键盘工具聚焦；绘图追踪同时读取两条默认曲线并随指针更新；历史抽屉分栏顺序与当前工作区顺序一致（仅保留真实记录来源）、程序员筛选与回填，以及云端 AI 历史条目；手机壳只保留计算/程序员主标签与菜单、390×844 与 360×800 下计算页与程序员页无页面级纵向滚动且卡片撑满视口、程序员工具抽屉；Web 手写弹窗放大画布；模拟 Android 原生 390×844 全屏手写，确认竖长画布、位图宽高比与显示宽高比一致；复制格式下拉菜单在键盘上方且不超出屏幕；分享图片先生成 PNG 预览再保存/分享（屏蔽 Web Share 时回退下载）；汇率工具默认 CNY→CNY；程序员页在 DEC/HEX 下铺满宽度；换算页 18 个工具及个税/房贷/称呼/大写数字/BMI 计算；旧版 Web 状态迁移后保留笔记与历史，并把旧记录中的品牌文字更新为 LeCalc；三重积分提前微分记号在求解页得到 1/48（近似 0.020833）；设置中切换到 English 后用英文键盘计算 2+3×4=14，再切回中文；云端 AI 默认 DeepSeek 预设（`https://api.deepseek.com` / `deepseek-flash`，常用模型 deepseek-chat、deepseek-reasoner），切换预设后模型会回填，填写 API Key 后状态变为已配置；扫描面板模拟截屏取图与剪贴板图片粘贴；多函数 f/g 保存与 g(f(3)) 计算；三元方程组示例求解；函数面板数学键盘输入 g(x)=x^2、保存并插入调用后算出 g(3)=9；π/e 位于数字/运算符工具行并可计算，i/∞/° 收在“符号”页；插入方程组模板后通过“添加方程行”和 Ctrl/⌘+Enter 增至四行、保留一个空占位行仍能求解；v1.21 新增函数表格（保存 f/g 后按范围生成 5 行数值表、从空状态打开函数面板定义 f）、比例式两种模式的 X 求解、科学常数库搜索“光速”并插入 299792458；v1.22 新增统计工作区：单/双变量描述统计、7 类回归切换、错误行号、频数权重、页签切换保留输入；二项/正态/分位数/泊松分布计算与参数校验、刷新后保留分布参数；English 界面统计页标签；v1.23 新增矩阵与向量工作区：A×B、det(A)、A⁻¹、A+B、kA、单位矩阵与阶数校验、错误行号、页签保留输入；向量数量积、叉积、模长、夹角 RAD/DEG、2D 叉积报错、刷新后保留维数与运算；English 用例扩展矩阵/向量标签；v1.24 新增数据表格：45×5 网格、公式重算、复制粘贴相对引用、循环引用与除零错误、刷新后保留数据；English 用例扩展数据表格标签；v1.25 新增科学工具：度分秒模式切换、极坐标 RAD/DEG、循环小数/分数、质因数分解、工程记数、余数、刷新后保留工具与输入；v1.26 新增复数工具（直角/极坐标/四则运算、刷新后保留工具与输入）；v1.27 调整侧栏滚动与页脚固定、合并工具页（换算/科学与数学）并调整工作区顺序，移除 RndFix、随机整数、多语句/寄存器、运算验证与重复的进制转换；English 用例扩展工具页/复数/侧栏标签；v1.28 将历史来源改为计算/程序员/求解/云端 AI，历史筛选断言更新为当前顺序，README/截图按新顺序更新并增加英文版本；v1.29 新增笔记数学键盘调出/收起与写入测试、云端 AI 文字优先/截屏/粘贴图片/直接发送图片测试，并覆盖新历史提示与清理后的文案；v1.30 覆盖笔记键盘跟随活动块切换，以及云端 AI 题目图片的选区裁剪、四角透视与发送；v1.31 覆盖复数整数乘方、共轭/倒数/极坐标结果，以及 CODATA 2022 常数库 36 项搜索与插入；v1.32 覆盖数据表格批量粘贴 TSV/CSV、公式偏移、覆盖/截断统计、复制已用区域、非法引号与相关 English 标签；v1.33 覆盖数字显示格式切换与刷新保留；v1.34 覆盖常数不确定度与精确标记显示；v1.35 覆盖主计算器 i^i 与复数函数回归；v1.36–v1.43 覆盖云端 AI 图片能力提示、数据表格范围选择/撤销重做/CSV 文件/动态行列、扫描自动边缘检测、复数与正体变量显示清洗、历史回填旧结果清理、求解 11 个示例结果、26 视口布局与扩展离线工作区）。
- PWA 离线（v1.15 真实断网复测；v1.27、v1.28、v1.29、v1.30、v1.31、v1.32、v1.33、v1.34、v1.35、v1.36、v1.37、v1.38、v1.39、v1.40、v1.41、v1.42、v1.43 最终 verify:all 均再次通过）：预缓存 184 项（约 56 MB，应用壳+数学引擎+ONNX Runtime，不含扫描/手写权重）；从“设置 → 离线模型”下载 2 包后，断网重载仍可计算 2+3×4=14；断网扫描测试中，Pix2Text 从 `fixtures/scan-xplus1.png` 识别出 `x + 1 = 2`；手写模型完成本地离线推理；程序员位运算、求解（x²−4=0 得 −2、2）、绘图、笔记和换算（2 m → 200 cm）均在断网状态验证；云端 AI 设置页可以离线打开，但发送请求按设计需要网络。v1.43 扩展断网覆盖：统计回归与概率分布、矩阵乘法/逆与向量点积、数据表格公式/扩行/CSV 导出、科学工具复数、历史与设置模型包；未覆盖的真机与导出路径见“尚未覆盖”。
- 本地模型：Chrome 中验证过 Pix2Text 与 CoMER 推理；v1.4 移除了 Whisper 与全部语音输入代码/测试。并排分栏与四角透视由单元测试和扫描 UI 测试覆盖；真实手机拍照的透视校正效果尚未真机复测。
- 安卓真机：用户反馈 v1.3 真机验收基本 OK。更早的模拟器（MI 9 / Android 9 / 旧 WebView Chrome 104）曾验证计算、返回键、`f(x)`、`log_b` 与 OCR（`x + 1 = 2`）；旧 WebView 在反复重负载 WASM 推理时曾崩溃，v1.4 已移除语音以降低负载。v1.4 新增的扫描并排分栏/四角透视、程序员多槽记忆/历史和云端 AI 流式输出尚未在真机复测；v1.5 的计算内存浮层、绘图屏幕键盘与统一历史（含程序员/AI 回填）也待真机回归；v1.6 的绘图键盘固定区块、全曲线追踪与历史分栏顺序同样待真机确认；v1.7 的 LaTeX 函数脚标解析修复也待真机确认；v1.8 重排后的数学键盘分类、2nd 切换与新版按键也待真机确认；v1.9 的合并求解、云端 AI 独立入口、手机菜单与计算/程序员一屏布局、Android 手写全屏也待真机确认（Web 端已用 390×844 与 360×800 视口模拟验证）；v1.10 移除基础/科学切换并让手机计算/程序员页按屏幕高度自适应撑满的排版也待真机确认；v1.11 的程序员页宽度铺满、小数点在 0 后、复制菜单层级与换算页新工具也待真机确认；v1.12 的汇率默认 CNY→CNY、分享图片生成/保存（Android Documents 与系统分享回退）也待真机确认（网页端图片预览、下载与分享回退已由 Playwright 覆盖）；v1.13 修复全屏手写笔迹坐标被压扁导致识别变差的问题，正确性由几何单元测试与模拟原生全屏的位图比例断言覆盖，但仍需在真实 Android 设备上重写 `x² − 6x − 7` 等公式确认 CoMER 的识别结果；v1.14 更名后的新包名 APK 需在真机上确认可独立安装、启动并访问新仓库的更新地址（Web 端旧数据迁移已由 Playwright 覆盖）；v1.15 的英文界面、平板/横屏双栏布局与分享图片加速需在真机/平板浏览器回归（Web 端已由 27 项 Playwright 与 252 项（中英文各 126）布局检查覆盖）；v1.16 的 DeepSeek 默认预设、OCR 可疑结果增强重试/警告与“重试”入口需在真机确认（桌面 Chrome 已复测截图公式并跑通 AI 预设用例）；v1.18 的桌面截屏/粘贴、三元方程组示例和函数组合已由 Playwright/单元测试覆盖；Android 原生一键截屏仍待后续。v1.20 的新六列工具行、符号页和“添加方程行”已由 Playwright 覆盖，仍需在真机确认触控输入、加行后的光标与软键盘/焦点回填。v1.21 的函数表格、比例式和科学常数库已由 Playwright 覆盖，仍需在真机确认函数表格滚动、常数库弹窗搜索与插入后的焦点。v1.22 的统计页、7 类回归与概率分布已由单元测试和 Playwright 覆盖，仍需在真机确认数据文本粘贴、分布参数输入与软键盘/滚动。v1.23 的矩阵与向量工作区已由单元测试和 Playwright 覆盖，仍需在真机确认矩阵多行粘贴、软键盘输入与结果横向滚动。v1.24 的数据表格已由单元测试和 Playwright 覆盖，仍需在真机确认 45×5 网格的触控选择、编辑栏输入、内部复制粘贴与滚动。v1.25 的科学工具已由单元测试和 Playwright 覆盖，仍需在真机确认输入法与度分秒符号输入。v1.27 的工具合并、侧栏滚动/页脚固定、工作区顺序调整与移除项已由 Playwright 覆盖，仍需在真机确认侧栏触控滚动、工具页签切换与复数输入。v1.28 的历史筛选仅调整来源与顺序，仍需在真机确认抽屉筛选与滚动。v1.29 的笔记数学键盘与云端 AI 拍照/相册/截屏/粘贴输入已由 Playwright 覆盖，仍需在真机确认触控、系统键盘与截屏路径。v1.30 的笔记数学键盘跟随活动块、云端 AI 扫描式裁剪/四角透视已由 Playwright 覆盖，仍需在真机确认滚动位置、触控拖拽四角、透视裁剪和返回后的预览。v1.31 的复数乘方/共轭/倒数与极坐标结果、常数库 36 项搜索与 CODATA 2022 提示已由 Playwright 覆盖，仍需在真机确认复数输入、结果滚动与常数弹窗滚动。v1.32 的数据表格批量粘贴、覆盖/截断预览与复制已用区域已由 Playwright 覆盖，仍需在真机确认剪贴板权限、系统键盘与长文本粘贴。v1.33 的数值显示格式已由 Playwright 覆盖，仍需在真机确认设置表单与刷新保留。v1.34–v1.43 的常数元数据、主计算器复数/i^i、云端 AI 图片能力提示、数据表格范围/撤销/CSV/动态行列、扫描自动边缘检测、显示清洗与多尺寸适配均已由自动化覆盖，仍需真机逐项确认。
- 安卓真机（v1.17）：ORT 单运行时去重、状态栏插件移除已由桌面/离线自动化覆盖，仍需在 Android 真机确认扫描/手写和界面无回归（相机插件本轮保留）。
- 安卓发布包：v1.43 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.43.apk` 147,672,891 字节（SHA-256 `C6700457AA62145081FACDBE4AA8020A1AB10C98CBC6583B84E3B48D2018EFBB`；versionCode 44 / versionName 1.43）、AAB 148,188,561 字节（SHA-256 `F8AF3EED69FED759591EDE9BABB0684B264CA5E13700CC7ABA8AB9DBF7BEDDB6`）；模型/字体未变；比 v1.42 增加 108 字节。
- 上一版安卓发布包：v1.42 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.42.apk` 147,672,783 字节（SHA-256 `3B33394AC9F05A60FB52A3C5F81ADE876B3ECE2E8FBF3DEAF020DEF7B26CCC36`；versionCode 43 / versionName 1.42）、AAB 148,188,471 字节（SHA-256 `DE9DF72FE2B6211219424305E2152C52F627BD17C67589B65B1EB2C396D131EE`）；模型/字体未变；比 v1.41 增加 972 字节。
- 上一版安卓发布包：v1.41 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.41.apk` 147,671,811 字节（SHA-256 `2D8A5DA5D3120978244241B61E59CBBEE90DCC68618E143CFFE6876F1BA2157F`；versionCode 42 / versionName 1.41）、AAB 148,187,478 字节（SHA-256 `112301D656F6610F7406BF88355175A72A64A1D8E8E57E1198B90EDF72F75410`）；模型/字体未变；比 v1.40 增加 1,120 字节。
- 上一版安卓发布包：v1.40 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.40.apk` 147,670,691 字节（SHA-256 `38270BBB0C71754BD78B1C7320F88C2B549CE555DACE26926B3DC3C733B1CB68`；versionCode 41 / versionName 1.40）、AAB 148,186,360 字节（SHA-256 `AE3996DFFE53E39723E3801982538CBC12F505F89126866267E70C398C2193C1`）；模型/字体未变；比 v1.39 增加 480 字节。
- 上一版安卓发布包：v1.39 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.39.apk` 147,670,211 字节（SHA-256 `DA24224E79326314465B2BD4A95BB81A498DBD5444C4DC8D7104BED5DF0B9E0B`；versionCode 40 / versionName 1.39）、AAB 148,185,879 字节（SHA-256 `F52BA0FD29FCEED1B88101839BC7DEEFEDA1163563B3FB8276F69ACD2ED8FAD5`）；模型/字体未变；比 v1.38 增加 576 字节。
- 上一版安卓发布包：v1.38 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.38.apk` 147,669,635 字节（SHA-256 `8C9BD7AD386D2B8300F41FE8F281C4F98E5F12F02078448E102321ECA1811FB6`；versionCode 39 / versionName 1.38）、AAB 148,185,298 字节（SHA-256 `1E5E29D84C2091963161F016D9767CAB81617BD643F2ADBCB25D506A08C6742E`）；模型/字体未变；比 v1.37 本地增加 528 字节。
- 上一版安卓发布包：v1.37 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.37.apk` 147,669,107 字节（SHA-256 `F5AEEC8FDA5856133C7DE90D53EF4EC0E0AD94DC2BFC160543BBEF94477921B3`；versionCode 38 / versionName 1.37）、AAB 148,184,775 字节（SHA-256 `1B936BC11D737988F497C14686557C89CFA8AF937819393BC5F8511F299A8A0D`）；模型/字体未变；比 v1.36 本地增加 708 字节。
- 上一版安卓发布包：v1.36 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.36.apk` 147,668,399 字节（SHA-256 `7FC43C31443214B5F3DADB4DF938B3CCCCE864FB4F661B9F285E9ECE35DAA15A`；versionCode 37 / versionName 1.36）、AAB 148,184,068 字节（SHA-256 `6BF00C765BDE5C6409FF839A96E2571D0F239C5FAFDD225CCF5A0414B417ED98`）；模型/字体未变；比 v1.35 本地增加 1,060 字节。
- 上一版安卓发布包：v1.35 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.35.apk` 147,667,339 字节（SHA-256 `007AAAF43A485540486978506CC6FFFAC31FD3CF296E5832CD5990D0EE557540`；`apksigner` v2 通过；versionCode 36 / versionName 1.35）、AAB 148,183,025 字节（SHA-256 `EFF7AF5127891343D659CFADCF7B561D1A04D9D3B9C7C7FFC269C0D0C6212C8C`）；模型 12 项与字体 16.42 MB 未变；比 v1.34 本地增加 56 字节。
- 上一版安卓发布包：v1.34 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.34.apk` 147,667,283 字节（SHA-256 `57929613F775FEB5897A22115F35C2EE4856EDD4EAB8CE34F785270E170E20E6`；`apksigner` v2 通过；包名 `app.lecalc.calculator`，versionCode 35 / versionName 1.34）、AAB 148,182,950 字节（SHA-256 `11CAB82BFF5C850B2F5775E638B9D7997D7EB04E83DBBA3B32F07756D754BBD8`）；模型 12 项与字体 16.42 MB 未变；比 v1.33 本地 147,666,779 字节增加 504 字节。
- 上一版安卓发布包：v1.33 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.33.apk` 147,666,779 字节（约 140.83 MiB；SHA-256 `D73320B677E0C856D461DE6742C3C9056A60B25C60E06F702C00210DB3A5B610`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 34 / versionName 1.33）、AAB 148,182,452 字节（SHA-256 `539D07A1318BE5542A8A61A334A6F94E6F957CAD78B3E8119138EEBCA4CEED12`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE。相对 v1.32 的 147,665,815 字节，本版增加 964 字节：数值显示格式与相关文案、版本更新；模型和字体未改变。
- 上一版安卓发布包：v1.32 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.32.apk` 147,665,815 字节（约 140.83 MiB；SHA-256 `EAAF8F441498B61CF75462B5A4DE0AD03C77EF55AABEBBDA7B1BC998B7D26A4F`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 33 / versionName 1.32）、AAB 148,181,498 字节（约 141.3 MiB；SHA-256 `355A13D00C9C2BCC659F00B537C9E5D7CC68FA69CD5CD5F496883DCD4085FBA9`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.31 的 147,663,091 字节，本版增加 2,724 字节：数据表格新增公式函数、TSV/CSV 批量粘贴、复制已用区域及相关文案与版本更新；模型和字体未改变。
- 上一版安卓发布包：v1.31 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.31.apk` 147,663,091 字节（约 140.82 MiB；SHA-256 `3E0F668D7C698970A949F8CEC00E521DD9627D5BC38443CBF4B6D4A9B70F2FD1`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 32 / versionName 1.31）、AAB 148,178,773 字节（约 141.3 MiB；SHA-256 `7EF8B83E0EF487D93C4CBD2B7AF06EE6A627B700B3F36C860FDEEB8408796CE0`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.30 的 147,661,019 字节，本版增加 2,072 字节：复数工具整数乘方/共轭/倒数/极坐标结果、科学常数库 CODATA 2022 与 36 项、相关文案与版本更新；模型和字体未改变。
- 上一版安卓发布包：v1.30 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.30.apk` 147,661,019 字节（约 140.8 MiB；SHA-256 `7576CC33D56E0DAA0D613A3AF30CEBBF9ECE61FF2B31CBB8C8EE67D30A135060`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 31 / versionName 1.30）、AAB 148,176,707 字节（约 141.3 MiB；SHA-256 `9F486675CC97A01F0576197D9B54E8EA0C7C311F3F37FC0836DA8B2E57AC4099`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.29 的 147,659,211 字节，本版增加 1,808 字节：笔记数学键盘跟随活动块并滚动定位、云端 AI 题目图片改用扫描式裁剪/四角透视面板，以及相关文案与版本更新；模型和字体未改变。
- 上一版安卓发布包：v1.29 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.29.apk` 147,659,211 字节（约 140.8 MiB；SHA-256 `E50DD442B153277AE9B6D2659119EE0287D860A020038F855019E37CD52602EE`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 30 / versionName 1.29）、AAB 148,174,920 字节（约 141.3 MiB；SHA-256 `49713CF1E7AAADC6314C74E2338A26066C3BC4A49ACE48324E99E5D23E3E5F90`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.28 的 147,658,299 字节，本版增加 912 字节：笔记数学键盘、云端 AI 输入区重构、残留文案清理与版本号更新；模型和字体未改变。
- 上一版安卓发布包：v1.28 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.28.apk` 147,658,299 字节（约 140.8 MiB；SHA-256 `5D913116512D48EB699605B2E2659E7103D060D0DA623C5DC884C13DD54F9EE8`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 29 / versionName 1.28）、AAB 148,174,007 字节（约 141.3 MiB；SHA-256 `889C9B12DD01C380B98DF3D3CDA416F3587A36D2DD66DEAE87BB881407F107B7`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.27 的 147,658,199 字节，本版增加 100 字节：历史来源收敛、README/英文文档与版本号更新，模型和字体未改变。
- 上一版安卓发布包：v1.27 发布包由 CI 构建（数据见下方“最新发布”）；本地清理生成 assets 后做 clean 重建 release APK `LeCalc-1.27.apk` 147,658,199 字节（约 140.8 MiB；SHA-256 `53FCCEEE21C250EFC6A4B95F328526F0F326ED6EC6D18C6438D73F0E06B8BC42`；`apksigner` v2 签名验证通过；包名 `app.lecalc.calculator`，versionCode 28 / versionName 1.27）、AAB 148,173,896 字节（约 141.3 MiB；SHA-256 `CA0DA0BABA1322563A4A5959BE001E0F144133905E46094B51140E46B3EA4406`），模型条目 12 个，仍为 `comer` 与 `pix2text-mfr-1.5`；`aapt2` 确认 application-label `LeCalc`、Android 权限仍为 INTERNET、CAMERA、VIBRATE（以及 Capacitor 内部的 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。相对 v1.26 的 147,660,771 字节，本版减少 2,572 字节（约 2.5 KiB）：工具合并、移除 RndFix/随机整数/多语句寄存器/运算验证与进制转换，加上侧栏滚动样式与翻译调整；模型和字体未改变。v1.4 曾出现本地 `android/app/src/main/assets/public` 残留旧 Web 资源导致包体偏大；升级前请删除该生成目录并重新同步。Gradle 旧中间目录可能报 AccessDenied：`gradlew --stop` 并删除 `android/app/build/intermediates/assets` 后重建即可。
- 自动发版：`.github/workflows/android-release.yml` 已在 GitHub Actions 上实测通过（手动 `workflow_dispatch` 只构建；`v1.1`、`v1.2`、`v1.3`、`v1.4`、`v1.5`、`v1.6`、`v1.7`、`v1.8`、`v1.9`、`v1.10`、`v1.11`、`v1.12`、`v1.13`、`v1.14`、`v1.15`、`v1.16`、`v1.17`、`v1.18`、`v1.19`、`v1.20`、`v1.21`、`v1.22`、`v1.23`、`v1.24`、`v1.25`、`v1.26`、`v1.27`、`v1.28`、`v1.29`、`v1.30`、`v1.31`、`v1.32`、`v1.33`、`v1.34`、`v1.35`、`v1.36`、`v1.37`、`v1.38`、`v1.39`、`v1.40`、`v1.41`、`v1.42`、`v1.43` 标签自动发布 Release，v1.43 标签 run 53106544941 全步骤成功；v1.42 标签 run 53101251142 全步骤成功；v1.41 标签 run 53091436497 全步骤成功；v1.40 标签 run 53089450941 全步骤成功；v1.39 标签 run 53086619803 全步骤成功；v1.38 标签 run 53084746838 全步骤成功；v1.37 标签 run 53082854102 全步骤成功；v1.36 标签 run 53080807054 全步骤成功；v1.35 标签 run 53078883087 全步骤成功；v1.34 标签 run 53076780529 全步骤成功；v1.33 标签 run 53074722106 全步骤成功；v1.32 标签 run 53057118093 全步骤成功；v1.31 标签 run 53054169847 全步骤成功；v1.30 标签 run 53048814114 全步骤成功；v1.29 标签 run 53042542402 全步骤成功；v1.28 标签 run 53031658015 全步骤成功；v1.27 标签 run 53019798460 全步骤成功；v1.26 标签 run 53008200385 也全步骤成功；v1.25 标签 run 53004279326 也全步骤成功；v1.24 标签 run 53000475087 也全步骤成功；v1.23 标签 run 52996779391 也全步骤成功；v1.22 标签 run 52992920921 也全步骤成功；v1.21 标签 run 52988338481 也全步骤成功；v1.20 标签 run 52979606031 也全步骤成功；v1.19 标签 run 52962958071 也全步骤成功；v1.18 标签 run 52940550498 也全步骤成功；v1.17 标签 run 52925481012 也全步骤成功；v1.16 标签 run 52910861320 也全步骤成功；v1.15 标签 run 52896881967 也全步骤成功；v1.14 标签 run 52879585525 也全步骤成功）。签名密钥不随仓库分发：CI 从 Actions Secrets（`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`）读取，本机另有仓库外的上传密钥。首次运行时修复了三处 CI 问题：`setup-android` 默认 `tools` 包已失效（改为 `packages: ''`）、Linux 上 `gradlew` 无可执行位（构建前 `chmod +x`）、API 37 包名应为 `platforms;android-37.0`。
- 最新发布：[v1.43](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.43) 附件 `LeCalc-1.43.apk`（147,672,883 字节，SHA-256 `c0877156945d3fa68598ddeccc17df38ec30ee51d3bf83670e1fa3f0414f341f`，本地 147,672,891 字节，差 8 字节）；
- 上一版发布：[v1.42](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.42) 附件 `LeCalc-1.42.apk`（147,672,771 字节，SHA-256 `85dd95a3af355b17b73610d2ccc37a008daaf8165b5c731807fa4211a58e547e`，本地 147,672,783 字节，差 12 字节）；
- 上一版发布：[v1.41](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.41) 附件 `LeCalc-1.41.apk`（147,671,799 字节，SHA-256 `ff2c0132078cce660b1010a643fbae3d90fa54385213994487a504a699e6e21f`，本地 147,671,811 字节，差 12 字节）；
- 上一版发布：[v1.40](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.40) 附件 `LeCalc-1.40.apk`（147,670,683 字节，SHA-256 `fb473f55f0e9348404f1a992128e05fdbbfc3c79c2ad930c3da100c59bd52dd1`，本地 147,670,691 字节，差 8 字节）；
- 上一版发布：[v1.39](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.39) 附件 `LeCalc-1.39.apk`（147,670,203 字节，SHA-256 `f0ff262e9c00254b883d3300f375b8e529787b0ccd62416c9a30a2951e9b25a3`，本地 147,670,211 字节，差 8 字节）；
- 上一版发布：[v1.38](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.38) 附件 `LeCalc-1.38.apk`（147,669,627 字节，SHA-256 `73cf2d0e42fe48fe52d691ddb2dff522cbe5bfd8e65c4a52459116c2907f54fb`，本地 147,669,635 字节，差 8 字节）；
- 上一版发布：[v1.37](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.37) 附件 `LeCalc-1.37.apk`（147,669,099 字节，SHA-256 `e96b14e731dc4dd31cda5db02470a8bbd1a1df036c44def5ed5dd4de87adcd86`，本地 147,669,107 字节，差 8 字节）；
- 上一版发布：[v1.36](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.36) 附件 `LeCalc-1.36.apk`（147,668,391 字节，SHA-256 `a9620d9a021a6ec8f62ca26b494d56b3db51aa3c611bdf4a3264bbd100194e1b`，本地 147,668,399 字节，差 8 字节）；
- 上一版发布：[v1.35](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.35) 附件 `LeCalc-1.35.apk`（147,667,331 字节，SHA-256 `b265b2690317cd33d691ba7d93b0f80ccb2d265c51fffa7d068098c2ba6a5068`，本地 147,667,339 字节，差 8 字节）；
- 上一版发布：[v1.34](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.34) 附件 `LeCalc-1.34.apk`（147,667,271 字节，SHA-256 `7ed7605fdb58dcdf975fd348bd759f2ece4f368b14f970c3b560a7f97e1b7b50`，本地 147,667,283 字节，仅差 12 字节）；
- 上一版发布：[v1.33](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.33) 附件 `LeCalc-1.33.apk`（147,666,767 字节，约 140.83 MiB；SHA-256 `ceb93113ed7aac57ea52dc04f878c271241e7a35f551e0fadc8677f9a0c30a50`，由 CI 签名构建，含扫描/手写模型；本地 clean 构建 147,666,779 字节，仅差 12 字节；比 v1.32 本地增加 964 字节）；
- 上一版发布：[v1.32](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.32) 附件 `LeCalc-1.32.apk`（147,665,803 字节，约 140.83 MiB；SHA-256 `b943be6c5625bbc5ddf2a588ffe4dc592b30aee67cb309208a31f935afbc1b5e`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,665,815 字节，仅差 12 字节；比 v1.31 本地增加 2,724 字节）；
- 上一版发布：[v1.31](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.31) 附件 `LeCalc-1.31.apk`（147,663,083 字节，约 140.82 MiB；SHA-256 `9A4CD25D492AA86B2F80A3224F0A4E4F74A92AF2B53B8930DC8BD6F2A8013409`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,663,091 字节，仅差 8 字节；比 v1.30 本地增加 2,072 字节）；
- 上一版发布：[v1.30](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.30) 附件 `LeCalc-1.30.apk`（147,661,007 字节，约 140.8 MiB；SHA-256 `5223B9113D1DB60193B42056357E516FAE68514B930F2A2743F70DB6FC85D1D3`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,661,019 字节，仅差 12 字节；比 v1.29 本地增加 1,808 字节）；
- 上一版发布：[v1.29](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.29) 附件 `LeCalc-1.29.apk`（147,659,203 字节，约 140.8 MiB；SHA-256 `B6CA9CD8F6E032B8C6EC2B136207CB7EE08EDF3C90BCB16027898EFA747D92C3`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,659,211 字节，仅差 8 字节；比 v1.28 本地增加 912 字节）；
- 上一版发布：[v1.28](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.28) 附件 `LeCalc-1.28.apk`（147,658,291 字节，约 140.8 MiB；SHA-256 `4D7C44FF46762365C77E0D337C5E80A35AADCBFC7CAF57AAB4C97988C29D1C1DA`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,658,299 字节，仅差 8 字节；比 v1.27 本地增加 100 字节）；
- 上一版发布：[v1.27](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.27) 附件 `LeCalc-1.27.apk`（147,658,191 字节，约 140.8 MiB；SHA-256 `8603E2C30619D83E9FF1DC35046C68077256B0EB502750EF134225138AE3B74C`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,658,199 字节，仅差 8 字节；比 v1.26 本地减少 2,572 字节）；此前 [v1.26](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.26) 附件 `LeCalc-1.26.apk`（147,660,763 字节，约 140.8 MiB；SHA-256 `A6FEE5F9E03EA03E2B889CA88F89D49441A8C173D0EC00D7705B23808B5B92A9`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,660,771 字节，仅差 8 字节；比 v1.25 本地增加 4,068 字节）；此前 [v1.25](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.25) 附件 `LeCalc-1.25.apk`（147,656,691 字节，约 140.8 MiB；SHA-256 `159F55650AB21F58AE5B8301ED70E0FFE98724F8E13AF850DF80B97BD8B94650`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,656,703 字节，仅差 12 字节；比 v1.24 本地增加 6,700 字节）；此前 [v1.24](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.24) 附件 `LeCalc-1.24.apk`（147,649,995 字节，约 140.8 MiB；SHA-256 `32823CA9996F702EDA21CD92CA164E8EC8BE588478D53B99E45A011597F8AA4F`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,650,003 字节，仅差 8 字节；比 v1.23 本地增加 5,484 字节）；此前 [v1.23](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.23) 附件 `LeCalc-1.23.apk`（147,644,507 字节，约 140.8 MiB；SHA-256 `E4B24F5BC91F4AE10C8AA44A7A967F7CF510C086E0FC324B7D9BE24ED2DA0F21`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,644,519 字节，仅差 12 字节；比 v1.22 本地增加 6,244 字节）；此前 [v1.22](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.22) 附件 `LeCalc-1.22.apk`（147,638,267 字节，约 140.8 MiB；SHA-256 `FE52D78E1E21D1677BBC8CA0EDE8EE87B76B6BAF351311C4F8FB6724B2C2C45C`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,638,275 字节，仅差 8 字节；比 v1.21 本地增加 11,480 字节）；此前 [v1.21](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.21) 附件 `LeCalc-1.21.apk`（147,626,787 字节，约 140.8 MiB；SHA-256 `DE0AFC94419E7E700B5BE6B692FD162835A25A898984B0C35C7E4A461A0CC11C`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,626,795 字节，仅差 8 字节；比 v1.20 本地增加 7,740 字节）；此前 [v1.20](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.20) 附件 `LeCalc-1.20.apk`（147,619,047 字节，约 140.8 MiB；SHA-256 `19009A656D6F604A233D77C67B9308223742511D147CA1FFD85722DDCE2D1288`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,619,055 字节，仅差 8 字节；比 v1.19 本地增加 444 字节）；此前 [v1.19](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.19) 附件 `LeCalc-1.19.apk`（147,618,599 字节，约 140.8 MiB；SHA-256 `4E06AFCFA9858F91845E33C90AC4C088F44B521030B0F5C3F876B923EA3E20C4`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,618,611 字节，仅差 12 字节；比 v1.18 本地增加 848 字节）；此前 [v1.18](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.18) 附件 `LeCalc-1.18.apk`（147,617,755 字节，约 140.8 MiB；SHA-256 `B67CC199D0BA1DF4009957AC9E65E472AEE6C66DC9423741146F5D365AAA58DF`，由 CI 用 GitHub Secrets 中的密钥签名构建，含扫描/手写模型；本地 clean 构建 147,617,763 字节，仅差 8 字节；比 v1.17 增加 2,576 字节）；此前 [v1.17](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.17) 附件 `LeCalc-1.17.apk`（147,615,179 字节，约 140.8 MiB；SHA-256 `702D0195D9C0A572A64C269016777C68FA5B4C165AE8CE4754D65CE167059EC3`）；[v1.16](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.16) 附件 `LeCalc-1.16.apk`（163,569,816 字节，约 156.0 MiB；SHA-256 `4D9C3C652AD66F498CBE4CDE2ED866B7713F1BC39B4FE323F829FF57322D25BF`）；[v1.15](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.15) 附件 `LeCalc-1.15.apk`（163,568,280 字节，约 156.0 MiB；SHA-256 `B12A0B6A61ED7798F7AB9B13CEFA4BB3C68A40C2E15ABB80F2AFD09F7E0C4888`）、[v1.14](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.14) 附件 `LeCalc-1.14.apk`（163,520,016 字节，约 155.9 MiB；SHA-256 `A2BC82AD2F5BEFA3CBB0D702548B6849526D4C2C3A6E76BC6D8B61AD2FF3588E`）；[v1.13](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.13) 附件 `LeCalc-1.13.apk`（163,519,824 字节）、[v1.12](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.12) 附件 `LeCalc-1.12.apk`（163,519,660 字节）、[v1.11](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.11) 附件 `LeCalc-1.11.apk`（163,519,324 字节）、[v1.10](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.10) 附件 `LeCalc-1.10.apk`（163,513,000 字节）、[v1.9](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.9) 附件 `LeCalc-1.9.apk`（163,513,132 字节）、[v1.8](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.8) 附件 `LeCalc-1.8.apk`（163,512,328 字节）、[v1.7](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.7) 附件 `LeCalc-1.7.apk`（163,512,288 字节）、[v1.6](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.6) 附件 `LeCalc-1.6.apk`（163,512,104 字节）、[v1.5](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.5) 附件 `LeCalc-1.5.apk`（163,511,312 字节）、[v1.4](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.4) 附件 `LeCalc-1.4.apk`（163,509,528 字节）、[v1.3](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.3)、[v1.2](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.2)、[v1.1](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.1)、[v1.0](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.0) 保留旧包。
- 线上站点：<https://lelandycrain.github.io/LeCalc/> 已部署 v1.43 构建（commit `c9002a9`，主 JS `assets/index-DdmMjP78.js`；Pages run 53106529594 成功）。
- 上一版线上站点：v1.42 构建（commit `1570479`，主 JS `assets/index-CbgxlbZe.js`；Pages run 53101238138 成功）。
- 上一版线上站点：v1.41 构建（commit `399ee17`，主 JS `assets/index-_OYlUDK9.js`；Pages run 53091424681 成功）。
- 上一版线上站点：v1.40 构建（commit `1ed73fa`，主 JS `assets/index-Dumw3Mdi.js`；Pages run 53089437260 成功）。
- 上一版线上站点：v1.39 构建（commit `401e8c7`，主 JS `assets/index-Bsv-vDrk.js`；Pages run 53086604363 成功）。
- 上一版线上站点：v1.38 构建（commit `03f013c`，主 JS `assets/index-Cvm4k4Zb.js`；Pages run 53084736094 成功）。
- 上一版线上站点：v1.37 构建（commit `10e6b27`，主 JS `assets/index-CUV3VNG-.js`；Pages run 53082841194 成功）。
- 上一版线上站点：v1.36 构建（commit `12fe147`，主 JS `assets/index-Bhz5XbjM.js`；Pages run 53080793088 成功）。
- 上一版线上站点：v1.35 构建（commit `fe51752`，主 JS `assets/index-DHfw9dq9.js`；Pages run 53078870398 成功）。
- 上一版线上站点：v1.34 构建（commit `d276084`，主 JS `assets/index-jI0zIZAi.js` 含 `LeCalc v1.34`；Pages run 53076764710 成功）。
- 上一版线上站点：v1.33 构建（commit `7e71870`，主 JS `assets/index-Dy5t5iJ7.js` 含 `LeCalc v1.33` 与数值显示格式；Pages run 53074708397 成功）。
- 上一版线上站点：v1.32 构建（commit `621b4c9`，主 JS `assets/index-BahWER0G.js` 含 `LeCalc v1.32`、数据表格批量粘贴/复制已用区域与新增公式函数；Pages run 53057108098 成功）。
- 上一版线上站点：v1.31 构建（commit `0bdcc93`，主 JS `assets/index-Bb7--9Fa.js` 含 `LeCalc v1.31`、复数乘方/共轭/倒数与 CODATA 2022 常数库；Pages run 53054159907 成功）。
- 上一版线上站点：v1.30 构建（commit `0c6c61d`，主 JS `assets/index-Cq2Tp7yj.js` 含 `LeCalc v1.30`、跟随活动块的笔记数学键盘与云端 AI 扫描式图片裁剪；Pages run 53048800796 成功）。
- 上一版线上站点：v1.29 构建（commit `d29ff16`，主 JS `assets/index-DCdGRGuX.js`；Pages run 53042535437 成功）。
- 上一版线上站点：v1.28 构建（commit `0d4085c`，主 JS `assets/index-B4SQ5YQE.js`；Pages run 53031641084 成功）。
- 上一版线上站点：v1.27 构建（commit `01df038`，主 JS `assets/index-CqmXR-BR.js`；Pages run 53019786744 成功）。
- 干净克隆复现（较早的提交 0d199dd）：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm exec cap sync android` 与 Gradle `assembleDebug` 曾全部成功；该提交的树哈希为 `fe18edd7ef30f7261cd9afa539e68b5db8775c9c`。

## 尚未覆盖 / 后续

以下不在当前验证范围内，发布前应继续处理：

- 扫描的复杂背景、手写体与真实照片的自动文档边缘检测准确率（v1.41 已能自动检测纸张边缘，无法判断时回退默认四角，整页占满图片会回退；真实照片仍需验证）；
- 真实 Android 设备上的回归（v1.4 起的扫描分栏/透视、程序员多槽记忆/历史持久化、云端 AI 流式输出与停止，以及 v1.33–v1.43 的数值格式、常数元数据、主计算器复数/i^i、数据表格范围/撤销/CSV/动态行列、扫描自动边缘检测、显示清洗与多尺寸适配等）；
- 应用商店上架不在当前计划内（个人自用），v1.14 通过 GitHub Release 分发；若将来公开发布，仍需处理隐私政策联系方式与 CoMER 再分发许可；
- CoMER 权重的公开再分发许可（见 NOTICE；Pix2Text 为 MIT；Whisper 已随语音功能移除，不再分发）；
- 云端 AI 各厂商的真实图片输入支持、CORS 与兼容性差异（v1.36 只做静态能力提示与模拟测试，未逐一连接真实服务验证）；
- 与卡西欧 fx-999CN CW II 对照：函数表格、比例式和科学常数库已在 v1.21 补上；独立统计/回归与概率分布已在 v1.22 补上，矩阵与向量已在 v1.23 补上，数据表格已在 v1.24 补上；度分秒、极坐标、循环小数、质因数分解、工程记数、余数已在 v1.25 补上，复数工具已在 v1.26 补上；P1–P4 计划项已补齐。v1.27 按用户确认精简：合并“换算”和“科学工具”为“工具”，移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证，并去掉换算中重复的进制转换；保留度分秒、极坐标、循环小数、质因数分解、工程记数、余数与复数。v1.28 进一步收敛全局历史：只保留计算、程序员、求解与云端 AI 的提交结果，移除实际从未写入的绘图筛选项；README 功能表、截图与云端 AI 位置按当前顺序更新，并增加可随时切换的英文版 README。v1.29 清理残留旧名与废弃词典键，云端 AI 改为文字优先并增加截屏/粘贴图片等输入，笔记数学块与图形表达式可调出应用内数学键盘。v1.30 让笔记数学键盘跟随活动块并滚动回当前字段，云端 AI 题目图片改用与扫描一致的裁剪/四角透视面板后再发送。v1.31 为复数工具增加整数乘方、共轭、倒数与极坐标结果，并把科学常数库更新到 36 个 CODATA 2022 常数。v1.32 为数据表格新增 PRODUCT、MEDIAN、POWER、SIGN、FLOOR、CEIL、LN、LOG、EXP，并增加 TSV/CSV 批量粘贴与“复制已用区域”。v1.33 为数值结果增加自动/科学/工程显示格式（只改屏幕显示）。v1.34 为科学常数库补充不确定度与来源，v1.35 修复主计算器复数/i^i，v1.36 增加云端 AI 图片能力提示，v1.37–v1.40 完成数据表格范围选择、撤销/重做、CSV 文件导入导出与动态行列，v1.41 加入扫描自动边缘检测，v1.42 清洗计算/求解之间的引擎内部名称，v1.43 完成多尺寸适配、全功能回归与文档校准。已覆盖范围、缺失项和后续优先级见 [REMAINING_TASKS.md](REMAINING_TASKS.md)。

用户已反馈：v1.3 真机验收基本 OK；云端 AI 真实验证 OK。

完整的待办与发布前清单见 [REMAINING_TASKS.md](REMAINING_TASKS.md)。

**语言 / Languages：** 简体中文 | [English](README.en.md)
