import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { ArrowLeftRight, Binary, Calculator, ChartColumn, Cloud, Download, FlaskConical, Grid3x3, History, LineChart, Menu as MenuIcon, NotebookPen, Settings, Sheet, Sigma } from 'lucide-react';
import { Brand } from '../components/Brand';
import { HistoryDrawer } from '../components/HistoryDrawer';
import { SettingsModal } from '../components/SettingsModal';
import { Modal } from '../components/Modal';
import { ShareSheet } from '../components/ShareSheet';
import { ToastHost } from '../components/ToastHost';
import { PwaUpdateBanner } from '../components/PwaUpdateBanner';
import { useResolvedTheme } from './theme';
import { waitForMathWorkerReady, warmupMathWorker } from '../math/client';
import { isNative } from '../lib/platform';
import { registerPwaServiceWorker } from './pwaUpdate';
import { ANDROID_RELEASES_URL } from '../lib/appRelease';

const NAV_ITEMS = [
  { to: '/calc', label: '计算', icon: Calculator, hint: '自然书写与科学计算', primary: true },
  { to: '/programmer', label: '程序员', icon: Binary, hint: '进制、位宽与位运算', primary: true },
  { to: '/solve', label: '求解', icon: Sigma, hint: '方程、微积分与本地解题思路' },
  { to: '/cloud-ai', label: '云端 AI', icon: Cloud, hint: '用自己的 API Key 讲题' },
  { to: '/graph', label: '绘图', icon: LineChart, hint: '函数与隐式关系' },
  { to: '/notes', label: '笔记', icon: NotebookPen, hint: '会计算的数学笔记' },
  { to: '/convert', label: '换算', icon: ArrowLeftRight, hint: '单位与货币' },
  { to: '/stats', label: '统计', icon: ChartColumn, hint: '数据、回归与概率分布' },
  { to: '/matrix', label: '矩阵与向量', icon: Grid3x3, hint: '矩阵运算与 2D/3D 向量' },
  { to: '/table', label: '数据表格', icon: Sheet, hint: '公式、引用与自动重算' },
  { to: '/tools', label: '科学工具', icon: FlaskConical, hint: '度分秒、数论与换算' }
];

const PRIMARY_ITEMS = NAV_ITEMS.filter(item => item.primary);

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
  const [menuOpen, setMenuOpen] = useState(false);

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
        <p className="rail-note">本机计算 · 自动保存<br />LeCalc v1.25</p>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="topbar__brand">
            <Brand compact />
          </div>
          <nav className="topbar__nav topbar__nav--primary" aria-label="主工作区">
            {PRIMARY_ITEMS.map(item => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={navClass}>
                  <Icon size={17} /><span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="topbar__actions">
            <button type="button" className="icon-button topbar__menu-button" aria-label="打开菜单" title="菜单" onClick={() => setMenuOpen(true)}>
              <MenuIcon size={21} />
            </button>
          </div>
        </header>
        <main className="workspace-content" id="main">
          <Outlet />
        </main>
      </div>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="菜单" variant="drawer" size="sm" bodyClassName="mobile-menu">
        <nav className="mobile-menu__nav" aria-label="全部工作区">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => 'mobile-menu__item ' + (isActive ? 'is-active' : '')} onClick={() => setMenuOpen(false)}>
                <Icon size={19} />
                <span><strong>{item.label}</strong><small>{item.hint}</small></span>
              </NavLink>
            );
          })}
        </nav>
        <div className="mobile-menu__divider" />
        <div className="mobile-menu__actions">
          {showDownload && (
            <a className="mobile-menu__item" href={ANDROID_RELEASES_URL} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
              <Download size={19} /><span><strong>下载 Android 版</strong><small>从 GitHub Releases 获取 APK</small></span>
            </a>
          )}
          <button type="button" className="mobile-menu__item" onClick={() => { setMenuOpen(false); setHistoryOpen(true); }}>
            <History size={19} /><span><strong>历史记录</strong><small>汇总各工作区的计算记录</small></span>
          </button>
          <button type="button" className="mobile-menu__item" onClick={() => { setMenuOpen(false); setSettingsOpen(true); }}>
            <Settings size={19} /><span><strong>设置</strong><small>外观、角度、数字与离线模型</small></span>
          </button>
        </div>
        <p className="mobile-menu__note">本机计算 · 自动保存 · LeCalc v1.25</p>
      </Modal>
      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ShareSheet />
      <ToastHost />
      <PwaUpdateBanner />
    </div>
  );
}
