# 本地模型与运行时说明

更新：2026-12-29。以下记录来源、许可证据与仍需处理的风险，不构成法律意见。

这些文件随仓库和 Web 构建提供，使语音、扫描和手写识别能够离线运行。应用本身不收集或上传用户数据。Web 版的应用壳与数学引擎会被预缓存，语音/扫描/手写模型可在“设置 → 离线模型”中按需下载；Android v1.1 的 APK 只内置 CoMER 手写模型，语音（Whisper）与扫描（Pix2Text）模型在首次使用时从公开站点下载并缓存，之后可离线使用。

| 目录 | 来源与版本 | 上游许可 / 证据 | 再分发注意 |
| --- | --- | --- | --- |
| `models/whisper-base/` | `onnx-community/whisper-base`（Hugging Face），约 81 MB | 模型卡标注 **Apache-2.0**；OpenAI 原始 Whisper 代码库为 MIT；本地 ONNX 哈希与 HF LFS 一致。加载库 `@huggingface/transformers` 为 Apache-2.0 | 保留 Apache-2.0 许可与版权声明，并注明这是 ONNX 转换/量化版本 |
| `models/pix2text-mfr-1.5/` | `breezedeus/pix2text-mfr-1.5`（Hugging Face），约 120 MB | 模型卡标注 **MIT**（© BreezeDeus）；以 `microsoft/trocr-base-handwritten`（MIT）初始化；本地 ONNX 哈希与 HF LFS 一致。加载库 `pix2text-mfr-web` 为 MIT | 保留 MIT 许可与版权声明，并注明转换/量化修改 |
| `models/comer/` | `kimseungdae/ink-on` v0.1.0 GitHub Release，约 7.6 MB（encoder/decoder INT8 ONNX + vocab） | ink-on 仓库 **Apache-2.0**；ink-on 博客自述将原始 CoMER 模型从 FP32 量化为 INT8；官方 CoMER 仓库 `Green-Wood/CoMER` 没有 LICENSE 文件，README 提到提供了训练好的 CoMER(Fusion) 权重；ink-on 的 npm 包不包含模型权重；本地文件 SHA-256 与 Release 资产 digest 一致 | **再分发许可仍不明确。** ink-on 的 Apache-2.0 是否涵盖从 CoMER 衍生的权重未见明确说明；ink-on issues #2、#3 询问权重来源与许可范围，均无公开答复。公开发布或商用前应取得 CoMER 与 ink-on 作者对权重的明确书面许可，或替换为许可明确的模型/自行从头训练并核对训练数据许可 |
| `ort/` | `onnxruntime-web` 1.31.1 的 WASM 运行时 | **MIT** | 从本地安装的依赖复制，不访问 CDN |

## 校验值（SHA-256）

`models/comer/`：

- `encoder_int8.onnx`：`272f17c7b120db61db6cd8d77e695d0139144044abd57d9b23284435a5d916fa`
- `decoder_int8.onnx`：`658901d81ca3aa4b62b0da262e8fe67ebcfdac19cfb52ca2cfd076bebd481088`
- `vocab.json`：`6ef75b588049981d2b5b2ceedcc7066dddcbb0c7d04ee2cbfb0ec861f192a850`

`models/pix2text-mfr-1.5/`：

- `encoder_model.onnx`：`080a3f660f08bc9ebcacdd96e34be6b6400f8c7e62d7cd0dd8251badc37f610b`
- `decoder_model.onnx`：`917deb98e91a0453c5f234f58a0f32f9fb037de8527c7eb4ed394daf9e692f2a`

模型文件由 `scripts/download-*.ps1` 获取，放在 `public/models`；构建后进入 Android APK 资源与 Web 的按需缓存清单。第三方库的完整许可仍以其 npm 包或上游仓库中的 LICENSE 为准。

## 参考链接

- https://huggingface.co/onnx-community/whisper-base
- https://github.com/openai/whisper/blob/main/LICENSE
- https://huggingface.co/openai/whisper-base
- https://huggingface.co/breezedeus/pix2text-mfr-1.5
- https://github.com/breezedeus/Pix2Text
- https://huggingface.co/microsoft/trocr-base-handwritten
- https://github.com/kimseungdae/ink-on
- https://github.com/kimseungdae/ink-on/blob/main/LICENSE
- https://github.com/kimseungdae/ink-on/blob/main/blog/ink-on-en.md
- https://github.com/kimseungdae/ink-on/releases/tag/v0.1.0
- https://github.com/Green-Wood/CoMER
- https://github.com/kimseungdae/ink-on/issues/2
- https://github.com/kimseungdae/ink-on/issues/3
- https://github.com/Mapaor/pix2text-mfr-web
- https://github.com/microsoft/onnxruntime

**发布前阻塞项：CoMER 权重的再分发许可尚未确认。** Whisper 与 Pix2Text 的依据明确，但仍需随分发保留相应许可文本与版权声明。
