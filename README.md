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
| 多设备协作 | 通过 GitHub 同一 `main` 及分支/PR 同步公司电脑与家里电脑；签名密钥不随仓库分发：CI 从 GitHub Actions Secrets 读取，本机另有位于仓库外的上传密钥（见 docs/RELEASE.md）；详见 [多台电脑协作](docs/COLLABORATION.md) |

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

多台电脑（例如公司 + 家里）的拉取、分支、发布和冲突处理见 [多台电脑协作](docs/COLLABORATION.md)。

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

- 当前版本 v1.43：188 项单元测试、57 项 Playwright 多轮测试、26 种视口 × 10 工作区 × 中英文共 520 项布局检查，以及扩展离线/模型检查均通过；运行方式与覆盖范围见上文“自动化验证”。
- 各版本测试计数、APK/AAB 大小与哈希、GitHub Release/Pages run、线上构建等历史记录见 [docs/RELEASE_HISTORY.md](docs/RELEASE_HISTORY.md)。
- 尚未覆盖、真机待确认和发布阻塞项见 [docs/STATUS.md](docs/STATUS.md)。

## 文档导航

- [更新历史](CHANGELOG.md)
- [当前状态与待办](docs/STATUS.md)
- [发布流程](docs/RELEASE.md)
- [发布与验证历史](docs/RELEASE_HISTORY.md)
- [多台电脑协作](docs/COLLABORATION.md)
- [隐私说明](docs/PRIVACY.md)

## 尚未覆盖 / 后续

真机回归、真实云端 AI 厂商兼容性、复杂背景/手写照片的扫描准确率、CoMER 再分发许可和待决策事项见 [docs/STATUS.md](docs/STATUS.md)。
