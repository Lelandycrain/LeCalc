import { assetUrl } from '../lib/platform';
import { normalizeRecognizedLatex } from '../core/input/latexText';

export interface RecognitionStroke {
  points: Array<{ x: number; y: number }>;
  lineWidth: number;
}

let cache: Promise<{ engine: any; vocab: any; ink: any }> | null = null;

async function getInkEngine() {
  if (!cache) {
    cache = (async () => {
      const ort = await import('onnxruntime-web');
      const wasm = (ort.env as unknown as { wasm: { wasmPaths?: string; numThreads?: number; simd?: boolean } }).wasm;
      wasm.wasmPaths = assetUrl('ort/');
      wasm.simd = true;
      const ink = await import('ink-on/core');
      wasm.numThreads = 1;
      const vocab = await ink.loadVocab(assetUrl('models/comer/vocab.json'));
      const engine = new ink.InferenceEngine({
        encoderUrl: assetUrl('models/comer/encoder_int8.onnx'),
        decoderUrl: assetUrl('models/comer/decoder_int8.onnx'),
        beamWidth: 1,
        executionProvider: 'wasm'
      });
      await engine.init();
      return { engine, vocab, ink };
    })().catch(error => {
      cache = null;
      throw error;
    });
  }
  return cache;
}

export async function recognizeStrokes(strokes: RecognitionStroke[]): Promise<string> {
  const { engine, vocab, ink } = await getInkEngine();
  if (!ink.isStrokeMeaningful(strokes)) {
    throw new Error('这些笔画还不太像一条完整的公式，请把字符写大、写清楚一些后重试。');
  }
  const input = ink.preprocessStrokes(strokes);
  const result = await engine.recognize(input, vocab);
  return normalizeRecognizedLatex(result.latex || '');
}

/** Forget the handwriting engine when its panel closes so the model memory can be reclaimed. */
export function releaseHandwritingEngine(): void {
  cache = null;
}
