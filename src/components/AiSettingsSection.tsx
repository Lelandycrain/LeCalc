import { Check, KeyRound, Trash2 } from 'lucide-react';
import { AI_PROVIDER_PRESETS, aiIsConfigured, aiProviderLabel, type AiProtocol } from '../lib/aiSolver';
import { useAppStore } from '../store/appStore';

interface AiSettingsSectionProps {
  compact?: boolean;
}

export function AiSettingsSection({ compact = false }: AiSettingsSectionProps) {
  const ai = useAppStore(state => state.ai);
  const updateAi = useAppStore(state => state.updateAi);
  const configured = aiIsConfigured(ai);

  const choosePreset = (id: string) => {
    const preset = AI_PROVIDER_PRESETS.find(item => item.id === id);
    if (!preset) return;
    updateAi({
      provider: preset.id,
      protocol: preset.protocol,
      baseUrl: preset.baseUrl || ai.baseUrl,
      apiKey: preset.id === ai.provider ? ai.apiKey : ''
    });
  };

  return (
    <div className={'ai-settings' + (compact ? ' ai-settings--compact' : '')}>
      <div className="ai-field">
        <label>
          <span>服务商预设</span>
          <select className="ai-input" aria-label="服务商预设" value={ai.provider} onChange={event => choosePreset(event.target.value)}>
            {AI_PROVIDER_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
          </select>
        </label>
      </div>
      <div className="ai-field">
        <label>
          <span>接口协议</span>
          <select className="ai-input" aria-label="接口协议" value={ai.protocol} onChange={event => updateAi({ protocol: event.target.value as AiProtocol })}>
            <option value="openai">OpenAI 兼容</option>
            <option value="anthropic">Anthropic Messages</option>
            <option value="gemini">Google Gemini</option>
          </select>
        </label>
      </div>
      <div className="ai-field">
        <label>
          <span>接口地址</span>
          <input className="ai-input" aria-label="接口地址" type="url" value={ai.baseUrl} placeholder="例如 https://api.deepseek.com/v1" autoComplete="off" spellCheck={false} onChange={event => updateAi({ baseUrl: event.target.value })} />
        </label>
      </div>
      <div className="ai-field">
        <label>
          <span>模型 ID</span>
          <input className="ai-input" aria-label="模型 ID" value={ai.model} placeholder="填写所选服务商控制台中的模型名称" autoComplete="off" spellCheck={false} onChange={event => updateAi({ model: event.target.value })} />
        </label>
      </div>
      <div className="ai-field">
        <label>
          <span>API Key</span>
          <input className="ai-input" aria-label="API Key" type="password" value={ai.apiKey} placeholder="只保存在本机" autoComplete="off" spellCheck={false} onChange={event => updateAi({ apiKey: event.target.value })} />
        </label>
      </div>
      <div className={'ai-ready ' + (configured ? 'is-ready' : '')} role="status">
        {configured ? <Check size={14} /> : <KeyRound size={14} />}
        <span>{configured ? '已配置：' + aiProviderLabel(ai) + ' · ' + ai.model : '尚未配置：填写接口地址、模型和 API Key 后即可使用'}</span>
      </div>
      {ai.apiKey && (
        <button type="button" className="tool-button ai-clear-key" onClick={() => updateAi({ apiKey: '' })}><Trash2 size={13} /><span>清除 API Key</span></button>
      )}
      <p className="ai-hint">API Key 仅保存在本机应用存储中；只有在你点击“发送给 AI”并在确认框同意后，题目数据才会发送到上述第三方地址。需要选择支持图片输入的模型，且部分服务因 CORS 可能要求填写兼容中转地址。</p>
    </div>
  );
}
