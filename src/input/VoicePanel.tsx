import { useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Mic, Square, Sparkles, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { parseSpokenMath, SPEECH_EXAMPLES } from './speechParser';
import { blobToMono16k, transcribeLocal } from './speech';
import { assetUrl } from '../lib/platform';
import { useToastStore } from '../store/toastStore';

interface VoicePanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

type Phase = 'idle' | 'recording' | 'recognizing';

function micErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return '没有麦克风权限。请在浏览器或系统设置中允许 LeCal 使用麦克风。';
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return '没有找到可用的麦克风。';
  if (name === 'NotReadableError') return '麦克风被其他应用占用，暂时无法录音。';
  return '这段录音没有识别成功。可以重录，或直接把想说的话打进下面的转写框。';
}

export function VoicePanel({ open, onClose, onInsert }: VoicePanelProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const toast = useToastStore(state => state.showToast);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const tokenRef = useRef(0);

  const parsed = useMemo(() => parseSpokenMath(transcript), [transcript]);
  const busy = phase !== 'idle';

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    clearTimer();
  };

  useEffect(() => {
    if (open) return;
    tokenRef.current++;
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
    stopStream();
    setPhase('idle');
    setError(null);
    setTranscript('');
    setSeconds(0);
  }, [open]);

  useEffect(() => () => {
    tokenRef.current++;
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
    stopStream();
  }, []);

  const startRecording = async () => {
    if (busy) return;
    setError(null);
    setTranscript('');
    setSeconds(0);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('当前浏览器不支持录音。请改用键盘输入，或直接在下面的转写框里输入/粘贴口述内容。');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      chunksRef.current = [];
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const mimeType = preferred.find(type => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      tokenRef.current++;
      const token = tokenRef.current;
      recorder.ondataavailable = event => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        stopStream();
        void finishRecording(blob, token);
      };
      recorder.onerror = () => {
        stopStream();
        setPhase('idle');
        setError('录音过程遇到了问题，请重录一次。');
      };
      recorder.start();
      setPhase('recording');
      const started = Date.now();
      clearTimer();
      timerRef.current = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    } catch (err) {
      stopStream();
      setPhase('idle');
      setError(micErrorMessage(err));
    }
  };

  const finishRecording = async (blob: Blob, token: number) => {
    if (!blob.size) {
      setPhase('idle');
      setError('没有录到声音，请靠近麦克风再试一次。');
      return;
    }
    setPhase('recognizing');
    try {
      const audio = await blobToMono16k(blob);
      const text = await transcribeLocal(audio, assetUrl('models/'), 180000);
      if (token !== tokenRef.current) return;
      setPhase('idle');
      if (!text.trim()) {
        setError('没有听清内容。可以靠近麦克风，用更慢一点的语速再录一次。');
      } else {
        setTranscript(text.trim());
      }
    } catch (err) {
      if (token !== tokenRef.current) return;
      setPhase('idle');
      setError('本机语音识别没有完成：' + (err instanceof Error ? err.message.slice(0, 120) : '未知原因') + '。模型文件位于 models/whisper-base。也可以手动编辑转写。');
    }
  };

  const stopRecording = () => {
    if (phase !== 'recording') return;
    clearTimer();
    try { recorderRef.current?.stop(); } catch { stopStream(); setPhase('idle'); }
  };

  const insert = () => {
    if (!parsed) {
      toast('还没有可插入的公式，请先录音或补全转写');
      return;
    }
    onInsert(parsed);
    onClose();
  };

  const close = () => {
    tokenRef.current++;
    if (phase === 'recording') {
      try { recorderRef.current?.stop(); } catch { /* ignore */ }
    }
    stopStream();
    setPhase('idle');
    onClose();
  };

  const formattedSeconds = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');

  return (
    <Modal
      open={open}
      onClose={close}
      title="语音说公式"
      size="lg"
      footer={(
        <>
          <button type="button" className="button button--secondary" onClick={close}>取消</button>
          <button type="button" className="button button--primary" onClick={insert} disabled={!parsed || busy}><Wand2 size={16} /> 插入公式</button>
        </>
      )}
    >
      <div className="voice-lead">
        <p>在录音按钮按下后说出一道公式。识别与口述解析都在本机完成；结果永远先进入可编辑预览，不会自动求解。</p>
        <span className="local-badge"><span className="status-pill__dot" /> 本地 Whisper · whisper-base</span>
      </div>
      <div className="voice-recorder">
        <div className="voice-recorder__main">
          <button
            type="button"
            className={'voice-mic ' + (phase === 'recording' ? 'is-recording' : '') + (phase === 'recognizing' ? 'is-busy' : '')}
            aria-label={phase === 'recording' ? '停止录音' : '开始录音'}
            onClick={phase === 'recording' ? stopRecording : () => void startRecording()}
            disabled={phase === 'recognizing'}
          >
            {phase === 'recording' ? <Square size={24} fill="currentColor" /> : phase === 'recognizing' ? <LoaderCircle size={26} className="is-spinning" /> : <Mic size={27} />}
          </button>
          <div className="voice-recorder__copy">
            <strong>{phase === 'recording' ? '正在聆听 ' + formattedSeconds : phase === 'recognizing' ? '正在本机识别…' : transcript ? '已有一句转写，可编辑或重录' : '点击麦克风，说一句数学'}</strong>
            <small>{phase === 'recording' ? '再次点击停止并开始识别' : phase === 'recognizing' ? '首次使用需加载约 81 MB 本地语音模型，请稍候' : '说得慢一点、短一点，公式通常比长段文字更容易识别'}</small>
            <div className={'voice-bars ' + (phase === 'recording' ? 'is-active' : '')} aria-hidden="true">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => <span key={i} style={{ animationDelay: i * 70 + 'ms' }} />)}
            </div>
          </div>
        </div>
        {error && <div className="voice-error" role="alert">{error}</div>}
      </div>

      <div className="voice-transcript">
        <label htmlFor="voice-transcript-input">转写文字（可编辑）</label>
        <textarea
          id="voice-transcript-input"
          className="panel-textarea"
          value={transcript}
          onChange={event => setTranscript(event.target.value)}
          placeholder="录音后的文字会出现在这里，也可以直接输入或粘贴口述内容，比如：三加五乘以二"
          spellCheck={false}
        />
      </div>

      <div className="panel-preview voice-preview">
        <div className="panel-preview__label">公式预览</div>
        {parsed ? (
          <>
            <MathFormula latex={parsed} block ariaLabel={parsed} />
            <code className="panel-preview__code">{parsed}</code>
          </>
        ) : transcript.trim() ? (
          <p className="panel-preview__empty">这句话还没有稳定解析成公式。可以修改上面的转写，或确认括号、运算顺序和“平方/次方/从…到…”等结构。</p>
        ) : (
          <p className="panel-preview__empty">说或写下公式后，这里会出现可编辑的预览。</p>
        )}
      </div>

      <div className="voice-examples">
        <div className="voice-examples__title"><Sparkles size={14} /> 也可以直接点一句示例，看解析效果</div>
        <div className="chip-row">
          {SPEECH_EXAMPLES.map(example => (
            <button key={example} type="button" className="chip" onClick={() => { setTranscript(example); setError(null); }}>{example}</button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
