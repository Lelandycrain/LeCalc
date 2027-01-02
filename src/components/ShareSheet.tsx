import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, Image as ImageIcon, Info, Share2 } from 'lucide-react';
import { Brand } from './Brand';
import { MathFormula } from './MathFormula';
import { Modal } from './Modal';
import { canShareImageFile, canShareText, copyText, isWeChatMobileBrowser, saveImageFile, shareImage, shareText } from '../lib/platform';
import { useAppStore } from '../store/appStore';
import { useToastStore } from '../store/toastStore';

type ShareFormat = 'plain' | 'markdown' | 'latex' | 'image';
type ShareNotice = { tone: 'success' | 'error'; text: string };

/** html-to-image lays the card out again with embedded fonts; wait for the
 * KaTeX faces and the next two frames so a trailing glyph cannot be measured
 * before those fonts settle (seen intermittently in the WeChat WebView). */
async function waitForShareFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  const fontWork = Promise.allSettled([
    document.fonts.load('1em KaTeX_Main', '0123456789×·=+-/'),
    document.fonts.load('1em KaTeX_Math', 'x'),
    document.fonts.load('1em KaTeX_AMS', '∈∞')
  ]).then(() => document.fonts.ready);
  await Promise.race([fontWork, new Promise<void>(resolve => window.setTimeout(resolve, 2000))]);
  await new Promise<void>(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
}

export function ShareSheet() {
  const request = useAppStore(state => state.shareRequest);
  const close = useAppStore(state => state.closeShare);
  const showToast = useToastStore(state => state.showToast);
  const [format, setFormat] = useState<ShareFormat>('plain');
  const [busy, setBusy] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<ShareNotice | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!request) return;
    setFormat('plain');
    setImageUrl(null);
    setImageError(null);
    setImageBusy(false);
    setCopied(false);
    setNotice(null);
  }, [request]);

  const text = useMemo(() => {
    if (!request) return '';
    if (format === 'plain') return request.plain;
    if (format === 'markdown') return request.markdown;
    if (format === 'latex') return request.latex || '';
    return request.plain;
  }, [format, request]);

  if (!request) return null;
  const hasCard = !!request.card;
  const canTextShare = canShareText();
  const canImageShare = canShareImageFile();
  const wechatMobile = isWeChatMobileBrowser();
  const needsShareHint = format === 'image' ? !canImageShare : !canTextShare;
  const hasImageActions = !wechatMobile || canImageShare;
  const copiedGuidance = wechatMobile
    ? '已复制。回到聊天窗口，长按输入框选择“粘贴”即可发送。'
    : '已复制。切回要发送的应用，长按输入框粘贴即可。';

  const copyCurrent = async () => {
    if (format === 'image') return;
    const ok = await copyText(text);
    setCopied(ok);
    if (ok) {
      setNotice({ tone: 'success', text: copiedGuidance });
      showToast(wechatMobile ? '已复制，回聊天粘贴发送' : '已复制分享内容');
    } else {
      setNotice({ tone: 'error', text: '复制没有成功。请长按上方内容，手动选择并复制。' });
      showToast('复制没有成功，请检查剪贴板权限');
    }
  };

  const makeImage = async (): Promise<string | null> => {
    if (!cardRef.current) return null;
    await waitForShareFonts();
    // The share card uses system UI fonts (see .share-card) so only the math
    // fonts used by KaTeX have to be embedded. This keeps exports sharp while
    // avoiding the multi-second embed of the full Noto/LXGW font families.
    const attempts = [
      { pixelRatio: 1.5, cacheBust: false, backgroundColor: '#f5f1e8' },
      { pixelRatio: 1.25, cacheBust: false, backgroundColor: '#f5f1e8' },
      { pixelRatio: 1.5, cacheBust: false, backgroundColor: '#f5f1e8', skipFonts: true }
    ];
    for (const options of attempts) {
      try {
        const url = await toPng(cardRef.current, options);
        if (url) return url;
      } catch {
        // try the next fallback
      }
    }
    return null;
  };

  const prepareImage = async (): Promise<string | null> => {
    setImageBusy(true);
    setImageError(null);
    const url = await makeImage();
    setImageBusy(false);
    if (url) setImageUrl(url);
    else setImageError('图片生成失败，可尝试换浏览器，或先复制文字分享。');
    return url;
  };

  const selectFormat = (next: ShareFormat) => {
    setFormat(next);
    setCopied(false);
    setNotice(null);
    if (next !== 'image') return;
    setImageUrl(null);
    setImageError(null);
    setImageBusy(false);
    window.setTimeout(() => { void prepareImage(); }, 80);
  };

  const shareCurrent = async () => {
    setBusy(true);
    setNotice(null);
    try {
      if (format === 'image') {
        const dataUrl = imageUrl ?? await makeImage();
        if (!dataUrl) {
          showToast('图片生成失败，请先复制文字分享');
          setNotice({ tone: 'error', text: '图片生成失败，请切回文字格式复制内容。' });
          return;
        }
        const result = await shareImage(dataUrl, 'lecalc-result.png', request.title);
        if (result === 'shared') showToast('已打开分享');
        else if (result === 'downloaded') {
          showToast('当前浏览器不能直接分享图片，已改为下载');
          setNotice({ tone: 'success', text: wechatMobile ? '图片已开始下载；也可以长按上方图片转发或保存。' : '图片已开始下载，也可以长按图片保存。' });
        } else if (result === 'cancelled') {
          showToast('已取消分享');
        } else {
          showToast('分享没有完成，可长按或右键图片保存');
          setNotice({ tone: 'error', text: '没有唤起分享。请长按上方图片保存，或切回文字格式复制内容。' });
        }
      } else {
        const result = await shareText({ title: request.title, text });
        if (result === 'copied') {
          setCopied(true);
          setNotice({ tone: 'success', text: copiedGuidance });
          showToast(wechatMobile ? '已复制，回聊天粘贴发送' : '系统分享不可用，内容已复制');
        } else if (result === 'cancelled') {
          showToast('已取消分享');
        } else if (result === 'failed') {
          setCopied(false);
          setNotice({ tone: 'error', text: '分享没有完成，复制也没有成功。请长按上方内容，手动选择并复制。' });
          showToast('分享没有完成，请手动复制');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const downloadCurrent = async () => {
    if (format !== 'image') return;
    setBusy(true);
    try {
      const dataUrl = imageUrl ?? await makeImage();
      if (!dataUrl) { showToast('图片生成失败，请先复制文字分享'); return; }
      const result = await saveImageFile(dataUrl, 'lecalc-result.png');
      if (result === 'saved') showToast('图片已保存到 Documents/lecalc-result.png');
      else if (result === 'shared') showToast('已打开系统分享，可保存到相册或文件');
      else if (result === 'downloaded') showToast('图片已保存到下载');
      else showToast('保存没有完成，可长按或右键图片保存');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={!!request} onClose={close} title="分享结果" size="md" className="share-sheet">
      {needsShareHint && (
        <div className="share-hint" role="note">
          <Info size={16} aria-hidden="true" />
          <div>
            <strong>{wechatMobile ? '微信内请这样分享' : '当前浏览器不能直接调起分享'}</strong>
            {wechatMobile ? (
              <p>{format === 'image'
                ? '长按下方图片，选择“转发给朋友”或“保存到手机”。'
                : '文字可复制后粘贴到聊天；要发图片，切到“图片卡片”后长按图片选择“转发给朋友”。'}</p>
            ) : (
              <p>{format === 'image'
                ? '可长按图片保存；如需发给好友，请复制文字后粘贴发送。'
                : '复制内容后，切回聊天窗口长按输入框粘贴发送；图片可切到“图片卡片”保存或转发。'}</p>
            )}
          </div>
        </div>
      )}
      <div className="share-options" role="tablist" aria-label="分享格式">
        {([
          ['plain', '纯文本'],
          ['markdown', 'Markdown'],
          ['latex', 'LaTeX'],
          ...(hasCard ? [['image', '图片卡片'] as [ShareFormat, string]] : [])
        ] as Array<[ShareFormat, string]>).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={format === id} className={'chip ' + (format === id ? 'chip--active' : '')} onClick={() => selectFormat(id)}>
            {id === 'image' && <ImageIcon size={14} />}
            {label}
          </button>
        ))}
      </div>
      <div className="share-preview">
        {format === 'image' && request.card ? (
          imageUrl ? (
            <img className="share-card-image" src={imageUrl} alt="LeCalc 分享图片预览" />
          ) : (
          <div className="share-card" ref={cardRef}>
            <div className="share-card__header">
              <Brand compact markOnly />
              <span>LeCalc · {request.card.source}</span>
            </div>
            <div className="share-card__body">
              {request.card.expressionLatex && (
                <div className="share-card__expression">
                  <MathFormula latex={request.card.expressionLatex} ariaLabel={request.card.expressionPlain} />
                </div>
              )}
              <div className="share-card__result">
                {request.card.expressionLatex && <span className="share-card__relation">{request.card.label}</span>}
                <MathFormula latex={request.card.resultLatex} block ariaLabel={request.card.resultPlain} />
              </div>
            </div>
            <div className="share-card__footer">
              <span>算得清楚，也记得住。</span>
              <span>{new Date().toLocaleDateString('zh-CN')}</span>
            </div>
          </div>
          )
        ) : (
          <pre className="share-preview__text" data-format={format}>{text}</pre>
        )}
      </div>
      <div className="share-note">
        {format === 'image' ? (imageError || (imageBusy ? '正在生成图片…' : wechatMobile ? '图片只包含这一条结果；长按图片可选择“转发给朋友”或“保存到手机”。' : '图片只包含这一条结果，不会带上历史里的其他内容；可长按或右键图片保存。')) : format === 'markdown' ? 'Markdown 中的公式可按设置用 $/$$ 或 \\(/\\[ 渲染。' : format === 'latex' ? '这是可粘贴到 LaTeX 编辑器或笔记软件里的源码。' : '纯文本适合发消息，公式不依赖渲染环境。'}
      </div>
      {notice && (
        <div className={'share-feedback share-feedback--' + notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'} aria-live="polite">
          {notice.text}
        </div>
      )}
      {(format !== 'image' || hasImageActions) && (
      <div className="share-actions">
        {format !== 'image' ? (
          <>
            <button type="button" className={'button ' + (canTextShare ? 'button--secondary' : 'button--primary')} onClick={copyCurrent}>
              {copied ? <Check size={16} /> : <Copy size={16} />}{copied ? '已复制' : '复制内容'}
            </button>
            {canTextShare && (
              <button type="button" className="button button--primary" onClick={shareCurrent} disabled={busy || imageBusy}>
                {busy ? <span className="spinner" aria-hidden="true" /> : <Share2 size={16} />}
                {busy ? '准备中…' : '分享'}
              </button>
            )}
          </>
        ) : (
          <>
            {!wechatMobile && <button type="button" className={'button ' + (canImageShare ? 'button--secondary' : 'button--primary')} onClick={downloadCurrent} disabled={busy || imageBusy}><Download size={16} />保存图片</button>}
            {canImageShare && (
              <button type="button" className="button button--primary" onClick={shareCurrent} disabled={busy || imageBusy}>
                {busy ? <span className="spinner" aria-hidden="true" /> : <Share2 size={16} />}
                {busy ? '准备中…' : '分享'}
              </button>
            )}
          </>
        )}
      </div>
      )}
    </Modal>
  );
}
