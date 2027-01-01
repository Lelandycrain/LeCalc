import type { AiProviderPreset, AiSettings } from './types';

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

const AI_IMAGE_GUIDANCE: Record<string, string> = {
  deepseek: '当前预设用于文字题；图片题请改用支持视觉的模型或兼容服务。',
  openai: '图片题请选择支持视觉的模型（如 gpt-4o、gpt-4.1 系列）。',
  qwen: '图片题请选择带 vl 的模型（如 qwen-vl-max）。',
  kimi: '图片题请选择带 vision 的模型。',
  zhipu: '图片题请选择带 4v 的模型。',
  gemini: '所选 Gemini 模型通常支持图片，仍以服务商文档为准。',
  anthropic: '所选 Claude 模型通常支持图片，仍以服务商文档为准。',
  custom: '图片与 CORS 支持取决于兼容服务或中转，请以服务端为准。'
};

export function aiProviderImageGuidance(settings: AiSettings): string {
  return AI_IMAGE_GUIDANCE[settings.provider] ?? AI_IMAGE_GUIDANCE.custom;
}

export function aiModelImageSupport(settings: AiSettings): 'likely' | 'unclear' | 'unlikely' {
  const model = settings.model.toLowerCase();
  if (/(vision|vl|-4o\b|-4\.1\b|4v|omni)/.test(model)) return 'likely';
  if (settings.provider === 'gemini' || settings.provider === 'anthropic') return 'likely';
  if (/(deepseek-chat|deepseek-reasoner|deepseek-flash|qwen-max|qwen-plus|glm-4-plus|glm-4-flash|moonshot-v1-8k\b|moonshot-v1-32k\b)/.test(model)) return 'unlikely';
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
