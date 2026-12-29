import { afterEach, describe, expect, it, vi } from 'vitest';
import { askAi, parseAiSolution, type AiSettings } from './aiSolver';

const base: AiSettings = { provider: 'custom', protocol: 'openai', baseUrl: 'https://example.test/v1', model: 'vision-model', apiKey: 'sk-test' };
const reply = { title: '一元二次方程', approach: '用求根公式。', steps: [{ title: '计算判别式', detail: '先算 Δ。' }], answer: 'x = 2 或 x = 3', answerLatex: 'x=2,\\ x=3', caveats: [] };

function mockFetch(payload: unknown) {
  const fn = vi.fn(async () => ({ ok: true, status: 200, statusText: 'OK', text: async () => JSON.stringify(payload) }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => { vi.unstubAllGlobals(); });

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
});
