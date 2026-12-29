import { Check, Cloud, Info, LockKeyhole, Palette, SlidersHorizontal, WifiOff } from 'lucide-react';
import { Modal } from './Modal';
import { ModelPacksSection } from './ModelPacksSection';
import { AiSettingsSection } from './AiSettingsSection';
import { useAppStore, type CopyFormat, type ThemeSetting } from '../store/appStore';
import type { AngleMode } from '../math/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const THEMES: Array<{ id: ThemeSetting; label: string }> = [
  { id: 'system', label: '跟随系统' },
  { id: 'light', label: '日光纸感' },
  { id: 'dark', label: '午夜墨蓝' }
];

const COPY_FORMATS: Array<{ id: CopyFormat; label: string }> = [
  { id: 'markdown-block', label: 'Markdown 公式块' },
  { id: 'markdown-inline', label: 'Markdown 行内' },
  { id: 'latex', label: 'LaTeX 源码' },
  { id: 'plain', label: '纯文本' }
];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={'switch ' + (checked ? 'switch--on' : '')} onClick={() => onChange(!checked)}>
      <span className="switch__thumb" />
    </button>
  );
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const settings = useAppStore(state => state.settings);
  const updateSettings = useAppStore(state => state.updateSettings);
  const setSolveComplex = useAppStore(state => state.setSolveComplex);

  return (
    <Modal open={open} onClose={onClose} title="设置" size="md" footer={<button type="button" className="button button--primary" onClick={onClose}>完成</button>}>
      <section className="settings-section">
        <h3><Palette size={17} /> 外观</h3>
        <div className="segmented segmented--full" role="group" aria-label="主题">
          {THEMES.map(theme => (
            <button key={theme.id} type="button" className={'segmented__item ' + (settings.theme === theme.id ? 'is-active' : '')} aria-pressed={settings.theme === theme.id} onClick={() => updateSettings({ theme: theme.id })}>
              {settings.theme === theme.id && <Check size={14} />} {theme.label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h3><SlidersHorizontal size={17} /> 计算</h3>
        <div className="setting-row">
          <div><label>三角单位</label><p>同时作用于数值计算与符号三角。</p></div>
          <div className="segmented" role="group" aria-label="三角单位">
            {(['DEG', 'RAD'] as AngleMode[]).map(mode => (
              <button key={mode} type="button" className={'segmented__item ' + (settings.angleMode === mode ? 'is-active' : '')} aria-pressed={settings.angleMode === mode} onClick={() => updateSettings({ angleMode: mode })}>{mode}</button>
            ))}
          </div>
        </div>
        <div className="setting-row">
          <div><label htmlFor="digit-select">结果显示有效数字</label><p>内部按 32 位精度计算，屏幕按此位数舍入。</p></div>
          <select id="digit-select" className="select" value={settings.digits} onChange={event => updateSettings({ digits: Number(event.target.value) })}>
            <option value={10}>10 位</option>
            <option value={12}>12 位</option>
            <option value={14}>14 位</option>
          </select>
        </div>
        <div className="setting-row">
          <div><label>求解时默认包含复数解</label><p>也可以在求解页单独切换；实数解和复数解会标注。</p></div>
          <Toggle checked={settings.solverComplex} onChange={value => setSolveComplex(value)} label="默认复数解" />
        </div>
      </section>

      <section className="settings-section">
        <h3><SlidersHorizontal size={17} /> 复制与导出</h3>
        <div className="setting-row">
          <div><label htmlFor="copy-format-select">默认复制格式</label><p>复制菜单中排在第一位的格式。</p></div>
          <select id="copy-format-select" className="select" value={settings.defaultCopyFormat} onChange={event => updateSettings({ defaultCopyFormat: event.target.value as CopyFormat })}>
            {COPY_FORMATS.map(format => <option key={format.id} value={format.id}>{format.label}</option>)}
          </select>
        </div>
        <div className="setting-row">
          <div><label>Markdown 公式分隔符</label><p>选择适合你的笔记或 Markdown 渲染器的写法。</p></div>
          <div className="segmented" role="group" aria-label="Markdown 公式分隔符">
            <button type="button" className={'segmented__item ' + (settings.markdownDelimiter === 'dollar' ? 'is-active' : '')} aria-pressed={settings.markdownDelimiter === 'dollar'} onClick={() => updateSettings({ markdownDelimiter: 'dollar' })}>$ / $$</button>
            <button type="button" className={'segmented__item ' + (settings.markdownDelimiter === 'paren' ? 'is-active' : '')} aria-pressed={settings.markdownDelimiter === 'paren'} onClick={() => updateSettings({ markdownDelimiter: 'paren' })}>\( \) / \[ \]</button>
          </div>
        </div>
        <div className="setting-row">
          <div><label>按键触觉反馈</label><p>安卓设备上提供轻触反馈，可随时关闭。</p></div>
          <Toggle checked={settings.haptics} onChange={value => updateSettings({ haptics: value })} label="触觉反馈" />
        </div>
      </section>

      <section className="settings-section">
        <h3><Cloud size={17} /> AI 解题（使用自己的 API Key）</h3>
        <AiSettingsSection />
      </section>

      <ModelPacksSection />

      <section className="settings-section settings-section--info">
        <h3><WifiOff size={17} /> 离线与隐私</h3>
        <div className="info-tile">
          <LockKeyhole size={18} />
          <div>
            <strong>本机计算，本机保存</strong>
            <p>表达式、历史、笔记、图形、图片、手写笔画和语音都不离开设备。Web 版预缓存应用壳与数学引擎；Android 版的语音和扫描模型也不随 APK 内置，可在上一节按需下载并离线使用（手写模型已内置）。</p>
          </div>
        </div>
        <div className="info-tile">
          <Info size={18} />
          <div>
            <strong>关于 LeCal</strong>
            <p>LeCal v1.1 · 自然书写、符号求解、绘图、数学笔记与多格式分享。数值与解析由 Compute Engine、Nerdamer 驱动，输入由 MathLive 承载；语音、印刷公式和手写识别在本机 ONNX 模型上运行。</p>
          </div>
        </div>
      </section>
    </Modal>
  );
}
