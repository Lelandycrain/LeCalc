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
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  { id: 'deepseek', label: 'DeepSeek', protocol: 'openai', baseUrl: 'https://api.deepseek.com/v1' },
  { id: 'openai', label: 'OpenAI', protocol: 'openai', baseUrl: 'https://api.openai.com/v1' },
  { id: 'qwen', label: '通义千问（兼容模式）', protocol: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { id: 'kimi', label: 'Kimi / Moonshot', protocol: 'openai', baseUrl: 'https://api.moonshot.cn/v1' },
  { id: 'zhipu', label: '智谱 GLM', protocol: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { id: 'gemini', label: 'Google Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
  { id: 'anthropic', label: 'Anthropic Claude', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1' },
  { id: 'custom', label: '自定义 / 中转服务', protocol: 'openai', baseUrl: '' }
];

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: 'deepseek',
  protocol: 'openai',
  baseUrl: 'https://api.deepseek.com/v1',
  model: '',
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

/** Send a confirmed cloud request using the user's own key. The key is never logged or echoed. */
export async function askAi(settings: AiSettings, input: AiInput): Promise<AiResult> {
  if (!aiIsConfigured(settings)) throw new Error('请先填写接口地址、模型 ID 和 API Key。');
  if (!input.text?.trim() && !input.imageDataUrl) throw new Error('请先上传题目图片或输入题目文字。');
  const request = buildRequest(settings, input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    let response: Response;
    try {
      response = await fetch(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(request.body),
        signal: controller.signal
      });
    } catch (error) {
      if (controller.signal.aborted) throw new Error('AI 服务响应超时，请稍后重试。');
      throw new Error('无法连接 AI 服务。请检查网络、接口地址与服务商是否允许浏览器直连（CORS）；部分服务商需要使用兼容中转地址。');
    }
    const responseText = await response.text();
    let data: any = null;
    try { data = responseText ? JSON.parse(responseText) : null; } catch { data = null; }
    if (!response.ok) {
      const detail = apiErrorMessage(data, response.statusText || '请求失败');
      throw new Error('AI 服务返回错误（' + response.status + '）：' + String(detail).slice(0, 300));
    }
    const raw = settings.protocol === 'anthropic'
      ? extractAnthropic(data)
      : settings.protocol === 'gemini' ? extractGemini(data) : extractOpenAi(data);
    if (!raw.trim()) throw new Error('AI 服务没有返回可读的文字内容。');
    return { raw, solution: parseAiSolution(raw) };
  } finally {
    clearTimeout(timer);
  }
}
