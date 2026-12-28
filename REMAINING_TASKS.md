# LeCal 剩余任务与发布准备

更新时间：2026-12-28 晚。

- 仓库：<https://github.com/Lelandycrain/LeCal>（public，main 分支）
- 工作目录：`E:\workspace\DeepSeek harness workspace\LeCal`

## 本轮已完成

- 全部品牌、目录、浏览器存储键、PWA 名称和安卓包名（`app.lecal.calculator`）从 xCal 改为 LeCal；L= 新图标已重新生成，PWA/安卓图标已更新。
- 源码、测试、锁文件、`public/` 下的模型（约 199 MB）与 ONNX Runtime、安卓工程源码、文档和截图已提交并推送到 GitHub。
- 仓库不包含 `node_modules`、`dist`、Android 的 `build/`、`cap sync` 生成的 `android/app/src/main/assets/public` 和调试 APK；它们都不是构建输入，可按 README 重新生成。
- 已在独立临时目录克隆该提交并重新安装依赖：Web 的 `pnpm typecheck`、27 项单测和 `pnpm build` 通过；安卓的 `cap sync` 与 `assembleDebug` 也成功，生成的 APK 为 238,210,035 字节；克隆的树哈希与源仓库一致。
- DSH 的工作区注册记录（标题和环境目录）已改为 LeCal；需要完全退出并重新打开 DeepSeek Harness 后生效。

## 明天第一时间

1. 完全退出 DeepSeek Harness（确认托盘/后台没有残留进程）后重新打开。工作区列表应显示 LeCal，新会话的工作目录应为 LeCal。
2. 关闭仍指向旧目录的资源管理器窗口，然后删除空的 `E:\workspace\DeepSeek harness workspace\xCal` 文件夹。
3. 继续开发：

       cd "E:\workspace\DeepSeek harness workspace\LeCal"
       pnpm install --frozen-lockfile
       pnpm dev

## 环境与复现要点

- Node.js 24.22.3（见 `.node-version`），pnpm 11.28.5（见 `packageManager`）。
- Web：`pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test` → `pnpm build`。
- 安卓：需要 JDK 21、Android SDK Platform 37、Build-Tools 37.0.0（Gradle 还会补 36.0.0）。设置 `JAVA_HOME` 和 `ANDROID_HOME` 后：`pnpm build` → `pnpm exec cap sync android` → 在 `android` 目录运行 `.\gradlew.bat :app:assembleDebug`。AGP 为 9.4.1，Gradle Wrapper 为 9.8.2（腾讯云镜像）。
- 本机工具链位于 `%LOCALAPPDATA%\lecal-toolchain`；换电脑时需重新准备 JDK/SDK，或安装 Android Studio 后设置相应环境变量。
- 远端为 `https://github.com/Lelandycrain/LeCal.git`，认证由 Git Credential Manager 管理；凭据没有、也不要写入仓库。
- 模型权重已经在仓库内，正常 clone 不需要运行下载脚本。GitHub 单文件限制 100 MB，当前最大文件约 83.5 MB；以后新增模型需保持单文件小于 100 MB，或改用 Release/LFS。

## 功能剩余（按优先级）

| 优先级 | 任务 | 说明 | 估算 |
| --- | --- | --- | --- |
| P0 | 完整验证安卓运行时 | 装到模拟器/真机，验证触控、系统返回键、麦克风权限弹窗、语音/扫描/手写在 WebView 中加载和性能 | 0.5–1 天 |
| P1 | 用户自定义函数 f(x)=… | 当前自由变量、方程、微积分可用，但未知函数不会求值；需要新增键位、定义状态、求值前替换并补测试 | 0.5–1 天 |
| P1 | 任意底数 log_b 按键 | 目前只能用 ln(x)/ln(b)；新增模板和测试 | 0.5 小时 |
| P1 | 扫描裁剪/多公式 | 现在一张图识别一条公式；需要图像裁剪 UI、多区域识别 | 0.5–1 天 |
| P1 | 模型权重许可核对 | CoMER 权重再分发许可不明确；Pix2Text 权重要核对模型卡；商用/公开发布前需处理 | 外部依赖 |
| P2 | 语音实时流式 | 现在是录音后整段识别；可做 VAD 分段和实时转写 | 1–2 天 |
| P2 | PWA 瘦身/模型管理 | 现在首次安装预缓存约 344 MB；可按需下载语音/扫描/手写包并显示安装状态 | 1 天 |
| P2 | 更新提示与发布包 | Service Worker 后台更新提示；正式签名 AAB/APK、上架说明 | 0.5–1 天 + 签名/许可时间 |
| P2 | CI 与 Release（可选） | GitHub Actions 跑单测/构建；把调试 APK 上传到 GitHub Release 方便下载 | 0.5 天 |

## 已验证的基线（改名为 LeCal 后）

- pnpm test：27 项全部通过。
- Playwright：3 项通过（计算+复制+分享+历史；求解→绘图→笔记→换算；LaTeX/语音面板插入）。
- PWA 离线：预缓存 208 项（含 Whisper / Pix2Text / CoMER），断网重载计算 2+3×4=14。
- 安卓：Gradle 构建成功，app-debug.apk 约 227 MB（238,210,051 字节），applicationId 为 app.lecal.calculator，minSdk 26、targetSdk 37，v2 签名通过，模型资源已打包；未做真机/模拟器触摸与权限实测。
- 本地模型推理曾经实测：Whisper 空白音频推理、Pix2Text 识别测试图、CoMER 识别手写笔画。
- 干净克隆复现（提交 0d199dd）：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`（27 项）、`pnpm build`、`pnpm exec cap sync android`、`gradlew.bat :app:assembleDebug` 全部通过；APK 238,210,035 字节；Git 树哈希 `fe18edd7ef30f7261cd9afa539e68b5db8775c9c` 与源仓库一致。
