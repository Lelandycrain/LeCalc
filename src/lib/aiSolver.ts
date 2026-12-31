export type AiProtocol = 'openai' | 'anthropic' | 'gemini';

export interface AiSettings {
  provider: string;
  protocol: AiProtocol;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface AiProviderPreset {
  id: string;
  label: string;
  protocol: AiProtocol;
  baseUrl: string;
  /** Model pre-filled when this preset is selected; the user can still edit it. */
  defaultModel?: string;
  /** Example model IDs; the input stays free-form because providers rename models often. */
  models?: string[];
}

const DEEPSEEK_PRESET: AiProviderPreset = {
  id: 'deepseek',
  label: 'DeepSeek',
  protocol: 'openai',
  baseUrl: 'https://api.deepseek.com',
  defaultModel: 'deepseek-flash',
  models: ['deepseek-chat', 'deepseek-reasoner']
};

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  DEEPSEEK_PRESET,
  { id: 'openai', label: 'OpenAI', protocol: 'openai', baseUrl: 'https://api.openai.com/v1', models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'] },
  { id: 'qwen', label: '通义千问（兼容模式）', protocol: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', models: ['qwen-plus', 'qwen-max', 'qwen-vl-max', 'qwen-vl-plus'] },
  { id: 'kimi', label: 'Kimi / Moonshot', protocol: 'openai', baseUrl: 'https://api.moonshot.cn/v1', models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-8k-vision-preview'] },
  { id: 'zhipu', label: '智谱 GLM', protocol: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', models: ['glm-4-plus', 'glm-4-flash', 'glm-4v-plus', 'glm-4v-flash'] },
  { id: 'gemini', label: 'Google Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'] },
  { id: 'anthropic', label: 'Anthropic Claude', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', models: ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'] },
  { id: 'custom', label: '自定义 / 中转服务', protocol: 'openai', baseUrl: '', models: [] }
];

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: DEEPSEEK_PRESET.id,
  protocol: DEEPSEEK_PRESET.protocol,
  baseUrl: DEEPSEEK_PRESET.baseUrl,
  model: DEEPSEEK_PRESET.defaultModel ?? '',
  apiKey: ''
};

export interface AiStep {
  title: string;
  detail: string;
  latex?: string;
}

export interface AiSolution {
  title?: string;
  approach: string;
  steps: AiStep[];
  answer: string;
  answerLatex?: string;
  caveats: string[];
}

export interface AiInput {
  text?: string;
  imageDataUrl?: string;
}

export interface AiResult {
  raw: string;
  solution: AiSolution | null;
}

export function aiProviderLabel(settings: AiSettings): string {
  const preset = AI_PROVIDER_PRESETS.find(item => item.id === settings.provider);
  return preset ? preset.label : '自定义 / 中转服务';
}

export function aiIsConfigured(settings: AiSettings): boolean {
  return !!settings.baseUrl.trim() && !!settings.model.trim() && !!settings.apiKey.trim();
}

export interface AiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface AiStreamOptions extends AiRequestOptions {
  onDelta?: (delta: string) => void;
}

const SYSTEM_PROMPT = [
  '你是一位严谨的数学老师，请用简体中文讲解数学题。',
  '先梳理思路，再给出规范、符合阅卷习惯的作答。',
  '只返回一个 JSON 对象，不要使用 Markdown 代码块，不要输出 JSON 以外的任何文字。',
  'JSON 字段：{"title":"题型","approach":"一两句话的整体思路","steps":[{"title":"步骤名","detail":"解释文字","latex":"可选 LaTeX"}],"answer":"最终答案的文字说明","answerLatex":"最终答案的纯 LaTeX（可选）","caveats":["可选注意事项"]}。',
  'JSON 字符串里的 LaTeX 反斜杠要按 JSON 规则转义；如果模型不支持某个字段，可省略该字段。',
  '如果图片不是数学题，或题目信息不足，请在 approach 里说明，steps 返回空数组，answer 写明需要补充的条件，不要编造条件。'
].join('\n');

function userPrompt(input: AiInput): string {
  const parts = ['请解答下面的数学题，并按要求只返回 JSON。'];
  if (input.text && input.text.trim()) parts.push('题目文字或补充说明：\n' + input.text.trim());
  if (input.imageDataUrl) parts.push('题目图片见附件。');
  return parts.join('\n\n');
}

function splitImage(imageDataUrl?: string): { mimeType: string; data: string } | null {
  if (!imageDataUrl) return null;
  const match = /^data:([^;,]+);base64,(.+)$/.exec(imageDataUrl);
  if (!match) throw new Error('题目图片数据格式不正确，请重新选择图片。');
  return { mimeType: match[1], data: match[2] };
}

function cleanBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function openAiUrl(settings: AiSettings): string {
  const base = cleanBaseUrl(settings.baseUrl);
  return /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';
}

function anthropicUrl(settings: AiSettings): string {
  const base = cleanBaseUrl(settings.baseUrl);
  return /\/messages$/.test(base) ? base : base + '/messages';
}

function geminiUrl(settings: AiSettings): string {
  let base = cleanBaseUrl(settings.baseUrl);
  if (!base.includes(':generateContent')) {
    const model = settings.model.trim().replace(/^models\//, '');
    base += '/models/' + encodeURIComponent(model) + ':generateContent';
  }
  return base + (base.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(settings.apiKey.trim());
}

interface ProviderRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function buildRequest(settings: AiSettings, input: AiInput): ProviderRequest {
  const image = splitImage(input.imageDataUrl);
  const prompt = userPrompt(input);
  if (settings.protocol === 'anthropic') {
    const content: Array<Record<string, unknown>> = [];
    if (image) content.push({ type: 'image', source: { type: 'base64', media_type: image.mimeType, data: image.data } });
    content.push({ type: 'text', text: prompt });
    return {
      url: anthropicUrl(settings),
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: {
        model: settings.model.trim(),
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content }]
      }
    };
  }
  if (settings.protocol === 'gemini') {
    const parts: Array<Record<string, unknown>> = [{ text: SYSTEM_PROMPT + '\n\n' + prompt }];
    if (image) parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
    return {
      url: geminiUrl(settings),
      headers: { 'Content-Type': 'application/json' },
      body: { contents: [{ role: 'user', parts }] }
    };
  }
  const content: unknown = image
    ? [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: input.imageDataUrl } }]
    : prompt;
  return {
    url: openAiUrl(settings),
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + settings.apiKey.trim()
    },
    body: {
      model: settings.model.trim(),
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content }
      ]
    }
  };
}

function extractOpenAi(data: any): string {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part: any) => {
      if (typeof part === 'string') return part;
      return typeof part?.text === 'string' ? part.text : '';
    }).join('');
  }
  return '';
}

function extractAnthropic(data: any): string {
  if (!Array.isArray(data?.content)) return '';
  return data.content.map((part: any) => part?.type === 'text' && typeof part.text === 'string' ? part.text : '').join('');
}

function extractGemini(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((part: any) => typeof part?.text === 'string' ? part.text : '').join('');
}

function apiErrorMessage(data: any, fallback: string): string {
  const err = data?.error;
  if (typeof err === 'string') return err;
  if (err && typeof err.message === 'string') return err.message;
  if (typeof data?.message === 'string') return data.message;
  return fallback;
}

function stripMathDelimiters(value: string): string {
  let text = value.trim();
  if (text.startsWith('$$') && text.endsWith('$$') && text.length >= 4) text = text.slice(2, -2).trim();
  else if (text.startsWith('$') && text.endsWith('$') && text.length >= 2) text = text.slice(1, -1).trim();
  else if (text.startsWith('\\(') && text.endsWith('\\)')) text = text.slice(2, -2).trim();
  else if (text.startsWith('\\[') && text.endsWith('\\]')) text = text.slice(2, -2).trim();
  return text;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const LATEX_REPAIR_RE = /(?<!\\)\\(frac|dfrac|tfrac|sqrt|pi|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|ln|log|exp|int|iint|iiint|sum|prod|lim|to|infty|alpha|beta|gamma|delta|theta|lambda|mu|sigma|phi|omega|pm|mp|cdot|times|div|le|ge|leq|geq|ne|neq|approx|left|right|begin|end|text|mathrm|mathbf|operatorname|quad|qquad|overline|vec|hat|partial|nabla|Delta|Omega)(?![A-Za-z])/g;

/** Models often emit single-backslash LaTeX inside JSON strings; repair it before parsing. */
function repairLatexInJson(raw: string): string {
  return raw.replace(LATEX_REPAIR_RE, '\\\\$1');
}

function extractJsonCandidate(raw: string): string {
  let text = raw.trim();
  const fence = String.fromCharCode(96, 96, 96);
  const opening = text.indexOf(fence);
  if (opening >= 0) {
    const afterOpening = opening + 3;
    const closing = text.indexOf(fence, afterOpening);
    if (closing > afterOpening) {
      let inner = text.slice(afterOpening, closing).trim();
      if (inner.toLowerCase().startsWith('json')) inner = inner.slice(4).trim();
      text = inner;
    }
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

/** Parse the structured reply. Returns null when the model did not follow the JSON format. */
export function parseAiSolution(raw: string): AiSolution | null {
  if (!raw.trim()) return null;
  const candidate = extractJsonCandidate(raw);
  let parsed: any;
  try {
    parsed = JSON.parse(repairLatexInJson(candidate));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];
  const steps: AiStep[] = rawSteps.map((step: any, index: number) => {
    if (typeof step === 'string') return { title: '步骤 ' + (index + 1), detail: step.trim() };
    const title = stringValue(step?.title) || '步骤 ' + (index + 1);
    const detail = stringValue(step?.detail ?? step?.explanation ?? step?.content);
    const latex = stringValue(step?.latex);
    const cleanStep: AiStep = { title, detail };
    if (latex) cleanStep.latex = stripMathDelimiters(latex);
    return cleanStep;
  }).filter((step: AiStep) => !!step.detail || !!step.latex);
  const caveats = Array.isArray(parsed.caveats)
    ? parsed.caveats.map((item: unknown) => stringValue(item)).filter(Boolean)
    : [];
  const answerLatex = stringValue(parsed.answerLatex ?? parsed.latex);
  const solution: AiSolution = {
    title: stringValue(parsed.title ?? parsed.type) || undefined,
    approach: stringValue(parsed.approach ?? parsed.overview ?? parsed.thinking),
    steps,
    answer: stringValue(parsed.answer ?? parsed.conclusion),
    answerLatex: answerLatex ? stripMathDelimiters(answerLatex) : undefined,
    caveats
  };
  if (!solution.approach && !solution.steps.length && !solution.answer && !solution.answerLatex) return null;
  return solution;
}

function networkErrorMessage(): string {
  return '无法连接 AI 服务。请检查网络和接口地址；如果网络正常仍失败，可能是服务商不允许浏览器直连（CORS），请改用支持浏览器访问的兼容中转地址。';
}

function timeoutMessage(timeoutMs: number): string {
  return 'AI 服务超过 ' + Math.round(timeoutMs / 1000) + ' 秒没有响应，请稍后重试或换用更快的模型。';
}

function httpErrorMessage(status: number, detail: string): string {
  const clean = detail ? String(detail).slice(0, 300) : '';
  const tail = clean ? ' 详情：' + clean : '';
  if (status === 401) return '认证失败（401）：API Key 无效或已过期。' + tail;
  if (status === 402) return '额度不足（402）：请检查服务商余额或套餐。' + tail;
  if (status === 403) return '无权限（403）：当前 Key 或模型无权访问，或所在地区受限。' + tail;
  if (status === 404) return '接口或模型不存在（404）：请检查接口地址和模型 ID。' + tail;
  if (status === 429) return '请求过于频繁或额度用尽（429）：请稍后再试。' + tail;
  if (status >= 500) return 'AI 服务暂时不可用（' + status + '）：请稍后重试。' + tail;
  return 'AI 服务返回错误（' + status + '）：' + (clean || '请求失败');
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

function buildTestRequest(settings: AiSettings): ProviderRequest {
  const base = buildRequest(settings, { text: '只回复 OK' });
  const text = '请只回复 OK';
  if (settings.protocol === 'anthropic') {
    return {
      ...base,
      body: {
        ...base.body,
        max_tokens: 16,
        system: '这是一次连接测试。',
        messages: [{ role: 'user', content: [{ type: 'text', text }] }]
      }
    };
  }
  if (settings.protocol === 'gemini') {
    return {
      ...base,
      body: {
        contents: [{ role: 'user', parts: [{ text }] }],
        generationConfig: { maxOutputTokens: 16, temperature: 0 }
      }
    };
  }
  return {
    ...base,
    body: {
      model: settings.model.trim(),
      temperature: 0,
      messages: [{ role: 'user', content: text }]
    }
  };
}

function buildStreamRequest(settings: AiSettings, input: AiInput): ProviderRequest {
  const request = buildRequest(settings, input);
  if (settings.protocol === 'gemini') {
    let url = geminiUrl(settings).replace(':generateContent', ':streamGenerateContent');
    url += (url.includes('?') ? '&' : '?') + 'alt=sse';
    return { ...request, url };
  }
  return { ...request, body: { ...request.body, stream: true } };
}

function sseDelta(protocol: AiProtocol, data: any): string {
  if (data?.error) throw new Error(apiErrorMessage(data, 'AI 服务返回错误'));
  if (protocol === 'anthropic') {
    if (data?.type === 'error') throw new Error(apiErrorMessage(data, 'AI 服务返回错误'));
    if (data?.type === 'content_block_delta' && data?.delta?.type === 'text') {
      return typeof data.delta.text === 'string' ? data.delta.text : '';
    }
    return '';
  }
  if (protocol === 'gemini') {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return '';
    return parts.map((part: any) => typeof part?.text === 'string' ? part.text : '').join('');
  }
  const delta = data?.choices?.[0]?.delta;
  if (typeof delta?.content === 'string') return delta.content;
  if (Array.isArray(delta?.content)) {
    return delta.content.map((part: any) => typeof part === 'string' ? part : (typeof part?.text === 'string' ? part.text : '')).join('');
  }
  if (typeof data?.choices?.[0]?.text === 'string') return data.choices[0].text;
  return '';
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
