import type { AiInput, AiProtocol, AiResult, AiSettings } from '../core/ai/types';
import { aiIsConfigured } from '../core/ai/config';
import {
  apiErrorMessage,
  buildRequest,
  buildStreamRequest,
  buildTestRequest,
  extractAnthropic,
  extractGemini,
  extractOpenAi,
  httpErrorMessage,
  networkErrorMessage,
  parseAiSolution,
  sseDelta,
  timeoutMessage
} from '../core/ai/protocol';

export type { AiInput, AiProtocol, AiProviderPreset, AiResult, AiSettings, AiSolution, AiStep } from '../core/ai/types';
export { AI_PROVIDER_PRESETS, DEFAULT_AI_SETTINGS, aiIsConfigured, aiModelImageSupport, aiModelImageSupportText, aiProviderImageGuidance, aiProviderLabel } from '../core/ai/config';
export { parseAiSolution } from '../core/ai/protocol';

export interface AiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface AiStreamOptions extends AiRequestOptions {
  onDelta?: (delta: string) => void;
}

function linkAbort(controller: AbortController, external?: AbortSignal): () => void {
  if (!external) return () => {};
  if (external.aborted) {
    controller.abort();
    return () => {};
  }
  const onAbort = () => controller.abort();
  external.addEventListener('abort', onAbort, { once: true });
  return () => external.removeEventListener('abort', onAbort);
}

async function readSse(body: ReadableStream<Uint8Array>, protocol: AiProtocol, onDelta?: (delta: string) => void): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let raw = '';
  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    let data: any;
    try { data = JSON.parse(payload); } catch { return; }
    const delta = sseDelta(protocol, data);
    if (delta) {
      raw += delta;
      onDelta?.(delta);
    }
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index = buffer.indexOf('\n');
      while (index >= 0) {
        const line = buffer.slice(0, index).replace(/\r$/, '');
        buffer = buffer.slice(index + 1);
        handleLine(line);
        index = buffer.indexOf('\n');
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) handleLine(buffer);
    return raw;
  } finally {
    try { reader.releaseLock(); } catch { /* stream already closed */ }
  }
}

/** Send a tiny request containing no user content to verify the endpoint, key and model. */
export async function testAiConnection(settings: AiSettings): Promise<string> {
  if (!aiIsConfigured(settings)) throw new Error('请先填写接口地址、模型 ID 和 API Key。');
  const request = buildTestRequest(settings);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(request.body),
        signal: controller.signal
      });
    } catch {
      if (controller.signal.aborted) throw new Error('连接测试超过 30 秒没有响应，请检查网络或接口地址。');
      throw new Error(networkErrorMessage());
    }
    const responseText = await response.text();
    let data: any = null;
    try { data = responseText ? JSON.parse(responseText) : null; } catch { data = null; }
    if (!response.ok) {
      throw new Error(httpErrorMessage(response.status, apiErrorMessage(data, response.statusText || '请求失败')));
    }
    const raw = settings.protocol === 'anthropic'
      ? extractAnthropic(data)
      : settings.protocol === 'gemini' ? extractGemini(data) : extractOpenAi(data);
    if (!raw.trim()) throw new Error('服务已响应，但没有返回文字内容；请检查模型 ID 是否支持该接口。');
    return raw.trim().slice(0, 100);
  } finally {
    clearTimeout(timer);
  }
}

/** Send a confirmed cloud request using the user's own key. The key is never logged or echoed. */
export async function askAi(settings: AiSettings, input: AiInput, options: AiRequestOptions = {}): Promise<AiResult> {
  if (!aiIsConfigured(settings)) throw new Error('请先填写接口地址、模型 ID 和 API Key。');
  if (!input.text?.trim() && !input.imageDataUrl) throw new Error('请先上传题目图片或输入题目文字。');
  const request = buildRequest(settings, input);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 120000;
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  const unlink = linkAbort(controller, options.signal);
  try {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(request.body),
        signal: controller.signal
      });
    } catch {
      if (timedOut) throw new Error(timeoutMessage(timeoutMs));
      if (options.signal?.aborted) throw new Error('已停止生成。');
      throw new Error(networkErrorMessage());
    }
    let responseText = '';
    try {
      responseText = await response.text();
    } catch {
      if (timedOut) throw new Error(timeoutMessage(timeoutMs));
      if (options.signal?.aborted) throw new Error('已停止生成。');
      throw new Error('读取 AI 响应时连接中断，请稍后重试。');
    }
    let data: any = null;
    try { data = responseText ? JSON.parse(responseText) : null; } catch { data = null; }
    if (!response.ok) {
      throw new Error(httpErrorMessage(response.status, apiErrorMessage(data, response.statusText || '请求失败')));
    }
    const raw = settings.protocol === 'anthropic'
      ? extractAnthropic(data)
      : settings.protocol === 'gemini' ? extractGemini(data) : extractOpenAi(data);
    if (!raw.trim()) throw new Error('AI 服务没有返回可读的文字内容。');
    return { raw, solution: parseAiSolution(raw) };
  } finally {
    clearTimeout(timer);
    unlink();
  }
}

/**
 * Stream a confirmed request as SSE. The returned raw text is identical to the
 * non-streaming result, so structured parsing happens only after completion.
 */
export async function askAiStream(settings: AiSettings, input: AiInput, options: AiStreamOptions = {}): Promise<AiResult> {
  if (!aiIsConfigured(settings)) throw new Error('请先填写接口地址、模型 ID 和 API Key。');
  if (!input.text?.trim() && !input.imageDataUrl) throw new Error('请先上传题目图片或输入题目文字。');
  const request = buildStreamRequest(settings, input);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 120000;
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  const unlink = linkAbort(controller, options.signal);
  try {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(request.body),
        signal: controller.signal
      });
    } catch {
      if (timedOut) throw new Error(timeoutMessage(timeoutMs));
      if (options.signal?.aborted) throw new Error('已停止生成。');
      throw new Error(networkErrorMessage());
    }
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = null; }
      throw new Error(httpErrorMessage(response.status, apiErrorMessage(data, response.statusText || '请求失败')));
    }
    const contentType = response.headers?.get?.('content-type') ?? '';
    let raw = '';
    if (contentType.includes('text/event-stream') && response.body) {
      try {
        raw = await readSse(response.body, settings.protocol, options.onDelta);
      } catch (error) {
        if (timedOut) throw new Error(timeoutMessage(timeoutMs));
        if (options.signal?.aborted) throw new Error('已停止生成。');
        throw error instanceof Error ? error : new Error('AI 流式响应解析失败。');
      }
    } else {
      const text = await response.text();
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = null; }
      raw = settings.protocol === 'anthropic'
        ? extractAnthropic(data)
        : settings.protocol === 'gemini' ? extractGemini(data) : extractOpenAi(data);
      if (!raw.trim() && text.trim() && !text.trim().startsWith('{')) raw = text;
      if (raw) options.onDelta?.(raw);
    }
    if (!raw.trim()) {
      if (timedOut) throw new Error(timeoutMessage(timeoutMs));
      if (options.signal?.aborted) throw new Error('已停止生成。');
      // Some compatible relays ignore stream:true; retry once with a normal request.
      return askAi(settings, input, { signal: options.signal, timeoutMs });
    }
    return { raw, solution: parseAiSolution(raw) };
  } finally {
    clearTimeout(timer);
    unlink();
  }
}

