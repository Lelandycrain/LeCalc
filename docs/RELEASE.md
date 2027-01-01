# LeCalc 发布手册

> 当前版本、发布阻塞与待决策只在 [STATUS.md](STATUS.md) 维护；历史验证、APK/AAB 数据和 CI 记录在 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)。本文件只说明怎样构建和发布，不替代法律或合规意见。

当前策略：**仅个人自用，不上架应用商店，也不自建分发渠道；通过 GitHub Release 提供签名 APK。** AAB 仍由发布流程生成，但当前不上传商店。未来可能用到的商店文案和检查项已移到 [应用商店上架材料（归档）](archive/store-submission.md)，不是当前步骤。

## 版本信息从哪里读

- Android 应用 ID：`app.lecalc.calculator`；minSdk 26（Android 8.0），compileSdk / targetSdk 37。
- 当前 `versionCode`、`versionName` 读自 `android/app/build.gradle`；Web 包版本读自 `package.json`。本文件不记录具体版本号。
- 界面显示版本的位置是 `src/app/AppShell.tsx`（侧栏和手机菜单）与 `src/components/SettingsModal.tsx`。
- Web 为 Vite + PWA；Android 为 Capacitor 9 WebView 外壳，内置 Web 资源和扫描识别模型。

## 签名密钥

上传密钥已生成并离线备份，本地 `android/keystore.properties` 与 GitHub Actions Secrets 已配置；日常提交不要重新生成密钥。密钥文件和密码不进仓库，`.gitignore` 已忽略 `android/keystore.properties`、`*.jks` 和 `*.keystore`。

只有丢失、泄露或轮换密钥时才需要重建。新密钥位于仓库外的安全目录，示例：

```powershell
keytool -genkeypair -v -keystore <安全目录>/lecalc-upload-key.jks -alias lecalc -keyalg RSA -keysize 4096 -validity 10000
```

将 `android/keystore.properties.example` 复制为 `android/keystore.properties`，填写 `storeFile`、`storePassword`、`keyAlias`、`keyPassword`。本地保留备份，并把以下值分别写入 GitHub Actions Secrets：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。

> 同一应用 ID 的后续更新必须能由原签名密钥签名。更换密钥会导致已安装版本无法直接覆盖升级；轮换前先确认这个后果。

## 本地构建与检查

```powershell
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm cap:sync
cd android
.\gradlew.bat clean :app:bundleRelease
.\gradlew.bat :app:assembleRelease
```

`pnpm cap:sync` 会先清空生成的 Android Web assets（包括旧模型），再把 Web 构建和扫描模型同步到 Android assets。语音与 Whisper 已在 v1.4 移除，手写 CoMER 已在 v1.44 移除；构建后确认 `android/app/src/main/assets/public/models` 中只有 `pix2text-mfr-1.5` 和 `NOTICE.md`，审计脚本遇到 `models/comer` 会失败。

有 `keystore.properties` 时 Gradle 会自动签名。`pnpm audit:android` 可检查模型、字体和 ORT 资源；发布前用 `apksigner verify --verbose` 与 `aapt2 dump badging` 核对签名、包名和版本。

产物：

- 签名 APK（当前用于 GitHub Release）：`android/app/build/outputs/apk/release/LeCalc-<versionName>.apk`。
- AAB（由 CI 生成，当前不分发）：`android/app/build/outputs/bundle/release/app-release.aab`。AAB 不能直接安装；APK 才能直接安装。
- 调试包：`android/app/build/outputs/apk/debug/LeCalc-<versionName>-debug.apk`，仅供开发测试，不发布。

## 自动构建与 GitHub Release

工作流：`.github/workflows/android-release.yml`。

- 推送 `v<version>` 标签会构建签名 APK/AAB 并创建或更新 GitHub Release；在 Actions 手动触发只构建并上传 artifact，不发布 Release。
- 流程包括安装依赖、类型检查、单元测试、Web 构建、Capacitor 同步、JDK 21 与 Android SDK 37/Build-Tools 37.0.0、签名构建、`apksigner verify`、校验和以及 artifact 上传。
- 已知 CI 坑：`android-actions/setup-android` 的 `tools` 包已从 sdkmanager 移除，需设 `packages: ''`；Linux 上构建前要给 `gradlew` 执行权限；API 37 的平台包名是 `platforms;android-37.0`。
- 网页端的“下载 Android 版”指向最新 GitHub Release，因此发布时签名 APK 必须是 Release 附件。
- 各版本实际产物、哈希、运行号和部署结果见 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)，不要在本文件追加历史表。

## 一次发布的顺序

1. 查看 [STATUS.md](STATUS.md)：确认是否继续公开分发及许可、隐私信息的处置；真机问题不因自动化通过而自动关闭。
2. 同时更新 `android/app/build.gradle` 的 `versionCode`（递增）和 `versionName`、`package.json` 的 `version`，以及界面显示的版本。
3. 在 [CHANGELOG.md](../CHANGELOG.md) 写清用户可见变化；涉及模型或权限时同步 `public/models/NOTICE.md` 与 [PRIVACY.md](PRIVACY.md)。README 只在产品能力、截图或上手方式变化时更新，不复制测试计数和待办。
4. 运行类型检查、单元测试、端到端测试和构建；按需运行完整验证。真机结果记入 STATUS，不在发布手册里追问版本历史。
5. 提交并推送 `main`，创建并推送 `v<version>` 标签，等待 Actions 成功。核对 Release 附件是签名 APK，并验证下载后的版本和签名。
6. 将本次验证结果、APK/AAB 数据、CI 和 Pages 运行结果写入 [RELEASE_HISTORY.md](RELEASE_HISTORY.md)。

## 权限、隐私与许可材料

- 隐私说明仍为草案：[PRIVACY.md](PRIVACY.md)；若继续公开分发，发布者名称和联系方式按 [STATUS.md](STATUS.md) 的条件任务处理。
- Android 权限：`INTERNET` 用于网页资源/离线模型下载、参考汇率和可选云端 AI；`CAMERA` 用于扫描拍照；`VIBRATE` 用于按键反馈。未申请存储、联系人、位置权限。
- 当前没有账号体系、分析 SDK、广告 SDK 或远程日志上传。云端 AI 只有用户配置 Key 并逐次确认后才发送内容。
- 第三方模型与许可见 `public/models/NOTICE.md`。CoMER 手写模型已按 [移除决定](decisions/comer-removal.md) 下架；公开恢复前仍需按 [STATUS.md](STATUS.md) 补齐隐私发布者信息。
