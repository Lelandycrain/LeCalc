# LeCalc 发布与上架说明（草稿）

> 当前发布流程与检查清单。当前阻塞项与待决策见 [STATUS.md](STATUS.md)；历史验证、APK/AAB 大小与哈希、CI/Pages 记录见 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)。

最后更新：2027-01-01。本文件是工程操作手册，不替代法律或应用商店合规意见。

**当前策略（v1.43）：仅个人自用，不自建分发渠道、不上架小米或 Google Play 等应用商店，通过 GitHub Release 下载签名 APK。** 以下商店相关章节保留作未来参考。

## 当前版本信息

- 应用名：LeCalc / LeCalc · 数学工作台
- Android applicationId：`app.lecalc.calculator`
- versionCode：44，versionName：1.43（见 `android/app/build.gradle`；`package.json` 为 1.43.0）
- minSdk 26（Android 8.0），compileSdk / targetSdk 37
- Web：Vite + PWA；Android：Capacitor 9 WebView 外壳 + 内置 Web 资源与识别模型

## 发布前阻塞项

当前发布阻塞项、真机待确认与待决策事项见 [STATUS.md](STATUS.md)。

## 生成上传密钥（只需一次）

请在一个不会被提交到仓库的安全目录执行（示例路径 `C:\secure`）。密钥和密码丢失后无法为已上架应用发布更新。

    keytool -genkeypair -v -keystore C:\secure\lecalc-upload-key.jks -alias lecalc -keyalg RSA -keysize 4096 -validity 10000

把 `android/keystore.properties.example` 复制为 `android/keystore.properties`，填写：

    storeFile=C:/secure/lecalc-upload-key.jks
    storePassword=你的密钥库密码
    keyAlias=lecalc
    keyPassword=你的密钥密码

`keystore.properties`、`*.jks`、`*.keystore` 已被 `.gitignore` 忽略。不要上传或分享这些文件。建议在 Google Play Console 启用 **Play App Signing**，并单独备份上传密钥。

## 构建正式包

    pnpm install --frozen-lockfile
    pnpm test
    pnpm build
    pnpm cap:sync          # 同步 Web 构建到 Android assets（含扫描、手写模型）
    cd android
    .\gradlew.bat clean :app:bundleRelease
    # 可选：同时生成 APK
    .\gradlew.bat :app:assembleRelease

有 `keystore.properties` 时 Gradle 会自动签名；没有时 release 构建不会带上发布签名，产物不能上传 Play Console。

- `pnpm cap:sync` 会把 `dist` 中的扫描、手写模型复制进 Android assets；v1.1 的按需下载、`scripts/strip-android-models.mjs` 与 `ANDROID_SITE_URL` 均已撤回/删除。
- v1.4 起已移除语音输入与 Whisper 模型，`cap sync` 不会自动删除旧资产：请确认 `android/app/src/main/assets/public/models` 中只有 `pix2text-mfr-1.5` 与 `comer`；如残留旧模型或旧 Web 资源（`android/app/src/main/assets/public` 整目录可重新生成），删除 `android/app/src/main/assets/public` 后重新 `pnpm cap:sync`，并清理 `android/app/build/intermediates/assets` 再构建。
- 各模型位于 `android/app/src/main/assets/public/models/{pix2text-mfr-1.5,comer}`，Android 运行时会从本机 assets 读取，不再依赖网络下载模型。

## 自动构建与发布（GitHub Actions）

工作流：`.github/workflows/android-release.yml`。

- 触发：推送 `v*` 标签，或在 Actions 页面手动 `workflow_dispatch`。
- 流程：`pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm cap:sync` → 安装 JDK 21 与 Android SDK 37 / Build-Tools 37.0.0 → 写入签名密钥 → `./gradlew :app:assembleRelease :app:bundleRelease` → `apksigner verify` + `sha256sum` → 上传 `LeCalc-Android` artifact。
- 只有标签构建会创建/更新 GitHub Release 并上传 release APK（`softprops/action-gh-release@v2`）；手动触发只产出 Actions artifact。
- 仓库 Secrets 中保存（不要写入仓库）：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。
- 发布步骤：改版本号 → 提交并推送 `main` → `git tag v1.43 && git push origin v1.43` → 等待 Actions 成功 → 确认 <https://github.com/Lelandycrain/LeCalc/releases/latest> 出现签名 APK。
- 各版本的验证与发布记录见 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)。
- 已知 CI 坑：`android-actions/setup-android@v3` 默认安装的 `tools` 包已被 sdkmanager 移除，须设 `with: packages: ''`；仓库里的 `gradlew` 在 Linux 上无可执行位，构建前须 `chmod +x gradlew`；API 37 的 SDK 包名是 `platforms;android-37.0`（不是 `platforms;android-37`）。

发布 APK 直接安装到手机；AAB 不能直接安装，需要上传到 Google Play（或商店工具）后由商店生成/分发可安装的 APK。debug APK 仅供开发测试，已自动带 `-debug` 后缀。

网页端的“下载 Android 版”指向 GitHub Releases 的最新发布，因此发布 Android 版时至少要把签名的 release APK 作为 Release 附件上传（不要上传 `-debug` 包）；AAB 只用于应用商店上传。

- AAB：`android/app/build/outputs/bundle/release/app-release.aab`
- APK（发布，签名）：`android/app/build/outputs/apk/release/LeCalc-<versionName>.apk`（当前 versionName 为 1.43，即 `LeCalc-1.43.apk`；这是自用下载的安装包）
- APK（调试）：`android/app/build/outputs/apk/debug/LeCalc-<versionName>-debug.apk`（自动加 `-debug` 后缀，仅供开发/测试，不用于发布）
- 上传前验证：`apksigner verify --verbose LeCalc-1.43.apk`、`aapt2 dump badging LeCalc-1.43.apk`；`pnpm audit:android` 检查模型/字体/ORT 资产

## 版本号与更新

每次发布前同时更新：

- `android/app/build.gradle` 的 `versionCode`（必须递增）与 `versionName`（发布 APK 由 `versionName` 自动生成，例如 1.43 → `LeCalc-1.43.apk`；调试包为 `LeCalc-1.43-debug.apk`）
- `package.json` 的 `version`
- README.md / README.en.md 的版本说明、验证状态与语言切换链接
- 如模型/资源有变，确认 `public/models/NOTICE.md` 与 `scripts/check-offline.mjs` 仍然准确
- 侧栏与设置页的版本号（`src/app/AppShell.tsx`、`src/components/SettingsModal.tsx`）

## 应用商店文案草稿

**应用名：** LeCalc · 数学工作台

**简短描述：** 自然书写计算、符号求解、绘图、数学笔记、单位换算与离线识别，都在本机完成。

**完整描述（草稿）：**

> LeCalc 是一款本地优先的数学工作台。它把自然书写计算、程序员进制与位运算、符号求解、二维绘图、会计算的数学笔记、单位换算，以及本地公式扫描和手写输入放在同一个安静的工作区里。
>
> 计算支持自然书写、数值与复数、精确/近似切换、历史与内存；求解支持方程、不等式、方程组和微积分；绘图支持显式函数与隐式关系；笔记页内变量赋值会按顺序代入后面的数学块与图形。印刷公式和手写识别由本机模型完成，结果先进入可编辑预览；v1.34 为科学常数库补充精确标记、不确定度与来源；v1.33 新增自动/科学/工程数值显示格式（只改屏幕显示）；v1.32 为数据表格新增 PRODUCT、MEDIAN、POWER、SIGN、FLOOR、CEIL、LN、LOG、EXP 与 TSV/CSV 批量粘贴、复制已用区域；v1.31 为复数工具增加整数乘方、共轭、倒数与极坐标结果，并把科学常数库更新到 36 个 CODATA 2022 常数；v1.30 让笔记数学键盘跟随活动块并滚动回当前字段，云端 AI 题目图片改用扫描式面板裁剪/四角透视后再发送；v1.29 清理残留旧名与废弃英文词典键，云端 AI 支持文字优先及拍照/相册/截屏/粘贴图片，笔记数学块与图形表达式可调出应用内数学键盘；v1.28 明确全局历史只记录计算、程序员、求解与云端 AI 的提交结果，其他工作区在各自页面即时求值并保存输入；v1.27 将“换算”与“科学工具”合并为“工具”（换算 18 项 + 科学与数学 7 项），移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证及重复的进制转换，侧栏工作区可滚动且底部下载/版本固定，导航顺序为计算→程序员→求解→绘图→统计→矩阵与向量→数据表格→工具→笔记→云端 AI；v1.26 曾为“科学工具”新增运算验证、多语句/A–F 变量寄存器与复数（v1.27 已移除前三项）；v1.25 新增独立“科学工具”工作区（度分秒、极坐标/直角坐标、循环小数/分数、质因数分解、工程记数、RndFix、整数商余、随机整数）；v1.24 新增独立“数据表格”工作区（45×5、公式与 SUM 等函数、相对/绝对引用、循环检测、复制粘贴引用偏移；数据保存在本机）；v1.23 新增独立“矩阵与向量”工作区（矩阵加减/乘法/标量/转置/行列式/求逆/单位矩阵，2D/3D 向量加减/数乘/数量积/叉积/模长/单位向量/夹角，KaTeX 矩阵结果，输入本机保存）；v1.22 新增独立“统计”工作区（数据与回归：单/双变量、频数、描述统计与 7 类回归；概率分布：二项/正态/泊松），并把数据、回归与分布参数保存在本机；v1.21 新增函数表格视图（已定义单参数函数、范围/步长、45/30 行上限）、求解侧栏比例式工具（A:B=X:D / A:B=C:X）与科学常数库（24 个 CODATA 2018 常数，搜索/分类并插入 SI 数值）；v1.20 移除“常数”常驻行，改为 AC/退格、%/分式与 π/e 的六列运算工具行；i/∞/° 收进“符号”页，e 固定为自然常数；求解页新增“添加方程行”并支持 Ctrl/⌘+Enter、忽略空占位行，完成多行 cases 方程组的输入与求解；v1.19 在函数面板内置数学键盘，求解页新增方程组 cases 模板按钮，并修复弹窗关闭时焦点被触发按钮抢走的问题；v1.18 新增桌面截屏/粘贴、方程组 OCR 多行归一化、三元方程组示例和多函数组合回归，不新增 Android 原生权限；v1.17 抽取 `src/core` 纯领域核心并加架构边界检查，AI 纯协议与传输拆分，键盘布局和历史来源集中，ORT 统一为单一 JSEP 运行时、APK 减少约 15.2 MiB，模型/字体/UI 不变；v1.16 为 DeepSeek 预设填好接口地址与 `deepseek-flash`（只需填写 API Key，旧版未改动的空模型预设自动迁移），OCR 可疑结果自动增强重试并提示核对；v1.4 起不再提供语音输入；v1.5 起全局历史也包含程序员与云端 AI 记录；v1.6 绘图追踪覆盖所有可见曲线，键盘固定在独立区块；v1.7 修复 `\log_8(8)`、`\sin^2(x)` 等函数下标/上标被误插乘号的问题；v1.8 重排数学键盘分类与 2nd 层（三角↔反函数、变量↔希腊/常数，去除跨分类/跨层/与底部键盘的重复按键）；v1.15 修复提前微分记号的三重积分（嵌套积分规范化）；分享图片仅嵌入公式字体并改用系统界面字体，生成耗时从约 8.5 秒降到约 1.2–2 秒；新增中文/English 切换（运行时界面文本层，用户内容不翻译）；平板≥768px 切换侧栏，横屏手机使用双栏计算器/程序员并支持滚动；新增 `verify:all` 自动化（多轮 Playwright、18 视口×7 工作区布局矩阵、真实断网与模型推理）；v1.14 项目、应用、Android 包名、仓库、APK 与 PWA 标识统一更名为 LeCalc（`app.lecalc.calculator`、`LeCalc-<版本>.apk`），Web 端旧状态自动迁移；签名密钥沿用原证书；v1.13 手写画布按实际显示尺寸等比映射笔迹坐标并重绘，修复 Android 全屏竖长画布与 Web 弹窗把手写笔迹压扁、识别变差的问题；v1.12 汇率工具默认人民币→人民币；分享图片先生成 PNG 预览并缓存，Android 保存写入 Documents/失败回退系统分享，Web 修正 share 失败回退与取消判断并增加 toPng 降级重试；v1.11 修复程序员页右侧空白（flex 对齐改为 stretch/100%）、小数点移到 0 后、复制格式菜单显示在键盘上方且手机上不超出屏幕；换算页新增个税、房贷、称呼、大写数字、BMI、进制转换六类本机工具与 19 项工具网格；v1.10 移除计算页“基础/科学”切换（始终显示科学键盘）并让手机端计算/程序员页的卡片与键位随屏幕高度自适应撑满；v1.9 合并求解/智解（本地解题思路改为求解结果下方的可展开卡片，扫描保留在输入工具栏）、云端 AI 独立为 `/cloud-ai`、手机主标签只保留计算/程序员且其余收进菜单、计算与程序员页适配一屏显示、Android 手写全屏与 Web 手写弹窗放大。
>
> 应用使用暖纸色与午夜墨蓝两套主题，界面文字与数学字体随应用打包。核心计算与记录不依赖云端；Android 版内置公式扫描、手写识别离线模型，不需要额外下载；Web 版可在设置中管理离线模型包。另有程序员计算器：HEX/DEC/OCT/BIN 四种进制、8–64 位字长、六种位运算（AND/OR/XOR/NOT/NAND/NOR）、四种移位模式（算术/逻辑/旋转/带进位旋转）、逐位移位、多槽记忆/记忆列表、计算历史与可点击位视图。
>
> 另有可选的“云端 AI 讲题”：需要你自行填写 API Key，只有在你逐次确认后才会把题目发送给你选择的服务商；默认不联网、不上传。
>
> 本地优先，数据留在你的设备上。

**分类建议：** 教育 / 效率工具。**语言：** 简体中文。

**截图素材：** `docs/screenshots/` 中的计算、程序员、求解、绘图、笔记、换算与分享界面。上架商店前需要按商店尺寸重新导出（通常手机 1080×1920、平板/桌面临时另备）；README 中的程序员页截图由 `scripts/capture-screenshots.mjs` 生成。

## 数据安全与隐私材料

- 隐私说明草稿：[PRIVACY.md](PRIVACY.md)；云端 AI 为可选功能，只有配置 API Key 并逐次确认后才会把题目发送到用户指定的第三方服务商，上传前会显示目标地址与内容摘要。
- 权限用途见下文与 README
- 第三方模型和许可：`public/models/NOTICE.md`
- 当前没有账号体系、分析 SDK、广告 SDK 或远程日志上传

## Android 权限说明

- `INTERNET`：Web 版首次加载/按需下载离线模型、在线更新货币参考汇率、可选的云端 AI；Android 核心计算与识别可离线。
- `CAMERA`：扫描输入时从 WebView 唤起拍照。
- `VIBRATE`：按键触觉反馈。
- 未申请存储、联系人、位置等权限。

## 发布检查清单

- [ ] CoMER 许可已解决并更新 NOTICE，或已替换模型
- [x] 生成并备份上传密钥，已配置本地签名与 GitHub Actions Secrets；CI 构建与 v1.1 自动发布已验证；上架 Play 时启用 Play App Signing
- [x] v1.2 按用户决定撤回 Android 模型按需下载，恢复内置全部模型，并为程序员计算器与 README 截图更新
- [x] v1.3 对齐 Windows 程序员计算器：NAND/NOR、四种移位模式、进位位、记忆 MS/M+/M−/MR/MC 与快捷键，README 截图再次重拍
- [x] v1.27：侧栏滚动与页脚固定；合并“换算/科学工具”为“工具”；移除 RndFix、随机整数、多语句/A–F 寄存器、运算验证与重复进制转换；导航顺序整理；新增/更新测试、全量验证与发布记录
- [x] v1.26：P4b-2 运算验证、多语句/A–F 变量寄存器、独立复数入口；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.25：P4b-1 科学工具（度分秒、极坐标、循环小数、质因数分解、工程记数、RndFix、余数、随机整数）；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.24：P4a 数据表格（45×5、公式与函数、相对/绝对引用、循环检测、复制粘贴引用偏移）；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.23：P3 功能差距——矩阵与向量工作区（矩阵运算、2D/3D 向量运算）；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.22：P2 功能差距——独立统计工作区（数据与回归、7 类回归、二项/正态/泊松概率分布）；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.21：P1 功能差距——函数表格、比例式、科学常数库；新增核心与 UI 测试、全量验证和发布记录
- [x] v1.20：数字键盘改为六列运算工具行（AC/退格、%/分式、π/e 相邻）+ 五列数字/运算符区；i/∞/° 移入“符号”页；求解页“添加方程行”和 Ctrl/⌘+Enter 支持多行方程组，空占位行自动忽略；桌面/手机测试与布局验证
- [x] v1.19：函数面板内置数学键盘，直接触控输入并保存，新增“插入调用”回到页面输入框的聚焦回填；π/e/i/∞/° 固定常数行与变量/希腊字母分层；求解页“插入方程组模板”与提示；新增 3 项 Playwright 覆盖
- [x] v1.18：桌面扫描面板新增“截屏取题”（getDisplayMedia）与“粘贴图片”（剪贴板/paste）；新增多行方程组归一化（aligned/array/cases→cases、OCR 标题/乱码行过滤、矩阵保留），修正方程组提示并新增三元方程组示例；多个函数的 f(x²)、[f(x)]²、g(f(x)) 回归测试与组合帮助；不新增 Android 原生截屏权限
- [x] v1.17：抽取 `src/core` 纯领域核心（math/domain/input/model/ai）并加边界检查；AI 纯协议与传输拆分；键盘/历史标签集中；ORT 统一到 1.31.1 且扫描/手写共用单个 JSEP wasm，移除重复运行时和非 JSEP 文件；移除未使用的 status-bar 插件（相机插件保留）；APK 从 163,569,824 降至 147,615,187 字节（减少 15,954,637 字节 / 9.8%），模型和字体未变
- [x] v1.16：DeepSeek 预设默认填好 `https://api.deepseek.com` 与 `deepseek-flash`（只需填写 API Key，旧版未改动的空模型 `/v1` 预设自动迁移）；OCR 清理 aligned/array/boxed 包装，可疑结果自动用归一化对比度图重试并给出核对警告与“重试”入口
- [x] v1.15：三重积分提前微分记号规范化为嵌套积分；分享图片改用系统界面字体、仅嵌入 KaTeX 公式字体（实测约 8.5s→1.2–2.0s）；中文/English 切换与运行时英文词典（1656 条）；768px 平板侧栏、横屏双栏计算器/程序员、18×7 布局矩阵；`verify:all` 多轮自动化与真实断网模型测试；多机协作文档与 PR CI
- [x] v1.14：全工程更名 LeCalc（品牌、PWA、源码/资源字符串、导出与下载文件名、GitHub 仓库与 Release、APK/AAB 名称、Android 包名 `app.lecalc.calculator`、Gradle/Java 目录、工作流与脚本、文档与截图）；Web 旧状态一次性迁移；新增迁移 e2e 并更新到 24 项 e2e；版本 1.14
- [x] v1.13：手写画布改用同一横纵比例尺（720/画布宽）映射并动态设置位图尺寸、随尺寸变化重绘，修复 Android 全屏高画布/Web 弹窗笔迹形变导致的识别变差；新增 3 项几何单元测试与 1 项模拟原生全屏的 e2e
- [x] v1.12：汇率默认 CNY→CNY；分享图片 PNG 预览与缓存、Android Documents 保存/系统分享回退、Web 文件分享失败回退下载、toPng 无字体/低倍率重试；新增对应 e2e 断言
- [x] v1.11：程序员页宽度铺满（align-items: stretch + width:100%）；小数点放到 0 后；复制菜单 z-index 与左对齐修复；换算页 19 项工具网格与个税/房贷/称呼/大写数字/BMI/进制计算器；新增 6 项单元与 2 项 e2e
- [x] v1.10：移除计算页基础/科学切换（科学键盘常显）；修复手机计算/程序员卡片未撑满导致的大片空白，键盘随可用高度伸展；320×700–393×854 实测无页面级滚动；新增撑满/无模式按钮 e2e 断言
- [x] v1.9：合并求解与智解；云端 AI 独立顶级工作区；手机菜单收束工作区与介绍；计算/程序员在 390×844 与 360×800 一屏无页面滚动；Android 手写应用内全屏、Web 手写画布放大；新增 2 项 e2e 与更新 1 项
- [x] v1.8：数学键盘重新分类（三角、对数、幂根、微积分、函数、变量、关系），三角 2nd 反函数/反双曲、变量 2nd 希腊与常数，移除重复按键与滚动区；3/4/5 列自适应、末行居中；新增唯一性单测与 e2e 切换验证
- [x] v1.7：修复函数下标/上标末尾数字被隐式乘法补成 `\times` 的解析错误（`\log_8(8)`、`\log_2(8)`、`\sin^2(x)`、`\log_2\sin(30)`、`\log_2^2(8)` 等）；不再向用户显示原始 MathJSON 错误详情；新增单元/端到端测试
- [x] v1.6：绘图追踪对全部可见曲线给出标记与读数（显式插值/隐式多交点）；键盘移入独立固定区块，表达式列表内部滚动；历史分栏顺序与工作区一致；新增追踪单元/端到端测试与文档截图
- [x] v1.5：修复计算内存浮层被遮挡、补充 MS 与空内存 M− 符号/科学记数法；全局历史加入程序员与云端 AI（筛选/回填/复制，AI 不存图片）；绘图页加入屏幕数学键盘与活动输入聚焦；文档与截图同步
- [x] v1.4：按用户决定彻底移除语音输入（麦克风权限、Whisper、解析器、语音测试/截图）；程序员多槽记忆/历史/逐位移位/持久化；云端 AI 测试连接/模型建议/流式输出与停止；扫描并排分栏与四角透视；README/截图同步
- [x] AAB 体积：v1.4 已移除 Whisper，仅内置扫描/手写模型；v1.5 维持两套模型（个人自用，不追求商店体积）
- [ ] 在至少一台实体设备或目标模拟器上完成触控、返回键、权限、识别性能测试
- [ ] 更新 versionCode / versionName 并通过 `pnpm test`、`pnpm test:e2e`、`pnpm build`
- [ ] 构建 AAB，使用 `apksigner verify` / `aapt2` 检查包名、版本和签名
- [ ] 准备隐私政策 URL、数据安全表、截图与商店文案
- [x] 在 GitHub Actions 上验证 APK/AAB 签名构建与标签自动发布（v1.1 已验证，v1.2 沿用同一流程）
- [ ] 上传内部测试轨道并完成一次从 Play 安装的冒烟测试
- [ ] 若将来上架小米应用商店（当前不计划，且个人开发者暂不可申请）：按小米开放平台要求提交 APK、应用信息、软著/备案材料与隐私政策，并按其审核规则测试
