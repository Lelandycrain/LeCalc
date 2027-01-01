# 多台电脑协作（Git）与开发命令

本文件原名为 `MULTI_DEVICE.md`，内容是多台电脑之间通过 Git 协作，不是界面多设备适配。

远端仓库是唯一共享版本：

- 仓库：<https://github.com/Lelandycrain/LeCalc>
- 默认分支：`main`
- 在线站点：<https://lelandycrain.github.io/LeCalc/>

公司电脑和家里的电脑都通过 GitHub 的同一个 `main` 共享代码，不需要手工拷贝项目文件夹、压缩包或 APK 源码。

## 在新电脑上第一次使用

需要：

1. Git
2. Node.js（版本见仓库根目录的 `.node-version`）
3. pnpm 11.28.5（`corepack enable` 或按仓库 `packageManager` 字段安装）
4. 只做网页端开发时不需要 Android SDK；要做本地 Android 构建再安装 JDK 21 与 Android SDK 37
5. 可以正常访问 GitHub，并已配置 git 凭据（PAT 或 GitHub CLI 登录）

第一次克隆：

```powershell
git clone https://github.com/Lelandycrain/LeCalc.git
cd LeCalc
pnpm install --frozen-lockfile
```

快速验证环境：

```powershell
pnpm dev                         # 本地开发，Ctrl+C 退出
pnpm verify:all --rounds=1 --skip-offline
```

完整验证（会启动独立预览服务器、跑多轮浏览器测试、响应式巡检，并下载模型做真实断网测试）：

```powershell
pnpm verify:all
```

只跑普通端到端测试：

```powershell
pnpm test:e2e
```

Playwright 测试默认使用系统 Chrome；如果本机没有 Chrome，设置 `PW_CHANNEL` 为 Playwright 支持的浏览器通道，或先安装 Chrome。

## 每天的同步习惯

开始改动前先拉取：

```powershell
git pull --ff-only origin main
```

修改完成后：

```powershell
pnpm typecheck
pnpm test
git add -A
git commit -m "说明这次改了什么"
git push origin main
```

如果推送被拒绝，通常是对面电脑已经推送了新提交。先 `git pull --rebase origin main`，解决冲突后再推送；不要对 `main` 使用强制推送。

## 建议：一台电脑一个分支

同时改较大功能时，各自建分支，避免直接互相覆盖：

```powershell
git switch -c feature/english-ui
# 开发、提交
git push -u origin feature/english-ui
```

然后在 GitHub 创建 Pull Request。合并到 `main` 后，另一台电脑执行 `git pull --ff-only origin main` 即可。

小改动也可以直接在 `main` 上做，但每次提交前先拉取、提交后立即推送。

## 发布版本和签名

- 日常提交与 PR 不需要发布密钥。
- 正式 Android 发布由 GitHub Actions 的标签工作流完成；签名密钥不随仓库分发：CI 从 GitHub Actions Secrets 读取，本机另有位于仓库外的上传密钥与已忽略的 `android/keystore.properties`（见 [RELEASE.md](RELEASE.md)）。
- 发布步骤：修改 `android/app/build.gradle` 的 `versionCode`/`versionName` 与 `package.json` 的版本 → 提交并推送到 `main` → 推送一个新的 `v*` 标签（例如 `v1.17`）。工作流会构建签名的 APK/AAB 并发布到 GitHub Release，`main` 的 Pages 工作流同时更新在线站点。
- 不要把 `android/keystore.properties`、`*.jks`、`*.keystore`、`*.p12`、`.env*` 提交到仓库。

## 冲突与回退

- 冲突优先在分支上解决，合并前跑一次 `pnpm verify:all --rounds=1 --skip-offline`。
- 需要回退时优先用 `git revert <commit>`，保留历史，方便另一台电脑继续同步。
- 不要重写已经推送到 `main` 的历史；否则另一台电脑会产生分叉冲突。

## 目录和本机文件

以下目录是生成物或本机文件，不属于共享代码：

- `node_modules`、`dist`、`test-results`（重新安装/构建/运行测试即可）
- `android/app/build`、`android/build`、`android/.gradle`（Android 构建产物）
- `android/keystore.properties` 与任何签名密钥（仅本机或 CI Secrets）

换电脑时只同步 Git 记录，不同步这些目录。


## 继续开发命令

cd "E:\workspace\DeepSeek harness workspace\LeCalc"
    pnpm install --frozen-lockfile
    pnpm dev

- Web：`pnpm typecheck` → `pnpm test` → `pnpm build`；PNG 截图/离线检查脚本在 `scripts/`。
- 安卓：`pnpm build` → `pnpm cap:sync`（同步扫描、手写模型；确认 assets 中没有旧 `whisper-base`；如之前生成过 assets 可先删除 `android/app/src/main/assets/public` 避免残留旧 Web 资源）→ 在 `android` 运行 `.\gradlew.bat :app:assembleDebug`（输出 `LeCalc-1.43-debug.apk`）。自动发版：推送 `v1.43` 标签触发 `.github/workflows/android-release.yml`，或在该 workflow 上手动 `workflow_dispatch` 只构建不上传 Release。
- 本机工具链在 `%LOCALAPPDATA%\lecalc-toolchain`（JDK 21 位于 %LOCALAPPDATA% 下 jdk21 的子目录，设置 JAVA_HOME 时需指向该子目录；Android SDK Platform 37、Build-Tools 37.0.0）。
- 远端认证使用 Git Credential Manager（QQ 浏览器 GitHub 登录），不要把凭据写入仓库；本机推送如遇 GitHub 网络错误，检查 Clash 代理并重试。
