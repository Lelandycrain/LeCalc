import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODEL_CACHE_NAME, purgeRetiredModelCache } from './modelPacks';

describe('retired model cache cleanup', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('removes CoMER entries while keeping the scanning pack', async () => {
    const retired = { url: 'https://example.test/app/models/comer/encoder_int8.onnx' } as Request;
    const scan = { url: 'https://example.test/app/models/pix2text-mfr-1.5/encoder_model.onnx' } as Request;
    const deleteEntry = vi.fn(async () => true);
    const open = vi.fn(async () => ({ keys: async () => [retired, scan], delete: deleteEntry }));
    vi.stubGlobal('caches', { open });
    await purgeRetiredModelCache();
    expect(open).toHaveBeenCalledWith(MODEL_CACHE_NAME);
    expect(deleteEntry).toHaveBeenCalledTimes(1);
    expect(deleteEntry).toHaveBeenCalledWith(retired);
  });

  it('does not fail the app when Cache Storage is blocked', async () => {
    vi.stubGlobal('caches', { open: vi.fn(async () => { throw new Error('blocked'); }) });
    await expect(purgeRetiredModelCache()).resolves.toBeUndefined();
  });
});
