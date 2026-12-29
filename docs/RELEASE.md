# LeCal 发布与上架说明（草稿）

最后更新：2026-12-29。本文件是工程操作手册，不替代法律或应用商店合规意见。

## 当前版本信息

- 应用名：LeCal / LeCal · 数学工作台
- Android applicationId：`app.lecal.calculator`
- versionCode：1，versionName：1.0（见 `android/app/build.gradle`）
- minSdk 26（Android 8.0），compileSdk / targetSdk 37
- Web：Vite + PWA；Android：Capacitor 9 WebView 外壳 + 内置 Web 资源与识别模型

## 发布前阻塞项

1. **CoMER 手写权重许可**：当前打包的 INT8 权重来自 `kimseungdae/ink-on` Release，但上游 CoMER 权重没有明确的再分发许可。公开发布/商用前必须取得书面许可，或替换为许可明确的模型。详见 `public/models/NOTICE.md`。
2. **正式签名密钥**：仓库不包含、也不应该包含生产上传密钥。需要你生成并离线备份自己的 keystore 与密码。
3. **真机验收**：模拟器/真机上的触控、返回键、权限弹窗、识别模型性能和内存占用需要逐项验收（目前只有调试 APK 与本机模拟器测试记录，见 README）。
4. **商店账号与资料**：Google Play 开发者账号、应用分类、内容分级、数据安全表、隐私政策链接、截图/宣传图等。
5. **应用商店政策**：离线数学模型仍需确认是否需要在数据安全表中说明下载来源、权限用途与第三方许可；上架前请复核 Google Play 政策。
6. **包体积**：当前完整 release AAB 约 223 MB、APK 约 223 MB，已超过常见的 200 MB 单模块压缩下载限制。如果目标商店执行该限制，需要把识别模型改为按需下载/Play Asset Delivery，或进一步压缩模型后再上传。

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
    pnpm exec cap sync android
    cd android
    .\gradlew.bat clean :app:bundleRelease
    # 可选：同时生成 APK
    .\gradlew.bat :app:assembleRelease

有 `keystore.properties` 时 Gradle 会自动签名；没有时 release 构建不会带上发布签名，产物不能上传 Play Console。

发布 APK 直接安装到手机；AAB 不能直接安装，需要上传到 Google Play（或商店工具）后由商店生成/分发可安装的 APK。debug APK 仅供开发测试，已自动带 `-debug` 后缀。

网页端的“下载 Android 版”指向 GitHub Releases 的最新发布，因此发布 Android 版时至少要把签名的 release APK 作为 Release 附件上传（不要上传 `-debug` 包）；AAB 只用于应用商店上传。

- AAB：`android/app/build/outputs/bundle/release/app-release.aab`
- APK（发布，签名）：`android/app/build/outputs/apk/release/LeCal-<versionName>.apk`（当前 versionName 为 1.0，即 `LeCal-1.0.apk`；这是给用户下载的安装包）
- APK（调试）：`android/app/build/outputs/apk/debug/LeCal-<versionName>-debug.apk`（自动加 `-debug` 后缀，仅供开发/测试，不用于发布）
- 上传前验证：`apksigner verify --verbose LeCal-1.0.apk`、`aapt2 dump badging LeCal-1.0.apk`

## 版本号与更新

每次发布前同时更新：

- `android/app/build.gradle` 的 `versionCode`（必须递增）与 `versionName`（发布 APK 由 `versionName` 自动生成，例如 1.0 → `LeCal-1.0.apk`；调试包为 `LeCal-1.0-debug.apk`）
- `package.json` 的 `version`
- README 的版本说明与验证状态
- 如模型/资源有变，确认 `public/models/NOTICE.md` 与 `scripts/check-offline.mjs` 仍然准确

## 应用商店文案草稿

**应用名：** LeCal · 数学工作台

**简短描述：** 自然书写计算、符号求解、绘图、数学笔记、单位换算与离线识别，都在本机完成。

**完整描述（草稿）：**

> LeCal 是一款本地优先的数学工作台。它把自然书写计算、符号求解、二维绘图、会计算的数学笔记、单位换算，以及本地语音、公式扫描和手写输入放在同一个安静的工作区里。
>
> 计算支持自然书写、数值与复数、精确/近似切换、历史与内存；求解支持方程、不等式、方程组和微积分；绘图支持显式函数与隐式关系；笔记页内变量赋值会按顺序代入后面的数学块与图形。语音、印刷公式和手写识别由本机模型完成，结果先进入可编辑预览。
>
> 应用使用暖纸色与午夜墨蓝两套主题，界面文字与数学字体随应用打包。核心计算、记录与识别不依赖云端；Android 版内置全部离线模型，Web 版可在设置中按需下载离线模型包。
>
> 本地优先，数据留在你的设备上。

**分类建议：** 教育 / 效率工具。**语言：** 简体中文。

**截图素材：** `docs/screenshots/` 中的计算、求解、绘图、笔记、换算、语音与分享界面。上架商店前需要按商店尺寸重新导出（通常手机 1080×1920、平板/桌面临时另备）。

## 数据安全与隐私材料

- 隐私说明草稿：[PRIVACY.md](PRIVACY.md)
- 权限用途见下文与 README
- 第三方模型和许可：`public/models/NOTICE.md`
- 当前没有账号体系、分析 SDK、广告 SDK 或远程日志上传

## Android 权限说明

- `INTERNET`：Web 版首次加载/下载离线模型、在线更新货币参考汇率；核心功能可离线。
- `RECORD_AUDIO`、`MODIFY_AUDIO_SETTINGS`：本地语音输入。
- `CAMERA`：扫描输入时从 WebView 唤起拍照。
- `VIBRATE`：按键触觉反馈。
- 未申请存储、联系人、位置等权限。

## 发布检查清单

- [ ] CoMER 许可已解决并更新 NOTICE，或已替换模型
- [ ] 生成并备份上传密钥，启用 Play App Signing
 - [ ] 评估 AAB 体积与目标商店 200 MB 下载限制（必要时改用 Asset Delivery / 模型按需下载）
- [ ] 在至少一台实体设备或目标模拟器上完成触控、返回键、权限、识别性能测试
- [ ] 更新 versionCode / versionName 并通过 `pnpm test`、`pnpm test:e2e`、`pnpm build`
- [ ] 构建 AAB，使用 `apksigner verify` / `aapt2` 检查包名、版本和签名
- [ ] 准备隐私政策 URL、数据安全表、截图与商店文案
- [ ] 上传内部测试轨道并完成一次从 Play 安装的冒烟测试
