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
  // Share the app's named model cache so packs downloaded from Settings
  // (or previously fetched by this worker) are found without a network.
  (env as unknown as { cacheKey: string }).cacheKey = 'lecal-models-v1';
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

interface TranscribeMessage { type: string; id: number; audio?: Float32Array; modelBase?: string }

async function processMessage(message: TranscribeMessage) {
  try {
    self.postMessage({ type: 'status', id: message.id, stage: 'loading' });
    const recognizer = await loadRecognizer(message.modelBase!);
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
}

// Segmented recording may queue several chunks while one inference is running.
// A single recognizer session must be fed sequentially, so keep one promise tail.
let queue: Promise<void> = Promise.resolve();
self.onmessage = (event: MessageEvent<TranscribeMessage>) => {
  const message = event.data;
  if (message.type !== 'transcribe' || !message.audio || !message.modelBase) return;
  queue = queue.then(() => processMessage(message)).catch(() => undefined);
};
