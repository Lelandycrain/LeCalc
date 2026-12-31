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

export function aiProviderLabel(settings: AiSettings): string {
  const preset = AI_PROVIDER_PRESETS.find(item => item.id === settings.provider);
  return preset ? preset.label : '自定义 / 中转服务';
}

export function aiIsConfigured(settings: AiSettings): boolean {
  return !!settings.baseUrl.trim() && !!settings.model.trim() && !!settings.apiKey.trim();
}
