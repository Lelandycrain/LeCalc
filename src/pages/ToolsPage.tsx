import { useState } from 'react';
import { ConvertPage } from './ConvertPage';
import { ScienceToolsPage } from './ScienceToolsPage';

const TAB_STORAGE_KEY = 'lecalc-tools-tab';
type ToolsTab = 'convert' | 'science';

function readToolsTab(): ToolsTab {
  try {
    return localStorage.getItem(TAB_STORAGE_KEY) === 'science' ? 'science' : 'convert';
  } catch {
    return 'convert';
  }
}

export function ToolsPage() {
  const [tab, setTab] = useState<ToolsTab>(readToolsTab);
  const chooseTab = (next: ToolsTab) => {
    setTab(next);
    try { localStorage.setItem(TAB_STORAGE_KEY, next); } catch { /* storage unavailable */ }
  };
  return (
    <div className="page page--tools">
      <header className="page-header">
        <div>
          <p className="eyebrow">TOOLS · 换算与科学计算</p>
          <h1>工具</h1>
          <p className="page-subtitle">单位与生活换算、科学计算便利工具，都在这里。</p>
        </div>
        <div className="page-header__status">
          <span className="status-pill"><span className="status-pill__dot" /> 本机计算</span>
          <span className="status-pill">自动保存</span>
        </div>
      </header>
      <div className="segmented segmented--full tools-tabs" role="group" aria-label="工具分类">
        <button type="button" className={'segmented__item ' + (tab === 'convert' ? 'is-active' : '')} aria-pressed={tab === 'convert'} onClick={() => chooseTab('convert')}>换算</button>
        <button type="button" className={'segmented__item ' + (tab === 'science' ? 'is-active' : '')} aria-pressed={tab === 'science'} onClick={() => chooseTab('science')}>科学与数学</button>
      </div>
      <div className="tools-embed" hidden={tab !== 'convert'}><ConvertPage embedded /></div>
      <div className="tools-embed" hidden={tab !== 'science'}><ScienceToolsPage embedded /></div>
    </div>
  );
}
