let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (text: string) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as { type: string; id: number; text?: string; message?: string };
    if (data.type === 'progress') return;
    const entry = pending.get(data.id);
    if (!entry) return;
    if (data.type === 'result') {
      pending.delete(data.id);
      clearTimeout(entry.timer);
      entry.resolve(data.text || '');
    } else if (data.type === 'error') {
      pending.delete(data.id);
      clearTimeout(entry.timer);
      entry.reject(new Error(data.message || '语音识别失败'));
    }
  });
  worker.addEventListener('error', (event) => {
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(event.message || '语音识别 Worker 启动失败'));
    }
    pending.clear();
    worker?.terminate();
    worker = null;
  });
  return worker;
}

export function transcribeLocal(audio: Float32Array, modelBase: string, timeoutMs = 180000): Promise<string> {
  return new Promise((resolve, reject) => {
    let w: Worker;
    try { w = getWorker(); } catch (error) { reject(error instanceof Error ? error : new Error(String(error))); return; }
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('语音识别等待时间过长'));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    w.postMessage({ type: 'transcribe', id, audio: audio.slice(), modelBase });
  });
}

export async function blobToMono16k(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const context = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await context.close().catch(() => undefined);
  }
  const targetRate = 16000;
  const length = Math.max(1, Math.ceil(decoded.duration * targetRate));
  const offline = new OfflineAudioContext(1, length, targetRate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0).slice();
}

/** Release the ASR worker (and its Whisper/WASM memory) when the voice panel closes. */
export function terminateSpeechWorker(): void {
  const current = worker;
  worker = null;
  for (const entry of pending.values()) {
    clearTimeout(entry.timer);
    entry.reject(new Error('语音识别已取消'));
  }
  pending.clear();
  current?.terminate();
}
