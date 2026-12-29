# LeCal 发布与上架说明（草稿）

最后更新：2026-12-29。本文件是工程操作手册，不替代法律或应用商店合规意见。

## 当前版本信息

- 应用名：LeCal / LeCal · 数学工作台
- Android applicationId：`app.lecal.calculator`
- versionCode：2，versionName：1.1（见 `android/app/build.gradle`；`package.json` 为 1.1.0）
- minSdk 26（Android 8.0），compileSdk / targetSdk 37
- Web：Vite + PWA；Android：Capacitor 9 WebView 外壳 + 内置 Web 资源与识别模型

## 发布前阻塞项

1. **CoMER 手写权重许可**：当前打包的 INT8 权重来自 `kimseungdae/ink-on` Release，但上游 CoMER 权重没有明确的再分发许可。公开发布/商用前必须取得书面许可，或替换为许可明确的模型。v1.1 的 Android 包仍内置 CoMER，Web 端也可按需下载。详见 `public/models/NOTICE.md`。
2. **正式签名密钥**：已生成并离线备份上传密钥（位于仓库外），已配置到本地 `android/keystore.properties` 和 GitHub Actions Secrets；CI 首次构建及 `v1.1` 标签自动发布均已验证成功。
3. **真机验收**：模拟器/真机上的触控、返回键、权限弹窗、识别模型性能和内存占用需要逐项验收（目前只有调试 APK 与本机模拟器测试记录，见 README）。
4. **商店账号与资料**：Google Play / 小米应用商店开发者账号、应用分类、内容分级、数据安全表、隐私政策链接、截图/宣传图等；中国大陆商店还需评估软著、APP 备案等要求（以商店最新规则为准）。
5. **应用商店政策**：离线数学模型仍需确认是否需要在数据安全表中说明下载来源、权限用途与第三方许可；上架前请复核 Google Play 政策。
6. **包体积**：v1.1 已将语音与扫描模型改为按需下载（首次使用时从 GitHub Pages 获取并缓存），只内置约 7.2 MB 的手写模型。release APK 约 57 MB、AAB 约 58 MB，已低于常见的 200 MB 限制。真机上的首次下载与缓存行为仍需验证。

## 生成上传密钥（只需一次）

请在一个不会被提交到仓库的安全目录执行（示例路径 `C:\secure`）。密钥和密码丢失后无法为已上架应用发布更新。

    keytool -genkeypair -v -keystore C:\secure\lecal-upload-key.jks -alias lecal -keyalg RSA -keysize 4096 -validity 10000

把 `android/keystore.properties.example` 复制为 `android/keystore.properties`，填写：

    storeFile=C:/secure/lecal-upload-key.jks
    storePassword=你的密钥库密码
    keyAlias=lecal
    keyPassword=你的密钥密码

`keystore.properties`、`*.jks`、`*.keystore` 已被 `.gitignore` 忽略。不要上传或分享这些文件。建议在 Google Play Console 启用 **Play App Signing**，并单独备份上传密钥。

## 构建正式包

    pnpm install --frozen-lockfile
    pnpm test
    pnpm build
    pnpm cap:sync          # cap sync + 移除语音/扫描模型，只保留手写模型
    cd android
    .\gradlew.bat clean :app:bundleRelease
    # 可选：同时生成 APK
    .\gradlew.bat :app:assembleRelease

有 `keystore.properties` 时 Gradle 会自动签名；没有时 release 构建不会带上发布签名，产物不能上传 Play Console。

- 不要直接用 `pnpm exec cap sync android`：它会把 `dist` 中约 190 MB 的语音/扫描模型重新复制进 APK；`pnpm cap:sync` 会调用 `scripts/strip-android-models.mjs` 删除 `whisper-base` 与 `pix2text-mfr-1.5`，仅保留 `comer`。
- 模型下载地址在 `src/lib/appRelease.ts` 的 `ANDROID_SITE_URL`（当前为 <https://lelandycrain.github.io/LeCal/>），若 Pages 域名变化需同步修改。

## 自动构建与发布（GitHub Actions）

工作流：`.github/workflows/android-release.yml`。

- 触发：推送 `v*` 标签，或在 Actions 页面手动 `workflow_dispatch`。
- 流程：`pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm cap:sync` → 安装 JDK 21 与 Android SDK 37 / Build-Tools 37.0.0 → 写入签名密钥 → `./gradlew :app:assembleRelease :app:bundleRelease` → `apksigner verify` + `sha256sum` → 上传 `LeCal-Android` artifact。
- 只有标签构建会创建/更新 GitHub Release 并上传 release APK（`softprops/action-gh-release@v2`）；手动触发只产出 Actions artifact。
- 仓库 Secrets 中保存（不要写入仓库）：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。
- 发布步骤：改版本号 → 提交并推送 `main` → `git tag v1.1 && git push origin v1.1` → 等待 Actions 成功 → 确认 <https://github.com/Lelandycrain/LeCal/releases/latest> 出现签名 APK。
- 已验证：`workflow_dispatch`（run 52474620987）只构建并上传 artifact；`v1.1` 标签（run 52475269633）自动发布 [Release v1.1](https://github.com/Lelandycrain/LeCal/releases/tag/v1.1)，附件 `LeCal-1.1.apk`（59,930,270 字节，SHA-256 `FB4D79590DFEA26EDCC9A5794DB03D72110358A80D937D270D0DB9BF6F55CEE9`）。
- 已知 CI 坑：`android-actions/setup-android@v3` 默认安装的 `tools` 包已被 sdkmanager 移除，须设 `with: packages: ''`；仓库里的 `gradlew` 在 Linux 上无可执行位，构建前须 `chmod +x gradlew`；API 37 的 SDK 包名是 `platforms;android-37.0`（不是 `platforms;android-37`）。

发布 APK 直接安装到手机；AAB 不能直接安装，需要上传到 Google Play（或商店工具）后由商店生成/分发可安装的 APK。debug APK 仅供开发测试，已自动带 `-debug` 后缀。

网页端的“下载 Android 版”指向 GitHub Releases 的最新发布，因此发布 Android 版时至少要把签名的 release APK 作为 Release 附件上传（不要上传 `-debug` 包）；AAB 只用于应用商店上传。

- AAB：`android/app/build/outputs/bundle/release/app-release.aab`
- APK（发布，签名）：`android/app/build/outputs/apk/release/LeCal-<versionName>.apk`（当前 versionName 为 1.1，即 `LeCal-1.1.apk`；这是给用户下载的安装包）
- APK（调试）：`android/app/build/outputs/apk/debug/LeCal-<versionName>-debug.apk`（自动加 `-debug` 后缀，仅供开发/测试，不用于发布）
- 上传前验证：`apksigner verify --verbose LeCal-1.1.apk`、`aapt2 dump badging LeCal-1.1.apk`

## 版本号与更新

每次发布前同时更新：

- `android/app/build.gradle` 的 `versionCode`（必须递增）与 `versionName`（发布 APK 由 `versionName` 自动生成，例如 1.1 → `LeCal-1.1.apk`；调试包为 `LeCal-1.1-debug.apk`）
- `package.json` 的 `version`
- README 的版本说明与验证状态
- 如模型/资源有变，确认 `public/models/NOTICE.md` 与 `scripts/check-offline.mjs` 仍然准确
- 侧栏与设置页的版本号（`src/app/AppShell.tsx`、`src/components/SettingsModal.tsx`）

## 应用商店文案草稿

**应用名：** LeCal · 数学工作台

**简短描述：** 自然书写计算、符号求解、绘图、数学笔记、单位换算与离线识别，都在本机完成。

**完整描述（草稿）：**

> LeCal 是一款本地优先的数学工作台。它把自然书写计算、符号求解、二维绘图、会计算的数学笔记、单位换算，以及本地语音、公式扫描和手写输入放在同一个安静的工作区里。
>
> 计算支持自然书写、数值与复数、精确/近似切换、历史与内存；求解支持方程、不等式、方程组和微积分；绘图支持显式函数与隐式关系；笔记页内变量赋值会按顺序代入后面的数学块与图形。语音、印刷公式和手写识别由本机模型完成，结果先进入可编辑预览。
>
> 应用使用暖纸色与午夜墨蓝两套主题，界面文字与数学字体随应用打包。核心计算与记录不依赖云端；Android 版内置手写识别模型，语音与公式扫描模型在首次使用时按需下载，下载后可离线使用；Web 版同样可在设置中管理离线模型包。
>
> 另有可选的“云端 AI 讲题”：需要你自行填写 API Key，只有在你逐次确认后才会把题目发送给你选择的服务商；默认不联网、不上传。
>
> 本地优先，数据留在你的设备上。

**分类建议：** 教育 / 效率工具。**语言：** 简体中文。

**截图素材：** `docs/screenshots/` 中的计算、求解、绘图、笔记、换算、语音与分享界面。上架商店前需要按商店尺寸重新导出（通常手机 1080×1920、平板/桌面临时另备）。

## 数据安全与隐私材料

- 隐私说明草稿：[PRIVACY.md](PRIVACY.md)；云端 AI 为可选功能，只有配置 API Key 并逐次确认后才会把题目发送到用户指定的第三方服务商，上传前会显示目标地址与内容摘要。
- 权限用途见下文与 README
- 第三方模型和许可：`public/models/NOTICE.md`
- 当前没有账号体系、分析 SDK、广告 SDK 或远程日志上传

## Android 权限说明

- `INTERNET`：首次加载/按需下载语音与扫描模型、在线更新货币参考汇率、可选的云端 AI；核心计算可离线。
- `RECORD_AUDIO`、`MODIFY_AUDIO_SETTINGS`：本地语音输入。
- `CAMERA`：扫描输入时从 WebView 唤起拍照。
- `VIBRATE`：按键触觉反馈。
- 未申请存储、联系人、位置等权限。

## 发布检查清单

- [ ] CoMER 许可已解决并更新 NOTICE，或已替换模型
- [x] 生成并备份上传密钥，已配置本地签名与 GitHub Actions Secrets；CI 构建与 v1.1 自动发布已验证；上架 Play 时启用 Play App Signing
- [x] AAB 体积已降至约 58 MB（模型按需下载）；真机首次下载行为待验证
- [ ] 在至少一台实体设备或目标模拟器上完成触控、返回键、权限、识别性能测试
- [ ] 更新 versionCode / versionName 并通过 `pnpm test`、`pnpm test:e2e`、`pnpm build`
- [ ] 构建 AAB，使用 `apksigner verify` / `aapt2` 检查包名、版本和签名
- [ ] 准备隐私政策 URL、数据安全表、截图与商店文案
- [x] 在 GitHub Actions 上验证 APK/AAB 签名构建与标签自动发布（v1.1）
- [ ] 上传内部测试轨道并完成一次从 Play 安装的冒烟测试
- [ ] 若上架小米应用商店：按小米开放平台要求提交 APK（或 AAB 支持的格式）、应用信息、软著/备案材料与隐私政策，并按其审核规则测试
