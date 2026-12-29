import { useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Mic, Square, Sparkles, Wand2 } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MathFormula } from '../components/MathFormula';
import { parseSpokenMath, SPEECH_EXAMPLES } from './speechParser';
import { blobToMono16k, terminateSpeechWorker, transcribeLocal } from './speech';
import { prepareSpeechAudio } from './speechAudio';
import { isNative, assetUrl } from '../lib/platform';
import { useToastStore } from '../store/toastStore';

interface VoicePanelProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

type Phase = 'idle' | 'recording' | 'recognizing';

/** How often a standalone audio segment is cut and sent to Whisper. */
const SEGMENT_MS = 5000;

function micErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return '没有麦克风权限。请在浏览器或系统设置中允许 LeCal 使用麦克风。';
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return '没有找到可用的麦克风。';
  if (name === 'NotReadableError') return '麦克风被其他应用占用，暂时无法录音。';
  return '这段录音没有识别成功。可以重录，或直接把想说的话打进下面的转写框。';
}

function preferredMimeType(): string | undefined {
  const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return preferred.find(type => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type));
}

export function VoicePanel({ open, onClose, onInsert }: VoicePanelProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const toast = useToastStore(state => state.showToast);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const segmentTimerRef = useRef<number | null>(null);
  const tokenRef = useRef(0);
  const recordingRef = useRef(false);
  const pendingRef = useRef(0);
  const gotTextRef = useRef(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const nativeSingleShot = isNative();

  const parsed = useMemo(() => parseSpokenMath(transcript), [transcript]);
  const busy = phase !== 'idle';

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearSegmentTimer = () => {
    if (segmentTimerRef.current !== null) {
      window.clearTimeout(segmentTimerRef.current);
      segmentTimerRef.current = null;
    }
  };

  const stopStream = () => {
    clearSegmentTimer();
    clearTimer();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    recordingRef.current = false;
  };

  useEffect(() => {
    if (open) return;
    tokenRef.current++;
    recordingRef.current = false;
    clearSegmentTimer();
    clearTimer();
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
    stopStream();
    setPhase('idle');
    setError(null);
    setTranscript('');
    setSeconds(0);
    pendingRef.current = 0;
    gotTextRef.current = false;
  }, [open]);

  useEffect(() => () => {
    tokenRef.current++;
    recordingRef.current = false;
    clearSegmentTimer();
    clearTimer();
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
    stopStream();
    terminateSpeechWorker();
  }, []);

  const maybeFinish = () => {
    if (recordingRef.current || pendingRef.current > 0) return;
    setPhase('idle');
    if (!gotTextRef.current) {
      setError(current => current ?? '没有听清内容。可以靠近麦克风，用更慢一点的语速再录一次。');
    }
  };

  const enqueueSegment = (blob: Blob, token: number) => {
    pendingRef.current++;
    const task = queueRef.current.then(async () => {
      if (token !== tokenRef.current) return;
      try {
        const audio = await blobToMono16k(blob);
        if (token !== tokenRef.current) return;
        const prepared = prepareSpeechAudio(audio);
        if (!prepared.hasSpeech) {
          throw new Error('没有检测到清晰的语音。请靠近麦克风，确认已允许使用麦克风，并稍慢、稍长地说一次。');
        }
      const text = await transcribeLocal(prepared.audio, assetUrl('models/'), 180000);
        if (token !== tokenRef.current) return;
        const piece = text.trim();
        if (piece) {
          gotTextRef.current = true;
          setTranscript(previous => {
            if (!previous) return piece;
            return previous + (/\s$/.test(previous) ? '' : ' ') + piece;
          });
        }
      } catch (err) {
        if (token === tokenRef.current) {
          const message = err instanceof Error ? err.message.slice(0, 160) : '未知原因';
          setError(message.startsWith('没有检测到清晰的语音')
            ? message
        : '本机语音识别没有完成：' + message + '。模型文件位于 models/whisper-base；Web 版未下载离线语音包时，请先到“设置 → 离线模型”下载。也可以手动编辑转写。');
        }
      } finally {
        pendingRef.current = Math.max(0, pendingRef.current - 1);
        if (token === tokenRef.current) maybeFinish();
      }
    });
    queueRef.current = task.catch(() => undefined);
  };

  const startRecorder = () => {
    const stream = streamRef.current;
    if (!stream || !recordingRef.current) return;
    const mimeType = preferredMimeType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recorderRef.current = recorder;
    const token = tokenRef.current;
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data); };
    recorder.onstop = () => {
      clearSegmentTimer();
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (token === tokenRef.current && blob.size > 64) enqueueSegment(blob, token);
      if (recordingRef.current && token === tokenRef.current) startRecorder();
      else if (token === tokenRef.current) maybeFinish();
    };
    recorder.onerror = () => {
      recordingRef.current = false;
      stopStream();
      setPhase('idle');
      setError('录音过程遇到了问题，请重录一次。');
    };
    recorder.start();
    // Repeated Whisper inference inside an older Android WebView renderer can
    // kill the sandboxed process on some devices/emulators. Keep the more
    // reliable single-shot path on native and use segmented live updates on
    // the web, where repeated inference has been verified.
    if (!nativeSingleShot) {
      clearSegmentTimer();
      segmentTimerRef.current = window.setTimeout(() => {
        if (recordingRef.current && recorderRef.current === recorder && recorder.state === 'recording') {
          try { recorder.stop(); } catch { /* ignore */ }
        }
      }, SEGMENT_MS);
    }
  };

  const startRecording = async () => {
    if (busy) return;
    setError(null);
    setTranscript('');
    setSeconds(0);
    gotTextRef.current = false;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('当前浏览器不支持录音。请改用键盘输入，或直接在下面的转写框里输入/粘贴口述内容。');
      return;
    }
    try {
      // Keep the raw voice signal for ASR: browser noise gates can swallow the
      // short, quiet syllables common in "x squared" style dictation.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      streamRef.current = stream;
      tokenRef.current++;
      recordingRef.current = true;
      setPhase('recording');
      const started = Date.now();
      clearTimer();
      timerRef.current = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
      startRecorder();
    } catch (err) {
      stopStream();
      setPhase('idle');
      setError(micErrorMessage(err));
    }
  };

  const stopRecording = () => {
    if (phase !== 'recording') return;
    recordingRef.current = false;
    clearSegmentTimer();
    clearTimer();
    setPhase('recognizing');
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch { stopStream(); setPhase('idle'); }
    } else {
      maybeFinish();
    }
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
    recordingRef.current = false;
    clearSegmentTimer();
    clearTimer();
    try { recorderRef.current?.stop(); } catch { /* ignore */ }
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
        <p>{nativeSingleShot ? '按下麦克风开始录音，再次点击停止后由本机 Whisper 一次识别并写入下方文本框。识别与口述解析都在本机完成，结果始终先进入可编辑预览。' : '按下麦克风后可以连续说话。录音会约每 ' + (SEGMENT_MS / 1000) + ' 秒切一小段，在本机转写并追加到下方文本框；再次点击麦克风停止并补完最后一段。识别与口述解析都在本机完成，结果始终先进入可编辑预览。'}</p>
        <span className="local-badge"><span className="status-pill__dot" /> {nativeSingleShot ? '本地 Whisper · 录音后识别' : '本地 Whisper · 边说边识别（分段）'}</span>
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
            <strong>{phase === 'recording' ? (nativeSingleShot ? '正在聆听 ' + formattedSeconds : '正在聆听 ' + formattedSeconds + ' · 边说边识别') : phase === 'recognizing' ? (nativeSingleShot ? '正在本机识别…' : '正在收尾本机识别…') : transcript ? '已有一句转写，可编辑或重录' : '点击麦克风，说一句数学'}</strong>
            <small>{phase === 'recording' ? (nativeSingleShot ? '再次点击停止，录音结束后在本机一次识别' : '约每 ' + (SEGMENT_MS / 1000) + ' 秒追加一段转写；再次点击停止并补完最后一段') : phase === 'recognizing' ? (nativeSingleShot ? '首次使用需加载约 81 MB 本地语音模型；Android WebView 中首次推理可能需要更久' : '正在处理最后一段录音；首次使用需加载约 81 MB 本地语音模型') : nativeSingleShot ? 'Android 端采用录音后整段识别；Web 端约每 5 秒边说边更新' : '说话慢一点、短一点；分段转写不是模型级流式，句首句尾可能需要手动校正'}</small>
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
          placeholder="边说边出现的文字会追加到这里，也可以直接输入或粘贴口述内容，比如：三加五乘以二"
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
