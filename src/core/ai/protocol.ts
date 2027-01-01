import type { AiInput, AiProtocol, AiSettings, AiSolution, AiStep } from './types';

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

export interface ProviderRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export function buildRequest(settings: AiSettings, input: AiInput): ProviderRequest {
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

export function extractOpenAi(data: any): string {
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

export function extractAnthropic(data: any): string {
  if (!Array.isArray(data?.content)) return '';
  return data.content.map((part: any) => part?.type === 'text' && typeof part.text === 'string' ? part.text : '').join('');
}

export function extractGemini(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((part: any) => typeof part?.text === 'string' ? part.text : '').join('');
}

export function apiErrorMessage(data: any, fallback: string): string {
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

export function networkErrorMessage(): string {
  return '无法连接 AI 服务。请检查网络和接口地址；如果网络正常仍失败，可能是服务商不允许浏览器直连（CORS），请改用支持浏览器访问的兼容中转地址。';
}

export function timeoutMessage(timeoutMs: number): string {
  return 'AI 服务超过 ' + Math.round(timeoutMs / 1000) + ' 秒没有响应，请稍后重试或换用更快的模型。';
}

export function httpErrorMessage(status: number, detail: string): string {
  const clean = detail ? String(detail).slice(0, 300) : '';
  const tail = clean ? ' 详情：' + clean : '';
  if (clean && /(image|vision|multimodal|图片|图像|视觉)/i.test(clean) && /(unsupported|not support|does not support|invalid|不支持|无法)/i.test(clean)) {
    return '当前服务可能不支持图片输入（' + status + '）：请更换支持视觉的模型或仅发送文字。' + tail;
  }
  if (status === 401) return '认证失败（401）：API Key 无效或已过期。' + tail;
  if (status === 402) return '额度不足（402）：请检查服务商余额或套餐。' + tail;
  if (status === 403) return '无权限（403）：当前 Key 或模型无权访问，或所在地区受限。' + tail;
  if (status === 404) return '接口或模型不存在（404）：请检查接口地址和模型 ID。' + tail;
  if (status === 429) return '请求过于频繁或额度用尽（429）：请稍后再试。' + tail;
  if (status >= 500) return 'AI 服务暂时不可用（' + status + '）：请稍后重试。' + tail;
  return 'AI 服务返回错误（' + status + '）：' + (clean || '请求失败');
}

export function buildTestRequest(settings: AiSettings): ProviderRequest {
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

export function buildStreamRequest(settings: AiSettings, input: AiInput): ProviderRequest {
  const request = buildRequest(settings, input);
  if (settings.protocol === 'gemini') {
    let url = geminiUrl(settings).replace(':generateContent', ':streamGenerateContent');
    url += (url.includes('?') ? '&' : '?') + 'alt=sse';
    return { ...request, url };
  }
  return { ...request, body: { ...request.body, stream: true } };
}

export function sseDelta(protocol: AiProtocol, data: any): string {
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
