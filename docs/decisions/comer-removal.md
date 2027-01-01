# CoMER 手写模型的移除决定

状态：已执行代码与公开渠道清理（2027-01-01）；v1.44 发布与真机回归见 [STATUS.md](../STATUS.md)。

## 背景

LeCalc v1.0–v1.43 曾随仓库、GitHub Release 和网页分发 ink-on 提供的 CoMER INT8 ONNX 模型（`encoder_int8.onnx`、`decoder_int8.onnx`、`vocab.json`），用于手写公式识别。该权重由上游 CoMER checkpoint 量化而来；CoMER 仓库没有 LICENSE 文件，ink-on 的 Apache-2.0 是否覆盖权重也没有明确说明。

截至 2027-01-01：

- Green-Wood/CoMER 仓库仍无 LICENSE，issue #15（2024-02-09）询问许可后没有作者答复。
- ink-on issue #2（2026-11-14）询问权重的再分发与商业使用，没有作者答复。
- ink-on issue #3（2026-11-25）由提问者关闭；其关闭说明是提问者改用其他识别模型，不是许可答复。

没有作者许可，持续公开分发权重会使“许可范围”和“实际分发方式”不匹配。2027-01-01 用户决定立即停止公开分发。

## 已执行的范围

- 仓库 `main` 的历史中不再包含 `public/models/comer/`；旧的 44 个 tag、44 个 Release 及其 APK、旧 Actions 构建产物和旧 Pages 已下架。第一次恢复公开时发现 GitHub 仍保留旧提交对象，因此旧仓库已改名并私有归档，当前公开仓库使用同名重建、只含清洗后的历史；历史备份只保存在公开仓库之外。
- 应用构建不再包含 CoMER 权重和 `ink-on` 依赖；输入栏的“手写”入口、模型设置包、笔记的“识别为数学块”以及相关测试已移除。
- 笔记的徒手墨迹画布、撤销/清空、旧墨迹块显示和导出保留，数据格式不迁移。
- Web 启动时会删除旧版本留在 `lecalc-models-v1` 中的 `models/comer/` 条目；新的模型清单只包含 Pix2Text 扫描包。
- `public/models/NOTICE.md` 只列当前分发的 Pix2Text 与 ONNX Runtime；历史版本记录保留在 [CHANGELOG.md](../../CHANGELOG.md) 和 [RELEASE_HISTORY.md](../RELEASE_HISTORY.md) 中，不改写成“从未分发”。

## 无法收回的部分

已经被下载的旧 APK、旧 clone、用户设备上的旧安装包及第三方镜像不在本仓库控制范围内，无法远程收回。当前仓库、Release、Pages 和构建产物已不再提供这些权重；用户设备上的旧应用只有在安装 v1.44 或更新版本后才会因应用更新而不再含该模型。

## 重新引入的条件

在以下任一条件满足前，不重新加入 CoMER 或从 CoMER 衍生的权重：

1. 取得 CoMER 与 ink-on 权利人对具体标的的书面许可，明确覆盖官方 checkpoint、ONNX/INT8 衍生文件、`vocab.json`、修改、复制、再分发（含商业使用）和再许可；或
2. 换成权重许可明确的新模型，并核对训练数据、转换/量化修改与署名要求。

重新引入时需同步更新 `public/models/NOTICE.md`、[PRIVACY.md](../PRIVACY.md)、模型清单、离线与 APK 审计测试，并保留许可证据。

## 参考

- https://github.com/Green-Wood/CoMER
- https://github.com/Green-Wood/CoMER/issues/15
- https://github.com/kimseungdae/ink-on
- https://github.com/kimseungdae/ink-on/issues/2
- https://github.com/kimseungdae/ink-on/issues/3
- https://doi.org/10.1007/978-3-031-19815-1_23
