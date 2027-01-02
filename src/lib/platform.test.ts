import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';

const mocks = vi.hoisted(() => ({
  native: { value: false },
  shareTargets: vi.fn(),
  writeFile: vi.fn(),
  share: vi.fn(),
  clipboardWrite: vi.fn()
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => mocks.native.value },
  registerPlugin: () => ({ hasShareTarget: (...args: unknown[]) => mocks.shareTargets(...args) })
}));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: (...args: unknown[]) => mocks.writeFile(...args) },
  Directory: { Documents: 'DOCUMENTS', Cache: 'CACHE' }
}));
vi.mock('@capacitor/share', () => ({ Share: { share: (...args: unknown[]) => mocks.share(...args) } }));
vi.mock('@capacitor/clipboard', () => ({ Clipboard: { write: (...args: unknown[]) => mocks.clipboardWrite(...args) } }));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn() }, ImpactStyle: { Light: 'LIGHT' } }));

import { canShareImageFile, canShareText, exportFile, isWeChatMobileBrowser, shareImage, shareText } from './platform';

// jsdom's Blob lacks arrayBuffer(); the app runs in a browser/WebView where it exists.
const csv = () => new NodeBlob(['a,b\n1,2'], { type: 'text/csv;charset=utf-8' }) as unknown as Blob;

describe('exportFile', () => {
  beforeEach(() => {
    mocks.native.value = false;
    mocks.writeFile.mockReset();
    mocks.share.mockReset();
  });

  it('writes to public Documents on Android before reporting success', async () => {
    mocks.native.value = true;
    mocks.writeFile.mockResolvedValue({ uri: 'file:///Documents/lecalc-table.csv' });
    await expect(exportFile('lecalc-table.csv', csv())).resolves.toBe('saved');
    expect(mocks.writeFile).toHaveBeenCalledTimes(1);
    expect(mocks.writeFile).toHaveBeenCalledWith({
      path: 'lecalc-table.csv',
      data: 'YSxiCjEsMg==',
      directory: 'DOCUMENTS',
      recursive: true
    });
    expect(mocks.share).not.toHaveBeenCalled();
  });

  it('falls back to sharing a cache copy when Documents is not writable', async () => {
    mocks.native.value = true;
    mocks.writeFile.mockRejectedValueOnce(new Error('permission denied')).mockResolvedValueOnce({ uri: 'file:///cache/lecalc-graph.png' });
    mocks.share.mockResolvedValue(undefined);
    await expect(exportFile('lecalc-graph.png', new NodeBlob(['png']) as unknown as Blob)).resolves.toBe('shared');
    expect(mocks.writeFile).toHaveBeenCalledTimes(2);
    expect(mocks.writeFile.mock.calls[1][0]).toEqual({ path: 'lecalc-graph.png', data: 'cG5n', directory: 'CACHE' });
    expect(mocks.share).toHaveBeenCalledWith({ title: 'lecalc-graph.png', files: ['file:///cache/lecalc-graph.png'], dialogTitle: 'lecalc-graph.png' });
  });

  it('reports failure instead of a false success when both native paths fail', async () => {
    mocks.native.value = true;
    mocks.writeFile.mockRejectedValue(new Error('permission denied'));
    await expect(exportFile('lecalc-table.csv', csv())).resolves.toBe('failed');
    mocks.writeFile.mockRejectedValueOnce(new Error('permission denied')).mockResolvedValueOnce({ uri: 'file:///cache/lecalc-table.csv' });
    mocks.share.mockRejectedValue(new Error('sharing unavailable'));
    await expect(exportFile('lecalc-table.csv', csv())).resolves.toBe('failed');
  });

  it('keeps the browser download on the web', async () => {
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:lecalc'), configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(exportFile('lecalc-table.csv', csv())).resolves.toBe('downloaded');
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });
});

describe('shareText', () => {
  beforeEach(() => {
    mocks.native.value = false;
    mocks.share.mockReset();
    mocks.shareTargets.mockReset();
    mocks.shareTargets.mockResolvedValue({ value: true });
    mocks.clipboardWrite.mockReset();
    mocks.clipboardWrite.mockResolvedValue(undefined);
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (...args: unknown[]) => mocks.clipboardWrite(...args) }, configurable: true });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(window, 'isSecureContext');
  });

  it('opens Web Share when it is available', async () => {
    const webShare = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: webShare, configurable: true });
    await expect(shareText({ title: 'LeCalc', text: '1 + 2 = 3' })).resolves.toBe('shared');
    expect(webShare).toHaveBeenCalledWith({ title: 'LeCalc', text: '1 + 2 = 3' });
    expect(mocks.clipboardWrite).not.toHaveBeenCalled();
  });

  it('keeps a cancelled system share cancelled instead of copying', async () => {
    const webShare = vi.fn().mockRejectedValue(Object.assign(new Error('Share canceled'), { name: 'AbortError' }));
    Object.defineProperty(navigator, 'share', { value: webShare, configurable: true });
    await expect(shareText({ text: '1 + 2 = 3' })).resolves.toBe('cancelled');
    expect(mocks.clipboardWrite).not.toHaveBeenCalled();
  });

  it('copies when Web Share is absent', async () => {
    await expect(shareText({ text: '1 + 2 = 3' })).resolves.toBe('copied');
    expect(mocks.clipboardWrite).toHaveBeenCalledWith('1 + 2 = 3');
  });

  it('copies when Web Share exists but cannot open', async () => {
    const webShare = vi.fn().mockRejectedValue(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }));
    Object.defineProperty(navigator, 'share', { value: webShare, configurable: true });
    await expect(shareText({ text: '1 + 2 = 3' })).resolves.toBe('copied');
    expect(mocks.clipboardWrite).toHaveBeenCalledWith('1 + 2 = 3');
  });

  it('recognizes a cancelled native share', async () => {
    mocks.native.value = true;
    mocks.share.mockRejectedValue(new Error('Share canceled'));
    await expect(shareText({ text: '1 + 2 = 3' })).resolves.toBe('cancelled');
    expect(mocks.clipboardWrite).not.toHaveBeenCalled();
  });

  it('copies when no native share target exists', async () => {
    mocks.native.value = true;
    mocks.shareTargets.mockResolvedValue({ value: false });
    await expect(shareText({ title: 'LeCalc', text: '1 + 2 = 3' })).resolves.toBe('copied');
    expect(mocks.shareTargets).toHaveBeenCalledWith({ mimeType: 'text/plain' });
    expect(mocks.share).not.toHaveBeenCalled();
    expect(mocks.clipboardWrite).toHaveBeenCalledWith({ string: '1 + 2 = 3' });
  });

  it('copies when the native share plugin rejects for a non-cancel reason', async () => {
    mocks.native.value = true;
    mocks.share.mockRejectedValue(new Error('sharing unavailable'));
    await expect(shareText({ title: 'LeCalc', text: '1 + 2 = 3' })).resolves.toBe('copied');
    expect(mocks.clipboardWrite).toHaveBeenCalledWith({ string: '1 + 2 = 3' });
  });

  it('still tries native sharing when the target check is unavailable', async () => {
    mocks.native.value = true;
    mocks.shareTargets.mockRejectedValue(new Error('ShareTargets unavailable'));
    mocks.share.mockResolvedValue(undefined);
    await expect(shareText({ title: 'LeCalc', text: '1 + 2 = 3' })).resolves.toBe('shared');
    expect(mocks.share).toHaveBeenCalledWith({ title: 'LeCalc', text: '1 + 2 = 3', dialogTitle: 'LeCalc' });
  });
});

describe('share capability detection', () => {
  beforeEach(() => {
    mocks.native.value = false;
  });

  afterEach(() => {
    mocks.native.value = false;
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'userAgent');
  });

  it('only advertises text sharing when the platform or browser supports it', () => {
    expect(canShareText()).toBe(false);
    Object.defineProperty(navigator, 'share', { value: vi.fn(), configurable: true });
    expect(canShareText()).toBe(true);
    mocks.native.value = true;
    Reflect.deleteProperty(navigator, 'share');
    expect(canShareText()).toBe(true);
  });

  it('checks file sharing with canShare before offering image sharing', () => {
    Object.defineProperty(navigator, 'share', { value: vi.fn(), configurable: true });
    expect(canShareImageFile()).toBe(false);
    Object.defineProperty(navigator, 'canShare', { value: vi.fn(() => true), configurable: true });
    expect(canShareImageFile()).toBe(true);
    Object.defineProperty(navigator, 'canShare', { value: vi.fn(() => false), configurable: true });
    expect(canShareImageFile()).toBe(false);
  });

  it('detects the WeChat mobile browser but not its desktop client', () => {
    expect(isWeChatMobileBrowser('Mozilla/5.0 (Linux; Android 15; V2443A) AppleWebKit/537.36 MicroMessenger/8.0.50 Mobile Safari/537.36')).toBe(true);
    expect(isWeChatMobileBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) MicroMessenger/8.0.50 Mobile/15E148')).toBe(true);
    expect(isWeChatMobileBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) MicroMessenger/3.9.10 WindowsWechat')).toBe(false);
    expect(isWeChatMobileBrowser('Mozilla/5.0 (Linux; Android 15) Chrome/126.0 Mobile Safari/537.36')).toBe(false);
  });

  it('does not report an image download when WeChat blocks the fallback', async () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 15; V2443A) AppleWebKit/537.36 MicroMessenger/8.0.50 Mobile Safari/537.36', configurable: true });
    Object.defineProperty(navigator, 'share', { value: vi.fn().mockRejectedValue(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })), configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: vi.fn(() => true), configurable: true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(shareImage('data:image/png;base64,iVBORw0KGgo=', 'lecalc-result.png', 'LeCalc')).resolves.toBe('failed');
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});
