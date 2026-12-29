import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { ArrowLeftRight, Binary, BrainCircuit, Calculator, Download, History, LineChart, NotebookPen, Settings, Sigma } from 'lucide-react';
import { Brand } from '../components/Brand';
import { HistoryDrawer } from '../components/HistoryDrawer';
import { SettingsModal } from '../components/SettingsModal';
import { ShareSheet } from '../components/ShareSheet';
import { ToastHost } from '../components/ToastHost';
import { PwaUpdateBanner } from '../components/PwaUpdateBanner';
import { useResolvedTheme } from './theme';
import { waitForMathWorkerReady, warmupMathWorker } from '../math/client';
import { isNative } from '../lib/platform';
import { registerPwaServiceWorker } from './pwaUpdate';
import { ANDROID_RELEASES_URL } from '../lib/appRelease';

const NAV_ITEMS = [
  { to: '/calc', label: '计算', icon: Calculator, hint: '自然书写与科学计算' },
  { to: '/programmer', label: '程序员', icon: Binary, hint: '进制、位宽与位运算' },
  { to: '/solve', label: '求解', icon: Sigma, hint: '方程、微积分与不等式' },
  { to: '/ai', label: '智解', icon: BrainCircuit, hint: '先给思路，再作答' },
  { to: '/graph', label: '绘图', icon: LineChart, hint: '函数与隐式关系' },
  { to: '/notes', label: '笔记', icon: NotebookPen, hint: '会计算的数学笔记' },
  { to: '/convert', label: '换算', icon: ArrowLeftRight, hint: '单位与货币' }
];

function navClass({ isActive }: { isActive: boolean }) {
  return 'nav-link ' + (isActive ? 'nav-link--active' : '');
}

export function AppShell() {
  useResolvedTheme();
  useEffect(() => {
    warmupMathWorker();
    // A service worker precaches the whole shell. On the public site that
    // download competes with the initial 8 MB math worker and used to make
    // the first calculation time out. Register only after the engine is ready;
    // the worker keeps running, so the app is still available offline later.
    void waitForMathWorkerReady().then(registerPwaServiceWorker);
  }, []);
  const location = useLocation();
  const navigate = useNavigate();
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!isNative()) return;
    let remove: (() => void) | undefined;
    void CapacitorApp.addListener('backButton', () => {
      if (document.querySelector('.modal-layer')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return;
      }
      if (location.pathname !== '/calc') {
        navigate('/calc');
        return;
      }
      void CapacitorApp.exitApp();
    }).then(handle => { remove = () => { void handle.remove(); }; });
    return () => { remove?.(); };
  }, [location.pathname, navigate]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const showDownload = !isNative();

  return (
    <div className="app-frame">
      <aside className="side-rail" aria-label="主导航">
        <div className="side-rail__brand">
          <Brand />
        </div>
        <nav className="rail-nav">
          <p className="rail-label">工作区</p>
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={navClass} title={item.hint}>
                <Icon size={19} />
                <span><strong>{item.label}</strong><small>{item.hint}</small></span>
              </NavLink>
            );
          })}
        </nav>
        <div className="rail-footer">
          {showDownload && (
            <a className="rail-action" href={ANDROID_RELEASES_URL} target="_blank" rel="noreferrer" title="下载 Android 版 APK">
              <Download size={18} /><span>下载 Android 版</span>
            </a>
          )}
          <button type="button" className="rail-action" onClick={() => setHistoryOpen(true)}>
            <History size={18} /><span>历史记录</span>
          </button>
          <button type="button" className="rail-action" onClick={() => setSettingsOpen(true)}>
            <Settings size={18} /><span>设置</span>
          </button>
          <p className="rail-note">本机计算 · 自动保存<br />LeCal v1.3</p>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="topbar__brand">
            <Brand compact />
          </div>
          <nav className="topbar__nav" aria-label="工作区">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={navClass}>
                  <Icon size={17} /><span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="topbar__actions">
            {showDownload && (
              <a className="icon-button" href={ANDROID_RELEASES_URL} target="_blank" rel="noreferrer" aria-label="下载 Android 版" title="下载 Android 版 APK">
                <Download size={20} />
              </a>
            )}
            <button type="button" className="icon-button" aria-label="历史记录" title="历史记录" onClick={() => setHistoryOpen(true)}>
              <History size={20} />
            </button>
            <button type="button" className="icon-button" aria-label="设置" title="设置" onClick={() => setSettingsOpen(true)}>
              <Settings size={20} />
            </button>
          </div>
        </header>
        <main className="workspace-content" id="main">
          <Outlet />
        </main>
      </div>

      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ShareSheet />
      <ToastHost />
      <PwaUpdateBanner />
    </div>
  );
}
