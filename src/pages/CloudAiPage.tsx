import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Camera, ClipboardPaste, Cloud, ImagePlus, LoaderCircle, MonitorUp, Send, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { MathFormula } from '../components/MathFormula';
import { Modal } from '../components/Modal';
import { SolutionThinking } from '../components/SolutionThinking';
import { AiSettingsSection } from '../components/AiSettingsSection';
import { askAiStream, aiIsConfigured, aiProviderLabel, type AiResult, type AiSolution } from '../lib/aiSolver';
import { prepareAiImage, type PreparedAiImage } from '../lib/aiImage';
import { canCaptureScreen, canReadClipboardImage, captureScreenImage, readClipboardImage } from '../lib/screenCapture';
import type { SolutionGuide } from '../core/math/solutionGuide';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';
import { getLanguage } from '../i18n/language';

function guideFromSolution(solution: AiSolution): SolutionGuide | null {
  if (!solution.approach && solution.steps.length === 0) return null;
  return {
    kind: 'equation',
    label: solution.title || 'AI 解析',
    approach: solution.approach || '以下为 AI 给出的解题步骤，请结合题目核对。',
    steps: solution.steps,
    caveats: solution.caveats
  };
}

export function CloudAiPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const ai = useAppStore(state => state.ai);
  const addHistory = useAppStore(state => state.addHistory);
  const angleMode = useAppStore(state => state.settings.angleMode);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [image, setImage] = useState<PreparedAiImage | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiResult | null>(null);
  const [resultSource, setResultSource] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [streamText, setStreamText] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const configured = aiIsConfigured(ai);
  const captureSupported = canCaptureScreen();
  const clipboardImageSupported = canReadClipboardImage();
  const showToast = useToastStore(state => state.showToast);
  const needsOnlyKey = !configured && !!ai.baseUrl.trim() && !!ai.model.trim();
  const solution = result?.solution ?? null;
  const guide = solution ? guideFromSolution(solution) : null;
  const hasInput = !!text.trim() || !!image;

  useEffect(() => {
    const recall = (location.state as { aiRecall?: { question: string; image: boolean } } | null)?.aiRecall;
    if (!recall) return;
    setText(recall.question || '');
    setResult(null);
    setStreamText('');
    setError(recall.image && !recall.question ? '历史记录只保存题目文字，不保存图片；请重新上传题目图片后再发送。' : null);
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const chooseImage = async (file: File | undefined) => {
    if (!file) return;
    setImageBusy(true);
    setError(null);
    setResult(null);
    try {
      setImage(await prepareAiImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败，请换一张图片。');
    } finally {
      setImageBusy(false);
    }
  };

  const pickImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void chooseImage(file);
  };

  const captureImage = async () => {
    if (imageBusy || busy || !captureSupported) return;
    setError(null);
    try {
      const file = await captureScreenImage();
      if (file) await chooseImage(file);
    } catch {
      setError('屏幕截图没有成功，请确认浏览器允许捕获，或直接按 Ctrl+V 粘贴截图。');
    }
  };

  const pasteClipboardImage = async () => {
    if (imageBusy || busy) return;
    setError(null);
    if (!clipboardImageSupported) {
      showToast('当前浏览器不能直接读取剪贴板图片，请直接按 Ctrl+V 粘贴。');
      return;
    }
    try {
      const file = await readClipboardImage();
      if (file) await chooseImage(file);
      else showToast('剪贴板里没有图片；请先截图，或按 Ctrl+V 粘贴。');
    } catch {
      showToast('无法读取剪贴板图片，请直接按 Ctrl+V 粘贴。');
    }
  };

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (busy || imageBusy || confirmOpen) return;
      const files = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith('image/'));
      if (files.length === 0) return;
      event.preventDefault();
      void chooseImage(files[0]);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [busy, imageBusy, confirmOpen]);

  const requestConfirmation = () => {
    setError(null);
    if (!configured) {
      setError('请先在右侧填写服务商、接口地址、模型 ID 和 API Key。');
      return;
    }
    if (!hasInput) {
      setError('请先上传题目图片，或输入题目文字。');
      return;
    }
    setConfirmOpen(true);
  };

  const send = async () => {
    setConfirmOpen(false);
    setBusy(true);
    setError(null);
    setResult(null);
    setStreamText('');
    setResultSource(aiProviderLabel(ai) + ' · ' + ai.model);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await askAiStream(ai, { text, imageDataUrl: image?.dataUrl }, {
        signal: controller.signal,
        onDelta: delta => setStreamText(current => (current + delta).slice(-12000))
      });
      setResult(response);
      const answerText = response.solution?.answer || response.raw.slice(0, 300);
      addHistory({
        workspace: 'ai',
        inputLatex: text.trim() || '题目图片',
        inputPlain: text.trim() || '题目图片',
        label: '=',
        exactLatex: response.solution?.answerLatex ?? '',
        exactPlain: answerText,
        angleMode,
        kind: 'expression',
        ai: {
          provider: aiProviderLabel(ai),
          model: ai.model,
          question: text.trim(),
          image: !!image,
          title: response.solution?.title,
          approach: response.solution?.approach,
          answer: answerText,
          answerLatex: response.solution?.answerLatex
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 请求没有完成。');
    } finally {
      setBusy(false);
      abortRef.current = null;
      setStreamText('');
    }
  };

  const stop = () => abortRef.current?.abort();

  let targetHost = ai.baseUrl;
  try { targetHost = new URL(ai.baseUrl).host; } catch { /* keep the entered value */ }
  const contentSummary = [image ? '题目图片（已压缩）' : '', text.trim() ? '题目文字（约 ' + text.trim().length + ' 字）' : ''].filter(Boolean).join('、');
  const textCount = getLanguage() === 'en' ? text.length + ' characters' : text.length + ' 字';

  return (
    <div className="page page--cloud-ai">
      <header className="page-header">
        <div>
          <p className="eyebrow">CLOUD AI · 使用你的 API Key</p>
          <h1>云端 AI 讲题</h1>
          <p className="page-subtitle">输入或粘贴题干，也可以拍照、从相册选择、截屏或粘贴图片，由你选择的 AI 模型先讲思路、再作答。每次发送前都会单独确认。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> {configured ? aiProviderLabel(ai) + ' · ' + ai.model : '尚未配置 AI'}</span>
        </div>
      </header>

      <div className="solver-layout">
        <section className="solver-main card cloud-ai-main" aria-label="云端 AI 题目">
          <div className="ai-consent-note">
            <ShieldCheck size={18} />
            <div>
              <strong>默认不上传</strong>
              <p>题目只在点击“让 AI 讲这道题”并在确认框中同意后发送到你在右侧配置的第三方服务。API Key 只保存在本机；图片中含有的姓名、学校等隐私信息请先裁剪或避免上传。</p>
            </div>
          </div>

          <div className="ai-field ai-text-field">
            <label>
              <span>题目文字（可直接粘贴大段题干）</span>
              <textarea className="panel-textarea ai-question-textarea" aria-label="题目文字" value={text} placeholder="把题目粘贴到这里；大段中文题干、条件或补充说明都可以写在这里。也可以只发送图片。" onChange={event => { setText(event.target.value); setResult(null); }} disabled={busy} />
            </label>
            <div className="ai-text-meta">
              <span>支持大段中文题干与多行输入</span>
              <span>{textCount}</span>
            </div>
          </div>

          <div className="ai-image-block">
            <div className="ai-image-heading">
              <span>题目图片</span>
              <small>可选</small>
            </div>
            <div className="ai-image-sources" role="group" aria-label="题目图片">
              <button type="button" className="ai-upload-button" onClick={() => galleryRef.current?.click()} disabled={imageBusy || busy}>
                {imageBusy ? <LoaderCircle size={19} className="is-spinning" /> : <ImagePlus size={19} />}
                <span>{imageBusy ? '正在处理图片…' : '从相册 / 文件选择'}</span>
              </button>
              <button type="button" className="button button--secondary" onClick={() => cameraRef.current?.click()} disabled={imageBusy || busy}>
                <Camera size={17} /><span>拍照</span>
              </button>
              {captureSupported && (
                <button type="button" className="button button--secondary" onClick={() => void captureImage()} disabled={imageBusy || busy}>
                  <MonitorUp size={17} /><span>截屏取题</span>
                </button>
              )}
              {clipboardImageSupported && (
                <button type="button" className="button button--secondary" onClick={() => void pasteClipboardImage()} disabled={imageBusy || busy}>
                  <ClipboardPaste size={17} /><span>粘贴图片</span>
                </button>
              )}
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickImage} />
              <input ref={galleryRef} type="file" accept="image/*" hidden onChange={pickImage} />
            </div>
            <span className="ai-upload-hint">大段中文题干建议直接粘贴文字；图片会先在本机压缩到最长边 1600 像素。是否发送由你决定。</span>
          </div>

          {image && (
            <div className="ai-image-preview">
              <img src={image.dataUrl} alt="待发送给 AI 的题目图片预览" />
              <div className="ai-image-preview__meta">
                <span>{image.width} × {image.height} · 约 {Math.max(1, Math.round(image.bytes / 1024))} KB</span>
                <button type="button" className="tool-button" onClick={() => { setImage(null); setResult(null); }} disabled={busy}><Trash2 size={14} /><span>移除图片</span></button>
              </div>
            </div>
          )}

          {!configured && (
            <div className="ai-config-warning" role="status">
              <AlertCircle size={16} />
              <span>{needsOnlyKey ? '还没有配置 AI 服务。在右侧（手机上是下方）“AI 模型配置”中填写 API Key 后即可使用。' : '还没有配置 AI 服务。在右侧（手机上是下方）“AI 模型配置”中填写服务商、模型 ID 和你的 API Key 后即可使用。'}</span>
            </div>
          )}

          <div className="ai-send-row">
            <button type="button" className="button button--primary ai-send-button" disabled={busy || !configured || !hasInput} onClick={requestConfirmation}>
              {busy ? <LoaderCircle size={17} className="is-spinning" /> : <Send size={17} />}
              {busy ? 'AI 正在输出…' : '让 AI 讲这道题'}
            </button>
            {busy && (
              <button type="button" className="button button--secondary ai-stop-button" onClick={stop}>
                <Square size={14} /> 停止生成
              </button>
            )}
            {busy && <span className="ai-send-status">{streamText ? '正在接收 ' + aiProviderLabel(ai) + ' 的流式回复…' : '正在请求 ' + aiProviderLabel(ai) + '，可能需要几十秒。'}</span>}
          </div>

          {busy && streamText && (
            <div className="ai-stream-preview" aria-live="polite">
              <div className="ai-stream-preview__head"><LoaderCircle size={14} className="is-spinning" /> AI 正在输出…完成后再整理成结构化卡片</div>
              <pre>{streamText}</pre>
            </div>
          )}

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div><strong>AI 请求没有完成</strong><small>{error}</small></div>
            </div>
          )}

          {result && (
            <div className="ai-result" aria-live="polite">
              <div className="ai-result__source">来源：{resultSource} · AI 生成内容，请自行核对</div>
              {solution ? (
                <>
                  {guide && <SolutionThinking guide={guide} eyebrow="AI SOLUTION" badge="云端 AI · 请核对" />}
                  {(solution.answer || solution.answerLatex) && (
                    <section className="smart-answer ai-answer" aria-label="AI 作答">
                      <header className="smart-answer__head">
                        <div>
                          <p className="eyebrow">AI ANSWER</p>
                          <h2>作答</h2>
                        </div>
                        <span className="local-badge"><span className="status-pill__dot" /> AI 生成</span>
                      </header>
                      <div className="ai-answer-card">
                        {solution.answerLatex && <MathFormula latex={solution.answerLatex} block ariaLabel="AI 给出的最终答案" />}
                        {solution.answer && <p className="ai-answer-text">{solution.answer}</p>}
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <div className="ai-raw-card">
                  <strong>AI 没有按结构化格式返回，以下是原文：</strong>
                  <pre>{result.raw}</pre>
                </div>
              )}
              <p className="ai-disclaimer">AI 可能会算错或误解题意。需要精确计算时，可回到“求解”工作区，用本机求解器验证。</p>
            </div>
          )}
        </section>

        <aside className="solver-side">
          <section className="card ai-config-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">BRING YOUR OWN KEY</p>
                <h2>AI 模型配置</h2>
              </div>
              <Cloud size={18} />
            </div>
            <AiSettingsSection compact />
          </section>
          <section className="card solver-notes">
            <h3>使用约定</h3>
            <ul>
              <li>选择支持图片输入的模型，才能直接理解题目照片；纯文本模型也可以处理你输入的题干。</li>
              <li>支持 OpenAI 兼容接口、Anthropic Messages 与 Google Gemini 接口；可填写自定义或兼容中转地址。</li>
              <li>接口由你自己的账号和 Key 提供，调用费用、额度与隐私规则由所选服务商决定。</li>
              <li>浏览器或 WebView 可能受 CORS 限制；若服务商不允许直连，请使用其支持浏览器访问的兼容中转服务。</li>
              <li>“求解”工作区的本地分步求解不会上传题目；本页只在明确确认后发送。</li>
            </ul>
          </section>
        </aside>
      </div>
      <p className="calc-footnote">云端 AI 结果仅供参考 · 默认不发送题目 · API Key 仅保存在本机</p>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="发送到第三方 AI？"
        size="sm"
        footer={(
          <>
            <button type="button" className="button button--secondary" onClick={() => setConfirmOpen(false)}>取消</button>
            <button type="button" className="button button--primary" onClick={() => void send()}><Send size={16} /> 确认发送</button>
          </>
        )}
      >
        <div className="ai-confirm">
          <p>以下内容将发送到你配置的第三方服务：</p>
          <ul>
            <li><strong>服务：</strong>{aiProviderLabel(ai)}（{ai.protocol} 协议）</li>
            <li><strong>模型：</strong>{ai.model}</li>
            <li><strong>地址：</strong>{targetHost}</li>
            <li><strong>题目：</strong>{contentSummary}</li>
          </ul>
          <p>确认后会使用你的 API Key 发起请求并可能产生费用，题目内容受该服务商的隐私政策约束。取消则什么都不发送。</p>
        </div>
      </Modal>
    </div>
  );
}
