"use client";

import { useEffect, useRef, useState } from "react";
import { imageCache } from "@/lib/image-cache";

interface CachedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  aspectClass?: string;
}

export function CachedImage({
  src,
  alt,
  className = "",
  priority = false,
  aspectClass = "aspect-square",
}: CachedImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const startTimeRef = useRef<number>(0);
  const [shouldLoad, setShouldLoad] = useState(() => priority || imageCache.has(src));
  const [loaded, setLoaded] = useState(() => priority || imageCache.has(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (priority || imageCache.has(src)) {
      setShouldLoad(true);
      if (imageCache.has(src)) {
        imageCache.recordHit(src);
        setLoaded(true);
      }
      return;
    }

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            startTimeRef.current = performance.now();
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "320px 0px", threshold: 0.01 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [src, priority]);

  useEffect(() => {
    if (!shouldLoad) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
      if (!imageCache.has(src)) {
        imageCache.recordLoad(src, 0);
      }
    }
  }, [shouldLoad, src]);

  const handleLoad = () => {
    setLoaded(true);
    if (!imageCache.has(src)) {
      const elapsed = startTimeRef.current > 0 ? performance.now() - startTimeRef.current : 12;
      imageCache.recordLoad(src, elapsed);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-inset ${aspectClass} ${className}`}
    >
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#E6EAF0] transition-opacity duration-200"
        />
      )}
      {shouldLoad && !failed && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={handleLoad}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      {failed && (
        <div className="flex h-full w-full flex-col items-center justify-center border border-line bg-inset px-4 text-center">
          <span className="font-mono text-xs text-ink-muted">Image unavailable</span>
        </div>
      )}
    </div>
  );
}
