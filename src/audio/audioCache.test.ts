import { describe, expect, it } from 'vitest';
import {
  AudioPrefetchCache,
  buildVersionedAudioUrl,
  fetchBlobWithRetry,
  type NarrationManifest,
} from './audioCache';

function makeManifest(): NarrationManifest {
  return {
    engine: 'speech-cli',
    speaker: 'zh_female_vv_uranus_bigtts',
    generatedAt: '2026-12-12T05:00:00.000Z',
    tracks: {
      'p-1': { file: './audio/p-1.mp3', durationSec: 21.48 },
      'p-2': { file: './audio/p-2.mp3', durationSec: 22.32 },
      'p-3': { file: './audio/p-3.mp3', durationSec: 23.11 },
      'a1-1': { file: './audio/a1-1.mp3', durationSec: 36.55 },
    },
  };
}

describe('buildVersionedAudioUrl', () => {
  it('appends encoded version query param', () => {
    expect(buildVersionedAudioUrl('./audio/p-1.mp3', '2026-12-12T05:00:00Z')).toBe(
      './audio/p-1.mp3?v=2026-12-12T05%3A00%3A00Z',
    );
    expect(buildVersionedAudioUrl('./audio/p-1.mp3?raw=1', 'v2')).toBe(
      './audio/p-1.mp3?raw=1&v=v2',
    );
    expect(buildVersionedAudioUrl('./audio/p-1.mp3')).toBe('./audio/p-1.mp3');
  });
});

describe('fetchBlobWithRetry', () => {
  it('retries failed requests and resolves when a retry succeeds', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls++;
      if (calls < 2) {
        return new Response('err', { status: 503 });
      }
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      });
    };

    const res = await fetchBlobWithRetry('./audio/p-1.mp3', {
      fetchImpl: mockFetch,
      retries: 2,
      retryDelayMs: 1,
      timeoutMs: 500,
    });
    expect(calls).toBe(2);
    expect(res).not.toBeNull();
    expect(res!.blob.size).toBe(4);
  });

  it('aborts hung fetches after timeoutMs and returns null once retries exhaust', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = (_input, init) => {
      calls++;
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    };

    const res = await fetchBlobWithRetry('./audio/p-4.mp3', {
      fetchImpl: mockFetch,
      retries: 1,
      retryDelayMs: 1,
      timeoutMs: 20,
    });
    expect(calls).toBe(2);
    expect(res).toBeNull();
  });
});

describe('AudioPrefetchCache', () => {
  it('deduplicates concurrent loads, persists to CacheStorage, and reads cache hits without fetch', async () => {
    const stored = new Map<string, Response>();
    const fakeCache = {
      match: async (req: RequestInfo | URL) => stored.get(String(req))?.clone(),
      put: async (req: RequestInfo | URL, res: Response) => {
        stored.set(String(req), res);
      },
    } as unknown as Cache;
    const fakeCacheStorage = {
      open: async () => fakeCache,
    } as unknown as CacheStorage;

    let fetchCalls = 0;
    const mockFetch: typeof fetch = async () => {
      fetchCalls++;
      await new Promise((r) => setTimeout(r, 10));
      return new Response(new Uint8Array([10, 20, 30]), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      });
    };

    let blobCounter = 0;
    const cacheA = new AudioPrefetchCache({
      fetchImpl: mockFetch,
      cacheStorage: fakeCacheStorage,
      createObjectURL: () => `blob:mem-${++blobCounter}`,
      retryDelayMs: 1,
    });
    cacheA.setManifest(makeManifest());

    // Concurrent calls for the same beat share 1 network fetch
    const [u1, u2] = await Promise.all([
      cacheA.ensureBeatAudioUrl('p-1'),
      cacheA.ensureBeatAudioUrl('p-1'),
    ]);
    expect(fetchCalls).toBe(1);
    expect(u1).toBe('blob:mem-1');
    expect(u2).toBe('blob:mem-1');
    expect(cacheA.getStats()).toEqual({ cached: 1, total: 4 });

    // A fresh instance (simulating page reload) reads from CacheStorage without network fetch
    const cacheB = new AudioPrefetchCache({
      fetchImpl: mockFetch,
      cacheStorage: fakeCacheStorage,
      createObjectURL: () => `blob:mem-${++blobCounter}`,
      retryDelayMs: 1,
    });
    cacheB.setManifest(makeManifest());
    const u3 = await cacheB.ensureBeatAudioUrl('p-1');
    expect(fetchCalls).toBe(1);
    expect(u3).toBe('blob:mem-2');
  });

  it('prefetches tracks prioritizing focusIndex forward and degrades gracefully without CacheStorage', async () => {
    const fetchedOrder: string[] = [];
    const mockFetch: typeof fetch = async (url) => {
      fetchedOrder.push(String(url));
      return new Response(new Uint8Array([1, 2]), { status: 200 });
    };

    let blobCounter = 0;
    const cache = new AudioPrefetchCache({
      fetchImpl: mockFetch,
      cacheStorage: null,
      createObjectURL: () => `blob:mem-${++blobCounter}`,
      concurrency: 1,
      retryDelayMs: 1,
    });
    cache.setManifest(makeManifest());

    cache.prefetchOrder(['p-1', 'p-2', 'p-3', 'a1-1'], 2);

    // Wait for worker to finish all 4 tracks
    await new Promise<void>((resolve) => {
      const unsub = cache.subscribe((s) => {
        if (s.cached === 4) {
          unsub();
          resolve();
        }
      });
    });

    expect(fetchedOrder.map((u) => u.split('?')[0])).toEqual([
      './audio/p-3.mp3',
      './audio/a1-1.mp3',
      './audio/p-1.mp3',
      './audio/p-2.mp3',
    ]);
  });
});
