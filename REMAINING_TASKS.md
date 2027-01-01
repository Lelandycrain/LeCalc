# LeCalc 剩余任务与发布准备

更新时间：2027-01-01（第四十四轮：v1.43 多尺寸适配、全功能自测与文档校准）。

- 仓库：<https://github.com/Lelandycrain/LeCalc>（public，main 分支）
- 工作目录：`E:\workspace\DeepSeek harness workspace\LeCalc`

## 本轮已完成（2027-01-01）

### v1.43 第四十四轮（多尺寸适配、全功能自测与文档校准）

- **正确性自测**：修复计算页从历史回填表达式后仍保留上一条结果的问题（外部输入变化会清除旧结果/错误，重新求值）；Playwright 新增历史回填旧结果清理、全部 10 个工作区默认渲染无 page error/KaTeX 错误、求解页 11 个示例逐个精确结果三条回归。
- **多尺寸适配**：`check-layouts.mjs` 扩展到 26 种视口（新增 667×375、740×360 横屏，900×700、1023×768 平板横栏，1180×820、1194×834、1366×1024、1920×1080），中英文各 260 项共 520 项；断言计算器键盘完整可见、横屏 640–1023px 双栏布局、语言确实生效，并忽略横向滚动容器内的误报。CSS 为高度 ≤860px 的平板/笔记本启用紧凑计算键盘，英文横屏科学分类不换行挤压键盘，窄横屏程序员页隐藏输入进制提示以消除顶部溢出。
- **离线验证**：`check-offline.mjs` 扩展到统计回归与概率分布、矩阵乘法/逆、向量点积、数据表格公式/扩行/CSV 导出、科学工具复数、历史与设置；加强程序员结果（0x8）、换算结果（200）与绘图追踪断言，并检查全流程无 KaTeX/page error。
- **文档校准**：README/README.en 修正数据表格当前功能与 200×26 上限、测试数（188 单元/57 端到端）、布局矩阵（26×10×2=520）、离线验证范围、Node.js 22.12+、签名密钥存放、横屏双栏宽度范围、构建/发版示例版本、APK 体积与遗留状态表；RELEASE 更新当前版本与真机待确认清单；MULTI_DEVICE 修正签名密钥说明。第 4 项文件/章节重组未执行，等待用户确认。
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

## 现在仍未完成 / 需要继续处理

| 优先级 | 任务 | 说明 |
| --- | --- | --- |
| P1 | 安卓真机 / 新 WebView 回归 | 用户反馈 v1.3 真机验收基本 OK。早期模拟器（Android 9 / WebView Chrome 104）验证过 UI、返回键、`f(x)`、`log_b`、OCR（`x + 1 = 2`）和手写/相机/OCR 相关路径，但旧 WebView 在反复重负载 WASM 推理时曾出现 native crash（SIGTRAP）。v1.4 移除了语音以降低负载；新增的扫描并排分栏/四角透视、程序员多槽记忆/历史持久化、云端 AI 流式与停止生成尚未在真机复测。v1.5 的计算内存浮层（MS/M+/M−/MR/MC）、绘图屏幕键盘、统一历史（程序员/云端 AI 回填）也待真机回归；v1.6 的绘图全曲线追踪、键盘固定区块、历史分栏顺序待真机确认；v1.7 的 LaTeX 函数脚标解析修复也待真机确认；v1.8 重排后的数学键盘分类、2nd 切换与新版按键也待真机确认；v1.9 的合并求解、云端 AI 独立入口、手机菜单与计算/程序员一屏布局、Android 手写全屏也待真机确认（Web 端已用 390×844 与 360×800 视口模拟验证）；v1.10 移除基础/科学切换并让手机键盘自适应撑满的排版也待真机确认；v1.11 的程序员页宽度铺满、小数点在 0 后、复制菜单层级与换算页新工具也待真机确认；v1.12 的汇率默认 CNY→CNY、分享图片生成/保存（Android Documents 与系统分享回退）也待真机确认（网页端图片预览、下载与分享回退已由 Playwright 覆盖）。v1.13–v1.43 的后续改动（显示格式、常数元数据、主计算器复数/i^i、云端 AI 图片提示、数据表格范围/撤销/CSV/动态行列、扫描自动边缘、显示清洗与多尺寸适配等）也已由自动化覆盖，仍需真机逐项确认。 |
| P0 | CoMER 权重再分发许可 | 仍无明确答复。上游 CoMER 仓库 `Green-Wood/CoMER` 无 LICENSE（issue #15 未回复），论文作者为 Wenqi Zhao、Liangcai Gao（北京大学王选计算机研究所；公开邮箱 wenqizhao@stu.pku.edu.cn、gaoliangcai@pku.edu.cn）；ink-on 作者 Kim Seung-dae（kocacolla@gmail.com）的 Apache-2.0 是否覆盖权重未确认（issues #2/#3 未回复）。建议同时向两方索取书面许可，明确权重/ONNX/INT8/商业使用/修改/再分发范围；未回复不等于许可。Whisper 已随语音功能移除。详见 NOTICE。**若只在本机自用、不再公开分发（仓库改私有、下架含权重的公开 Release/网页），通常不再涉及再分发许可；当前仓库与 Release 公开，仍属公开分发。** 许可问题仍未解决，当前 v1.43 仍内置该权重。 |
| — | 正式签名与分发（个人自用） | 截至 v1.43 持续按标签自动发布；上传密钥已备份并配置 GitHub Actions Secrets；`android-release.yml` 已验证。按用户决定**不上架应用商店**（小米应用商店暂不接受个人开发者账号，需要企业主体），仅通过 GitHub Release 分发签名 APK。v1.4 已发布：[Release v1.4](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.4) 附件 `LeCalc-1.4.apk`（163,509,528 字节，约 155.9 MiB，SHA-256 `6483D2BCAA2F7E725574DC40FF2E82FD44377E68270ACD2FB6CE17650288D802`），CI run 52660994657 全步骤成功；仅内置扫描/手写模型。v1.5 已发布：[Release v1.5](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.5) 附件 `LeCalc-1.5.apk`（163,511,312 字节，约 155.9 MiB，SHA-256 `896BE140E7EAE46FAE24234A1896C4B19DDAA94AE017A39C7A253CAC42A1BCAC`），CI run 52668078014 全步骤成功；仅内置扫描/手写模型。v1.6 已发布：[Release v1.6](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.6) 附件 `LeCalc-1.6.apk`（163,512,104 字节，约 155.9 MiB，SHA-256 `21A86268C0EF08C3944A7554CD493579C861A84CC8B8CB9966E3043F66C60963`），CI run 52673446838 全步骤成功；仅内置扫描/手写模型。v1.7 已发布：[Release v1.7](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.7) 附件 `LeCalc-1.7.apk`（163,512,288 字节，约 155.9 MiB，SHA-256 `A92D740A50489CE651D002265D9F0CE4A6B6284CD7BBE1091A29B9F3F717AB61`），CI run 52677193498 全步骤成功；仅内置扫描/手写模型。v1.8 已发布：[Release v1.8](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.8) 附件 `LeCalc-1.8.apk`（163,512,328 字节，约 155.9 MiB，SHA-256 `52B28F2BC96B68523D29A07D5AC9D6474BE277908795CF3522EDAB8549C5770F`），CI run 52681014318 全步骤成功；仅内置扫描/手写模型。v1.9 已发布：[Release v1.9](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.9) 附件 `LeCalc-1.9.apk`（163,513,132 字节，约 155.9 MiB，SHA-256 `DE71C972B29ADBC8C0F6DF99876463010FF5F4979E2AF77175A41E47E9B630A9`），CI run 52691603034 全步骤成功；仅内置扫描/手写模型。v1.10 已发布：[Release v1.10](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.10) 附件 `LeCalc-1.10.apk`（163,513,000 字节，约 155.9 MiB，SHA-256 `E568A52E5D361ACF06980A3E4906F64EA0AD671383D9412EFA51213B7E876EEA`），CI run 52697945607 全步骤成功；仅内置扫描/手写模型。v1.11 已发布：[Release v1.11](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.11) 附件 `LeCalc-1.11.apk`（163,519,324 字节，约 155.9 MiB，SHA-256 `3306B5BC0C32A96D526D068758BDB52E8CD287B73B5936F67621DA2A1FDAE683`），CI run 52704941880 全步骤成功；仅内置扫描/手写模型。v1.12 已发布：[Release v1.12](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.12) 附件 `LeCalc-1.12.apk`（163,519,660 字节，约 155.9 MiB，SHA-256 `AAB6E29CBDE8FE05FDC1474F6D14D70A5FC86E1070683D989425AC6D355421B9`），CI run 52713131465 全步骤成功；仅内置扫描/手写模型。 |
| P1 | 扫描/手写真机复测 | 语音输入已彻底移除（不再需要语音验收）。用户反馈 v1.3 真机验收基本 OK（含手写/扫描/相机路径）；v1.4 的扫描并排分栏与四角透视、手写在新版本 WebView 中的稳定性，以及 v1.5 内存/绘图键盘/历史改动需复测；v1.13 全屏手写坐标修复后仍建议在真机重写 `x² − 6x − 7` 等公式确认识别效果；v1.34–v1.43 的新功能（包括显示清洗与多尺寸适配）已由自动化覆盖，仍需真机逐项确认。 |
| P2 | 扫描增强（剩余） | 并排分栏与四角透视已实现；v1.41 已自动检测纸张边缘（失败时回退默认内缩 4% 四角，可点“重新检测边缘”）。复杂背景、手写体与真实照片的检测准确率仍待增强/验证。 |
| P2 | CI 与 Release | 截至 v1.43 持续按标签验证；Web 部署由 `.github/workflows/deploy-pages.yml` 自动完成；`.github/workflows/android-release.yml` 已完成 APK/AAB 自动构建与标签发版验证（v1.1/v1.2/v1.3）。v1.4 标签 run 52660994657 全步骤成功并发布 [Release v1.4](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.4)（`LeCalc-1.4.apk` 163,509,528 字节，SHA-256 `6483D2BCAA2F7E725574DC40FF2E82FD44377E68270ACD2FB6CE17650288D802`）。`pnpm cap:sync` 不再剥离模型，CI 会把扫描、手写两套模型打进 APK/AAB（Whisper 已移除）；CI 干净构建比本地旧 assets 构建小约 10.8 MB。v1.5 标签 run 52668078014 全步骤成功并发布 [Release v1.5](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.5)（`LeCalc-1.5.apk` 163,511,312 字节，SHA-256 `896BE140E7EAE46FAE24234A1896C4B19DDAA94AE017A39C7A253CAC42A1BCAC`）；Pages 部署成功。v1.6 标签 run 52673446838 全步骤成功并发布 [Release v1.6](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.6)（`LeCalc-1.6.apk` 163,512,104 字节，SHA-256 `21A86268C0EF08C3944A7554CD493579C861A84CC8B8CB9966E3043F66C60963`）；Pages 部署成功。v1.7 标签 run 52677193498 全步骤成功并发布 [Release v1.7](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.7)（`LeCalc-1.7.apk` 163,512,288 字节，SHA-256 `A92D740A50489CE651D002265D9F0CE4A6B6284CD7BBE1091A29B9F3F717AB61`）；Pages 部署成功。v1.8 标签 run 52681014318 全步骤成功并发布 [Release v1.8](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.8)（`LeCalc-1.8.apk` 163,512,328 字节，SHA-256 `52B28F2BC96B68523D29A07D5AC9D6474BE277908795CF3522EDAB8549C5770F`）；Pages 部署成功。v1.9 标签 run 52691603034 全步骤成功并发布 [Release v1.9](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.9)（`LeCalc-1.9.apk` 163,513,132 字节，SHA-256 `DE71C972B29ADBC8C0F6DF99876463010FF5F4979E2AF77175A41E47E9B630A9`）；Pages 部署成功。v1.10 标签 run 52697945607 全步骤成功并发布 [Release v1.10](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.10)（`LeCalc-1.10.apk` 163,513,000 字节，SHA-256 `E568A52E5D361ACF06980A3E4906F64EA0AD671383D9412EFA51213B7E876EEA`）；Pages 部署成功。v1.11 标签 run 52704941880 全步骤成功并发布 [Release v1.11](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.11)（`LeCalc-1.11.apk` 163,519,324 字节，SHA-256 `3306B5BC0C32A96D526D068758BDB52E8CD287B73B5936F67621DA2A1FDAE683`）；Pages 部署成功。v1.12 标签 run 52713131465 全步骤成功并发布 [Release v1.12](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.12)（`LeCalc-1.12.apk` 163,519,660 字节，SHA-256 `AAB6E29CBDE8FE05FDC1474F6D14D70A5FC86E1070683D989425AC6D355421B9`）；Pages 部署成功。 |
| P2 | 云端 AI（剩余） | 用户已反馈真实服务验证 OK。v1.4 新增测试连接、常用模型建议、SSE 流式输出与停止生成、401/402/403/404/429/5xx/超时/CORS 友好提示，均由本地测试覆盖；不同厂商、模型的 CORS 与图片支持仍可能不同，必要时使用兼容中转地址。v1.36 已在设置与图片确认框中提示厂商/模型图片能力差异（仅提示、不阻止发送）；真实厂商兼容性尚未逐一验证。 |
| P3 | 微信小程序版本（待决策） | **仅记录评估，尚未开始，后续由用户决定。** 不能把现有页面直接用 web-view 套壳：个人类型小程序不支持 web-view，业务域名还需要 ICP 备案。核心风险是 MathLive/KaTeX DOM 渲染不可用、数学库可能有小程序禁止的 eval/new Function、单包 2 MB/总包 30 MB、121 MB 本地 OCR 模型无法直接入包，以及云 AI 请求域名白名单。先做 2–4 天 POC（0.3–0.6M token）验证数学核心、公式显示、分包、分享和请求，再决定是否做核心工具版（1.5–3M token，3–5 周）；详见下方评估。 |

### 功能差距：卡西欧 fx-999CN CW II（2026-12-31 评估）

京东商品页确认型号为 **卡西欧 fx-999CN CW II**。依据[京东商品页](https://item.jd.com/10214371753050.html)、[卡西欧官方说明书](https://support.casio.com/global/cn/calc/manual/fx-991CNCWII_999CNCWII_cn/index.html)与[官方商城](https://www.casiostore.com.cn/calculator/hskx/FX-999CNCWII/s9893.html)：官方定位为 12 个应用、500+ 种功能；“分布”和“数据表格”为 999 机型独有。

LeCalc 已覆盖或超过的部分：书写计算/分数/幂根/对数/三角、微积分与符号求解、方程/不等式、复数根、进制与位运算、单位换算、自定义函数、绘图、会计算的笔记、OCR/手写和云端 AI。相对它，目前用户可见的缺口如下；均非模型或 Android 原生权限问题。

| 优先级 | 缺失应用/能力 | 判断与建议 |
| --- | --- | --- |
| 已完成（v1.21，S–M） | 函数表格（f/g 表、范围/步长；卡西欧 30/45 行）；比例式 A:B=X:D；科学常数库 | 已实现：绘图页“函数表格”视图、求解侧栏比例式、输入工具栏科学常数库（36 个 CODATA 2022 常数，搜索并插入 SI 数值） |
| 已完成（v1.22，M） | 统计与 7 类回归、二项/正态/泊松分布（含反正态分位数） | 已实现独立“统计”工作区：描述统计、加权 7 类回归、概率分布；输入与参数本机保存 |
| 已完成（v1.23，M） | 矩阵（卡西欧最大 4×4）、向量（2D/3D） | 已实现独立“矩阵与向量”工作区：矩阵 8 类运算、向量 8 类运算、KaTeX 结果、输入本机保存 |
| 已完成（v1.24；v1.40 扩展，L） | 数据表格（初始 45×5，可扩至 200×26；公式、相对/绝对引用、范围选择、撤销/重做、CSV 导入导出） | 已实现独立“数据表格”工作区：公式解析、依赖求值、循环检测、复制粘贴引用偏移、批量粘贴 TSV/CSV/文件、范围选择、会话内 50 步撤销/重做、动态扩行扩列、CSV 导出、本机保存 |
| 已完成（v1.34，S） | 科学常数不确定度与来源 | 36 项常数补充 exact/uncertainty/source；卡片显示精确值/± 与来源；插入只给 SI 数值 | 单元/端到端通过；发布数据见下 |
| 已完成（v1.33，S） | 自动/科学/工程数字显示格式 | 新增 `Settings.numberNotation`；显示层格式化，不改变复制/历史/导出；计算页、函数表格、数据表格统一 | 单元/端到端通过；发布数据见下 |
| 已完成（v1.32，S–M） | 数据表格新增公式与 TSV/CSV 批量粘贴/复制 | PRODUCT/MEDIAN/POWER/SIGN/FLOOR/CEIL/LN/LOG/EXP；批量粘贴自动识别 TSV/CSV、引号、截断与覆盖统计、公式相对引用偏移；复制已用区域为 TSV；v1.32 时保持 45×5，v1.40 起支持动态扩展至 200×26 | 单元/端到端/布局通过；发布数据见下 |
| 已完成（v1.31，S–M） | 复数整数乘方/共轭/倒数/极坐标结果；科学常数库 CODATA 2022 与 36 项 | 复数工具三种模式统一显示直角/极坐标/共轭/倒数/模/辐角，算术模式增加整数乘方；常数库按 NIST CODATA 2022 更新并新增 12 项 | 单元/端到端/布局通过；发布数据见下 |
| 已完成（v1.30，S–M） | 笔记键盘跟随活动块、云端 AI 扫描式图片裁剪/四角透视 | 键盘渲染在活动数学块或图形表达式之后并自动滚动回当前块；云端 AI 图片经扫描面板裁剪/透视后使用，不做本地 OCR | 单元/端到端/布局通过；发布数据见下 |
| 已完成（v1.29，S–M） | 残留文案/词典清理、云端 AI 输入 A、笔记数学键盘 | 云端 AI 文字优先并增加拍照/相册/截屏/粘贴图片；笔记数学块和图形表达式可调出应用内键盘；旧名与废弃英文键清理 | 单元/端到端/布局通过；发布数据见下 |
| 已完成（v1.28，S） | 历史来源与双语 README | 全局历史只记录计算/程序员/求解/云端 AI 的提交结果；README 功能表与截图按当前工作区顺序，新增英文 README 与页首页尾语言切换 | 单元/端到端/布局通过；发布数据见下 |
| 已完成并精简（v1.27，S–M） | 换算与科学工具合并为“工具”；保留度分秒、极坐标、循环小数、质因数分解、工程记数、余数与复数；移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证与重复的进制转换 | 单元/端到端/布局均通过；侧栏滚动与页脚固定 |

边界说明：LeCalc 的方程求解已覆盖自由形式方程/方程组（含三元示例），缺的是系数引导界面和二次顶点/三次极值展示；函数表格与数据表格是不同功能。P1（函数表格/比例/科学常数库）已在 v1.21 完成并发布；P2（统计与回归、概率分布）已在 v1.22 完成；P3（矩阵与向量）已在 v1.23 完成；数据表格已在 v1.24 完成；P4b-1 科学工具（度分秒、极坐标、循环小数、质因数分解、工程记数、RndFix、余数、随机整数）已在 v1.25 完成；v1.27 按用户确认精简：合并“换算/科学工具”为“工具”，移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证与重复进制转换；P1–P4 中保留的功能已具备测试、验证与发布记录。

### 待决策：微信小程序版本（2026-12-31 评估）

**结论：可以做，但不建议直接做全功能移植；先做 POC，再决定核心工具版。** 现有 Web/Android 的 UI、React 组件、MathLive、KaTeX DOM、Capacitor/IndexedDB、ONNX OCR 运行时都不能直接搬；纯数学、程序员、换算、格式化、AI 协议和部分输入几何逻辑可优先考虑复用。本轮不实现小程序，不改分享（分享只保留系统分享）。

**优点**

- 微信内独立入口，无需安装 APK，iOS 也可用；原生支持分享给好友和朋友圈（onShareAppMessage / onShareTimeline）。
- 无需携带约 141 MiB（148 MB）APK；纯计算核心可脱离模型运行。
- 长期可将纯领域核心抽为共享包，供 Web/Android、小程序和测试共用。

**缺点与平台限制（需在立项前确认）**

- 小程序没有 DOM；MathLive 自定义元素和当前 KaTeX HTML/CSS 渲染不能原样运行，数学键盘、公式渲染、结果展示都要重写。
- 小程序禁止 eval 和 new Function；当前 Compute Engine/Nerdamer 原始依赖中可见这类用法，Web 构建是否已裁剪仍需实测。若无法兼容，只能替换引擎或改服务端计算。
- 官方当前限制：整个小程序所有分包不超过 30 MB，单个主包/分包不超过 2 MB；扫描/手写模型约 121 MB，不能直接入包，且本地文件（200 MB）能下载不等于能在 WXWebAssembly 中运行。
- 小程序网络请求只能访问已配置的 HTTPS 域名且需 ICP 备案；自定义 API 地址无法保留，国外 AI 服务可能无法使用；需要自己的服务器代理时会增加成本和隐私问题。
- 没有 Service Worker；离线能力不能与当前 PWA/Android 完整对齐。云 AI 仍需网络。
- 需要单独维护 UI 和测试（微信开发者工具、真机；现有 Playwright 不能覆盖小程序 UI），后续每个功能要双端维护。
- 个人主体不能用 web-view；上线需微信公众平台注册、备案、服务类目和审核。企业 web-view 仍要求业务域名 ICP 备案，且体验不如原生。

**复杂度、token 与耗时估算（开发阶段输入+输出，粗略，不含注册/备案/审核等待）**

| 方案 | 范围 | 复杂度 | Token 预估 | 开发+调试耗时 | 评价 |
| --- | --- | --- | --- | --- | --- |
| POC 验证 | 抽取数学/程序员/换算核心，验证无 eval、公式显示、2 MB 分包、分享和请求 | 中低 | 0.3–0.6M | 2–4 天 | 先做，失败及时止损 |
| 核心工具版 | 计算、程序员、求解、换算、历史、设置、自研数学键盘/公式显示、原生分享；不含 OCR/手写/笔记/绘图/完整云 AI | 中高 | 1.5–3M | 3–5 周 | 最现实的可发布版本 |
| 标准版 | 核心版 + 绘图 + 简化笔记 + 只支持可备案域名及国内云 AI | 高 | 3–6M | 6–10 周 | 双端维护成本明显增加 |
| 全功能版 | 本地扫描/手写模型、完整离线、全部云 AI/自定义中转 | 很高，部分高风险 | 8–15M 起，可能更高 | 3–6 个月以上 | 不建议现在做，可能受模型体积、WXWebAssembly/ORT 适配和审核限制 |

**建议**：先做 POC（2–4 天，0.3–0.6M token）。POC 通过后优先做核心工具版；OCR/手写、笔记、绘图和完整云 AI 留到后续版本。若只是想在微信用得更顺，现有 PWA + 系统分享已足够；小程序的主要价值是微信内独立入口，不是分享能力。

**待用户确认**：① 是否先做 POC；② 个人还是企业主体；③ 第一版必须包含哪些工作区；④ 扫描/手写是否必须；⑤ 是否接受注册、备案、审核；⑥ 是否接受一个只做核心功能、不是全功能的版本。确认前不写小程序代码。

## 本轮验证结果

### v1.43 第四十四轮

- `pnpm verify:all --rounds=3`：`VERIFY_ALL_PASSED rounds=3 offline=true`（端口 35224）；typecheck、188 单元、构建、57 项 Playwright × 3、布局 520 项与扩展离线/模型验证通过。
- 单元 188 项；Playwright 57 项（新增历史回填旧结果清理、全工作区默认渲染无错误、求解 11 个示例逐个精确结果）；截图 17 张；Android 本地构建 `LeCalc-1.43.apk` 147,672,891 字节（SHA-256 `C6700457AA62145081FACDBE4AA8020A1AB10C98CBC6583B84E3B48D2018EFBB`）、AAB 148,188,561 字节（SHA-256 `F8AF3EED69FED759591EDE9BABB0684B264CA5E13700CC7ABA8AB9DBF7BEDDB6`）；模型/字体未变，AAB/APK 审计通过（1253 项、12 模型、16.42 MB 字体、单个共享 ORT WASM），`apksigner` v2 通过；比 v1.42 增加 108 字节；CI/Release：`v1.43` 标签（commit `c9002a9`）run 53106544941 全步骤成功，附件 `LeCalc-1.43.apk` 147,672,883 字节，SHA-256 `c0877156945d3fa68598ddeccc17df38ec30ee51d3bf83670e1fa3f0414f341f`（本地 147,672,891 字节，差 8 字节）；Pages run 53106529594 成功，线上主 JS `assets/index-DdmMjP78.js`。

### v1.42 第四十三轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 32378）；typecheck、188 单元、构建、54 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元 188 项（25 个文件；名称清洗、复数/i/e/γ、正体变量计算/方程组/不等式/变量选择、旧历史导出）；Playwright 54 项（复数精确值渲染、正体变量方程组变量列表 x/y/z）；截图 17 张；Android 本地构建 `LeCalc-1.42.apk` 147,672,783 字节（SHA-256 `3B33394AC9F05A60FB52A3C5F81ADE876B3ECE2E8FBF3DEAF020DEF7B26CCC36`）、AAB 148,188,471 字节（SHA-256 `DE9DF72FE2B6211219424305E2152C52F627BD17C67589B65B1EB2C396D131EE`）；模型/字体未变，AAB/APK 审计通过（1253 项、12 模型、16.42 MB 字体、单个共享 ORT WASM），`apksigner` v2 通过；比 v1.41 增加 972 字节；CI/Release：`v1.42` 标签（commit `1570479`）run 53101251142 全步骤成功，附件 `LeCalc-1.42.apk` 147,672,771 字节，SHA-256 `85dd95a3af355b17b73610d2ccc37a008daaf8165b5c731807fa4211a58e547e`（本地 147,672,783 字节，差 12 字节）；Pages run 53101238138 成功，线上主 JS `assets/index-CbgxlbZe.js`。

### v1.41 第四十二轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 27981）；typecheck、178 单元、构建、53 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元 178 项（文档边缘检测/均匀图回退）；Playwright 53 项（扫描面板自动检测/回退提示）；截图 17 张；Android 本地构建 `LeCalc-1.41.apk` 147,671,811 字节（SHA-256 `2D8A5DA5D3120978244241B61E59CBBEE90DCC68618E143CFFE6876F1BA2157F`）、AAB 148,187,478 字节（SHA-256 `112301D656F6610F7406BF88355175A72A64A1D8E8E57E1198B90EDF72F75410`）；比 v1.40 增加 1,120 字节；CI/Release：`v1.41` 标签（commit `399ee17`）run 53091436497 全步骤成功，附件 `LeCalc-1.41.apk` 147,671,799 字节，SHA-256 `ff2c0132078cce660b1010a643fbae3d90fa54385213994487a504a699e6e21f`（本地 147,671,811 字节，差 12 字节）；Pages run 53091424681 成功，线上主 JS `assets/index-_OYlUDK9.js`。

### v1.40 第四十一轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 26233）；typecheck、177 单元、构建、53 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元 177 项（动态扩行扩列/公式引用）；Playwright 53 项（添加行列、F1 公式、A55、刷新保留、330 个单元格）；截图 17 张；Android 本地构建 `LeCalc-1.40.apk` 147,670,691 字节（SHA-256 `38270BBB0C71754BD78B1C7320F88C2B549CE555DACE26926B3DC3C733B1CB68`）、AAB 148,186,360 字节（SHA-256 `AE3996DFFE53E39723E3801982538CBC12F505F89126866267E70C398C2193C1`）；比 v1.39 增加 480 字节；CI/Release：`v1.40` 标签（commit `1ed73fa`）run 53089450941 全步骤成功，附件 `LeCalc-1.40.apk` 147,670,683 字节，SHA-256 `fb473f55f0e9348404f1a992128e05fdbbfc3c79c2ad930c3da100c59bd52dd1`（本地 147,670,691 字节，差 8 字节）；Pages run 53089437260 成功，线上主 JS `assets/index-Dumw3Mdi.js`。

### v1.39 第四十轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 23556）；typecheck、176 单元、构建、52 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元 176 项（CSV 引号/往返）；Playwright 52 项（CSV 文件导入与下载内容/BOM）；截图 17 张；Android 本地构建 `LeCalc-1.39.apk` 147,670,211 字节（SHA-256 `DA24224E79326314465B2BD4A95BB81A498DBD5444C4DC8D7104BED5DF0B9E0B`）、AAB 148,185,879 字节（SHA-256 `F52BA0FD29FCEED1B88101839BC7DEEFEDA1163563B3FB8276F69ACD2ED8FAD5`）；比 v1.38 增加 576 字节；CI/Release：`v1.39` 标签（commit `401e8c7`）run 53086619803 全步骤成功，附件 `LeCalc-1.39.apk` 147,670,203 字节，SHA-256 `f0ff262e9c00254b883d3300f375b8e529787b0ccd62416c9a30a2951e9b25a3`（本地 147,670,211 字节，差 8 字节）；Pages run 53086604363 成功，线上主 JS `assets/index-Bsv-vDrk.js`。

### v1.38 第三十九轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 22139）；typecheck、175 单元、构建、51 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元 175 项（历史栈上限/redo 清空）；Playwright 51 项（编辑/批量粘贴撤销重做）；截图 17 张；Android 本地构建 `LeCalc-1.38.apk` 147,669,635 字节（SHA-256 `8C9BD7AD386D2B8300F41FE8F281C4F98E5F12F02078448E102321ECA1811FB6`）、AAB 148,185,298 字节（SHA-256 `1E5E29D84C2091963161F016D9767CAB81617BD643F2ADBCB25D506A08C6742E`）；比 v1.37 增加 528 字节；CI/Release：`v1.38` 标签（commit `03f013c`）run 53084746838 全步骤成功，附件 `LeCalc-1.38.apk` 147,669,627 字节，SHA-256 `73cf2d0e42fe48fe52d691ddb2dff522cbe5bfd8e65c4a52459116c2907f54fb`（本地 147,669,635 字节，差 8 字节）；Pages run 53084736094 成功，线上主 JS `assets/index-Cvm4k4Zb.js`。

### v1.37 第三十八轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 20745）；typecheck、174 单元、构建、50 项 Playwright × 2、布局 360 项与离线/模型验证通过。
- 单元测试 174 项（选区归一化/清空）；Playwright 50 项（选区复制/清空）；截图 17 张；Android 本地构建 `LeCalc-1.37.apk` 147,669,107 字节（SHA-256 `F5AEEC8FDA5856133C7DE90D53EF4EC0E0AD94DC2BFC160543BBEF94477921B3`）、AAB 148,184,775 字节（SHA-256 `1B936BC11D737988F497C14686557C89CFA8AF937819393BC5F8511F299A8A0D`）；比 v1.36 增加 708 字节；CI/Release：`v1.37` 标签（commit `10e6b27`）run 53082854102 全步骤成功，发布 [Release v1.37](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.37)，附件 `LeCalc-1.37.apk` 147,669,099 字节，SHA-256 `e96b14e731dc4dd31cda5db02470a8bbd1a1df036c44def5ed5dd4de87adcd86`（本地 147,669,107 字节，差 8 字节）；Pages run 53082841194 成功，线上主 JS `assets/index-CUV3VNG-.js`。

### v1.36 第三十七轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（端口 19228）；typecheck、173 项单元测试、构建、49 项 Playwright × 2、布局 360 项与离线/模型验证全部通过。
- 单元 173 项；Playwright 49 项；截图 17 张；Android 本地 clean 构建 `LeCalc-1.36.apk` 147,668,399 字节（SHA-256 `7FC43C31443214B5F3DADB4DF938B3CCCCE864FB4F661B9F285E9ECE35DAA15A`）、AAB 148,184,068 字节（SHA-256 `6BF00C765BDE5C6409FF839A96E2571D0F239C5FAFDD225CCF5A0414B417ED98`）；相对 v1.35 增加 1,060 字节；CI/Release：`v1.36` 标签（commit `12fe147`）run 53080807054 全步骤成功，发布 [Release v1.36](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.36)，附件 `LeCalc-1.36.apk` 147,668,391 字节，SHA-256 `a9620d9a021a6ec8f62ca26b494d56b3db51aa3c611bdf4a3264bbd100194e1b`（本地 147,668,399 字节，差 8 字节）；Pages run 53080793088 成功，线上主 JS `assets/index-Bhz5XbjM.js`。

### v1.35 第三十六轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 17903）；typecheck、172 项单元测试、构建、49 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：172 项（24 个文件）；新增主计算器复数函数/复幂回归测试（含 i^i、0^0、RAD 复三角）。
- Playwright：49 项 × 2 轮；新增 LaTeX 面板输入 i^i 并在计算页核对近似值用例。
- 响应式 360 项通过；离线预缓存 184 项与两套模型通过。
- 截图：v1.35 构建重拍全部 17 张。
- Android 本地 clean 构建：`LeCalc-1.35.apk` 147,667,339 字节（SHA-256 `007AAAF43A485540486978506CC6FFFAC31FD3CF296E5832CD5990D0EE557540`）；AAB 148,183,025 字节（SHA-256 `EFF7AF5127891343D659CFADCF7B561D1A04D9D3B9C7C7FFC269C0D0C6212C8C`）；`apksigner` v2、aapt2 versionCode 36 / versionName 1.35；模型/字体未变；相对 v1.34 增加 56 字节。
- CI/Release：`v1.35` 标签（commit `fe51752`）run 53078883087 全步骤成功，发布 [Release v1.35](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.35)，附件 `LeCalc-1.35.apk` 147,667,331 字节，SHA-256 `b265b2690317cd33d691ba7d93b0f80ccb2d265c51fffa7d068098c2ba6a5068`（本地 147,667,339 字节，差 8 字节）；Pages run 53078870398 成功。

### v1.34 第三十五轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 16516）；typecheck、171 项单元测试、构建、48 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：171 项（24 个文件）；新增科学常数元数据测试。
- Playwright：48 项 × 2 轮；常数用例增加精确值/± 与 English Exact value 断言。
- 响应式：中英文各 180 项；离线：预缓存 184 项、两套模型，通过。
- 截图：v1.34 构建重拍全部 17 张。
- Android 本地 clean 构建：`LeCalc-1.34.apk` 147,667,283 字节（SHA-256 `57929613F775FEB5897A22115F35C2EE4856EDD4EAB8CE34F785270E170E20E6`）；AAB 148,182,950 字节（SHA-256 `11CAB82BFF5C850B2F5775E638B9D7997D7EB04E83DBBA3B32F07756D754BBD8`）；`apksigner` v2 通过；`aapt2` versionCode 35 / versionName 1.34；模型 12 项、字体 16.42 MB 未变；相对 v1.33 增加 504 字节。
- CI/Release：`v1.34` 标签（commit `d276084`）run 53076780529 全步骤成功，发布 [Release v1.34](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.34)，附件 `LeCalc-1.34.apk` 147,667,271 字节，SHA-256 `7ed7605fdb58dcdf975fd348bd759f2ece4f368b14f970c3b560a7f97e1b7b50`（本地 147,667,283 字节，差 12 字节）；Pages run 53076764710 成功。

### v1.33 第三十四轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 15061）；typecheck、170 项单元测试、构建、48 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：170 项（24 个测试文件）全部通过；新增显示格式单测（自动/科学/工程、负数、零、进位、复数和默认行为）。
- Playwright：48 项 × 2 轮全部通过；新增数字显示格式用例（计算页、数据表格、科学/工程切换、刷新保留），English 设置检查新分组。
- 响应式：中英文各 180 项（共 360 项）全部通过。
- 离线：预缓存 184 项、两套模型、断网重算通过，无 pageerror。
- 截图：使用 v1.33 构建重拍全部 17 张，页脚版本为 v1.33。
- Android 本地 clean 构建：`LeCalc-1.33.apk` 147,666,779 字节（SHA-256 `D73320B677E0C856D461DE6742C3C9056A60B25C60E06F702C00210DB3A5B610`）；AAB 148,182,452 字节（SHA-256 `539D07A1318BE5542A8A61A334A6F94E6F957CAD78B3E8119138EEBCA4CEED12`）；`apksigner` v2 通过；`aapt2` versionCode 34 / versionName 1.33；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；相对 v1.32 增加 964 字节。
- CI/Release：`v1.33` 标签（commit `7e71870`）run 53074722106 全步骤成功，发布 [Release v1.33](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.33)，附件 `LeCalc-1.33.apk` 147,666,767 字节，SHA-256 `ceb93113ed7aac57ea52dc04f878c271241e7a35f551e0fadc8677f9a0c30a50`（本地 147,666,779 字节，差 12 字节）；Pages run 53074708397 成功，线上主 JS `assets/index-Dy5t5iJ7.js` 含 `LeCalc v1.33`。

### v1.32 第三十三轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 12037）；typecheck、169 项单元测试、构建、47 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：169 项（24 个测试文件）全部通过；净增 4 项（`dataTable.test.ts` 14 项）：新增 PRODUCT/MEDIAN/POWER/SIGN/FLOOR/CEIL/LN/LOG/EXP 结果与空范围行为、对数定义域/参数/非有限结果错误，TSV/CSV 引号解析与错误、批量粘贴公式偏移/覆盖/截断统计、已用区域与带引号 TSV 序列化往返。
- Playwright：47 项 × 2 轮全部通过；新增“data table bulk pastes TSV/CSV, truncates and copies the used range”用例（清空表格后从 B2 粘贴、公式偏移与结果、已用区域复制和剪贴板内容、CSV 识别与覆盖统计、非法引号不改表、E45 截断）；English 设置用例扩展数据表格新按钮/弹窗/新函数提示与错误文案检查。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）；数据表格在 390×844 下无横向溢出。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 截图：使用 v1.32 构建重拍全部 17 张；数据表格截图显示新增“批量粘贴/复制已用区域”按钮，侧栏页脚版本号为 v1.32。
- Android 本地 clean 构建：`LeCalc-1.32.apk` 147,665,815 字节（SHA-256 `EAAF8F441498B61CF75462B5A4DE0AD03C77EF55AABEBBDA7B1BC998B7D26A4F`）；AAB 148,181,498 字节（SHA-256 `355A13D00C9C2BCC659F00B537C9E5D7CC68FA69CD5CD5F496883DCD4085FBA9`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 33 / versionName 1.32；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.31 本地 APK 增加 2,724 字节。
- CI/Release：`v1.32` 标签（commit `621b4c9`）run 53057118093 全步骤成功，发布 [Release v1.32](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.32)，附件 `LeCalc-1.32.apk` 147,665,803 字节，SHA-256 `b943be6c5625bbc5ddf2a588ffe4dc592b30aee67cb309208a31f935afbc1b5e`（本地 147,665,815 字节，差 12 字节）；Pages run 53057108098 成功，线上主 JS `assets/index-BahWER0G.js` 含 `LeCalc v1.32`。

### v1.31 第三十二轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 10404）；typecheck、165 项单元测试、构建、46 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：165 项（24 个测试文件）全部通过；净增 4 项——复数核心新增共轭/倒数/整数乘方与 DEG/RAD 极坐标格式（`complexNumbers.test.ts` 6 项）、复数工具调度新增乘方与零倒数行（`scienceTools.test.ts` 12 项）、常数库新增 CODATA 2022 数值与 36 项/新搜索断言（`scientificConstants.test.ts` 4 项）。
- Playwright：46 项 × 2 轮全部通过；复数用例扩展为验证共轭/倒数/极坐标结果行、乘方 `-7 + 24i`、字段切换为指数与非法指数错误；常数库用例断言 36 项、CODATA 2022 提示、精细结构常数搜索/插入与“无量纲”；English 用例补充共轭/倒数/乘方标签与占位、复数提示，以及常数弹窗英文名称与 36 项。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 截图：使用 v1.31 构建重拍全部 17 张；复数工具截图显示新增的极坐标形式/共轭/倒数行，侧栏页脚版本号为 v1.31。
- Android 本地 clean 构建：`LeCalc-1.31.apk` 147,663,091 字节（SHA-256 `3E0F668D7C698970A949F8CEC00E521DD9627D5BC38443CBF4B6D4A9B70F2FD1`）；AAB 148,178,773 字节（SHA-256 `7EF8B83E0EF487D93C4CBD2B7AF06EE6A627B700B3F36C860FDEEB8408796CE0`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 32 / versionName 1.31；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.30 本地 APK 增加 2,072 字节。
- CI/Release：`v1.31` 标签（commit `0bdcc93`）run 53054169847 全步骤成功，发布 [Release v1.31](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.31)，附件 `LeCalc-1.31.apk` 147,663,083 字节，SHA-256 `9A4CD25D492AA86B2F80A3224F0A4E4F74A92AF2B53B8930DC8BD6F2A8013409`（本地 147,663,091 字节，差 8 字节）；Pages run 53054159907 成功，线上主 JS `assets/index-Bb7--9Fa.js` 含 `LeCalc v1.31`。

### v1.30 第三十一轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 8687）；typecheck、161 项单元测试、构建、46 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：161 项（24 个测试文件）全部通过；本次未新增单测。
- Playwright：46 项 × 2 轮全部通过；笔记键盘测试新增“添加 2 个数学块并定位到第 3 个块，键盘应直接位于该块之后，切换到第 1 块时再次跟随”；云端 AI 题目图片测试覆盖扫描式面板的截屏、选区裁剪、四角透视、使用图片和直接发送图片；公式扫描面板既有裁剪/透视/截图/粘贴用例继续通过。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）；笔记键盘继续在 390×844 下验证无横向溢出并自动滚动到活动块。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 截图：使用 v1.30 构建重拍全部 17 张；云端 AI 截图显示新的“添加题目图片”入口，页脚版本号为 v1.30。
- Android 本地 clean 构建：`LeCalc-1.30.apk` 147,661,019 字节（SHA-256 `7576CC33D56E0DAA0D613A3AF30CEBBF9ECE61FF2B31CBB8C8EE67D30A135060`）；AAB 148,176,707 字节（SHA-256 `9F486675CC97A01F0576197D9B54E8EA0C7C311F3F37FC0836DA8B2E57AC4099`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 31 / versionName 1.30；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.29 本地 APK 增加 1,808 字节。
- CI/Release：`v1.30` 标签（commit `0c6c61d`）run 53048814114 全步骤成功，发布 [Release v1.30](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.30)，附件 `LeCalc-1.30.apk` 147,661,007 字节，SHA-256 `5223B9113D1DB60193B42056357E516FAE68514B930F2A2743F70DB6FC85D1D3`（本地 147,661,019 字节，差 12 字节）；Pages run 53048800796 成功，线上主 JS `assets/index-Cq2Tp7yj.js` 含 `LeCalc v1.30`。

### v1.29 第三十轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 6802）；typecheck、161 项单元测试、构建、46 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：161 项（24 个测试文件）全部通过；本次未新增单测。
- Playwright：46 项 × 2 轮全部通过；新增“笔记数学键盘打开/写入/收起与 390 px 无横向溢出”“云端 AI 文字优先、截屏取题、页面粘贴图片并直接发送给模型”用例；云端 AI 既有用例补充新使用约定与免责声明断言；手机菜单历史副标题断言更新。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）；笔记键盘额外在 390×844 下验证。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 截图：使用 v1.29 构建重拍全部 17 张；云端 AI 截图显示文字优先与四类图片来源，页脚版本号为 v1.29。
- Android 本地 clean 构建：`LeCalc-1.29.apk` 147,659,211 字节（SHA-256 `E50DD442B153277AE9B6D2659119EE0287D860A020038F855019E37CD52602EE`）；AAB 148,174,920 字节（SHA-256 `49713CF1E7AAADC6314C74E2338A26066C3BC4A49ACE48324E99E5D23E3E5F90`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 30 / versionName 1.29；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.28 本地 APK 增加 912 字节。
- CI/Release：`v1.29` 标签（commit `d29ff16`）run 53042542402 全步骤成功，发布 [Release v1.29](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.29)，附件 `LeCalc-1.29.apk` 147,659,203 字节，SHA-256 `B6CA9CD8F6E032B8C6EC2B136207CB7EE08EDF3C90BCB16027898EFA747D92C3`（本地 147,659,211 字节，差 8 字节）；Pages run 53042535437 成功，线上主 JS `assets/index-DCdGRGuX.js` 含 `LeCalc v1.29`，且不含旧“智解”界面文案。

### v1.28 第二十九轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 4144）；typecheck、161 项单元测试、构建、44 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：161 项（24 个测试文件）全部通过；新增历史来源顺序与标签断言（`HISTORY_WORKSPACES` / `HISTORY_SOURCE_LABEL`）。
- Playwright：44 项 × 2 轮全部通过；历史抽屉筛选项断言更新为“全部、计算、程序员、求解、云端 AI”；其余用例保持通过。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 截图：使用 v1.28 构建按 17 张既有画面重拍；页脚版本号更新，画廊顺序不变（云端 AI 在笔记之后）。
- Android 本地 clean 构建：`LeCalc-1.28.apk` 147,658,299 字节（SHA-256 `5D913116512D48EB699605B2E2659E7103D060D0DA623C5DC884C13DD54F9EE8`）；AAB 148,174,007 字节（SHA-256 `889C9B12DD01C380B98DF3D3CDA416F3587A36D2DD66DEAE87BB881407F107B7`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 29 / versionName 1.28；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.27 本地 APK 增加 100 字节。
- CI/Release：`v1.28` 标签（commit `0d4085c`）run 53031658015 全步骤成功，发布 [Release v1.28](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.28)，附件 `LeCalc-1.28.apk` 147,658,291 字节，SHA-256 `4D7C44FF46762365C77E0D337C5E80A35AADCBFC7CAF57AAB4C97988C29D1C1DA`（本地 147,658,299 字节，差 8 字节）；Pages run 53031641084 成功，线上主 JS `assets/index-B4SQ5YQE.js` 含 `LeCalc v1.28`。

### v1.27 第二十八轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 1920）；typecheck、160 项单元测试、构建、44 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：160 项（24 个测试文件）全部通过；移除 RndFix/随机整数/运算验证/多语句/寄存器相关用例、换算进制转换用例，回退 dataTable 变量表达式扩展；保留并验证度分秒、极坐标、循环小数、质因数分解、工程记数、余数、复数调度等。
- Playwright：44 项 × 2 轮全部通过；新增侧栏滚动与页脚固定用例（1280×720、900×650）；转换测试更新为 18 项工具；科学工具用例改为先切到“科学与数学”，仅保留度分秒/极坐标/循环小数/质因数分解/工程记数/余数与复数；英文用例覆盖合并后的工具页与标签。
- 响应式：中文、English 各 180 项（共 360 项）全部通过（10 个工作区）。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 验收补充：旧 `/convert` 重定向到 `/tools`，默认“换算”页签；工具页签状态在 localStorage 记忆；转换页与科学工具页在切换页签时保持输入。
- Android 本地 clean 构建：`LeCalc-1.27.apk` 147,658,199 字节（SHA-256 `53FCCEEE21C250EFC6A4B95F328526F0F326ED6EC6D18C6438D73F0E06B8BC42`）；AAB 148,173,896 字节（SHA-256 `CA0DA0BABA1322563A4A5959BE001E0F144133905E46094B51140E46B3EA4406`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 28 / versionName 1.27；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.26 本地 APK 减少 2,572 字节。
- CI/Release：`v1.27` 标签（commit `01df038`）run 53019798460 全步骤成功，发布 [Release v1.27](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.27)，附件 `LeCalc-1.27.apk` 147,658,191 字节，SHA-256 `8603E2C30619D83E9FF1DC35046C68077256B0EB502750EF134225138AE3B74C`（本地 147,658,199 字节，差 8 字节）；Pages run 53019786744 成功，线上主 JS `assets/index-CqmXR-BR.js` 含 `LeCalc v1.27`、合并后的“工具”工作区与“科学与数学”页签。

### v1.26 第二十七轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 63035）；typecheck、170 项单元测试、构建、43 项 Playwright × 2 轮、双语布局 396 项与离线/模型验证全部通过。
- 单元测试：170 项（24 个测试文件）全部通过；新增 12 项：dataTable 表达式变量求值 2 项、scienceTools 验证/语句/复数调度 6 项、complexNumbers 解析/格式化/四则/极坐标 4 项。
- Playwright：43 项 × 2 轮全部通过；新增科学工具 P4b-2 1 项（运算验证成立/不成立/错误、多语句赋值与箭头、寄存器延续、故障语句号、清零、复数直角/极坐标/四则/除零、刷新后保留）；English 用例扩展验证/寄存器/复数标签。
- 响应式：中文、English 各 198 项（共 396 项）全部通过。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 英文界面：新增 45 条词典项（验证、语句、复数与表达式错误）；验证见 English 用例。
- Android 本地 clean 构建：`LeCalc-1.26.apk` 147,660,771 字节（SHA-256 `F0028741F3500C5BC00AA5D54CA32CE1DD1F334B65A7E778EA4EA1A04BC5D50A`）；AAB 148,176,455 字节（SHA-256 `5B1A2ECA653D84FA876E877EC628ACD2072249829BBAB845FB3A55A2321CE191`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 27 / versionName 1.26；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.25 本地 APK 增加 4,068 字节。
- CI/Release：`v1.26` 标签（commit `e5dd199`）run 53008200385 全步骤成功，发布 [Release v1.26](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.26)，附件 `LeCalc-1.26.apk` 147,660,763 字节，SHA-256 `A6FEE5F9E03EA03E2B889CA88F89D49441A8C173D0EC00D7705B23808B5B92A9`（本地 147,660,771 字节，差 8 字节）；Pages run 53008186430 成功，线上主 JS `assets/index-Cdwb8Vkr.js` 含 `LeCalc v1.26` 与运算验证、多语句/寄存器、复数工具。

### v1.25 第二十六轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 61589）；typecheck、158 项单元测试、构建、42 项 Playwright × 2 轮、双语布局 396 项与离线/模型验证全部通过。
- 单元测试：158 项（23 个测试文件）全部通过；新增科学工具 12 项（度分秒解析/进位、极坐标 ↔ 直角坐标、循环小数 ↔ 分数/循环节、质因数分解、工程记数进位、RndFix 小数位/有效数字、截断商余、随机整数含端点与调度器）。
- Playwright：42 项 × 2 轮全部通过；P4b 新增科学工具 1 项（度分秒模式、极坐标 RAD/DEG、循环小数/分数、质因数分解、工程记数、RndFix、余数、随机整数生成与无效范围、刷新后保留工具与输入）；English 用例扩展科学工具标签。
- 响应式：中文、English 各 198 项（共 396 项）全部通过。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 英文界面：科学工具页面与核心错误新增 86 条词典项（并修正通用“输入”翻译为 Input）；验证见 English 用例。
- Android 本地 clean 构建：`LeCalc-1.25.apk` 147,656,703 字节（SHA-256 `BD70FE0B5A647D1851C2B27EAB61EF2E47C3C50F429C1618223140E2AAA15C0F`）；AAB 148,172,381 字节（SHA-256 `C3E6EB4264E7FA8DA0C54ADA2A0B9623E8688654D8C2F32945E7749380F64CFB`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 26 / versionName 1.25；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.24 本地 APK 增加 6,700 字节。
- CI/Release：`v1.25` 标签（commit `74ecd57`）run 53004279326 全步骤成功，发布 [Release v1.25](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.25)，附件 `LeCalc-1.25.apk` 147,656,691 字节，SHA-256 `159F55650AB21F58AE5B8301ED70E0FFE98724F8E13AF850DF80B97BD8B94650`（本地 147,656,703 字节，差 12 字节）；Pages run 53004264357 成功，线上主 JS `assets/index-6MChD72U.js` 含 `LeCalc v1.25` 与科学工具。

### v1.24 第二十五轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 60127）；typecheck、146 项单元测试、构建、41 项 Playwright × 2 轮、双语布局 360 项与离线/模型验证全部通过。
- 单元测试：146 项（22 个测试文件）全部通过；新增数据表格 10 项（45×5 结构与规范化、公式优先级、聚合/标量函数与范围、链式/前向/绝对引用、循环引用、语法/除零/定义域/名称/引用错误、空范围、复制偏移与粘贴求值）。
- Playwright：41 项 × 2 轮全部通过；P4 新增数据表格 1 项（225 格、公式重算、$ 绝对引用、复制粘贴相对引用、循环引用与除零错误、刷新后保留数据与选中格）；English 用例扩展数据表格标签。
- 响应式：中文、English 各 180 项（共 360 项）全部通过。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 英文界面：数据表格页面与核心错误新增 33 条词典项；验证见 English 用例。
- Android 本地 clean 构建：`LeCalc-1.24.apk` 147,650,003 字节（SHA-256 `3E48F6A90F9467C9EA89D38A2A1A82D695A0FC35E69FB5D90D93E3B12E180137`）；AAB 148,165,698 字节（SHA-256 `75C2F1B7ED9ED69E939D2A1498430738F883CFD57209B9B667814F087A8FC7BF`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 25 / versionName 1.24；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.23 本地 APK 增加 5,484 字节。
- CI/Release：`v1.24` 标签（commit `67b0577`）run 53000475087 全步骤成功，发布 [Release v1.24](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.24)，附件 `LeCalc-1.24.apk` 147,649,995 字节，SHA-256 `32823CA9996F702EDA21CD92CA164E8EC8BE588478D53B99E45A011597F8AA4F`（本地 147,650,003 字节，差 8 字节）；Pages run 53000461272 成功，线上主 JS `assets/index-Qiz-sRYA.js` 含 `LeCalc v1.24` 与数据表格。

### v1.23 第二十四轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 58484）；typecheck、136 项单元测试、构建、40 项 Playwright × 2 轮、双语布局 324 项与离线/模型验证全部通过。
- 单元测试：136 项（21 个测试文件）全部通过；新增矩阵（解析与行号、加减/乘法/标量/转置、1–4 阶行列式、求逆与奇异/非方阵、单位矩阵、LaTeX）与向量（解析与维数、加减/数乘、数量积、叉积、模长、单位向量、夹角、零向量与维数校验）共 15 项。
- Playwright：40 项 × 2 轮全部通过；P3 新增矩阵与向量工作区 2 项（A×B、det(A)、A⁻¹、A+B、kA、单位矩阵与阶数校验、错误行号、页签保留输入；数量积、叉积、模长、RAD/DEG 夹角、2D 叉积报错、刷新后保留维数与运算）；English 用例扩展矩阵/向量标签。
- 响应式：中文、English 各 162 项（共 324 项）全部通过。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 英文界面：矩阵与向量页面与核心校验文案新增约 80 条词典项；验证见 English 用例。
- Android 本地 clean 构建：`LeCalc-1.23.apk` 147,644,519 字节（SHA-256 `1D8D3CD56F0AF82FBE76F8B26DEEBCF8DA2999B9F11F6B8AC928D05B1F3C84CA`）；AAB 148,160,201 字节（SHA-256 `852DFEC335F953B6B5C0EADD6BB1F31FBD4EB8A46381AB46770F5581223018E3`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 24 / versionName 1.23；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.22 本地 APK 增加 6,244 字节。
- CI/Release：`v1.23` 标签（commit `f63f824`）run 52996779391 全步骤成功，发布 [Release v1.23](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.23)，附件 `LeCalc-1.23.apk` 147,644,507 字节，SHA-256 `E4B24F5BC91F4AE10C8AA44A7A967F7CF510C086E0FC324B7D9BE24ED2DA0F21`（本地 147,644,519 字节，差 12 字节）；Pages run 52996768595 成功，线上主 JS `assets/index-B0_x2ta9.js` 含 `LeCalc v1.23`、矩阵与向量。

### v1.22 第二十三轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 56822）；typecheck、121 项单元测试、构建、38 项 Playwright × 2 轮、双语布局 288 项与离线/模型验证全部通过。
- 单元测试：121 项（19 个测试文件）全部通过；新增统计/回归（数据解析上限与行号、加权四分位、协方差/相关系数、7 类回归含非法定义域与不稳定设计）与分布（二项/正态/泊松 PMF/CDF、反正态分位数、参数/定义域/列表上限校验）共 11 项。
- Playwright：38 项 × 2 轮全部通过；P2 新增统计工作区（单/双变量描述统计、7 类回归切换、错误行号、频数权重、页签切换保留输入）与概率分布（二项/正态/分位数/区间/泊松计算与参数校验、刷新后保留参数）2 项；并扩展 English 回归测试断言统计页页签、字段、结果与分布选项已翻译。
- 响应式：中文、English 各 144 项（共 288 项）全部通过；英文统计页在 320–375px 的页签与数据类型分段按钮改为允许换行，修复窄屏溢出。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 英文界面：统计页与核心校验文案新增约 108 条词典项（含动态错误、页签、回归/分布选项与参数标签），并由切换 English 的回归测试实际验证。
- Android 本地 clean 构建：`LeCalc-1.22.apk` 147,638,275 字节（SHA-256 `0BDE01ACD130B287776442740C7C8939FC5B26625C219AA9785B30D24008478F`）；AAB 148,153,971 字节（SHA-256 `1C7EAC2A6E77B9C9043692909C96B79226682A565F4E92055DAE34015E2C636A`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 23 / versionName 1.22；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.21 本地 APK 增加 11,480 字节。
- CI/Release：`v1.22` 标签（commit `d9e0692`）run 52992920921 全步骤成功，发布 [Release v1.22](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.22)，附件 `LeCalc-1.22.apk` 147,638,267 字节，SHA-256 `FE52D78E1E21D1677BBC8CA0EDE8EE87B76B6BAF351311C4F8FB6724B2C2C45C`（本地 147,638,275 字节，差 8 字节）；Pages run 52992909892 成功，线上主 JS `assets/index-BhwWyToK.js` 含 `LeCalc v1.22`、统计/回归/概率分布。

### v1.21 第二十二轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 54960）；typecheck、110 项单元测试、构建、36 项 Playwright × 2 轮、双语布局与离线/模型验证全部通过。
- 单元测试：110 项（17 个测试文件）全部通过；新增函数表格（45/30 行上限、负步长、参数数量、单格错误）、比例式和科学常数搜索/LaTeX 数值转换测试。
- Playwright：36 项 × 2 轮全部通过；P1 新增函数表格（用已保存的 f/g 生成 5 行数值表、空状态打开函数编辑器定义 f、返回坐标图）、比例式两种模式求 X，以及科学常数库搜索“光速”并插入 299792458。
- 响应式：中文、English 各 126 项（共 252 项）全部通过；另手工测量 320/390/1280 宽度下输入工具栏（6 个入口）、函数表格（320px 内部无横向滚动）、科学常数弹窗与比例式卡片，无页面横向溢出。
- 离线：Service Worker 预缓存 184 项、下载两套模型、断网重载；计算/OCR/手写/程序员/求解/绘图/笔记/换算全部通过，无 pageerror。
- 绘图页回归修复：视图切换入口放在工具栏而非头部后，既有“添加曲线后数学键盘位置稳定”恢复；工具栏允许换行，表格面板提供“返回坐标图”；“键盘输入”聚焦增加下一任务重试以兼容按钮焦点顺序。
- 英文界面：新增常数库入口 aria “Scientific constants”等已翻译，并由切换 English 的回归测试断言。
- Android 本地 clean 构建：`LeCalc-1.21.apk` 147,626,795 字节（SHA-256 `D3D58C3A1029ADE23CD388EC39CA50787EAAD6B48ED1CA4AF4E53DA25359F5E3`）；AAB 148,142,474 字节（SHA-256 `C6B2E8D73265DE784628CB83BA5DD38BC44454A4CBE65C6D117176A1E024577E`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 22 / versionName 1.21；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.20 本地 APK 增加 7,740 字节。
- CI/Release：`v1.21` 标签（commit `e0df566`，由本地 `e5545746` 经 GitHub API 同步；本地与远端历史继续分叉但树一致）run 52988338481 全步骤成功，发布 [Release v1.21](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.21)；附件 `LeCalc-1.21.apk` 147,626,787 字节，SHA-256 `DE0AFC94419E7E700B5BE6B692FD162835A25A898984B0C35C7E4A461A0CC11C`（本地 clean 147,626,795 字节，差 8 字节）；Pages run 52988324428 成功，线上主 JS `assets/index-DUjQxbWk.js` 含 `LeCalc v1.21`、函数表格、比例式与科学常数库。

### v1.20 第二十一轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 51238）；包含 typecheck、单元、构建、Playwright、布局矩阵与离线/模型验证。
- 单元测试：100 项（14 个文件）全部通过；新增/更新键盘分组与常驻实常数/符号分离测试，以及清空占位符行的方程组测试。
- Playwright：32 项 × 2 轮全部通过。覆盖六列运算工具行的相邻关系（AC/退格、%/分式、π/e）、π/e 计算、i/∞/° 只在“符号”页、函数面板新键盘、空输入点“添加方程行”的提示，以及 cases 两行→“添加方程行”+Ctrl/⌘+Enter 扩至四行→保留一个空占位行→求解。
- 响应式：中文、English 各 18 视口 × 7 工作区 = 各 126 项（共 252 项）全部通过；在 320×700、390×844、1280×950 检查计算、函数弹窗与求解页，无横向溢出；≤430px 的分类标签为四列网格，无孤立单标签。320px 宽时六列工具行单键约 41×59px。
- 离线：真实 Service Worker 预缓存 184 项、下载两套模型、断网重载；计算 14、OCR `x + 1 = 2`、手写、程序员、求解、绘图、笔记、换算全部通过；无 pageerror。
- 英文界面实测：工具行分组 aria 为 Operations and constants，标签页为 Symbols，π/e aria 为 Pi / Euler's number e。
- Android 本地 clean 构建：`LeCalc-1.20.apk` 147,619,055 字节（SHA-256 `94BD754F7BC61E9B5C100CB106356122D62FBBBE383EC276DF826CA033F38F3E`）；AAB 148,134,732 字节（SHA-256 `C9AC583AFEEDDFC2E226CC78767C3E08F9B8E614318F03336AE462CB9E182244`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 21 / versionName 1.20；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。相对 v1.19 本地 APK 增加 444 字节。
- CI/Release：`v1.20` 标签（commit `a56f270`，由本地 `d7454d9` 经 GitHub API 同步；本地与远端历史继续分叉但树一致）run 52979606031 全步骤成功，发布 [Release v1.20](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.20)；附件 `LeCalc-1.20.apk` 147,619,047 字节，SHA-256 `19009A656D6F604A233D77C67B9308223742511D147CA1FFD85722DDCE2D1288`（本地 clean 147,619,055 字节，差 8 字节）；Pages run 52979591895 成功，线上主 JS `assets/index-CuQt05pT.js` 含 `LeCalc v1.20`、六列运算工具行、符号页与多行方程组。

### v1.19 第二十轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、本次端口 46931）；包含 typecheck、单元、构建、Playwright、布局矩阵与离线/模型验证。
- 单元测试：99 项（14 个文件）全部通过；键盘测试更新为 5 个常驻常数、变量层 24 字母、2nd 层 11 个希腊字母，继续验证 ID/aria/LaTeX 唯一性。
- Playwright：32 项 × 2 轮全部通过；新增：函数面板键盘输入 g(x)=x²、保存、插入调用后聚焦页面输入框并算出 g(3)=9；π/e 常驻常数在切换分类后仍可见并得到 3.14159 / 2.71828；插入方程组模板后键入 x+y=1、x−y=3 并求解。
- 响应式：中文、English 各 18 个视口 × 7 个工作区 = 各 126 项（共 252 项）全部通过。另以 Playwright 截图检查 320×700、390×844、1280×950 的计算页/函数面板/求解页：无横向溢出，320×700 数值键高约 49px，函数弹窗内部可滚动，常数行高 30px。
- 离线：真实 Service Worker 预缓存 184 项、下载两套模型、断网重载；计算 14、OCR `x + 1 = 2`、手写、程序员、求解、绘图、笔记、换算全部通过；无 pageerror。
- 物理键盘实测（f(x)=x+1、g(x)=2x）：代数结果 g(3)=6、f(3²)=10、[f(3)]²=16、f(g(2))=5；`[f(x)]²` 由 MathLive 规范化为 `\left\lbrack f\left(x\right)\right\rbrack^2`。
- 英文界面实测：新常数行显示 Common constants / Constants，键名 Pi、Euler's number e、Imaginary unit i、Infinity、Degree；求解按钮为 Insert equation-system template；在 390px 宽度无横向溢出。
- Android 本地 clean 构建：`LeCalc-1.19.apk` 147,618,611 字节（SHA-256 `F1D3CF269E2383EF5C20FC6493A97CBF20B3ACE561714CD590902F5EC6F9AD8C`）；AAB 148,134,290 字节（SHA-256 `14F3AC3B8D332A48E0677C30347C30C19D9C36E354DEC31AD8AC4AB8D8AC6264`）；`apksigner` v2 通过；`aapt2` 报告 versionCode 20 / versionName 1.19；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变；ORT 仍为单个 JSEP WASM。
- CI/Release：`v1.19` 标签（commit `4c7f13b`，由本地 `5859fd1` 经 GitHub API 同步；本地与远端历史继续分叉但树一致）run 52962958071 全步骤成功，发布 [Release v1.19](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.19)；附件 `LeCalc-1.19.apk` 147,618,599 字节，SHA-256 `4E06AFCFA9858F91845E33C90AC4C088F44B521030B0F5C3F876B923EA3E20C4`（本地 clean 147,618,611 字节，差 12 字节）；Pages run 52962948272 成功，线上主 JS `assets/index-a_b41usG.js` 含 `LeCalc v1.19`、函数面板键盘与方程组模板。

### v1.18 第十九轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、端口 38265 的本次运行）。
- 单元测试：99 项（14 个文件）全部通过；新增方程组归一化/三元方程组求解测试与多函数组合测试（f(x²)、[f(x)]²、g(f(x))、函数体嵌套等）。
- Playwright：29 项 × 2 轮全部通过；新增扫描面板 mock 截屏取图、模拟剪贴板图片粘贴测试，三元方程组示例求解测试，以及多函数 f/g 与 g(f(3)) 的 UI 回归。
- 响应式：中文、English 各 18 个视口 × 7 个工作区 = 各 126 项（共 252 项）全部通过；另手工测量了扫描面板在 320/360/390/768/844 横向的中文和英文按钮布局，无横向溢出。
- 离线：真实 Service Worker 预缓存 184 项、下载两套模型、断网重载；计算 14、OCR `x + 1 = 2`、手写、程序员、求解、绘图、笔记、换算全部通过；无 pageerror。
- Android 构建：`LeCalc-1.18.apk` 147,617,763 字节（SHA-256 `FE467BCCE2C180A69E09144205CB8EFF6F8DD92073C9D148E169A3D605E3D9D3`）；AAB 148,133,430 字节（SHA-256 `CB68101F1977CE5569CA699ECF33856DF21A83AA71D7C274E7EDD64A6283E6AB`）；`apksigner` v2 通过；versionCode 19 / versionName 1.18；权限仍为 INTERNET/CAMERA/VIBRATE；模型 12 项、字体 16.42 MB 未变。
- 真实 OCR 局限：深色小截图可能完全识别失败，保留警告/重试/手工编辑；对 OCR 多行方程组（含标题/乱码行）的归一化由单元测试覆盖，未能用导致原始失败的原图完成端到端 OCR 复现。
- CI/Release：`v1.18` 标签 run 52940550498 全步骤成功，Release 附件 147,617,755 字节，SHA-256 `B67CC199D0BA1DF4009957AC9E65E472AEE6C66DC9423741146F5D365AAA58DF`；Pages run 52940532843 成功，线上主 JS `assets/index-CPOowNcK.js` 含 `LeCalc v1.18`。

### v1.17 第十八轮

- `pnpm architecture:check`：`ARCHITECTURE_OK core files=33 bare imports=@cortex-js/compute-engine,nerdamer,vitest`。
- 单元测试：93 项全部通过（13 个文件）；AI 预设/迁移、OCR 归一化/质量判断、数学纯核心测试均已随模块迁移并通过。
- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、端口 31430 的本次运行）。通过 architecture、typecheck、unit、build、ORT 资产断言、Playwright 27 项 × 2 轮、中文/English 各 126 项布局（共 252）和离线/模型测试。
- OCR/手写：最终构建中扫描 `x + 1 = 2` 与手写模型推理仍在真实断网下通过；扫描与手写使用同一份 JSEP ORT 运行时和 `public/ort` 的单一 wasm。
- 截图：v1.17 已重新拍摄，页面样式、布局、字体不变（仅版本页脚/关于文本变化）；所有截图仍为浅色、按标签顺序。
- Android 本地构建：clean 生成 `LeCalc-1.17.apk` 147,615,187 字节（SHA-256 `D707E44DA244D4805868439F086E13F7D67D72E8A448BDB1BC130EE41227AA7F`）和 `app-release.aab` 148,130,868 字节（SHA-256 `D9F36085225D7F9979A51C593753E53AB3B2B14B06057A7884BC0E766F521813`）；`apksigner`/`aapt2` 通过，模型 12 项，API 权限仍为 INTERNET/CAMERA/VIBRATE。相对 v1.16 减少 15,954,637 字节（约 15.2 MiB / 9.8%）；`audit-android-bundle.mjs` 显示 `ORT_WASM_COUNT 1`、模型 110.79 MB、字体 16.42 MB 未变。
- CI/Release：`v1.17` 标签 run 52925481012 全步骤成功，Release 附件 147,615,179 字节，SHA-256 `702D0195D9C0A572A64C269016777C68FA5B4C165AE8CE4754D65CE167059EC3`；Pages run 52925471082 成功，线上主 JS `assets/index-CdKuBvE8.js` 含 `LeCalc v1.17`。

### v1.16 第十七轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、端口 23836 的本次运行）。
- `pnpm typecheck`、`pnpm test`、`pnpm build`：全部通过；单元测试 93 项（13 文件）。
- Playwright：27 项 × 2 轮全部通过；新增 DeepSeek 默认预设用例（接口地址 `https://api.deepseek.com`、模型 `deepseek-flash`、常用模型 `deepseek-chat`/`deepseek-reasoner`、切换预设回填模型、只填 API Key 即显示已配置），现有云端 AI 确认发送/历史用例继续通过。
- OCR：用截图的公式区域构造 10 种输入（原始、紧裁、2400px 放大、低对比度+模糊、轻微旋转、方形留白等），真实 Pix2Text MFR 均正确识别出原三重积分；`aligned/array/boxed` 包装均被清理为干净 LaTeX；`ink-square` 的空分母结果被质量判断标为可疑并触发增强重试分支。截图中的具体乱码未在桌面 Chrome 复现；OCR 仍为辅助输入，最终以人工核对/编辑为准。
- 响应式：中文、English 各 18 个视口 × 7 个工作区 = 各 126 项（共 252 项）全部通过，无横向溢出、无过小按键、导航模式正确。
- 离线：`check-offline.mjs` 全部 PASS——真实 Service Worker 预缓存、下载 2 个模型包、断网重载；计算 14、OCR `x + 1 = 2`、手写模型推理、程序员 12 AND 10、求解 x²−4=0、绘图、笔记、换算 2 m→200 cm 均正常；云端 AI 设置页可打开；无 pageerror。
- 截图：README 截图已按 v1.16 重新拍摄；云端 AI 截图显示 DeepSeek / OpenAI 兼容 / `https://api.deepseek.com` / `deepseek-flash` / 常用模型 `deepseek-chat`、`deepseek-reasoner`，提示“填写 API Key 后即可使用”；所有截图仍为浅色、按侧栏标签顺序。
- Android 本地构建：最终 Web 构建 + `cap sync` 后 clean 生成 `LeCalc-1.16.apk` 163,569,824 字节（约 156.0 MiB，SHA-256 `00DE06F8DF911E5F2FC113A82F3E152E260A56F7D9308E9BC8B116327FF9821B`）；`app-release.aab` 164,093,435 字节（约 156.5 MiB，SHA-256 `FA57965EC0F14B36B200594DFA14E5890CD9AAB160720228197B6B5EE5A4C854`）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 通过（沿用原上传密钥）；`aapt2` 确认 package `app.lecalc.calculator`、application-label `LeCalc`、versionCode 17 / versionName 1.16，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI/Release：`v1.16` 标签 run 52910861320 全步骤成功，Release 附件 163,569,816 字节，SHA-256 `4D9C3C652AD66F498CBE4CDE2ED866B7713F1BC39B4FE323F829FF57322D25BF`；Pages run 52910849462 成功，线上主 JS `assets/index-BY66FPol.js` 含 `LeCalc v1.16`、`deepseek-flash` 与 OCR 核对警告。

### v1.15 第十六轮

- `pnpm verify:all --rounds=2`：`VERIFY_ALL_PASSED rounds=2 offline=true`（独立预览服务器、端口 15467 的本次运行；窄屏英文修正后的最终代码）。
- `pnpm typecheck`、`pnpm test`、`pnpm build`：全部通过；单元 88 项（13 文件）。
- Playwright：26 项 × 2 轮全部通过；新增三重积分 UI 用例（提前微分记号求值为 1/48 / 0.020833）和英文切换往返用例（English → 计算 2+3×4=14 → 中文）。
- 分享图片：旧方案实测冷启动约 8.5s（首次 8.6s）；新方案约 1.2–2.0s（多次测量）；手工检查生成的 PNG 公式完整、无缺字，保存/分享回退用例继续通过。
- 响应式：`scripts/check-layouts.mjs` 18 个视口 × 7 个工作区，中文、English 各 126 项（共 252 项）检查通过；iPad 768×1024 为侧栏，844×390 横屏为紧凑顶栏且计算器双栏基本一屏显示，程序员页双栏并只需约 121px 滚动；手机竖屏计算/程序员仍无页面级纵向滚动。
- 离线：`scripts/check-offline.mjs` 全部 PASS——真实 Service Worker 预缓存、下载 2 个模型包、断网重载；计算 14、OCR `x + 1 = 2`、手写模型推理、程序员 12 AND 10、求解 x²−4=0、绘图、笔记、换算 2 m→200 cm 均正常；云端 AI 设置页可打开；无 pageerror。
- 英文：设置切换后标题/语言属性/侧栏/键盘/设置/扫描/手写/LaTeX/函数面板均无中文残留（默认界面和面板扫描的残留数 0）；英文模式新建笔记标题和示例文本为英文；用户已有中文笔记仍保持中文（旧笔记标题在切换后按用户内容保留）。
- 截图：README 图库按侧栏标签顺序（计算 → 程序员 → 求解 → 云端 AI → 绘图 → 笔记 → 换算，手机端浅色截图殿后）排列，全部浅色主题；新增 `docs/screenshots/cloud-ai.png`、`docs/screenshots/calc-mobile.png`，删除 `calc-mobile-dark.png`。
- Android 本地构建：用最终 CSS/英文修正重建 Web 并 `cap sync`，clean 生成 `LeCalc-1.15.apk` 163,568,288 字节（约 156.0 MiB，SHA-256 `41016F788E22A9895F690A24A9185B5BC895FEEBB42961A9235DC9C7D230E6D3`）；`app-release.aab` 164,091,894 字节（约 156.5 MiB，SHA-256 `69BFA8567EE1AA8B3EB4E712C19B02C102E11B89EEE0049AA45B3BF2492137D8`）；模型 12 项（`comer`、`pix2text-mfr-1.5`），`apksigner` v2 通过，`aapt2` 确认版本/包名/权限/应用名。
- CI/Release：`v1.15` 标签 run 52896881967 全步骤成功，Release 附件 163,568,280 字节，SHA-256 `B12A0B6A61ED7798F7AB9B13CEFA4BB3C68A40C2E15ABB80F2AFD09F7E0C4888`；Pages run 52896763096 成功，线上主 JS `assets/index-CC9IDQmV.js` 含 `LeCalc v1.15`。

### v1.14 第十五轮

- `pnpm typecheck`：通过。
- `pnpm test`：87 项全部通过（13 个测试文件）。
- `pnpm build`：通过；PWA 预缓存 192 项（约 119.4 MiB 应用壳/运行时，不含扫描与手写权重）。
- Playwright：24 项全部通过。新增“旧版本地笔记迁移后仍存在并更新品牌文字”用例；原有分享下载断言文件名改为 `lecalc-result.png`，Android 下载链接断言改为新仓库。
- 手工浏览器检查：计算页左上品牌为 LeCalc，侧栏版本 LeCalc v1.14，截图已按 v1.14 重拍；分享图片仍能生成 PNG 并触发 `lecalc-result.png` 下载；Web 品牌、标题、PWA 名称与 Android artifact/Release 名均已替换。
- Android 本地 clean 构建：`LeCalc-1.14.apk` 163,520,024 字节（SHA-256 `FEAE9BFC1B416AE99140BE47A84A613AA7301B49869166066B29AB96DD0642B6`），AAB 164,043,644 字节（SHA-256 `E2314C3B3744BF478A8759EBB1449812AC4794EF24B9D1FD5CAB995FC5E06886`）；模型 12 条（`comer`、`pix2text-mfr-1.5`）；`aapt2` 确认 package `app.lecalc.calculator`、application-label `LeCalc`、versionCode 15 / versionName 1.14；权限仅 INTERNET / CAMERA / VIBRATE 及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION；`apksigner` v2 验证通过（沿用原上传密钥，证书 DN/别名未改）。
- Git/GitHub：本地 remote 已改为 `https://github.com/Lelandycrain/LeCalc.git`；仓库已改名；14 个 Release 标题/正文与 14 个 APK 附件名称已通过 API 改为 LeCalc；历史标签保持 v1.0–v1.13。
- Android 真机：新包名独立应用尚未在实体设备上实测；旧包名应用与数据保留但不会自动迁移。Web 旧数据迁移已由 Playwright 覆盖。
- CI 与发布：`v1.14` 标签 run 52879585525 全步骤成功并发布 [Release v1.14](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.14)；附件 `LeCalc-1.14.apk` 163,520,016 字节（本地 163,520,024 字节，仅差 8 字节），SHA-256 `A2BC82AD2F5BEFA3CBB0D702548B6849526D4C2C3A6E76BC6D8B61AD2FF3588E`。Pages 部署成功（commit `01807d0`）；线上主 JS `assets/index-BgtoBTde.js` 验证含 `LeCalc v1.14` 与“换算与计算工具”；旧在线地址返回 404，书签与 PWA 需要改用新地址。

- 工作区/本地目录：工程内容已迁入 LeCalc，DSH workspace.json 标题与环境 path 已改为 LeCalc；旧名称空目录被当前 DSH 进程占用，重启 DSH 后可删除。

### v1.13 第十四轮

- `pnpm typecheck`：通过。
- `pnpm test`：87 项全部通过（13 个测试文件）；新增 `handwritingGeometry.test.ts` 3 项，验证高画布上横纵等距映射、形状不随画布宽高比变化、边界夹取。
- Playwright：23 项全部通过；新增“模拟 Android 原生 390×844 全屏手写，确认竖长画布、位图宽高比与显示宽高比一致”用例，并保留 Web 手写放大画布用例。
- 根因验证：旧映射在 390×约 700 画布上，100 CSS px 横向距离映射为约 185 逻辑单位，相同纵向距离仅约 43 逻辑单位；ink-on 只做等比缩放/留白，无法纠正该形变。修复后两方向均为约 185 逻辑单位，逻辑高度随实际宽高比约为 1292。
- 浏览器验证（Chrome 模拟）：390×844 注入 `window.androidBridge` 后进入 `handwriting-modal--full`，画布高>宽，位图宽高比与 CSS 宽高比一致；Web 弹窗仍为放大的 2:1 画布。
- Android 真机：还需在真实设备上重写 `x² − 6x − 7` 等公式确认 CoMER 的识别结果（几何输入已正确，模型准确率本身仍需真机实测）。
- 截图：全部按 v1.13 重拍。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.13.apk` 163,519,832 字节（约 155.9 MiB），`app-release.aab` 164,043,422 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 14 / versionName 1.13，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.13` 标签 run 52726404718 全步骤成功并发布 [Release v1.13](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.13)；附件 `LeCalc-1.13.apk` 163,519,824 字节，SHA-256 `2FBE2794533F8E26F2577C69781C4632596031791276803D0872638638CAA96B`（本地 163,519,832 字节，仅差 8 字节）。Pages 部署成功；线上主 JS `assets/index-CgmHFv6f.js` 含 `LeCalc v1.13` 与“换算与计算工具”。

### v1.12 第十三轮

- `pnpm typecheck`：通过。
- `pnpm test`：84 项全部通过（12 个测试文件）。
- Playwright：22 项全部通过；分享用例验证 PNG 预览生成、保存下载、分享回退下载；换算用例验证汇率默认 CNY→CNY。
- 浏览器验证（Chrome 模拟）：图片卡片生成 data:image/png 预览并显示；保存/分享回退均产生下载；换算页汇率默认人民币→人民币结果为 1。
- Android 真机：Documents 写入、系统分享缓存文件、WebView 中图片生成回退仍需真机确认。
- 截图：全部按 v1.12 重拍（分享图片卡片仍展示生成前实时卡片/预览逻辑）。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.12.apk` 163,519,668 字节（约 155.9 MiB），`app-release.aab` 164,043,262 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 13 / versionName 1.12，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.12` 标签 run 52713131465 全步骤成功并发布 [Release v1.12](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.12)；附件 `LeCalc-1.12.apk` 163,519,660 字节，SHA-256 `AAB6E29CBDE8FE05FDC1474F6D14D70A5FC86E1070683D989425AC6D355421B9`（本地 163,519,668 字节，仅差 8 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.12` 与“换算与计算工具”。

### v1.11 第十二轮

- `pnpm typecheck`：通过。
- `pnpm test`：84 项全部通过（12 个测试文件）；新增 `convertTools.test.ts` 6 项。
- Playwright：22 项全部通过；新增复制菜单/换算工具 2 项，mobile 用例增加宽度与小数点顺序断言。
- 手工验证：393×854 下程序员 HEX 模式卡片 x=14、宽度 365、右边界 379（页面宽 365，无右侧空白）；复制菜单在 390×844 下左边界 ≥0、可点击并复制；换算页 19 个工具；大写数字/个税/房贷/称呼/BMI/进制默认示例结果均正确。
- 截图：全部按 v1.11 重拍（换算页展示 19 个工具网格；手机计算/程序员页撑满全屏并改用小数点位置）。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.11.apk` 163,519,332 字节（约 155.9 MiB），`app-release.aab` 164,042,943 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 12 / versionName 1.11，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.11` 标签 run 52704941880 全步骤成功并发布 [Release v1.11](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.11)；附件 `LeCalc-1.11.apk` 163,519,324 字节，SHA-256 `3306B5BC0C32A96D526D068758BDB52E8CD287B73B5936F67621DA2A1FDAE683`（本地 163,519,332 字节，仅差 8 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.11` 与“换算与计算工具”。

### v1.10 第十一轮

- `pnpm typecheck`：通过。
- `pnpm test`：78 项全部通过（11 个测试文件）。
- Playwright：20 项全部通过；mobile 用例移除模式按钮断言并新增卡片撑满视口断言，其余用例均通过。
- 布局实测：393×854、390×844、360×800、320×700 下计算页（空/有结果）与程序员页无页面级滚动，卡片底边接近视口底部；390 宽计算页键高约 69–91px、程序员约 64px，320×700 有结果键约 38px 不裁切。
- 截图：全部按 v1.10 重拍（手机计算/程序员页已撑满屏幕、无基础/科学切换）。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.10.apk` 163,513,004 字节（约 155.9 MiB），`app-release.aab` 164,036,601 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 11 / versionName 1.10，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.10` 标签 run 52697945607 全步骤成功并发布 [Release v1.10](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.10)；附件 `LeCalc-1.10.apk` 163,513,000 字节，SHA-256 `E568A52E5D361ACF06980A3E4906F64EA0AD671383D9412EFA51213B7E876EEA`（本地 163,513,004 字节，仅差 4 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.10`、`/cloud-ai`。

### v1.9 第十轮

- `pnpm typecheck`：通过。
- `pnpm test`：78 项全部通过（11 个测试文件）。
- Playwright：20 项全部通过；新增/改写的用例见上文。
- 布局实测（Chrome 模拟）：390×844 与 360×800 下，计算页科学模式带结果、程序员页的 `workspace-content.scrollHeight` 均等于 `clientHeight`（无页面级纵向滚动）；360px 宽程序员顶栏字长/工具按钮不换行；Web 手写弹窗画布高度 > 380px（Playwright 断言）。
- Android 真机全屏手写、系统返回键与一屏效果仍需真机确认。
- 截图：全部按 v1.9 重拍；删除 `smart-solve.png`，`solver.png` 包含展开后的本地解题思路，`calc-mobile-dark.png` 为手机菜单/一屏布局。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.9.apk` 163,513,140 字节（约 155.9 MiB），`app-release.aab` 164,036,721 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 10 / versionName 1.9，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.9` 标签 run 52691603034 全步骤成功并发布 [Release v1.9](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.9)；附件 `LeCalc-1.9.apk` 163,513,132 字节，SHA-256 `DE71C972B29ADBC8C0F6DF99876463010FF5F4979E2AF77175A41E47E9B630A9`（本地 163,513,140 字节，仅差 8 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.9` 与 `/cloud-ai`。

### v1.8 第九轮

- `pnpm typecheck`：通过。
- `pnpm test`：78 项全部通过（11 个测试文件）；`mathKeypad.test.ts` 4 项覆盖按键模板、唯一性与新分类。
- Playwright：18 项全部通过；键盘用例验证新分类、2nd 反函数、变量 2nd 希腊/常数、切分类复位与旧重复项消失；任意底数对数用例改到“对数”分类。
- 截图：按 v1.8 重拍（分类标签与按键展示）。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.8.apk` 163,512,340 字节（约 155.9 MiB），`app-release.aab` 164,035,928 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 9 / versionName 1.8，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.8` 标签 run 52681014318 全步骤成功并发布 [Release v1.8](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.8)；附件 `LeCalc-1.8.apk` 163,512,328 字节，SHA-256 `52B28F2BC96B68523D29A07D5AC9D6474BE277908795CF3522EDAB8549C5770F`（本地 163,512,340 字节，仅差 12 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.8` 与 `graph-keypad`。

### v1.7 第八轮

- `pnpm typecheck`：通过。
- `pnpm test`：76 项全部通过（11 个测试文件）；新增 3 项函数脚标/隐式乘法/错误详情测试。
- Playwright：18 项全部通过（含新增“unbraced function scripts parse without spurious multiplication”）。
- 界面复测：`\log_8(8)=1`、`\log_2(8)=3`、`\log_{2}(8)=3`、`\log_2\left(8\right)=3`、`\log_2 8=3`、`\log_2^2(8)=9`、`\sin^2(30)`、`\cos^2(30)+\sin^2(30)=1`；无效输入 `\sqrt[3](8)` 仅显示“无法识别这个数学表达式。”，不再显示 `unexpected-command`/`LatexString`。
- 截图：按 v1.7 重拍（版本号）。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.7.apk` 163,512,296 字节（约 155.9 MiB），`app-release.aab` 164,035,863 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 8 / versionName 1.7，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.7` 标签 run 52677193498 全步骤成功并发布 [Release v1.7](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.7)；附件 `LeCalc-1.7.apk` 163,512,288 字节，SHA-256 `A92D740A50489CE651D002265D9F0CE4A6B6284CD7BBE1091A29B9F3F717AB61`（本地 163,512,296 字节，仅差 8 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.7`、`graph-trace` 与 `graph-keypad`。

### v1.6 第七轮

- `pnpm typecheck`：通过。
- `pnpm test`：73 项全部通过（11 个测试文件）；新增 `src/math/trace.test.ts` 3 项覆盖显式插值、空值断点、越界、隐式多交点排序去重与交点上限。
- Playwright：17 项全部通过（含新增“绘图追踪读取全部可见曲线”；键盘用例断言 `.graph-keypad` 是独立区块且添加曲线后位置稳定；历史用例断言分栏顺序为全部、计算、程序员、求解、云端 AI、绘图）。
- 截图：全部按 v1.6 重拍；绘图截图开启追踪并显示两条曲线的读数。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.6.apk` 163,512,116 字节（约 155.9 MiB），`app-release.aab` 164,035,716 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 7 / versionName 1.6，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.6` 标签 run 52673446838 全步骤成功并发布 [Release v1.6](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.6)；附件 `LeCalc-1.6.apk` 163,512,104 字节，SHA-256 `21A86268C0EF08C3944A7554CD493579C861A84CC8B8CB9966E3043F66C60963`（本地 163,512,116 字节，仅差 12 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.6`、`graph-trace` 与 `graph-keypad`。

### v1.5 第六轮

- `pnpm typecheck`、`pnpm test`：70 项全部通过（10 个测试文件）；新增 `formats.test.ts` 对程序员/AI 历史导出的覆盖。
- Playwright：16 项全部通过；新增计算页内存 MS/M+/M−/MR/MC（含空内存 M− 为负、MR 回填）、绘图页屏幕键盘与键盘工具聚焦、历史抽屉程序员筛选与回填；云端 AI 用例增加历史条目断言。
- 截图：全部截图按 v1.5 重拍；绘图页现在包含屏幕数学键盘。
- Android 本地构建：清理生成 assets 后重建 `LeCalc-1.5.apk` 163,511,000 字节（约 155.9 MiB），`app-release.aab` 164,034,587 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 6 / versionName 1.5，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。
- CI 与发布：`v1.5` 标签 run 52668078014 全步骤成功并发布 [Release v1.5](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.5)；附件 `LeCalc-1.5.apk` 163,511,312 字节，SHA-256 `896BE140E7EAE46FAE24234A1896C4B19DDAA94AE017A39C7A253CAC42A1BCAC`（本地 163,511,000 字节，仅差 312 字节）。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.5`、`/programmer` 与“云端 AI”历史。

### v1.4 第五轮

- `pnpm typecheck`、`pnpm test`：69 项全部通过（10 个测试文件）；新增 AI 流式/测试连接/401 映射 5 项、扫描并排分栏/透视 4 项；移除语音测试后测试文件从 12 个变为 10 个。
- Playwright：13 项全部通过（新增“程序员多槽记忆/历史/偏好刷新保留、记忆列表读取与即时单步移位”；扫描用例增加四角透视控件检查；移除语音面板断言；设置中的离线模型包数量从 3 改为 2）。
- 离线回归（`scripts/check-offline.mjs`）：`PACK_ROWS 2`、两个模型包下载成功；断网重算 `14`；断网 OCR 识别 `x + 1 = 2`；`ERRORS []`。
- 截图：全部截图按 v1.4 重拍，语音面板截图删除；程序员页新增历史卡片、逐位移位行与多槽记忆界面。
- 云端 AI：用户已反馈真实厂商验证 OK；本轮的流式/测试连接/错误提示由 mock 单元测试和本地端到端测试覆盖。
- Android 本地构建：先中止了一次误带旧 `whisper-base` 的构建，手动删除 `android/app/src/main/assets/public/models/whisper-base` 与 `android/app/build/intermediates/assets` 后重建成功；随后又删除整个生成目录 `android/app/src/main/assets/public`，重新 `cap sync` 并做最终清理构建。清理后 `LeCalc-1.4.apk` 163,509,536 字节（约 155.9 MiB），`app-release.aab` 164,033,128 字节（约 156.4 MiB）；模型条目 12 个（`comer`、`pix2text-mfr-1.5`）；`apksigner` v2 签名验证通过；`aapt2` 确认 versionCode 5 / versionName 1.4，权限仅 INTERNET / CAMERA / VIBRATE（及内部 DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION）。清理前本地 170,341,109 字节包含旧 Web 资源，CI 附件 163,509,528 字节（差 8 字节）。
- CI 与发布：`v1.4` 标签 run 52660994657 全步骤成功并发布 [Release v1.4](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.4)；附件 `LeCalc-1.4.apk` 163,509,528 字节，SHA-256 `6483D2BCAA2F7E725574DC40FF2E82FD44377E68270ACD2FB6CE17650288D802`。Pages 部署成功；线上主 JS 验证含 `LeCalc v1.4`、`/programmer` 与 NAND。
- 注意：本地 `android/app/src/main/assets/public` 在多次升级后会残留旧 Web 资源（本次本地 APK 170,341,109 字节，CI 干净构建 163,509,528 字节）；已清理生成 assets 并重新同步（只含 `comer` 与 `pix2text-mfr-1.5`），重新本地构建用于最终核对。

### v1.3 第四轮

- `pnpm typecheck`、`pnpm test`：66 项全部通过（12 个测试文件）；`programmer.test.ts` 8 项，新增 NAND/NOR、四种移位模式、进位旋转、进位参与表达式与错误提示的覆盖。
- Playwright：12 项全部通过；新增“NAND/NOR、算术/逻辑/旋转/带进位旋转、进位位与 MS/M+/M−/MR/MC”用例。
- README/截图：全部截图按 v1.3 重拍，程序员页截图展示六种位运算、记忆、带进位旋转与进位位。
- Android 本地构建：`pnpm cap:sync` 后含三套模型；`assembleRelease`/`bundleRelease` 成功。`LeCalc-1.3.apk` 222,651,361 字节（约 212.3 MiB），`app-release.aab` 223,176,472 字节（约 212.8 MiB），24 个模型条目；`apksigner` v2 签名验证通过，`aapt2` 确认 versionCode 4 / versionName 1.3。
- CI 与发布：`v1.3` 标签 run 52494643252 全步骤成功并发布 [Release v1.3](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.3)；附件 `LeCalc-1.3.apk` 222,651,349 字节，GitHub 报告 SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`。Pages 部署成功，线上主 JS 含 `LeCalc v1.3`、`/programmer` 与 NAND。

### v1.2 第三轮

- `pnpm typecheck`、`pnpm test`：64 项全部通过（12 个测试文件）；新增 `src/lib/programmer.test.ts` 6 项，覆盖 8/64 位掩码与补码、四种进制解析/格式化、位运算与算术右移、有符号除法/取模、表达式优先级与错误提示。
- Playwright：11 项全部通过；新增“程序员计算器进制切换、8 位补码、位翻转、按位与与键盘输入”用例。
- 截图：`scripts/capture-screenshots.mjs` 重拍全部 README 截图（导航含“程序员”，页脚 `LeCalc v1.2`），新增 `docs/screenshots/programmer.png`（WORD 16 位、`F0A5 XOR 3FF = F35A`、DEC -3238、OCT 171532、BIN 1111 0011 0101 1010）。
- Android 本地构建：`pnpm cap:sync` 后 assets 含 `comer`（7.6 MB）、`pix2text-mfr-1.5`（119.7 MB）、`whisper-base`（81.3 MB）；`assembleRelease`/`bundleRelease` 成功。`LeCalc-1.2.apk` 222,649,781 字节（约 212.3 MiB），`app-release.aab` 223,174,885 字节（约 212.8 MiB），24 个模型条目；`apksigner` v2 签名验证通过，`aapt2` 确认 versionCode 3 / versionName 1.2。
- 云端 AI / 语音 / 手写真机行为未在本轮重新验证（与 v1.1 相同）。
- CI 与发布：`v1.2` 标签 run 52486961927 全步骤成功（类型检查、单测、Web 构建、cap sync、JDK/SDK、签名、Gradle、apksigner、artifact、GitHub Release），发布 [Release v1.2](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.2)；附件 `LeCalc-1.2.apk` 222,649,769 字节，GitHub 报告 SHA-256 `730030D92D38ECF0BFB3FA50076D6ED34FCCE1B69746FEEA8F6A6CBDC35599AB`。Pages 部署成功，线上主 JS 已含 `LeCalc v1.2` 与 `/programmer`。

### v1.1 第二轮

- `pnpm test`：58 项全部通过（11 个测试文件）；新增 `speechAudio.test.ts`（2 项）、`aiSolver.test.ts`（6 项）、语音同音字与幂次解析用例。
- Playwright：10 项通过，新增“云端 AI 确认前不发送、确认后请求头与结构化结果渲染”用例。
- Android 清理重建：`pnpm cap:sync` 后模型只剩 `comer`（`NOTICE.md` + 3 文件）；v1.1 release APK 57.2 MB（`LeCalc-1.1.apk`，versionCode 2 / versionName 1.1，apksigner v2 签名验证通过）、AAB 57.7 MB。Gradle 旧中间目录曾报 AccessDenied，`gradlew --stop` 并删除 `android/app/build/intermediates/assets` 后重建成功。
- 语音合成测试：Windows SAPI 生成的三段语音经 Chrome 假麦克风 → Whisper 识别。greedy 输出分别为“2的6指方”“x的平方減5x加6等率0”“3分之1加0.25”，经繁简转换与同音字纠正后解析为 `2^{6}`、`x^{2}-5x+6=0` 与 `\frac{1}{3}+0.25`；更大的 beam search 反而把“减五”识别成“簡物”，已回退为 greedy。静音检测与音量归一化的最终版本未在真机验证。
- 云端 AI：只用本地 mock 接口验证；未用真实 API Key。
- 自动发版：`android-release.yml` 已实跑通过。手动触发的 run 52474620987 全步骤成功（SDK、签名、Gradle、apksigner、上传 artifact），Release 步骤按条件跳过；`v1.1` 标签 run 52475269633 全步骤成功并创建 [Release v1.1](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.1)，附件 `LeCalc-1.1.apk` 59,930,270 字节，GitHub 报告 SHA-256 `FB4D79590DFEA26EDCC9A5794DB03D72110358A80D937D270D0DB9BF6F55CEE9`。首轮修复：`setup-android` 默认 `tools` 包失效、`gradlew` 无可执行位、SDK 包名应为 `platforms;android-37.0`。
- 在线站点：<https://lelandycrain.github.io/LeCalc/> 已部署 v1.1 构建（确认主 JS 含 `LeCalc v1.1` 与 `/ai/cloud` 路由）。

### v1.0 及之前


- `pnpm test`：50 项全部通过（9 个测试文件，v1.0 时）；新增默认设置迁移、实数根规范化、键盘模板完整性测试。
- Playwright：9 项通过，均在最终 Web 构建上运行；包括“智解”、RAD/14/复数默认值、Android 下载链接、分式键、min、2nd 第二层、自定义求导变量与求和 5050 的回归检查。
- GitHub Release：[v1.0](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.0) 已上传签名 `LeCalc-1.0.apk`（222,635,293 字节，SHA-256 `762F10B6D2B81301F4AF09ABAB3EA57C89B52B6F2FD11612F28A22EC65CA0C71`），与本地构建一致；网页端下载入口指向 `releases/latest`。
- PWA 离线（最终构建复测）：预缓存 194 项、约 145 MB（不含模型权重）；Service Worker 在数学引擎就绪后注册成功；在设置中下载三套离线模型后，断网重载计算 `2+3×4=14` 通过；断网扫描识别 `fixtures/scan-xplus1.png` 得到 `x + 1 = 2`（约 14 秒，含模型加载）。旧的离线脚本 `scripts/check-offline.mjs` 已更新为按需下载模型并做断网扫描。
- 安卓模拟器（MI 9 / Android 9 / WebView Chrome 104）：功能 smoke 通过（计算 14、`f(3)=9`、`log_2(8)=3`、求解→返回计算）；OCR 识别出 `x + 1 = 2`；Whisper 单次识别完成（模拟器静音，约 79 秒）；重负载 WASM 推理崩溃问题见上。
- 最终 APK：调试包 `android/app/build/outputs/apk/debug/LeCalc-1.0-debug.apk`（241,063,456 字节）；签名发布包 `android/app/build/outputs/apk/release/LeCalc-1.0.apk`（222,635,293 字节，SHA-256 `762F10B6D2B81301F4AF09ABAB3EA57C89B52B6F2FD11612F28A22EC65CA0C71`）；签名 AAB `android/app/build/outputs/bundle/release/app-release.aab`（223,160,402 字节）。release APK 通过 apksigner v2 校验，AAB 已通过签名/证书检查（签名验证通过）。

## 继续开发命令

    cd "E:\workspace\DeepSeek harness workspace\LeCalc"
    pnpm install --frozen-lockfile
    pnpm dev

- Web：`pnpm typecheck` → `pnpm test` → `pnpm build`；PNG 截图/离线检查脚本在 `scripts/`。
- 安卓：`pnpm build` → `pnpm cap:sync`（同步扫描、手写模型；确认 assets 中没有旧 `whisper-base`；如之前生成过 assets 可先删除 `android/app/src/main/assets/public` 避免残留旧 Web 资源）→ 在 `android` 运行 `.\gradlew.bat :app:assembleDebug`（输出 `LeCalc-1.43-debug.apk`）。自动发版：推送 `v1.43` 标签触发 `.github/workflows/android-release.yml`，或在该 workflow 上手动 `workflow_dispatch` 只构建不上传 Release。
- 本机工具链在 `%LOCALAPPDATA%\lecalc-toolchain`（JDK 21 位于 %LOCALAPPDATA% 下 jdk21 的子目录，设置 JAVA_HOME 时需指向该子目录；Android SDK Platform 37、Build-Tools 37.0.0）。
- 远端认证使用 Git Credential Manager（QQ 浏览器 GitHub 登录），不要把凭据写入仓库；本机推送如遇 GitHub 网络错误，检查 Clash 代理并重试。
