import { useSyncExternalStore, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { applyPwaUpdate, getPwaUpdateReady, subscribePwaUpdate } from '../app/pwaUpdate';

/** A small non-blocking notice shown when a new service worker is waiting. */
export function PwaUpdateBanner() {
  const ready = useSyncExternalStore(subscribePwaUpdate, getPwaUpdateReady, () => false);
  const [dismissed, setDismissed] = useState(false);
  if (!ready || dismissed) return null;
  return (
    <div className="update-banner" role="status" aria-live="polite">
      <RefreshCw size={16} />
      <span className="update-banner__text"><strong>LeCalc 有新版本可用</strong><small>更新会刷新页面，本机保存的公式、笔记和函数不会丢失。</small></span>
      <button type="button" className="tool-button tool-button--primary" onClick={applyPwaUpdate}>立即更新</button>
      <button type="button" className="tool-button" onClick={() => setDismissed(true)}>稍后</button>
    </div>
  );
}
