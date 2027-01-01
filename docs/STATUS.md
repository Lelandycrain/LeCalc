# LeCalc 当前状态与待办

最后更新：2027-01-01（v1.43）。本文件只记录当前未完成事项、已知限制、发布阻塞项和待决策内容；历史版本变更见 [CHANGELOG.md](../CHANGELOG.md)，历史验证与发布记录见 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)，发布操作流程见 [RELEASE.md](RELEASE.md)。

## 当前未完成 / 需要继续处理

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

## 发布前阻塞项（原 docs/RELEASE.md）

1. **CoMER 手写权重许可**：当前打包的 INT8 权重来自 `kimseungdae/ink-on` Release，但上游 CoMER 权重没有明确的再分发许可。公开发布/商用前必须取得书面许可，或替换为许可明确的模型。v1.43 的 Android 包仍内置 CoMER，Web 端也可按需下载。由于仅个人自用，不再做商店上架材料；但仓库与 Release 公开，若继续公开分发仍需解决该许可。只有真正改为私人使用（仓库私有、下架含权重的公开 Release/网页并清理历史）才通常不再涉及再分发许可；个人使用例外因法域而异，不等于作者许可。上游作者与公开联系渠道见 `public/models/NOTICE.md`（Wenqi Zhao、Liangcai Gao，北京大学王选计算机研究所；ink-on 作者 Kim Seung-dae）。
2. **正式签名密钥**：已生成并离线备份上传密钥（位于仓库外），已配置到本地 `android/keystore.properties` 和 GitHub Actions Secrets；CI 首次构建及 `v1.1` 标签自动发布均已验证成功；v1.2 标签 run 52486961927 通过同一流程发布 [Release v1.2](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.2)（`LeCalc-1.2.apk` 222,649,769 字节，SHA-256 `730030D92D38ECF0BFB3FA50076D6ED34FCCE1B69746FEEA8F6A6CBDC35599AB`）。
3. **真机验收**：用户反馈 v1.3 真机验收基本 OK；v1.4 移除语音、新增扫描四角透视/并排分栏、程序员多槽记忆/历史与云端 AI 流式输出，这些新功能尚需在真机上复测。v1.5 修复计算内存浮层并新增 MS、统一历史（程序员/云端 AI）与绘图屏幕键盘，也待真机回归；v1.6 的绘图全曲线追踪、独立键盘固定区块与历史分栏顺序同样待真机确认；v1.7 的 LaTeX 函数下标/上标解析修复也待真机确认；v1.8 重排后的数学键盘分类、2nd 切换与新版按键也待真机确认；v1.9 的合并求解、云端 AI 独立入口、手机菜单与计算/程序员一屏布局、Android 手写全屏也待真机确认；v1.10 移除基础/科学切换并让手机键盘自适应撑满的排版也待真机确认；v1.11 的程序员页宽度铺满、小数点在 0 后、复制菜单层级与换算页新工具也待真机确认；v1.12 的汇率默认 CNY→CNY、分享图片生成/保存（Android Documents 与系统分享回退）也待真机确认；v1.13 修复全屏手写笔迹纵向压扁（坐标等比映射），仍需在真实 Android 设备上重写 `x² − 6x − 7` 等公式确认 CoMER 识别效果；v1.14 更名后包名变为 `app.lecalc.calculator`，需在真机确认新 APK 可独立安装、正常启动并访问新仓库更新地址。旧包名应用与数据会保留但不会自动迁移；Web 端旧状态已完成一次性迁移测试。v1.15 的英文界面、平板/横屏布局与分享图片加速需在真机/平板浏览器回归；新的三重积分和英文切换已由自动化测试覆盖。v1.16 的 OCR 可疑结果自动重试/警告和 DeepSeek 默认预设需在真机确认；桌面 Chrome 已用截图中的公式区域复测，并覆盖 AI 预设的端到端用例。v1.17 的模块分层和 ORT 单运行时去重已由桌面、离线和 CI 验证；Android 真机仍需确认扫描/手写正常（相机插件保留）。v1.18 的桌面截屏/粘贴、三元方程组示例和多函数组合由 Playwright/单元测试覆盖；Android 原生一键截屏不在本版。v1.19 的函数面板键盘和方程组模板已由 Playwright 覆盖。v1.20 的新六列工具行、符号页和“添加方程行”仍需真机确认触控输入、加行后的光标与焦点回填。v1.21 的函数表格、比例式与科学常数库需在真机确认表格滚动、常数库搜索与插入后的焦点。v1.22 的统计工作区（数据录入/频数、7 类回归切换、概率分布）需在真机确认粘贴、参数输入与软键盘滚动。v1.23 的矩阵与向量工作区需在真机确认矩阵多行粘贴、软键盘与结果横向滚动。v1.24 的数据表格需在真机确认 45×5 网格的触控选择、编辑栏输入、内部复制粘贴与滚动。v1.25 的科学工具需在真机确认输入法、度分秒符号输入与结果滚动（随机整数等已在 v1.27 移除，不再复测）。v1.26 的复数工具需在真机确认输入与结果滚动。v1.27 的侧栏滚动/页脚固定、工具合并与导航顺序需在真机确认触控滚动、页签切换与工具页渲染。v1.28 收敛全局历史来源（计算/程序员/求解/云端 AI），历史筛选顺序与抽屉交互已由 Playwright 覆盖，仍需在真机确认筛选与滚动；README 中英文切换不影响应用运行。v1.29 的笔记数学键盘、云端 AI 拍照/相册/文件/桌面截屏/粘贴图片与直接发送图片已由 Playwright 覆盖，仍需在真机确认触控、系统键盘弹出/遮挡、Android 截图回退与视觉模型的图像输入效果；残留文案清理不影响交互。v1.30 的笔记键盘跟随活动块并自动滚动、云端 AI 题目图片的扫描式裁剪/四角透视/使用流程已由 Playwright 覆盖，仍需在真机确认滚动定位、四角拖拽、触控裁剪与返回后的图片预览。v1.31 的复数整数乘方/共轭/倒数/极坐标结果与 CODATA 2022 常数库 36 项已由 Playwright 覆盖，仍需在真机确认复数输入、结果滚动与常数弹窗滚动。v1.32 的数据表格批量粘贴、覆盖/截断预览与复制已用区域已由 Playwright 覆盖，仍需在真机确认剪贴板权限、系统键盘与长文本粘贴。v1.33–v1.43 的数值显示格式、常数元数据、主计算器复数/i^i、云端 AI 图片能力提示、数据表格范围/撤销/CSV/动态行列、扫描自动边缘检测、显示清洗、多尺寸适配与扩展离线覆盖已由自动化验证，仍需真机逐项确认。
4. **商店账号与资料（当前不适用）**：小米应用商店目前不接受个人开发者账号，需要企业主体；Google Play / 小米等商店还要求软著、APP 备案、隐私政策、内容分级与截图等。当前个人自用，不准备这些材料。
5. **应用商店政策（当前不适用）**：若未来上架，需复核第三方模型许可、权限用途与数据安全表。
6. **包体积**：v1.1 曾将语音与扫描模型改为按需下载（APK 约 57 MB），但自用设备从 GitHub Pages 下载模型不稳定；v1.2 重新内置全部模型；v1.4 移除语音输入与 Whisper 模型，只内置扫描、手写模型；v1.5 保持两套模型：Release APK 163,511,312 字节（约 155.9 MiB）；v1.6 仍为两套模型：Release APK 163,512,104 字节（约 155.9 MiB）；v1.7 仍为两套模型：Release APK 163,512,288 字节（约 155.9 MiB）；v1.8 仍为两套模型：Release APK 163,512,328 字节（约 155.9 MiB）；v1.9 仍为两套模型：Release APK 163,513,132 字节（约 155.9 MiB）；v1.10 仍为两套模型：Release APK 163,513,000 字节（约 155.9 MiB）；v1.11 仍为两套模型：Release APK 163,519,324 字节（约 155.9 MiB）；v1.12 仍为两套模型：Release APK 163,519,660 字节（约 155.9 MiB）；v1.13 仍为两套模型：Release APK 163,519,824 字节（约 155.9 MiB）；v1.14 仍为两套模型：Release APK 163,520,016 字节（约 155.9 MiB；本地 163,520,024 字节，仅差 8 字节）；v1.15 仍为两套模型：Release APK 163,568,280 字节（约 156.0 MiB；本地 clean 构建 163,568,288 字节，仅差 8 字节；SHA-256 见下方 v1.15 验证）；v1.16 仍为两套模型：Release APK 163,569,816 字节（约 156.0 MiB；本地 clean 构建 163,569,824 字节，仅差 8 字节；SHA-256 见下方 v1.16 验证）；v1.17 仍为两套模型：Release APK 147,615,179 字节（约 140.8 MiB；本地 clean 构建 147,615,187 字节，仅差 8 字节；比 v1.16 本地 163,569,824 字节减少 15,954,637 字节，模型与字体未变；SHA-256 见下方 v1.17 验证）；v1.18 仍为两套模型：Release APK 147,617,755 字节（约 140.8 MiB；本地 clean 构建 147,617,763 字节，仅差 8 字节；比 v1.17 本地 147,615,187 字节增加 2,576 字节，模型与字体未变；SHA-256 见下方 v1.18 验证）；v1.19 仍为两套模型：Release APK 147,618,599 字节（约 140.8 MiB；本地 clean 构建 147,618,611 字节，仅差 12 字节；比 v1.18 本地 147,617,763 字节增加 848 字节，模型与字体未变；SHA-256 见下方 v1.19 验证）；v1.20 仍为两套模型：Release APK 147,619,047 字节（约 140.8 MiB；本地 clean 构建 147,619,055 字节，仅差 8 字节；比 v1.19 本地 147,618,611 字节增加 444 字节，模型与字体未变；SHA-256 见下方 v1.20 验证）；v1.21 仍为两套模型：Release APK 147,626,787 字节（约 140.8 MiB；本地 clean 构建 147,626,795 字节，仅差 8 字节；比 v1.20 本地 147,619,055 字节增加 7,740 字节，模型与字体未变；SHA-256 见下方 v1.21 验证）；v1.22 仍为两套模型：本地 clean 构建 147,638,275 字节（约 140.8 MiB；比 v1.21 本地 147,626,795 字节增加 11,480 字节，模型与字体未变；CI 附件数据见下方 v1.22 验证）；v1.23 仍为两套模型：本地 clean 构建 147,644,519 字节（约 140.8 MiB；比 v1.22 本地 147,638,275 字节增加 6,244 字节，模型与字体未变；CI 附件数据见下方 v1.23 验证）；v1.24 仍为两套模型：本地 clean 构建 147,650,003 字节（约 140.8 MiB；比 v1.23 本地 147,644,519 字节增加 5,484 字节，模型与字体未变；CI 附件数据见下方 v1.24 验证）；v1.25 仍为两套模型：本地 clean 构建 147,656,703 字节（约 140.8 MiB；比 v1.24 本地 147,650,003 字节增加 6,700 字节，模型与字体未变；CI 附件数据见下方 v1.25 验证）；v1.26 仍为两套模型：本地 clean 构建 147,660,771 字节（约 140.8 MiB；比 v1.25 本地 147,656,703 字节增加 4,068 字节，模型与字体未变；CI 附件数据见下方 v1.26 验证）；v1.27 仍为两套模型：本地 clean 构建 147,658,199 字节（约 140.8 MiB；比 v1.26 本地 147,660,771 字节减少 2,572 字节，模型与字体未变；CI 附件数据见下方 v1.27 验证）；比 v1.3 的 222.6 MB 小约 59 MB（个人自用）。

包体积补充：v1.27 本地 clean 构建 147,658,199 字节（CI 附件 147,658,191 字节）；v1.28 本地 clean 构建 147,658,299 字节（比 v1.27 本地增加 100 字节）、AAB 148,174,007 字节；模型 12 项与字体 16.42 MB 未变。

包体积补充（v1.29）：本地 clean 构建 `LeCalc-1.29.apk` 147,659,211 字节（约 140.8 MiB；SHA-256 `E50DD442B153277AE9B6D2659119EE0287D860A020038F855019E37CD52602EE`），AAB 148,174,920 字节（SHA-256 `49713CF1E7AAADC6314C74E2338A26066C3BC4A49ACE48324E99E5D23E3E5F90`）；模型 12 项与字体 16.42 MB 未变；比 v1.28 本地 147,658,299 字节增加 912 字节。

包体积补充（v1.30）：本地 clean 构建 `LeCalc-1.30.apk` 147,661,019 字节（约 140.8 MiB；SHA-256 `7576CC33D56E0DAA0D613A3AF30CEBBF9ECE61FF2B31CBB8C8EE67D30A135060`），AAB 148,176,707 字节（SHA-256 `9F486675CC97A01F0576197D9B54E8EA0C7C311F3F37FC0836DA8B2E57AC4099`）；模型 12 项与字体 16.42 MB 未变；比 v1.29 本地 147,659,211 字节增加 1,808 字节。

包体积补充（v1.31）：本地 clean 构建 `LeCalc-1.31.apk` 147,663,091 字节（约 140.82 MiB；SHA-256 `3E0F668D7C698970A949F8CEC00E521DD9627D5BC38443CBF4B6D4A9B70F2FD1`），AAB 148,178,773 字节（SHA-256 `7EF8B83E0EF487D93C4CBD2B7AF06EE6A627B700B3F36C860FDEEB8408796CE0`）；模型 12 项与字体 16.42 MB 未变；比 v1.30 本地 147,661,019 字节增加 2,072 字节。

包体积补充（v1.32）：本地 clean 构建 `LeCalc-1.32.apk` 147,665,815 字节（约 140.83 MiB；SHA-256 `EAAF8F441498B61CF75462B5A4DE0AD03C77EF55AABEBBDA7B1BC998B7D26A4F`），AAB 148,181,498 字节（SHA-256 `355A13D00C9C2BCC659F00B537C9E5D7CC68FA69CD5CD5F496883DCD4085FBA9`）；模型 12 项与字体 16.42 MB 未变；比 v1.31 本地 147,663,091 字节增加 2,724 字节。

包体积补充（v1.33）：本地 clean 构建 `LeCalc-1.33.apk` 147,666,779 字节（SHA-256 `D73320B677E0C856D461DE6742C3C9056A60B25C60E06F702C00210DB3A5B610`），AAB 148,182,452 字节（SHA-256 `539D07A1318BE5542A8A61A334A6F94E6F957CAD78B3E8119138EEBCA4CEED12`）；模型 12 项与字体 16.42 MB 未变；比 v1.32 本地 147,665,815 字节增加 964 字节。

包体积补充（v1.34）：本地 clean 构建 `LeCalc-1.34.apk` 147,667,283 字节（SHA-256 `57929613F775FEB5897A22115F35C2EE4856EDD4EAB8CE34F785270E170E20E6`），AAB 148,182,950 字节（SHA-256 `11CAB82BFF5C850B2F5775E638B9D7997D7EB04E83DBBA3B32F07756D754BBD8`）；比 v1.33 本地增加 504 字节。

包体积补充（v1.35）：本地 clean 构建 `LeCalc-1.35.apk` 147,667,339 字节（SHA-256 `007AAAF43A485540486978506CC6FFFAC31FD3CF296E5832CD5990D0EE557540`），AAB 148,183,025 字节（SHA-256 `EFF7AF5127891343D659CFADCF7B561D1A04D9D3B9C7C7FFC269C0D0C6212C8C`）；比 v1.34 增加 56 字节。

包体积补充（v1.36）：本地 clean 构建 `LeCalc-1.36.apk` 147,668,399 字节（SHA-256 `7FC43C31443214B5F3DADB4DF938B3CCCCE864FB4F661B9F285E9ECE35DAA15A`），AAB 148,184,068 字节（SHA-256 `6BF00C765BDE5C6409FF839A96E2571D0F239C5FAFDD225CCF5A0414B417ED98`）；比 v1.35 增加 1,060 字节。

包体积补充（v1.37）：本地 clean 构建 `LeCalc-1.37.apk` 147,669,107 字节（SHA-256 `F5AEEC8FDA5856133C7DE90D53EF4EC0E0AD94DC2BFC160543BBEF94477921B3`），AAB 148,184,775 字节（SHA-256 `1B936BC11D737988F497C14686557C89CFA8AF937819393BC5F8511F299A8A0D`）；比 v1.36 增加 708 字节。

包体积补充（v1.38）：本地 clean 构建 `LeCalc-1.38.apk` 147,669,635 字节（SHA-256 `8C9BD7AD386D2B8300F41FE8F281C4F98E5F12F02078448E102321ECA1811FB6`），AAB 148,185,298 字节（SHA-256 `1E5E29D84C2091963161F016D9767CAB81617BD643F2ADBCB25D506A08C6742E`）；比 v1.37 增加 528 字节。

包体积补充（v1.39）：本地 clean 构建 `LeCalc-1.39.apk` 147,670,211 字节（SHA-256 `DA24224E79326314465B2BD4A95BB81A498DBD5444C4DC8D7104BED5DF0B9E0B`），AAB 148,185,879 字节（SHA-256 `F52BA0FD29FCEED1B88101839BC7DEEFEDA1163563B3FB8276F69ACD2ED8FAD5`）；比 v1.38 增加 576 字节。

包体积补充（v1.40）：本地 clean 构建 `LeCalc-1.40.apk` 147,670,691 字节（SHA-256 `38270BBB0C71754BD78B1C7320F88C2B549CE555DACE26926B3DC3C733B1CB68`），AAB 148,186,360 字节（SHA-256 `AE3996DFFE53E39723E3801982538CBC12F505F89126866267E70C398C2193C1`）；比 v1.39 增加 480 字节。

包体积补充（v1.41）：本地 clean 构建 `LeCalc-1.41.apk` 147,671,811 字节（SHA-256 `2D8A5DA5D3120978244241B61E59CBBEE90DCC68618E143CFFE6876F1BA2157F`），AAB 148,187,478 字节（SHA-256 `112301D656F6610F7406BF88355175A72A64A1D8E8E57E1198B90EDF72F75410`）；比 v1.40 增加 1,120 字节。

包体积补充（v1.42）：本地 clean 构建 `LeCalc-1.42.apk` 147,672,783 字节（SHA-256 `3B33394AC9F05A60FB52A3C5F81ADE876B3ECE2E8FBF3DEAF020DEF7B26CCC36`），AAB 148,188,471 字节（SHA-256 `DE9DF72FE2B6211219424305E2152C52F627BD17C67589B65B1EB2C396D131EE`）；比 v1.41 增加 972 字节。

包体积补充（v1.43）：本地 clean 构建 `LeCalc-1.43.apk` 147,672,891 字节（SHA-256 `C6700457AA62145081FACDBE4AA8020A1AB10C98CBC6583B84E3B48D2018EFBB`），AAB 148,188,561 字节（SHA-256 `F8AF3EED69FED759591EDE9BABB0684B264CA5E13700CC7ABA8AB9DBF7BEDDB6`）；比 v1.42 增加 108 字节。

## 尚未覆盖 / 后续（原 README.md）

以下不在当前验证范围内，发布前应继续处理：

- 扫描的复杂背景、手写体与真实照片的自动文档边缘检测准确率（v1.41 已能自动检测纸张边缘，无法判断时回退默认四角，整页占满图片会回退；真实照片仍需验证）；
- 真实 Android 设备上的回归（v1.4 起的扫描分栏/透视、程序员多槽记忆/历史持久化、云端 AI 流式输出与停止，以及 v1.33–v1.43 的数值格式、常数元数据、主计算器复数/i^i、数据表格范围/撤销/CSV/动态行列、扫描自动边缘检测、显示清洗与多尺寸适配等）；
- 应用商店上架不在当前计划内（个人自用），v1.14 通过 GitHub Release 分发；若将来公开发布，仍需处理隐私政策联系方式与 CoMER 再分发许可；
- CoMER 权重的公开再分发许可（见 NOTICE；Pix2Text 为 MIT；Whisper 已随语音功能移除，不再分发）；
- 云端 AI 各厂商的真实图片输入支持、CORS 与兼容性差异（v1.36 只做静态能力提示与模拟测试，未逐一连接真实服务验证）；
- 与卡西欧 fx-999CN CW II 对照：函数表格、比例式和科学常数库已在 v1.21 补上；独立统计/回归与概率分布已在 v1.22 补上，矩阵与向量已在 v1.23 补上，数据表格已在 v1.24 补上；度分秒、极坐标、循环小数、质因数分解、工程记数、余数已在 v1.25 补上，复数工具已在 v1.26 补上；P1–P4 计划项已补齐。v1.27 按用户确认精简：合并“换算”和“科学工具”为“工具”，移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证，并去掉换算中重复的进制转换；保留度分秒、极坐标、循环小数、质因数分解、工程记数、余数与复数。v1.28 进一步收敛全局历史：只保留计算、程序员、求解与云端 AI 的提交结果，移除实际从未写入的绘图筛选项；README 功能表、截图与云端 AI 位置按当前顺序更新，并增加可随时切换的英文版 README。v1.29 清理残留旧名与废弃词典键，云端 AI 改为文字优先并增加截屏/粘贴图片等输入，笔记数学块与图形表达式可调出应用内数学键盘。v1.30 让笔记数学键盘跟随活动块并滚动回当前字段，云端 AI 题目图片改用与扫描一致的裁剪/四角透视面板后再发送。v1.31 为复数工具增加整数乘方、共轭、倒数与极坐标结果，并把科学常数库更新到 36 个 CODATA 2022 常数。v1.32 为数据表格新增 PRODUCT、MEDIAN、POWER、SIGN、FLOOR、CEIL、LN、LOG、EXP，并增加 TSV/CSV 批量粘贴与“复制已用区域”。v1.33 为数值结果增加自动/科学/工程显示格式（只改屏幕显示）。v1.34 为科学常数库补充不确定度与来源，v1.35 修复主计算器复数/i^i，v1.36 增加云端 AI 图片能力提示，v1.37–v1.40 完成数据表格范围选择、撤销/重做、CSV 文件导入导出与动态行列，v1.41 加入扫描自动边缘检测，v1.42 清洗计算/求解之间的引擎内部名称，v1.43 完成多尺寸适配、全功能回归与文档校准。各版本功能变更见 [CHANGELOG.md](../CHANGELOG.md)，验证与发布记录见 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)。

用户已反馈：v1.3 真机验收基本 OK；云端 AI 真实验证 OK。

发布前检查清单见 [RELEASE.md](RELEASE.md)。

**语言 / Languages：** 简体中文 | [English](../README.en.md)

## Not yet covered / next (migrated from README.en.md)

The following are outside the current verification scope and should be handled before a release:

- Scan accuracy on complex backgrounds, handwriting, and automatic document-edge detection in real photos (v1.41 detects paper edges automatically and falls back to the default inset 4% corners; a page filling the whole image also falls back; real-photo accuracy still needs validation).
- Real Android regression of features since v1.4: scan split/perspective, Programmer multi-slot memory/history persistence, Cloud AI streaming/stop, plus v1.33–v1.43 number notation, constant metadata, main-calculator complex/i^i, data-table range/undo/CSV/dynamic rows and columns, automatic scan edge detection, display cleanup, and multi-size adaptation.
- App-store submission is not planned (personal use); v1.14+ distributes through GitHub Releases. Public distribution would still need a privacy-policy contact and a resolution for CoMER redistribution.
- CoMER weight redistribution (see NOTICE; Pix2Text is MIT; Whisper was removed with voice input and is no longer distributed).
- Real vendor image-input support, CORS, and compatibility differences for Cloud AI (v1.36 only provides static capability hints and mocked tests; no vendor was connected for individual verification).
- Comparison with Casio fx-999CN CW II: function tables, proportions, and the science-constant library arrived in v1.21; statistics/regression and distributions in v1.22; matrices and vectors in v1.23; data tables in v1.24; DMS, polar coordinates, recurring decimals, prime factorization, engineering notation, and remainders in v1.25; complex numbers in v1.26; P1–P4 planned gaps are filled. v1.27 pruned after user confirmation: Conversions and Science tools were merged into Tools, RndFix, random integers, multi-statement/A–F registers, and relation verification were removed, and the duplicate base converter was dropped; DMS, polar coordinates, recurring decimals, prime factorization, engineering notation, remainders, and complex numbers remain. v1.31 added integer powers, conjugates, reciprocals, and polar-form output to the complex tool and updated the science-constant library to 36 CODATA 2022 values. v1.32 added PRODUCT, MEDIAN, POWER, SIGN, FLOOR, CEIL, LN, LOG and EXP to the data table, plus TSV/CSV bulk paste and Copy used range. v1.33 added auto/scientific/engineering numeric display notation (screen only). v1.34 added constant uncertainty/source metadata, v1.35 fixed complex/i^i on the main calculator, v1.36 added Cloud AI image-capability hints, v1.37–v1.40 completed data-table range selection, undo/redo, CSV import/export, and dynamic rows/columns, v1.41 added automatic scan edge detection, v1.42 cleaned engine-internal names, and v1.43 completed multi-size adaptation, full-feature regression, and documentation calibration. Version changes are in [CHANGELOG.md](../CHANGELOG.md); verification and release records are in [RELEASE_HISTORY.md](RELEASE_HISTORY.md).

User feedback so far: v1.3 device acceptance is basically OK; real Cloud AI service verification is OK.

See [RELEASE.md](RELEASE.md) for the pre-release checklist (Chinese).

**Languages / 语言：** [简体中文](../README.md) | English
