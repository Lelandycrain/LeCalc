import { useId, useState } from 'react';
import { AlertCircle, Check, KeyRound, LoaderCircle, Trash2 } from 'lucide-react';
import { AI_PROVIDER_PRESETS, aiIsConfigured, aiModelImageSupportText, aiProviderImageGuidance, aiProviderLabel, testAiConnection, type AiProtocol } from '../lib/aiSolver';
import { useAppStore } from '../store/appStore';

interface AiSettingsSectionProps {
  compact?: boolean;
}

export function AiSettingsSection({ compact = false }: AiSettingsSectionProps) {
  const ai = useAppStore(state => state.ai);
  const updateAi = useAppStore(state => state.updateAi);
  const configured = aiIsConfigured(ai);
  const needsOnlyKey = !configured && !!ai.baseUrl.trim() && !!ai.model.trim();
  const modelListId = useId();
  const preset = AI_PROVIDER_PRESETS.find(item => item.id === ai.provider);
  const modelSuggestions = preset?.models ?? [];
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const choosePreset = (id: string) => {
    const next = AI_PROVIDER_PRESETS.find(item => item.id === id);
    if (!next) return;
    const sameProvider = next.id === ai.provider;
    updateAi({
      provider: next.id,
      protocol: next.protocol,
      baseUrl: next.baseUrl || ai.baseUrl,
      // A provider preset should leave only the API key to fill in when we
      // know a sensible default. DeepSeek's default mirrors the mobile setup.
      model: sameProvider ? ai.model : (next.defaultModel ?? ''),
      apiKey: sameProvider ? ai.apiKey : ''
    });
    setTestStatus(null);
  };

  const runTest = async () => {
    if (!configured || testing) return;
    setTesting(true);
    setTestStatus(null);
    try {
      const reply = await testAiConnection(ai);
      setTestStatus({ ok: true, text: '连接成功' + (reply ? '：' + reply : '') });
    } catch (err) {
      setTestStatus({ ok: false, text: err instanceof Error ? err.message : '连接测试失败。' });
    } finally {
      setTesting(false);
    }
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
          <input className="ai-input" aria-label="模型 ID" list={modelListId} value={ai.model} placeholder={modelSuggestions[0] ? '例如 ' + modelSuggestions[0] : '填写所选服务商控制台中的模型名称'} autoComplete="off" spellCheck={false} onChange={event => updateAi({ model: event.target.value })} />
          <datalist id={modelListId}>
            {modelSuggestions.map(model => <option key={model} value={model} />)}
          </datalist>
        </label>
        {modelSuggestions.length > 0 && (
          <div className="ai-model-chips" aria-label="常用模型">
            <span className="ai-model-chips__label">常用模型</span>
            {modelSuggestions.map(model => (
              <button key={model} type="button" className={'chip ai-model-chip' + (ai.model === model ? ' chip--active' : '')} onClick={() => { updateAi({ model }); setTestStatus(null); }}>{model}</button>
            ))}
          </div>
        )}
      </div>
      <p className="ai-hint"><span>{aiModelImageSupportText(ai)}</span> <span>{aiProviderImageGuidance(ai)}</span></p>
      <div className="ai-field">
        <label>
          <span>API Key</span>
          <input className="ai-input" aria-label="API Key" type="password" value={ai.apiKey} placeholder="只保存在本机" autoComplete="off" spellCheck={false} onChange={event => updateAi({ apiKey: event.target.value })} />
        </label>
      </div>
      <div className={'ai-ready ' + (configured ? 'is-ready' : '')} role="status">
        {configured ? <Check size={14} /> : <KeyRound size={14} />}
        <span>{configured ? '已配置：' + aiProviderLabel(ai) + ' · ' + ai.model : needsOnlyKey ? '尚未配置：填写 API Key 后即可使用' : '尚未配置：填写接口地址、模型和 API Key 后即可使用'}</span>
      </div>
      <div className="ai-test-row">
        <button type="button" className="tool-button" onClick={() => void runTest()} disabled={!configured || testing}>
          {testing ? <LoaderCircle size={13} className="is-spinning" /> : <Check size={13} />}
          <span>{testing ? '正在测试…' : '测试连接'}</span>
        </button>
        <span className="ai-test-hint">只发送一条“请回复 OK”的测试指令，不发送题目。</span>
      </div>
      {testStatus && (
        <div className={'ai-test-result' + (testStatus.ok ? ' is-ok' : ' is-error')} role={testStatus.ok ? 'status' : 'alert'}>
          {testStatus.ok ? <Check size={14} /> : <AlertCircle size={14} />}
          <span>{testStatus.text}</span>
        </div>
      )}
      {ai.apiKey && (
        <button type="button" className="tool-button ai-clear-key" onClick={() => { updateAi({ apiKey: '' }); setTestStatus(null); }}><Trash2 size={13} /><span>清除 API Key</span></button>
      )}
      <p className="ai-hint">API Key 仅保存在本机应用存储中；只有在你点击“发送给 AI”并在确认框同意后，题目数据才会发送到上述第三方地址。需要选择支持图片输入的模型，且部分服务因 CORS 可能要求填写兼容中转地址。</p>
    </div>
  );
}
