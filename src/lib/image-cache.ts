import type { CacheStats } from "./types";

const MAX_MEMORY_ENTRIES = 450;
const CACHE_NAME = "eplus-image-cache-v1";

class ImageCacheManager {
  private loadedUrls = new Map<string, number>();
  private hits = 0;
  private misses = 0;
  private totalLoadMs = 0;
  private loadSamples = 0;
  private swState: CacheStats["serviceWorkerState"] = "unsupported";
  private listeners = new Set<() => void>();

  constructor() {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      this.swState = "registering";
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  async registerServiceWorker(): Promise<void> {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      this.swState = "unsupported";
      return;
    }
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      if (reg.active) {
        this.swState = "active";
      } else {
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "activated") {
              this.swState = "active";
              this.emit();
            }
          });
        });
        const ready = await navigator.serviceWorker.ready;
        if (ready.active) this.swState = "active";
      }
      this.emit();
    } catch {
      this.swState = "unsupported";
    }
  }

  has(url: string): boolean {
    if (this.loadedUrls.has(url)) {
      this.loadedUrls.delete(url);
      this.loadedUrls.set(url, Date.now());
      return true;
    }
    return false;
  }

  recordHit(url: string) {
    this.hits += 1;
    this.loadedUrls.delete(url);
    this.loadedUrls.set(url, Date.now());
    this.emit();
  }

  recordLoad(url: string, durationMs: number) {
    this.misses += 1;
    this.totalLoadMs += durationMs;
    this.loadSamples += 1;
    if (this.loadedUrls.size >= MAX_MEMORY_ENTRIES) {
      const oldest = this.loadedUrls.keys().next().value;
      if (oldest) this.loadedUrls.delete(oldest);
    }
    this.loadedUrls.set(url, Date.now());
    this.emit();
  }

  async getStats(): Promise<CacheStats> {
    let cacheApiEntries = 0;
    if (typeof window !== "undefined" && "caches" in window) {
      try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        cacheApiEntries = keys.length;
      } catch {
        cacheApiEntries = 0;
      }
    }
    return {
      memoryEntries: this.loadedUrls.size,
      cacheApiEntries,
      hits: this.hits,
      misses: this.misses,
      avgLoadMs: this.loadSamples > 0 ? Math.round(this.totalLoadMs / this.loadSamples) : 0,
      serviceWorkerState: this.swState,
    };
  }

  async warmUrls(urls: string[]): Promise<number> {
    if (typeof window === "undefined") return 0;
    const batch = urls.slice(0, 60);
    let warmed = 0;
    await Promise.all(
      batch.map(
        (url) =>
          new Promise<void>((resolve) => {
            if (this.loadedUrls.has(url)) {
              warmed += 1;
              resolve();
              return;
            }
            const t0 = performance.now();
            const img = new window.Image();
            img.onload = () => {
              this.recordLoad(url, performance.now() - t0);
              warmed += 1;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          })
      )
    );
    return warmed;
  }

  async clear(): Promise<void> {
    this.loadedUrls.clear();
    this.hits = 0;
    this.misses = 0;
    this.totalLoadMs = 0;
    this.loadSamples = 0;
    if (typeof window !== "undefined" && "caches" in window) {
      try {
        await caches.delete(CACHE_NAME);
      } catch {
        // Ignore cache delete failure in private mode
      }
    }
    this.emit();
  }
}

export const imageCache = new ImageCacheManager();
