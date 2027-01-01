import { afterEach, describe, expect, it, vi } from 'vitest';
import { AI_PROVIDER_PRESETS, DEFAULT_AI_SETTINGS, aiModelImageSupport, askAi, askAiStream, parseAiSolution, testAiConnection, type AiSettings } from './aiSolver';
import { httpErrorMessage } from '../core/ai/protocol';

const base: AiSettings = { provider: 'custom', protocol: 'openai', baseUrl: 'https://example.test/v1', model: 'vision-model', apiKey: 'sk-test' };
const reply = { title: '一元二次方程', approach: '用求根公式。', steps: [{ title: '计算判别式', detail: '先算 Δ。' }], answer: 'x = 2 或 x = 3', answerLatex: 'x=2,\\ x=3', caveats: [] };

function mockFetch(payload: unknown) {
  const fn = vi.fn(async () => ({ ok: true, status: 200, statusText: 'OK', text: async () => JSON.stringify(payload) }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

function mockStream(chunks: string[]) {
  const encoder = new TextEncoder();
  let index = 0;
  const fn = vi.fn(async () => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: (name: string) => name.toLowerCase() === 'content-type' ? 'text/event-stream' : null },
    body: {
      getReader: () => ({
        read: async () => index < chunks.length
          ? { value: encoder.encode(chunks[index++]), done: false }
          : { value: undefined, done: true },
        releaseLock: () => {}
      })
    }
  }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('AI provider presets', () => {
  it('ships the DeepSeek fields from the setup screenshot, leaving only the key empty', () => {
    const deepseek = AI_PROVIDER_PRESETS.find(preset => preset.id === 'deepseek');
    expect(deepseek).toMatchObject({
      label: 'DeepSeek',
      protocol: 'openai',
      baseUrl: 'https://api.deepseek.com',
      defaultModel: 'deepseek-flash',
      models: ['deepseek-flash', 'deepseek-v4-pro']
    });
    expect(DEFAULT_AI_SETTINGS).toEqual({
      provider: 'deepseek',
      protocol: 'openai',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-flash',
      apiKey: ''
    });
  });

  it('suggests current model families for every provider preset', () => {
    const models = (id: string) => AI_PROVIDER_PRESETS.find(preset => preset.id === id)?.models;
    expect(models('openai')).toEqual(['gpt-6-astra', 'gpt-6.2-sol', 'gpt-6-luna']);
    expect(models('qwen')).toEqual(['qwen4-max', 'qwen3.8-max', 'qwen3.8-flash', 'qwen3.7-plus']);
    expect(models('kimi')).toEqual(['kimi-k3.1-pro', 'kimi-k3', 'kimi-k3.2-flash']);
    expect(models('zhipu')).toEqual(['glm-5.3', 'glm-5.3-flash', 'glm-5.3-flashx']);
    expect(models('gemini')).toEqual(['gemini-4-argon', 'gemini-4-neon', 'gemini-4-hydrogen']);
    expect(models('anthropic')).toEqual(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']);
  });
});

describe('cloud AI client', () => {
  it('repairs single-backslash LaTeX in JSON replies and strips math delimiters', () => {
    const bs = String.fromCharCode(92);
    const raw = '{"approach":"用公式","steps":[{"title":"求根","detail":"代入","latex":"x=' + bs + 'frac{1}{2}"}],"answer":"x=1/2","answerLatex":"$x=' + bs + 'frac{1}{2}$","caveats":[]}';
    const parsed = parseAiSolution(raw);
    expect(parsed?.steps[0].latex).toBe('x=' + bs + 'frac{1}{2}');
    expect(parsed?.answerLatex).toBe('x=' + bs + 'frac{1}{2}');
    expect(parseAiSolution('not json')).toBeNull();
  });

  it('parses fenced JSON replies from models', () => {
    const tick = String.fromCharCode(96);
    const raw = tick + tick + tick + 'json\n' + JSON.stringify(reply) + '\n' + tick + tick + tick;
    const parsed = parseAiSolution(raw);
    expect(parsed?.title).toBe('一元二次方程');
    expect(parsed?.steps).toHaveLength(1);
    expect(parsed?.answerLatex).toBe('x=2,\\ x=3');
  });

  it('sends an OpenAI-compatible request with text and an image attachment', async () => {
    const fn = mockFetch({ choices: [{ message: { content: JSON.stringify(reply) } }] });
    const result = await askAi(base, { text: '求解 x²-5x+6=0', imageDataUrl: 'data:image/jpeg;base64,AAAA' });
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://example.test/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('vision-model');
    expect(body.messages[1].content[0].text).toContain('求解 x²-5x+6=0');
    expect(body.messages[1].content[1].image_url.url).toBe('data:image/jpeg;base64,AAAA');
    expect(result.solution?.steps[0].title).toBe('计算判别式');
  });

  it('uses the Anthropic Messages protocol', async () => {
    mockFetch({ content: [{ type: 'text', text: JSON.stringify(reply) }] });
    const fn = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const result = await askAi({ ...base, provider: 'anthropic', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1' }, { text: '求解', imageDataUrl: 'data:image/png;base64,BBBB' });
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe('sk-test');
    expect((init.headers as Record<string, string>)['anthropic-dangerous-direct-browser-access']).toBe('true');
    const body = JSON.parse(String(init.body));
    expect(body.messages[0].content.some((part: any) => part.type === 'image')).toBe(true);
    expect(result.solution?.approach).toBe('用求根公式。');
  });

  it('uses the Gemini generateContent protocol with an inline image', async () => {
    mockFetch({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] });
    const fn = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    await askAi({ ...base, provider: 'gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' }, { text: '求解', imageDataUrl: 'data:image/jpeg;base64,CCCC' });
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/models/vision-model:generateContent?key=sk-test');
    const body = JSON.parse(String(init.body));
    const parts = body.contents[0].parts;
    expect(parts[0].text).toContain('求解');
    expect(parts[1].inline_data.data).toBe('CCCC');
  });

  it('refuses to send when the model or key is missing', async () => {
    const fn = mockFetch({});
    await expect(askAi({ ...base, apiKey: '' }, { text: '求解' })).rejects.toThrow('API Key');
    expect(fn).not.toHaveBeenCalled();
  });

  it('streams OpenAI-compatible SSE responses split across chunks', async () => {
    const sse = (text: string) => 'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\n\n';
    const json = JSON.stringify(reply);
    const payload = sse(json.slice(0, 12)) + sse(json.slice(12, 40)) + sse(json.slice(40)) + 'data: [DONE]\n\n';
    mockStream([payload.slice(0, 31), payload.slice(31, 97), payload.slice(97)]);
    const deltas: string[] = [];
    const result = await askAiStream(base, { text: '求解 x²-5x+6=0' }, { onDelta: delta => deltas.push(delta) });
    expect(deltas.join('')).toBe(json);
    expect(result.solution?.approach).toBe('用求根公式。');
    const fn = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body)).stream).toBe(true);
  });

  it('streams Anthropic content_block_delta events', async () => {
    const sse = (text: string) => 'event: content_block_delta\ndata: ' + JSON.stringify({ type: 'content_block_delta', delta: { type: 'text', text } }) + '\n\n';
    const payload = sse(JSON.stringify(reply)) + 'event: message_stop\ndata: {"type":"message_stop"}\n\n';
    mockStream([payload]);
    const result = await askAiStream({ ...base, provider: 'anthropic', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1' }, { text: '求解' });
    expect(result.solution?.answer).toContain('x = 2');
  });

  it('streams Gemini SSE responses from streamGenerateContent', async () => {
    const sse = (text: string) => 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) + '\n\n';
    const fn = mockStream([sse(JSON.stringify(reply))]);
    const result = await askAiStream({ ...base, provider: 'gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta' }, { text: '求解' });
    expect(result.solution?.title).toBe('一元二次方程');
    const [url] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(':streamGenerateContent');
    expect(url).toContain('alt=sse');
  });

  it('tests the connection with a tiny OK prompt and does not send the problem', async () => {
    const fn = mockFetch({ choices: [{ message: { content: 'OK' } }] });
    await expect(testAiConnection(base)).resolves.toBe('OK');
    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.messages[0].content).toContain('OK');
    expect(JSON.stringify(body)).not.toContain('求解');
  });

  it('maps 401 responses to a friendly API key message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 401, statusText: 'Unauthorized', text: async () => JSON.stringify({ error: { message: 'invalid key' } }) })));
    await expect(askAi(base, { text: '求解' })).rejects.toThrow('认证失败（401）');
  });
});

describe('AI image capability guidance', () => {
  it('classifies model image support from names and provider presets', () => {
    expect(aiModelImageSupport({ ...base, provider: 'custom', model: 'vision-model' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'deepseek', model: 'deepseek-flash' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'qwen', model: 'qwen-vl-max' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'gemini', model: 'gemini-2.5-flash' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'deepseek', model: 'deepseek-v4-pro' })).toBe('unclear');
    expect(aiModelImageSupport({ ...base, provider: 'deepseek', model: 'deepseek-chat' })).toBe('unlikely');
    expect(aiModelImageSupport({ ...base, provider: 'openai', model: 'gpt-6.2-sol' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'qwen', model: 'qwen3.8-flash' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'kimi', model: 'kimi-k3.1-pro' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'zhipu', model: 'glm-5.3-flash' })).toBe('likely');
    expect(aiModelImageSupport({ ...base, provider: 'custom', model: 'some-model' })).toBe('unclear');
    expect(httpErrorMessage(400, 'image input is not supported by this model')).toContain('可能不支持图片输入');
    expect(httpErrorMessage(401, 'invalid api key')).toContain('认证失败');
  });
});
