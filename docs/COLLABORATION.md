# 多台电脑协作（Git）与开发命令

本文件说明多台电脑如何通过 Git 共享代码、日常开发和验证命令。这里不是界面“多设备适配”说明。

## 共享方式

远端仓库是唯一共享版本，不需要手工复制项目文件夹或 APK 源码：

- 仓库：<https://github.com/Lelandycrain/LeCalc>
- 默认分支：`main`
- 在线站点：<https://lelandycrain.github.io/LeCalc/>

## 新电脑第一次使用

需要 Git、仓库 `.node-version` 指定的 Node.js、仓库 `packageManager` 字段指定的 pnpm、可访问 GitHub 的凭据。只做网页端开发不需要 Android SDK；本地 Android 构建另需 JDK 21 与 Android SDK 37。

```powershell
git clone https://github.com/Lelandycrain/LeCalc.git
cd LeCalc
pnpm install --frozen-lockfile
pnpm dev
```

快速验证环境：

```powershell
pnpm verify:all --rounds=1 --skip-offline
```

完整验证会启动独立预览服务器、运行多轮浏览器测试和响应式巡检，并下载模型做真实断网测试：

```powershell
pnpm verify:all
```

只跑普通端到端测试用 `pnpm test:e2e`。Playwright 默认使用系统 Chrome；没有 Chrome 时设置 `PW_CHANNEL` 为受支持的浏览器通道，或先安装 Chrome。

## 每天同步和提交

开始改动前先拉取；提交前至少运行类型检查和单元测试：

```powershell
git pull --ff-only origin main
pnpm typecheck
pnpm test
git add -A
git commit -m "说明这次改了什么"
git push origin main
```

推送被拒绝通常是对面电脑已推送新提交：先 `git pull --rebase origin main`，解决冲突后再推送。不要对 `main` 强制推送。

同时改较大功能时，各自建分支并在 GitHub 开 Pull Request，避免互相覆盖：

```powershell
git switch -c feature/english-ui
# 开发、提交
git push -u origin feature/english-ui
```

合并到 `main` 后，另一台电脑执行 `git pull --ff-only origin main`。小改动可以直接在 `main` 上做，但每次仍先拉取、提交后推送。

需要回退时优先 `git revert <commit>`，保留历史；不要重写已经推送到 `main` 的历史。合并较大改动前先跑 `pnpm verify:all --rounds=1 --skip-offline`。

## 发布与 Android 构建

正式版本由 GitHub Actions 的标签工作流签名构建并发布。版本更新、签名密钥、构建和发版步骤统一见 [RELEASE.md](RELEASE.md)，本文件不重复，也不写死某一版本号。日常提交和 PR 不需要发布密钥；不要把 `android/keystore.properties`、`*.jks`、`*.keystore`、`*.p12`、`.env*` 提交到仓库。

本地调试 Android 包：

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm cap:sync
pnpm android:build
```

`pnpm cap:sync` 会先清理旧 Web 资源再同步；同步后确认扫描模型齐全且没有已移除的手写模型残留。JDK/SDK 路径和签名文件属于本机环境，不写进共享命令。

## 不同步的本机内容

`node_modules`、`dist`、`test-results`、Android 构建目录和本机签名文件都是生成物或本机文件；换电脑时只同步 Git 记录，不同步这些目录。

## 文档各管什么

- 当前只剩什么、下一步和验收标准：只在 [STATUS.md](STATUS.md) 写；完成后删除条目，不把它堆成历史。
- 当前构建和发布步骤：只在 [RELEASE.md](RELEASE.md) 写；README 和本文只链接。
- 用户可见的功能变化：[CHANGELOG.md](../CHANGELOG.md)；验证证据、产物和 CI 数据：[RELEASE_HISTORY.md](RELEASE_HISTORY.md)。
- README（中英文）只介绍产品、功能、截图和上手方式；版本测试计数与真机任务不再复制进去。
