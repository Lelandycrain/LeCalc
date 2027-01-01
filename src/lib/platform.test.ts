import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';

const mocks = vi.hoisted(() => ({
  native: { value: false },
  writeFile: vi.fn(),
  share: vi.fn()
}));

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => mocks.native.value } }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: (...args: unknown[]) => mocks.writeFile(...args) },
  Directory: { Documents: 'DOCUMENTS', Cache: 'CACHE' }
}));
vi.mock('@capacitor/share', () => ({ Share: { share: (...args: unknown[]) => mocks.share(...args) } }));
vi.mock('@capacitor/clipboard', () => ({ Clipboard: { write: vi.fn() } }));
vi.mock('@capacitor/haptics', () => ({ Haptics: { impact: vi.fn() }, ImpactStyle: { Light: 'LIGHT' } }));

import { exportFile } from './platform';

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
