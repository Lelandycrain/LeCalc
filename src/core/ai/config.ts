import type { AiProviderPreset, AiSettings } from './types';

const DEEPSEEK_PRESET: AiProviderPreset = {
  id: 'deepseek',
  label: 'DeepSeek',
  protocol: 'openai',
  baseUrl: 'https://api.deepseek.com',
  defaultModel: 'deepseek-flash',
  models: ['deepseek-flash', 'deepseek-v4-pro']
};

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  DEEPSEEK_PRESET,
  { id: 'openai', label: 'OpenAI', protocol: 'openai', baseUrl: 'https://api.openai.com/v1', models: ['gpt-6-astra', 'gpt-6.2-sol', 'gpt-6-luna'] },
  { id: 'qwen', label: '通义千问（兼容模式）', protocol: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', models: ['qwen4-max', 'qwen3.8-max', 'qwen3.8-flash', 'qwen3.7-plus'] },
  { id: 'kimi', label: 'Kimi / Moonshot', protocol: 'openai', baseUrl: 'https://api.moonshot.cn/v1', models: ['kimi-k3.1-pro', 'kimi-k3', 'kimi-k3.2-flash'] },
  { id: 'zhipu', label: '智谱 GLM', protocol: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', models: ['glm-5.3', 'glm-5.3-flash', 'glm-5.3-flashx'] },
  { id: 'gemini', label: 'Google Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', models: ['gemini-4-argon', 'gemini-4-neon', 'gemini-4-hydrogen'] },
  { id: 'anthropic', label: 'Anthropic Claude', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] },
  { id: 'custom', label: '自定义 / 中转服务', protocol: 'openai', baseUrl: '', models: [] }
];

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: DEEPSEEK_PRESET.id,
  protocol: DEEPSEEK_PRESET.protocol,
  baseUrl: DEEPSEEK_PRESET.baseUrl,
  model: DEEPSEEK_PRESET.defaultModel ?? '',
  apiKey: ''
};

const AI_IMAGE_GUIDANCE: Record<string, string> = {
  deepseek: 'deepseek-flash 支持图片输入；deepseek-v4-pro 请以服务商文档为准。',
  openai: 'GPT-6 系列通常支持图片输入，仍以服务商文档为准。',
  qwen: 'Qwen4 与 Qwen3.5 及之后的模型支持图片输入；旧版纯文本模型除外。',
  kimi: 'Kimi K2.5 及之后的模型（含 K3 系列）支持图片输入。',
  zhipu: 'GLM-5.3 系列为视觉模型，支持图片输入。',
  gemini: 'Gemini 4 系列通常支持图片输入，仍以服务商文档为准。',
  anthropic: 'Claude 5 系列通常支持图片输入，仍以服务商文档为准。',
  custom: '图片与 CORS 支持取决于兼容服务或中转，请以服务端为准。'
};

export function aiProviderImageGuidance(settings: AiSettings): string {
  return AI_IMAGE_GUIDANCE[settings.provider] ?? AI_IMAGE_GUIDANCE.custom;
}

export function aiModelImageSupport(settings: AiSettings): 'likely' | 'unclear' | 'unlikely' {
  const model = settings.model.toLowerCase();
  if (settings.provider === 'gemini' || settings.provider === 'anthropic') return 'likely';
  // Current multimodal families. Keep this list conservative: an unknown
  // model name is 'unclear' (a hint only), never a hard block.
  if (/(deepseek-flash|gpt-(?:5|6)|kimi-k(?:2\.[5-9]|[3-9])|glm-5\.3|qwen(?:3\.[5-9]|4)|vision|vl|omni|-4o\b|-4\.1\b)/.test(model)) return 'likely';
  // Legacy text-only presets that are still allowed for manual entry.
  if (/(deepseek-chat|deepseek-reasoner|qwen-max|qwen-plus|glm-4-plus|glm-4-flash|moonshot-v1-8k\b|moonshot-v1-32k\b)/.test(model)) return 'unlikely';
  return 'unclear';
}

export function aiModelImageSupportText(settings: AiSettings): string {
  const support = aiModelImageSupport(settings);
  if (support === 'likely') return '模型名看起来支持图片输入';
  if (support === 'unlikely') return '模型名看起来不支持图片输入';
  return '无法仅凭模型名确认图片支持';
}

export function aiProviderLabel(settings: AiSettings): string {
  const preset = AI_PROVIDER_PRESETS.find(item => item.id === settings.provider);
  return preset ? preset.label : '自定义 / 中转服务';
}

export function aiIsConfigured(settings: AiSettings): boolean {
  return !!settings.baseUrl.trim() && !!settings.model.trim() && !!settings.apiKey.trim();
}
