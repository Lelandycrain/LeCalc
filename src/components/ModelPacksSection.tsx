import { useEffect, useState } from 'react';
import { Check, Download, HardDriveDownload, LoaderCircle, Mic, PenLine, ScanLine, Trash2 } from 'lucide-react';
import { isNative } from '../lib/platform';
import {
  clearPack,
  downloadPack,
  formatModelSize,
  getPackStatus,
  loadModelManifest,
  type ModelDownloadProgress,
  type ModelPack,
  type ModelPackStatus
} from '../lib/modelPacks';

interface PackRow {
  pack: ModelPack;
  status: ModelPackStatus;
  downloading: boolean;
  progress?: ModelDownloadProgress;
  error?: string | null;
}

const PACK_ICONS: Record<string, typeof Mic> = { speech: Mic, scan: ScanLine, handwriting: PenLine };

export function ModelPacksSection() {
  const native = isNative();
  const [rows, setRows] = useState<PackRow[]>([]);
  const [loading, setLoading] = useState(!native);
  const [error, setError] = useState<string | null>(null);
  const [busyPack, setBusyPack] = useState<string | null>(null);

  useEffect(() => {
    if (native) { setLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const manifest = await loadModelManifest();
        const initial = await Promise.all(manifest.packs.map(async pack => ({
          pack,
          status: await getPackStatus(pack),
          downloading: false
        })));
        if (!cancelled) setRows(initial);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : '无法读取模型清单');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [native]);

  const patchRow = (id: string, patch: Partial<PackRow>) => {
    setRows(current => current.map(row => row.pack.id === id ? { ...row, ...patch } : row));
  };

  const download = async (pack: ModelPack) => {
    if (busyPack) return;
    setBusyPack(pack.id);
    setError(null);
    patchRow(pack.id, {
      downloading: true,
      error: null,
      progress: { doneFiles: 0, totalFiles: pack.files.length, bytes: 0, totalBytes: pack.bytes }
    });
    try {
      await downloadPack(pack, progress => patchRow(pack.id, { progress }));
      const status = await getPackStatus(pack);
      patchRow(pack.id, { downloading: false, status, progress: undefined });
    } catch (err) {
      patchRow(pack.id, { downloading: false, progress: undefined, error: err instanceof Error ? err.message : '下载没有完成' });
      const status = await getPackStatus(pack).catch(() => null);
      if (status) patchRow(pack.id, { status });
    } finally {
      setBusyPack(null);
    }
  };

  const clear = async (pack: ModelPack) => {
    if (busyPack) return;
    setBusyPack(pack.id);
    setError(null);
    try {
      await clearPack(pack);
      const status = await getPackStatus(pack);
      patchRow(pack.id, { status, error: null });
    } catch (err) {
      patchRow(pack.id, { error: err instanceof Error ? err.message : '清除缓存失败' });
    } finally {
      setBusyPack(null);
    }
  };

  if (native) {
    return (
      <section className="settings-section">
        <h3><HardDriveDownload size={17} /> 离线模型</h3>
        <div className="info-tile">
          <Mic size={18} />
          <div>
            <strong>Android 版已内置全部模型</strong>
            <p>语音（Whisper）、公式扫描（Pix2Text）和手写（CoMER）模型都随 APK 打包，不需要联网下载或额外设置。</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="settings-section">
      <h3><HardDriveDownload size={17} /> 离线模型</h3>
      <p className="settings-section__hint">Web 版默认只预缓存应用壳与数学引擎。语音、扫描和手写模型会在首次使用时联网读取，也可以在这里提前下载，之后断网使用。已下载的模型只保存在本机浏览器缓存中。</p>
      {error && <div className="voice-error" role="alert">{error}</div>}
      {loading ? (
        <p className="settings-section__hint"><LoaderCircle size={14} className="is-spinning" /> 正在读取本地离线模型状态…</p>
      ) : (
        <div className="model-pack-list">
          {rows.map(row => {
            const Icon = PACK_ICONS[row.pack.id] ?? Download;
            const { pack, status, downloading, progress } = row;
            const percent = progress ? Math.min(100, Math.round((progress.bytes / Math.max(1, progress.totalBytes)) * 100)) : 0;
            const statusText = downloading
              ? '正在下载 ' + percent + '%'
              : status.complete
                ? '已缓存，可离线使用'
                : status.cachedFiles > 0
                  ? '已缓存 ' + status.cachedFiles + '/' + status.totalFiles + ' 个文件'
                  : '尚未下载';
            return (
              <div className={'model-pack' + (status.complete ? ' is-complete' : '')} key={pack.id}>
                <div className="model-pack__body">
                  <div className="model-pack__title">
                    <Icon size={16} />
                    <strong>{pack.title}</strong>
                    <span className="model-pack__size">{formatModelSize(pack.bytes)}</span>
                    {status.complete && !downloading && <span className="model-pack__badge"><Check size={12} /> 离线可用</span>}
                  </div>
                  <p className="model-pack__desc">{pack.description}</p>
                  <p className="model-pack__status">{statusText}</p>
                  {downloading && (
                    <div className="model-pack__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={pack.title + ' 下载进度'}>
                      <span style={{ width: percent + '%' }} />
                    </div>
                  )}
                  {row.error && <p className="model-pack__error">{row.error}</p>}
                </div>
                <div className="model-pack__actions">
                  {!status.complete && (
                    <button type="button" className="tool-button tool-button--primary tool-button--mini" onClick={() => void download(pack)} disabled={busyPack !== null}>
                      {downloading ? <LoaderCircle size={13} className="is-spinning" /> : <Download size={13} />}
                      {downloading ? '下载中…' : status.cachedFiles > 0 ? '补齐离线包' : '下载离线包'}
                    </button>
                  )}
                  {status.cachedFiles > 0 && !downloading && (
                    <button type="button" className="icon-button icon-button--small icon-button--danger" aria-label={'清除' + pack.title + '离线缓存'} title="清除离线缓存" onClick={() => void clear(pack)} disabled={busyPack !== null}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="panel-hint">下载后模型保存在浏览器 Cache Storage 中，断网也能使用；清除站点数据会一并清除。清除后下次联网使用时会自动重新下载。</p>
    </section>
  );
}
