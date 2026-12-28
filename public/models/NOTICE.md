# 本地模型与运行时说明

这些文件随 Web 构建和 Android APK 一起提供，使语音、扫描和手写识别能够离线运行。应用本身不收集或上传用户数据。

| 目录 | 来源 | 用途 | 上游许可 / 备注 |
| --- | --- | --- | --- |
| models/whisper-base/ | onnx-community/whisper-base（Hugging Face，经 hf-mirror.com 下载），约 81 MB | 本地中文语音转写 | Whisper 模型权重为 MIT；ONNX 转换由社区发布，使用 @huggingface/transformers（Apache-2.0）加载 |
| models/pix2text-mfr-1.5/ | breezedeus/pix2text-mfr-1.5（Hugging Face，经 hf-mirror.com 下载），约 120 MB | 印刷体数学公式扫描为 LaTeX | 加载库 pix2text-mfr-web 为 MIT；模型权重来自上游发布，再分发前请同时核对模型卡上的许可 |
| models/comer/ | kimseungdae/ink-on v0.1.0 GitHub Release，约 7.6 MB | 手写公式识别 | ink-on 推理代码 Apache-2.0；原 CoMER 论文代码/权重未附明确再分发许可，发布到应用商店前需要替换为有明确许可的模型或取得授权 |
| ort/ | onnxruntime-web 1.31.1（MIT）的 WASM 运行时文件 | 手写模型本地推理 | 从本地安装的依赖复制，不访问 CDN |

模型文件通过下载脚本放在 public/models，在构建时进入 PWA 预缓存和 Android 的 APK 资源。第三方库的完整许可仍以其 npm 包或上游仓库中的 LICENSE 为准。

参考项目：

- https://huggingface.co/onnx-community/whisper-base
- https://huggingface.co/breezedeus/pix2text-mfr-1.5
- https://github.com/kimseungdae/ink-on
- https://github.com/Mapaor/pix2text-mfr-web
- https://github.com/microsoft/onnxruntime

如要公开分发或商用，请先完成上述模型权重（特别是 CoMER）的许可核对。
