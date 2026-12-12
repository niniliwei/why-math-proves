export interface NarrationTrack {
  file: string;
  durationSec: number | null;
}

export interface NarrationManifest {
  engine: string;
  speaker: string;
  generatedAt?: string;
  tracks: Record<string, NarrationTrack>;
}

export interface AudioCacheStats {
  cached: number;
  total: number;
}

export interface AudioCacheOptions {
  fetchImpl?: typeof fetch;
  cacheStorage?: CacheStorage | null;
  createObjectURL?: (blob: Blob) => string;
  concurrency?: number;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
}

const AUDIO_CACHE_NAME = 'why-math-proves-audio-v1';

export function buildVersionedAudioUrl(file: string, version?: string): string {
  if (!version) return file;
  const sep = file.includes('?') ? '&' : '?';
  return `${file}${sep}v=${encodeURIComponent(version)}`;
}

export async function fetchBlobWithRetry(
  url: string,
  options: {
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
    retries?: number;
    retryDelayMs?: number;
  } = {},
): Promise<{ blob: Blob; contentType: string } | null> {
  const fetchFn = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  if (!fetchFn) return null;

  const timeoutMs = options.timeoutMs ?? 10_000;
  const retries = options.retries ?? 2;
  const retryDelayMs = options.retryDelayMs ?? 350;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => {
          controller.abort();
        }, timeoutMs)
      : null;

    try {
      const res = await fetchFn(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        throw new Error('Empty audio payload');
      }
      const contentType = res.headers?.get?.('Content-Type') || 'audio/mpeg';
      return { blob, contentType };
    } catch {
      if (attempt < retries && retryDelayMs > 0) {
        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
      }
    } finally {
      if (timer !== null) {
        clearTimeout(timer);
      }
    }
  }

  return null;
}

export class AudioPrefetchCache {
  private manifest: NarrationManifest | null = null;
  private blobUrlMap = new Map<string, string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private listeners = new Set<(stats: AudioCacheStats) => void>();
  private queue: string[] = [];
  private activeWorkers = 0;

  private readonly fetchImpl?: typeof fetch;
  private readonly cacheStorage?: CacheStorage | null;
  private readonly createObjectURL: (blob: Blob) => string;
  private readonly concurrency: number;
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly retryDelayMs: number;

  constructor(options: AudioCacheOptions = {}) {
    this.fetchImpl = options.fetchImpl;
    this.cacheStorage =
      options.cacheStorage !== undefined
        ? options.cacheStorage
        : typeof caches !== 'undefined'
          ? caches
          : null;
    this.createObjectURL =
      options.createObjectURL ??
      ((blob: Blob) => URL.createObjectURL(blob));
    this.concurrency = Math.max(1, options.concurrency ?? 2);
    this.timeoutMs = options.timeoutMs ?? 10_000;
    this.retries = options.retries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 350;
  }

  setManifest(manifest: NarrationManifest | null) {
    this.manifest = manifest;
    this.emit();
  }

  isCached(beatId: string): boolean {
    return this.blobUrlMap.has(beatId);
  }

  getStats(): AudioCacheStats {
    const trackIds = Object.keys(this.manifest?.tracks ?? {});
    if (trackIds.length === 0) return { cached: 0, total: 0 };
    let cached = 0;
    for (const id of trackIds) {
      if (this.blobUrlMap.has(id)) cached++;
    }
    return { cached, total: trackIds.length };
  }

  subscribe(listener: (stats: AudioCacheStats) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStats());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const stats = this.getStats();
    for (const listener of this.listeners) {
      listener(stats);
    }
  }

  private async readFromCacheStorage(requestUrl: string): Promise<Blob | null> {
    if (!this.cacheStorage) return null;
    try {
      const cache = await this.cacheStorage.open(AUDIO_CACHE_NAME);
      const match = await cache.match(requestUrl);
      if (!match || !match.ok) return null;
      const blob = await match.blob();
      return blob && blob.size > 0 ? blob : null;
    } catch {
      return null;
    }
  }

  private async writeToCacheStorage(
    requestUrl: string,
    blob: Blob,
    contentType: string,
  ): Promise<void> {
    if (!this.cacheStorage || typeof Response === 'undefined') return;
    try {
      const cache = await this.cacheStorage.open(AUDIO_CACHE_NAME);
      await cache.put(
        requestUrl,
        new Response(blob, {
          status: 200,
          headers: { 'Content-Type': contentType },
        }),
      );
    } catch {
      // Ignore quota / private-browsing cache errors; in-memory blob URL still works.
    }
  }

  async ensureBeatAudioUrl(beatId: string): Promise<string | null> {
    const cachedUrl = this.blobUrlMap.get(beatId);
    if (cachedUrl) return cachedUrl;

    const existingFlight = this.inFlight.get(beatId);
    if (existingFlight) return existingFlight;

    const track = this.manifest?.tracks?.[beatId];
    if (!track) return null;

    const requestUrl = buildVersionedAudioUrl(track.file, this.manifest?.generatedAt);

    const loadPromise = (async (): Promise<string | null> => {
      const cachedBlob = await this.readFromCacheStorage(requestUrl);
      if (cachedBlob) {
        const objectUrl = this.createObjectURL(cachedBlob);
        this.blobUrlMap.set(beatId, objectUrl);
        this.emit();
        return objectUrl;
      }

      const fetched = await fetchBlobWithRetry(requestUrl, {
        fetchImpl: this.fetchImpl,
        timeoutMs: this.timeoutMs,
        retries: this.retries,
        retryDelayMs: this.retryDelayMs,
      });
      if (!fetched) return null;

      await this.writeToCacheStorage(requestUrl, fetched.blob, fetched.contentType);
      const objectUrl = this.createObjectURL(fetched.blob);
      this.blobUrlMap.set(beatId, objectUrl);
      this.emit();
      return objectUrl;
    })().finally(() => {
      this.inFlight.delete(beatId);
    });

    this.inFlight.set(beatId, loadPromise);
    return loadPromise;
  }

  prefetchOrder(orderedBeatIds: string[], focusIndex = 0) {
    if (!this.manifest || orderedBeatIds.length === 0) return;
    const safeIdx = Math.max(0, Math.min(orderedBeatIds.length - 1, focusIndex));
    const prioritized = [
      ...orderedBeatIds.slice(safeIdx),
      ...orderedBeatIds.slice(0, safeIdx),
    ];

    this.queue = prioritized.filter(
      (id) => Boolean(this.manifest?.tracks?.[id]) && !this.blobUrlMap.has(id),
    );
    this.pumpWorkers();
  }

  private pumpWorkers() {
    while (this.activeWorkers < this.concurrency && this.queue.length > 0) {
      this.activeWorkers++;
      void this.runWorker();
    }
  }

  private async runWorker() {
    try {
      while (this.queue.length > 0) {
        const nextId = this.queue.shift();
        if (!nextId) break;
        if (this.blobUrlMap.has(nextId)) continue;
        await this.ensureBeatAudioUrl(nextId);
      }
    } finally {
      this.activeWorkers--;
      if (this.queue.length > 0) {
        this.pumpWorkers();
      }
    }
  }
}
