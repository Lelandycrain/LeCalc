import { env, pipeline } from '@huggingface/transformers';

let recognizerPromise: Promise<any> | null = null;
let recognizerBase = '';

async function loadRecognizer(modelBase: string): Promise<any> {
  if (recognizerPromise && recognizerBase === modelBase) return recognizerPromise;
  recognizerBase = modelBase;
  env.allowLocalModels = false;
  env.allowRemoteModels = true;
  env.remoteHost = modelBase.endsWith('/') ? modelBase : modelBase + '/';
  env.remotePathTemplate = '{model}/';
  env.useBrowserCache = true;
  const backends = env.backends as unknown as { onnx?: { wasm?: { numThreads?: number; simd?: boolean } } };
  if (backends.onnx?.wasm) {
    backends.onnx.wasm.numThreads = 1;
    backends.onnx.wasm.simd = true;
  }
  recognizerPromise = pipeline('automatic-speech-recognition', 'whisper-base', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (progress: { status?: string; file?: string; progress?: number; loaded?: number; total?: number }) => {
      if (progress.status === 'progress') {
        self.postMessage({ type: 'progress', file: progress.file, progress: progress.progress, loaded: progress.loaded, total: progress.total });
      }
    }
  } as any);
  return recognizerPromise;
}

self.onmessage = async (event: MessageEvent) => {
  const message = event.data as { type: string; id: number; audio?: Float32Array; modelBase?: string };
  if (message.type !== 'transcribe' || !message.audio || !message.modelBase) return;
  try {
    self.postMessage({ type: 'status', id: message.id, stage: 'loading' });
    const recognizer = await loadRecognizer(message.modelBase);
    self.postMessage({ type: 'status', id: message.id, stage: 'transcribing' });
    const output = await recognizer(message.audio, {
      language: 'zh',
      task: 'transcribe',
      chunk_length_s: 30,
      stride_length_s: 5
    });
    const text = Array.isArray(output) ? output.map((item: any) => item.text || '').join(' ') : (output?.text || '');
    self.postMessage({ type: 'result', id: message.id, text });
  } catch (error) {
    self.postMessage({ type: 'error', id: message.id, message: error instanceof Error ? error.message : String(error) });
  }
};
