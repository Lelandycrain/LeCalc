# 本地模型与运行时说明

更新：2027-01-01。以下记录当前随仓库和构建分发的来源、许可证据与注意事项，不构成法律意见。

当前模型用于印刷公式扫描。应用本身不收集或上传用户数据。Web 版的应用壳与数学引擎会被预缓存，扫描模型可在“设置 → 离线模型”中按需下载；Android APK 内置扫描（Pix2Text）模型，不需要联网下载。v1.4 已移除语音输入与 Whisper 模型；v1.44 已移除手写识别与 CoMER 权重，原因和范围见 [CoMER 移除决策](../../docs/decisions/comer-removal.md)。

| 目录 | 来源与版本 | 上游许可 / 证据 | 再分发注意 |
| --- | --- | --- | --- |
| `models/pix2text-mfr-1.5/` | `breezedeus/pix2text-mfr-1.5`（Hugging Face），约 120 MB | 模型卡标注 **MIT**（© BreezeDeus）；以 `microsoft/trocr-base-handwritten`（MIT）初始化；本地 ONNX 哈希与 HF LFS 一致。加载库 `pix2text-mfr-web` 为 MIT | 保留 MIT 许可与版权声明，并注明转换/量化修改 |
| `ort/` | `onnxruntime-web` 1.31.1 的 WASM 运行时 | **MIT** | 从本地安装的依赖复制，不访问 CDN |

## 校验值（SHA-256）

`models/pix2text-mfr-1.5/`：

- `encoder_model.onnx`：`080a3f660f08bc9ebcacdd96e34be6b6400f8c7e62d7cd0dd8251badc37f610b`
- `decoder_model.onnx`：`917deb98e91a0453c5f234f58a0f32f9fb037de8527c7eb4ed394daf9e692f2a`

模型文件 `pix2text-mfr-1.5` 由 `scripts/download-ocr.ps1` 获取，放在 `public/models`；构建后进入 Android APK 资源与 Web 的按需缓存清单。第三方库的完整许可仍以其 npm 包或上游仓库中的 LICENSE 为准。

## 参考链接

- https://huggingface.co/breezedeus/pix2text-mfr-1.5
- https://github.com/breezedeus/Pix2Text
- https://huggingface.co/microsoft/trocr-base-handwritten
- https://github.com/Mapaor/pix2text-mfr-web
- https://github.com/microsoft/onnxruntime

**CoMER 手写模型已于 v1.44 从当前仓库、Release 与网页中移除。** 上游 CoMER 仓库没有 LICENSE，ink-on 的 Apache-2.0 是否覆盖由 CoMER checkpoint 转换的 INT8 权重也未获得确认。当前不再分发这些权重；后续只有取得覆盖权重、量化和再分发范围的明确许可，或换成许可明确的模型后，才可重新引入。
