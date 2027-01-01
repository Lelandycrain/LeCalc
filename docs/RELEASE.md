# LeCalc 发布与上架说明（草稿）

最后更新：2027-01-01。本文件是工程操作手册，不替代法律或应用商店合规意见。

**当前策略（v1.43）：仅个人自用，不自建分发渠道、不上架小米或 Google Play 等应用商店，通过 GitHub Release 下载签名 APK。** 以下商店相关章节保留作未来参考。

## 当前版本信息

- 应用名：LeCalc / LeCalc · 数学工作台
- Android applicationId：`app.lecalc.calculator`
- versionCode：44，versionName：1.43（见 `android/app/build.gradle`；`package.json` 为 1.43.0）
- minSdk 26（Android 8.0），compileSdk / targetSdk 37
- Web：Vite + PWA；Android：Capacitor 9 WebView 外壳 + 内置 Web 资源与识别模型

## 发布前阻塞项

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
- 已验证：`workflow_dispatch`（run 52474620987）只构建并上传 artifact；`v1.1` 标签（run 52475269633）自动发布 [Release v1.1](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.1)，附件 `LeCalc-1.1.apk`（59,930,270 字节，SHA-256 `FB4D79590DFEA26EDCC9A5794DB03D72110358A80D937D270D0DB9BF6F55CEE9`）。
- v1.43 验证：`pnpm verify:all --rounds=3` 已在端口 35224 全部通过（188 单元、57 项 Playwright × 3、布局 520 项、离线预缓存 184 项与扩展离线/模型检查）；本地 clean 构建 `LeCalc-1.43.apk` 147,672,891 字节（SHA-256 `C6700457AA62145081FACDBE4AA8020A1AB10C98CBC6583B84E3B48D2018EFBB`；AAB 148,188,561 字节，SHA-256 `F8AF3EED69FED759591EDE9BABB0684B264CA5E13700CC7ABA8AB9DBF7BEDDB6`），审计与 v2 签名通过；`v1.43` 标签（commit `c9002a9`）run 53106544941 全步骤成功，发布 [Release v1.43](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.43)，附件 `LeCalc-1.43.apk` 147,672,883 字节，SHA-256 `c0877156945d3fa68598ddeccc17df38ec30ee51d3bf83670e1fa3f0414f341f`（本地 147,672,891 字节，差 8 字节）；Pages run 53106529594 成功，线上主 JS `assets/index-DdmMjP78.js`。
- v1.42 验证：`pnpm verify:all --rounds=2` 已在端口 32378 全部通过（188 单元、54 项 Playwright × 2、布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.42.apk` 147,672,783 字节（SHA-256 `3B33394AC9F05A60FB52A3C5F81ADE876B3ECE2E8FBF3DEAF020DEF7B26CCC36`；AAB 148,188,471 字节，SHA-256 `DE9DF72FE2B6211219424305E2152C52F627BD17C67589B65B1EB2C396D131EE`），审计与 v2 签名通过；`v1.42` 标签（commit `1570479`）run 53101251142 全步骤成功，发布 [Release v1.42](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.42)，附件 `LeCalc-1.42.apk` 147,672,771 字节，SHA-256 `85dd95a3af355b17b73610d2ccc37a008daaf8165b5c731807fa4211a58e547e`（本地 147,672,783 字节，差 12 字节）；Pages run 53101238138 成功，线上主 JS `assets/index-CbgxlbZe.js`。
- v1.41 验证：`pnpm verify:all --rounds=2` 已在端口 27981 全部通过（178 单元、53 项 Playwright × 2、布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.41.apk` 147,671,811 字节（SHA-256 `2D8A5DA5D3120978244241B61E59CBBEE90DCC68618E143CFFE6876F1BA2157F`；AAB 148,187,478 字节，SHA-256 `112301D656F6610F7406BF88355175A72A64A1D8E8E57E1198B90EDF72F75410`）；`v1.41` 标签（commit `399ee17`）run 53091436497 全步骤成功，发布 [Release v1.41](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.41)；附件 `LeCalc-1.41.apk` 147,671,799 字节（本地 147,671,811 字节，差 12 字节），SHA-256 `ff2c0132078cce660b1010a643fbae3d90fa54385213994487a504a699e6e21f`；Pages run 53091424681 成功，线上主 JS `assets/index-_OYlUDK9.js`。
- v1.40 验证：`pnpm verify:all --rounds=2` 已在端口 26233 全部通过（177 单元、53 项 Playwright × 2、布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.40.apk` 147,670,691 字节（SHA-256 `38270BBB0C71754BD78B1C7320F88C2B549CE555DACE26926B3DC3C733B1CB68`；AAB 148,186,360 字节，SHA-256 `AE3996DFFE53E39723E3801982538CBC12F505F89126866267E70C398C2193C1`）；`v1.40` 标签（commit `1ed73fa`）run 53089450941 全步骤成功，发布 [Release v1.40](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.40)；附件 `LeCalc-1.40.apk` 147,670,683 字节（本地 147,670,691 字节，差 8 字节），SHA-256 `fb473f55f0e9348404f1a992128e05fdbbfc3c79c2ad930c3da100c59bd52dd1`；Pages run 53089437260 成功，线上主 JS `assets/index-Dumw3Mdi.js`。
- v1.39 验证：`pnpm verify:all --rounds=2` 已在端口 23556 全部通过（176 单元、52 项 Playwright × 2、布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.39.apk` 147,670,211 字节（SHA-256 `DA24224E79326314465B2BD4A95BB81A498DBD5444C4DC8D7104BED5DF0B9E0B`；AAB 148,185,879 字节，SHA-256 `F52BA0FD29FCEED1B88101839BC7DEEFEDA1163563B3FB8276F69ACD2ED8FAD5`）；`v1.39` 标签（commit `401e8c7`）run 53086619803 全步骤成功，发布 [Release v1.39](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.39)；附件 `LeCalc-1.39.apk` 147,670,203 字节（本地 147,670,211 字节，差 8 字节），SHA-256 `f0ff262e9c00254b883d3300f375b8e529787b0ccd62416c9a30a2951e9b25a3`；Pages run 53086604363 成功，线上主 JS `assets/index-Bsv-vDrk.js`。
- v1.38 验证：`pnpm verify:all --rounds=2` 已在端口 22139 全部通过（175 单元、51 项 Playwright × 2、布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.38.apk` 147,669,635 字节（SHA-256 `8C9BD7AD386D2B8300F41FE8F281C4F98E5F12F02078448E102321ECA1811FB6`；AAB 148,185,298 字节，SHA-256 `1E5E29D84C2091963161F016D9767CAB81617BD643F2ADBCB25D506A08C6742E`）；`v1.38` 标签（commit `03f013c`）run 53084746838 全步骤成功，发布 [Release v1.38](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.38)；附件 `LeCalc-1.38.apk` 147,669,627 字节（本地 147,669,635 字节，差 8 字节），SHA-256 `73cf2d0e42fe48fe52d691ddb2dff522cbe5bfd8e65c4a52459116c2907f54fb`；Pages run 53084736094 成功，线上主 JS `assets/index-Cvm4k4Zb.js`。
- v1.37 验证：`pnpm verify:all --rounds=2` 已在端口 20745 全部通过（174 单元、50 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.37.apk` 147,669,107 字节（SHA-256 `F5AEEC8FDA5856133C7DE90D53EF4EC0E0AD94DC2BFC160543BBEF94477921B3`；AAB 148,184,775 字节，SHA-256 `1B936BC11D737988F497C14686557C89CFA8AF937819393BC5F8511F299A8A0D`）；`v1.37` 标签（commit `10e6b27`）run 53082854102 全步骤成功，发布 [Release v1.37](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.37)；附件 `LeCalc-1.37.apk` 147,669,099 字节（本地 147,669,107 字节，差 8 字节），SHA-256 `e96b14e731dc4dd31cda5db02470a8bbd1a1df036c44def5ed5dd4de87adcd86`；Pages run 53082841194 成功，线上主 JS `assets/index-CUV3VNG-.js`。
- v1.36 验证：`pnpm verify:all --rounds=2` 已在端口 19228 全部通过（173 单元、49 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.36.apk` 147,668,399 字节（SHA-256 `7FC43C31443214B5F3DADB4DF938B3CCCCE864FB4F661B9F285E9ECE35DAA15A`；AAB 148,184,068 字节，SHA-256 `6BF00C765BDE5C6409FF839A96E2571D0F239C5FAFDD225CCF5A0414B417ED98`）；`v1.36` 标签（commit `12fe147`）run 53080807054 全步骤成功，发布 [Release v1.36](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.36)；附件 `LeCalc-1.36.apk` 147,668,391 字节（本地 147,668,399 字节，差 8 字节），SHA-256 `a9620d9a021a6ec8f62ca26b494d56b3db51aa3c611bdf4a3264bbd100194e1b`；Pages run 53080793088 成功，线上主 JS `assets/index-Bhz5XbjM.js`。
- v1.35 验证：`pnpm verify:all --rounds=2` 已在端口 17903 全部通过（172 单元、49 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.35.apk` 147,667,339 字节（SHA-256 `007AAAF43A485540486978506CC6FFFAC31FD3CF296E5832CD5990D0EE557540`；AAB 148,183,025 字节，SHA-256 `EFF7AF5127891343D659CFADCF7B561D1A04D9D3B9C7C7FFC269C0D0C6212C8C`）；`apksigner` v2、`aapt2`（versionCode 36 / versionName 1.35）、权限与模型/字体未变通过；`v1.35` 标签（commit `fe51752`）run 53078883087 全步骤成功，发布 [Release v1.35](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.35)；附件 `LeCalc-1.35.apk` 147,667,331 字节（本地 147,667,339 字节，差 8 字节），SHA-256 `b265b2690317cd33d691ba7d93b0f80ccb2d265c51fffa7d068098c2ba6a5068`；Pages run 53078870398 成功，线上主 JS `assets/index-DHfw9dq9.js`。
- v1.34 验证：`pnpm verify:all --rounds=2` 已在端口 16516 全部通过（171 单元、48 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.34.apk` 147,667,283 字节（SHA-256 `57929613F775FEB5897A22115F35C2EE4856EDD4EAB8CE34F785270E170E20E6`；AAB 148,182,950 字节，SHA-256 `11CAB82BFF5C850B2F5775E638B9D7997D7EB04E83DBBA3B32F07756D754BBD8`）；`apksigner` v2、`aapt2`（versionCode 35 / versionName 1.34）、权限与模型/字体未变通过；`v1.34` 标签（commit `d276084`）run 53076780529 全步骤成功，发布 [Release v1.34](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.34)；附件 `LeCalc-1.34.apk` 147,667,271 字节（本地 147,667,283 字节，差 12 字节），SHA-256 `7ed7605fdb58dcdf975fd348bd759f2ece4f368b14f970c3b560a7f97e1b7b50`；Pages run 53076764710 成功，线上主 JS `assets/index-jI0zIZAi.js` 含 `LeCalc v1.34`。
- v1.33 验证：`pnpm verify:all --rounds=2` 已在端口 15061 全部通过（170 单元、48 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.33.apk` 147,666,779 字节（SHA-256 `D73320B677E0C856D461DE6742C3C9056A60B25C60E06F702C00210DB3A5B610`；AAB 148,182,452 字节，SHA-256 `539D07A1318BE5542A8A61A334A6F94E6F957CAD78B3E8119138EEBCA4CEED12`）；`apksigner` v2、`aapt2`（versionCode 34 / versionName 1.33）、权限与模型/字体未变均验证通过；`v1.33` 标签（commit `7e71870`）run 53074722106 全步骤成功，发布 [Release v1.33](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.33)；附件 `LeCalc-1.33.apk` 147,666,767 字节（本地 147,666,779 字节，仅差 12 字节），SHA-256 `ceb93113ed7aac57ea52dc04f878c271241e7a35f551e0fadc8677f9a0c30a50`；Pages run 53074708397 成功，线上主 JS `assets/index-Dy5t5iJ7.js` 含 `LeCalc v1.33`。
- v1.32 验证：`pnpm verify:all --rounds=2` 已在端口 12037 全部通过（169 单元、47 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.32.apk` 147,665,815 字节（SHA-256 `EAAF8F441498B61CF75462B5A4DE0AD03C77EF55AABEBBDA7B1BC998B7D26A4F`；AAB 148,181,498 字节，SHA-256 `355A13D00C9C2BCC659F00B537C9E5D7CC68FA69CD5CD5F496883DCD4085FBA9`）；`apksigner` v2、`aapt2`（versionCode 33 / versionName 1.32）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.32` 标签（commit `621b4c9`）run 53057118093 全步骤成功，发布 [Release v1.32](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.32)；附件 `LeCalc-1.32.apk` 147,665,803 字节（本地 147,665,815 字节，仅差 12 字节），SHA-256 `b943be6c5625bbc5ddf2a588ffe4dc592b30aee67cb309208a31f935afbc1b5e`；Pages run 53057108098 成功，线上主 JS `assets/index-BahWER0G.js` 含 `LeCalc v1.32`。
- v1.31 验证：`pnpm verify:all --rounds=2` 已在端口 10404 全部通过（165 单元、46 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.31.apk` 147,663,091 字节（SHA-256 `3E0F668D7C698970A949F8CEC00E521DD9627D5BC38443CBF4B6D4A9B70F2FD1`；AAB 148,178,773 字节，SHA-256 `7EF8B83E0EF487D93C4CBD2B7AF06EE6A627B700B3F36C860FDEEB8408796CE0`）；`apksigner` v2、`aapt2`（versionCode 32 / versionName 1.31）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.31` 标签（commit `0bdcc93`）run 53054169847 全步骤成功，发布 [Release v1.31](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.31)；附件 `LeCalc-1.31.apk` 147,663,083 字节（本地 147,663,091 字节，仅差 8 字节），SHA-256 `9A4CD25D492AA86B2F80A3224F0A4E4F74A92AF2B53B8930DC8BD6F2A8013409`；Pages run 53054159907 成功，线上主 JS `assets/index-Bb7--9Fa.js` 含 `LeCalc v1.31`。
- v1.30 验证：`pnpm verify:all --rounds=2` 已在端口 8687 全部通过（161 单元、46 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.30.apk` 147,661,019 字节（SHA-256 `7576CC33D56E0DAA0D613A3AF30CEBBF9ECE61FF2B31CBB8C8EE67D30A135060`；AAB 148,176,707 字节，SHA-256 `9F486675CC97A01F0576197D9B54E8EA0C7C311F3F37FC0836DA8B2E57AC4099`）；`apksigner` v2、`aapt2`（versionCode 31 / versionName 1.30）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.30` 标签（commit `0c6c61d`）run 53048814114 全步骤成功，发布 [Release v1.30](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.30)；附件 `LeCalc-1.30.apk` 147,661,007 字节（本地 147,661,019 字节，仅差 12 字节），SHA-256 `5223B9113D1DB60193B42056357E516FAE68514B930F2A2743F70DB6FC85D1D3`；Pages run 53048800796 成功，线上主 JS `assets/index-Cq2Tp7yj.js` 含 `LeCalc v1.30`。
- v1.29 验证：`pnpm verify:all --rounds=2` 已在端口 6802 全部通过（161 单元、46 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.29.apk` 147,659,211 字节（SHA-256 `E50DD442B153277AE9B6D2659119EE0287D860A020038F855019E37CD52602EE`；AAB 148,174,920 字节，SHA-256 `49713CF1E7AAADC6314C74E2338A26066C3BC4A49ACE48324E99E5D23E3E5F90`）；`apksigner` v2、`aapt2`（versionCode 30 / versionName 1.29）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.29` 标签（commit `d29ff16`）run 53042542402 全步骤成功，发布 [Release v1.29](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.29)；附件 `LeCalc-1.29.apk` 147,659,203 字节（本地 147,659,211 字节，仅差 8 字节），SHA-256 `B6CA9CD8F6E032B8C6EC2B136207CB7EE08EDF3C90BCB16027898EFA747D92C3`；Pages run 53042535437 成功，线上主 JS `assets/index-DCdGRGuX.js` 含 `LeCalc v1.29`。
- v1.28 验证：`pnpm verify:all --rounds=2` 已在端口 4144 全部通过（161 单元、44 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.28.apk` 147,658,299 字节（SHA-256 `5D913116512D48EB699605B2E2659E7103D060D0DA623C5DC884C13DD54F9EE8`；AAB 148,174,007 字节，SHA-256 `889C9B12DD01C380B98DF3D3CDA416F3587A36D2DD66DEAE87BB881407F107B7`）；`apksigner` v2、`aapt2`（versionCode 29 / versionName 1.28）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.28` 标签（commit `0d4085c`）run 53031658015 全步骤成功，发布 [Release v1.28](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.28)；附件 `LeCalc-1.28.apk` 147,658,291 字节（本地 147,658,299 字节，仅差 8 字节），SHA-256 `4D7C44FF46762365C77E0D337C5E80A35AADCBFC7CAF57AAB4C97988C29D1C1DA`；Pages run 53031641084 成功，线上主 JS `assets/index-B4SQ5YQE.js` 含 `LeCalc v1.28`。
- v1.27 验证：`pnpm verify:all --rounds=2` 已在端口 1920 全部通过（160 单元、44 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.27.apk` 147,658,199 字节（SHA-256 `53FCCEEE21C250EFC6A4B95F328526F0F326ED6EC6D18C6438D73F0E06B8BC42`；AAB 148,173,896 字节，SHA-256 `CA0DA0BABA1322563A4A5959BE001E0F144133905E46094B51140E46B3EA4406`）；`apksigner` v2、`aapt2`（versionCode 28 / versionName 1.27）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.27` 标签（commit `01df038`）run 53019798460 全步骤成功，发布 [Release v1.27](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.27)；附件 `LeCalc-1.27.apk` 147,658,191 字节（本地 147,658,199 字节，仅差 8 字节），SHA-256 `8603E2C30619D83E9FF1DC35046C68077256B0EB502750EF134225138AE3B74C`；Pages run 53019786744 成功，线上主 JS `assets/index-CqmXR-BR.js` 含 `LeCalc v1.27`、合并后的“工具”工作区与“科学与数学”页签。
- v1.26 验证：`pnpm verify:all --rounds=2` 已在端口 63035 全部通过（170 单元、43 项 Playwright × 2、双语布局 396 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.26.apk` 147,660,771 字节（SHA-256 `F0028741F3500C5BC00AA5D54CA32CE1DD1F334B65A7E778EA4EA1A04BC5D50A`；AAB 148,176,455 字节，SHA-256 `5B1A2ECA653D84FA876E877EC628ACD2072249829BBAB845FB3A55A2321CE191`）；`apksigner` v2、`aapt2`（versionCode 27 / versionName 1.26）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.26` 标签（commit `e5dd199`）run 53008200385 全步骤成功，发布 [Release v1.26](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.26)；附件 `LeCalc-1.26.apk` 147,660,763 字节（本地 147,660,771 字节，仅差 8 字节），SHA-256 `A6FEE5F9E03EA03E2B889CA88F89D49441A8C173D0EC00D7705B23808B5B92A9`；Pages run 53008186430 成功，线上主 JS `assets/index-Cdwb8Vkr.js` 含 `LeCalc v1.26` 与运算验证、多语句/寄存器、复数工具。
- v1.25 验证：`pnpm verify:all --rounds=2` 已在端口 61589 全部通过（158 单元、42 项 Playwright × 2、双语布局 396 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.25.apk` 147,656,703 字节（SHA-256 `BD70FE0B5A647D1851C2B27EAB61EF2E47C3C50F429C1618223140E2AAA15C0F`；AAB 148,172,381 字节，SHA-256 `C3E6EB4264E7FA8DA0C54ADA2A0B9623E8688654D8C2F32945E7749380F64CFB`）；`apksigner` v2、`aapt2`（versionCode 26 / versionName 1.25）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.25` 标签（commit `74ecd57`）run 53004279326 全步骤成功，发布 [Release v1.25](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.25)；附件 `LeCalc-1.25.apk` 147,656,691 字节（本地 147,656,703 字节，仅差 12 字节），SHA-256 `159F55650AB21F58AE5B8301ED70E0FFE98724F8E13AF850DF80B97BD8B94650`；Pages run 53004264357 成功，线上主 JS `assets/index-6MChD72U.js` 含 `LeCalc v1.25` 与科学工具。
- v1.24 验证：`pnpm verify:all --rounds=2` 已在端口 60127 全部通过（146 单元、41 项 Playwright × 2、双语布局 360 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.24.apk` 147,650,003 字节（SHA-256 `3E48F6A90F9467C9EA89D38A2A1A82D695A0FC35E69FB5D90D93E3B12E180137`；AAB 148,165,698 字节，SHA-256 `75C2F1B7ED9ED69E939D2A1498430738F883CFD57209B9B667814F087A8FC7BF`）；`apksigner` v2、`aapt2`（versionCode 25 / versionName 1.24）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.24` 标签（commit `67b0577`）run 53000475087 全步骤成功，发布 [Release v1.24](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.24)；附件 `LeCalc-1.24.apk` 147,649,995 字节（本地 147,650,003 字节，仅差 8 字节），SHA-256 `32823CA9996F702EDA21CD92CA164E8EC8BE588478D53B99E45A011597F8AA4F`；Pages run 53000461272 成功，线上主 JS `assets/index-Qiz-sRYA.js` 含 `LeCalc v1.24` 与数据表格。
- v1.23 验证：`pnpm verify:all --rounds=2` 已在端口 58484 全部通过（136 单元、40 项 Playwright × 2、双语布局 324 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.23.apk` 147,644,519 字节（SHA-256 `1D8D3CD56F0AF82FBE76F8B26DEEBCF8DA2999B9F11F6B8AC928D05B1F3C84CA`；AAB 148,160,201 字节，SHA-256 `852DFEC335F953B6B5C0EADD6BB1F31FBD4EB8A46381AB46770F5581223018E3`）；`apksigner` v2、`aapt2`（versionCode 24 / versionName 1.23）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.23` 标签（commit `f63f824`）run 52996779391 全步骤成功，发布 [Release v1.23](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.23)；附件 `LeCalc-1.23.apk` 147,644,507 字节（本地 147,644,519 字节，仅差 12 字节），SHA-256 `E4B24F5BC91F4AE10C8AA44A7A967F7CF510C086E0FC324B7D9BE24ED2DA0F21`；Pages run 52996768595 成功，线上主 JS `assets/index-B0_x2ta9.js` 含 `LeCalc v1.23`、矩阵与向量。
- v1.22 验证：`pnpm verify:all --rounds=2` 已在端口 56822 全部通过（121 单元、38 项 Playwright × 2、双语布局 288 项、离线预缓存 184 项与模型检查）；本地 clean 构建 `LeCalc-1.22.apk` 147,638,275 字节（SHA-256 `0BDE01ACD130B287776442740C7C8939FC5B26625C219AA9785B30D24008478F`；AAB 148,153,971 字节，SHA-256 `1C7EAC2A6E77B9C9043692909C96B79226682A565F4E92055DAE34015E2C636A`）；`apksigner` v2、`aapt2`（versionCode 23 / versionName 1.22）、权限与 12 项模型/16.42 MB 字体未变均验证通过；`v1.22` 标签（commit `d9e0692`）run 52992920921 全步骤成功，发布 [Release v1.22](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.22)；附件 `LeCalc-1.22.apk` 147,638,267 字节（本地 147,638,275 字节，仅差 8 字节），SHA-256 `FE52D78E1E21D1677BBC8CA0EDE8EE87B76B6BAF351311C4F8FB6724B2C2C45C`；Pages run 52992909892 成功，线上主 JS `assets/index-BhwWyToK.js` 含 `LeCalc v1.22`、统计/回归/概率分布。
- v1.21 验证：`v1.21` 标签（commit `e0df566`）run 52988338481 全步骤成功，发布 [Release v1.21](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.21)；附件 `LeCalc-1.21.apk` 147,626,787 字节，SHA-256 `DE0AFC94419E7E700B5BE6B692FD162835A25A898984B0C35C7E4A461A0CC11C`。本地 clean 构建 147,626,795 字节（仅差 8 字节）；比 v1.20 本地 147,619,055 字节增加 7,740 字节，模型 12 项、字体 16.42 MB 未变；`apksigner` v2 与 `aapt2` 验证通过；Pages 部署成功（commit `e0df566`，run 52988324428），线上主 JS `assets/index-DUjQxbWk.js` 含 `LeCalc v1.21`。`pnpm verify:all --rounds=2` 已在端口 54960 全部通过。
- v1.20 验证：`v1.20` 标签（commit `a56f270`）run 52979606031 全步骤成功，发布 [Release v1.20](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.20)；附件 `LeCalc-1.20.apk` 147,619,047 字节，SHA-256 `19009A656D6F604A233D77C67B9308223742511D147CA1FFD85722DDCE2D1288`。本地 clean 构建 147,619,055 字节（仅差 8 字节）；比 v1.19 本地 147,618,611 字节增加 444 字节，模型 12 项、字体 16.42 MB 未变；`apksigner` v2 与 `aapt2` 验证通过；Pages 部署成功（commit `a56f270`，run 52979591895），线上主 JS `assets/index-CuQt05pT.js` 含 `LeCalc v1.20`。`pnpm verify:all --rounds=2` 已在端口 51238 全部通过。
- v1.19 验证：`v1.19` 标签（commit `4c7f13b`）run 52962958071 全步骤成功，发布 [Release v1.19](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.19)；附件 `LeCalc-1.19.apk` 147,618,599 字节，SHA-256 `4E06AFCFA9858F91845E33C90AC4C088F44B521030B0F5C3F876B923EA3E20C4`。本地 clean 构建 147,618,611 字节（仅差 12 字节）；比 v1.18 本地 147,617,763 字节增加 848 字节，模型 12 项、字体 16.42 MB 未变；`apksigner` v2 与 `aapt2` 验证通过；Pages 部署成功（commit `4c7f13b`，run 52962948272），线上主 JS `assets/index-a_b41usG.js` 含 `LeCalc v1.19`。`pnpm verify:all --rounds=2` 已在端口 46931 全部通过。
- v1.18 验证：`v1.18` 标签（commit `eee3cae`）run 52940550498 全步骤成功，发布 [Release v1.18](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.18)；附件 `LeCalc-1.18.apk` 147,617,755 字节，SHA-256 `B67CC199D0BA1DF4009957AC9E65E472AEE6C66DC9423741146F5D365AAA58DF`。本地 clean 构建 147,617,763 字节（仅差 8 字节）；模型 12 项、字体 16.42 MB 未变；`apksigner` v2 与 `aapt2` 验证通过；Pages 部署成功（commit `eee3cae`，run 52940532843），线上主 JS `assets/index-CPOowNcK.js` 含 `LeCalc v1.18`。`pnpm verify:all --rounds=2` 已在端口 38265 全部通过。
- v1.17 验证：`v1.17` 标签 run 52925481012 全步骤成功，发布 [Release v1.17](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.17)；附件 `LeCalc-1.17.apk` 147,615,179 字节，SHA-256 `702D0195D9C0A572A64C269016777C68FA5B4C165AE8CE4754D65CE167059EC3`。本地 clean 构建 147,615,187 字节（仅差 8 字节）；比 v1.16 本地 163,569,824 字节减少 15,954,637 字节（约 9.8%）。模型 12 项、字体 16.42 MB 未变；APK 中只有一个共享 JSEP ORT WASM（29.5 MB 原始 / 6.64 MB 压缩）；`apksigner` v2 与 `aapt2` 验证通过；Pages 部署成功（commit `9207d74`，run 52925471082），线上主 JS `assets/index-CdKuBvE8.js` 含 `LeCalc v1.17`。`pnpm verify:all --rounds=2` 已在端口 31430 全部通过。
- v1.16 验证：`v1.16` 标签 run 52910861320 全步骤成功，发布 [Release v1.16](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.16)；附件 `LeCalc-1.16.apk` 163,569,816 字节，SHA-256 `4D9C3C652AD66F498CBE4CDE2ED866B7713F1BC39B4FE323F829FF57322D25BF`。本地 clean 构建 163,569,824 字节（仅差 8 字节）；Pages 部署成功（commit `481e00a`，run 52910849462），线上主 JS `assets/index-BY66FPol.js` 含 `LeCalc v1.16`、`deepseek-flash` 与 OCR 核对警告。
- v1.15 验证：`v1.15` 标签 run 52896881967 全步骤成功，发布 [Release v1.15](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.15)；附件 `LeCalc-1.15.apk` 163,568,280 字节，SHA-256 `B12A0B6A61ED7798F7AB9B13CEFA4BB3C68A40C2E15ABB80F2AFD09F7E0C4888`。本地 clean 构建 163,568,288 字节（仅差 8 字节）；Pages 部署成功（commit `3cbd7ff`，run 52896763096），线上主 JS `assets/index-CC9IDQmV.js` 含 `LeCalc v1.15`、`/cloud-ai` 与英文设置。较早的 `aca373e` 构建因发现窄屏英文布局问题在发布前取消，未产生 v1.15 Release。
- v1.14 验证：`v1.14` 标签 run 52879585525 全步骤成功，发布 [Release v1.14](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.14)；附件 `LeCalc-1.14.apk` 163,520,016 字节，SHA-256 `A2BC82AD2F5BEFA3CBB0D702548B6849526D4C2C3A6E76BC6D8B61AD2FF3588E`。本地 clean 构建 163,520,024 字节（仅差 8 字节）；Pages 部署成功（commit `01807d0`），线上主 JS `assets/index-BgtoBTde.js` 含 `LeCalc v1.14` 与“换算与计算工具”；旧在线地址返回 404。
- v1.13 验证：`v1.13` 标签 run 52726404718 全步骤成功，发布 [Release v1.13](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.13)；附件 `LeCalc-1.13.apk` 163,519,824 字节，SHA-256 `2FBE2794533F8E26F2577C69781C4632596031791276803D0872638638CAA96B`。本地清理生成 assets 后重建为 163,519,832 字节（仅差 8 字节）；Pages 部署成功，线上主 JS `assets/index-CgmHFv6f.js` 含 `LeCalc v1.13` 与“换算与计算工具”。
- v1.12 验证：`v1.12` 标签 run 52713131465 全步骤成功，发布 [Release v1.12](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.12)；附件 `LeCalc-1.12.apk` 163,519,660 字节，SHA-256 `AAB6E29CBDE8FE05FDC1474F6D14D70A5FC86E1070683D989425AC6D355421B9`。本地清理生成 assets 后重建为 163,519,668 字节（仅差 8 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.12` 与“换算与计算工具”。
- v1.11 验证：`v1.11` 标签 run 52704941880 全步骤成功，发布 [Release v1.11](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.11)；附件 `LeCalc-1.11.apk` 163,519,324 字节，SHA-256 `3306B5BC0C32A96D526D068758BDB52E8CD287B73B5936F67621DA2A1FDAE683`。本地清理生成 assets 后重建为 163,519,332 字节（仅差 8 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.11` 与“换算与计算工具”。
- v1.10 验证：`v1.10` 标签 run 52697945607 全步骤成功，发布 [Release v1.10](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.10)；附件 `LeCalc-1.10.apk` 163,513,000 字节，SHA-256 `E568A52E5D361ACF06980A3E4906F64EA0AD671383D9412EFA51213B7E876EEA`。本地清理生成 assets 后重建为 163,513,004 字节（仅差 4 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.10` 与 `/cloud-ai`。
- v1.9 验证：`v1.9` 标签 run 52691603034 全步骤成功，发布 [Release v1.9](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.9)；附件 `LeCalc-1.9.apk` 163,513,132 字节，SHA-256 `DE71C972B29ADBC8C0F6DF99876463010FF5F4979E2AF77175A41E47E9B630A9`。本地清理生成 assets 后重建为 163,513,140 字节（仅差 8 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.9` 与 `/cloud-ai`。
- v1.8 验证：`v1.8` 标签 run 52681014318 全步骤成功，发布 [Release v1.8](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.8)；附件 `LeCalc-1.8.apk` 163,512,328 字节，SHA-256 `52B28F2BC96B68523D29A07D5AC9D6474BE277908795CF3522EDAB8549C5770F`。本地清理生成 assets 后重建为 163,512,340 字节（仅差 12 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.8` 与 `graph-keypad`。
- v1.7 验证：`v1.7` 标签 run 52677193498 全步骤成功，发布 [Release v1.7](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.7)；附件 `LeCalc-1.7.apk` 163,512,288 字节，SHA-256 `A92D740A50489CE651D002265D9F0CE4A6B6284CD7BBE1091A29B9F3F717AB61`。本地清理生成 assets 后重建为 163,512,296 字节（仅差 8 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.7`、`graph-trace` 与 `graph-keypad`。
- v1.6 验证：`v1.6` 标签 run 52673446838 全步骤成功，发布 [Release v1.6](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.6)；附件 `LeCalc-1.6.apk` 163,512,104 字节，SHA-256 `21A86268C0EF08C3944A7554CD493579C861A84CC8B8CB9966E3043F66C60963`。本地清理生成 assets 后重建为 163,512,116 字节（仅差 12 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.6`、`graph-trace` 与 `graph-keypad`。
- v1.5 验证：`v1.5` 标签 run 52668078014 全步骤成功，发布 [Release v1.5](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.5)；附件 `LeCalc-1.5.apk` 163,511,312 字节，SHA-256 `896BE140E7EAE46FAE24234A1896C4B19DDAA94AE017A39C7A253CAC42A1BCAC`。本地清理生成 assets 后重建为 163,511,000 字节（仅差 312 字节）；Pages 部署成功，线上主 JS 含 `LeCalc v1.5`、`/programmer` 与“云端 AI”历史。
- v1.4 验证：`v1.4` 标签 run 52660994657 全步骤成功，发布 [Release v1.4](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.4)；附件 `LeCalc-1.4.apk` 163,509,528 字节，SHA-256 `6483D2BCAA2F7E725574DC40FF2E82FD44377E68270ACD2FB6CE17650288D802`。CI 干净构建 163,509,528 字节；本地清理生成 assets 后重建为 163,509,536 字节（仅差 8 字节）。清理前本地曾出现 170,341,109 字节（旧 Web 资源残留）；以 Release 附件及 SHA-256 为准。
- v1.3 验证：`v1.3` 标签 run 52494643252 全步骤成功，发布 [Release v1.3](https://github.com/Lelandycrain/LeCalc/releases/tag/v1.3)；附件 `LeCalc-1.3.apk` 222,651,349 字节，SHA-256 `B04774C23EE2877E299475CC8C08AE027B5BFC8B67F2366FA8BBBDD102E56C42`。本地 APK 222,651,361 字节，与 CI 略有差异（构建环境差异），以 Release 附件及其 SHA-256 为准。
- v1.2 验证：`v1.2` 标签 run 52486961927 全步骤成功；CI 重建的 APK 为 222,649,769 字节，与本地 222,649,781 字节略有差异（构建环境差异），以 Release 附件和其 SHA-256 为准。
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
