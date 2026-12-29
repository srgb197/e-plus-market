"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, Database, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Header } from "./Header";
import { ProductCard } from "./ProductCard";
import { CachedImage } from "./CachedImage";
import { useStore } from "@/lib/store";
import { imageCache } from "@/lib/image-cache";
import { formatMoney } from "@/lib/seed-data";

const BATCH_SIZE = 24;

type SortOption = "featured" | "price-asc" | "price-desc" | "rating" | "newest";

export function Storefront() {
  const { products, categories, supabaseReady } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(BATCH_SIZE);
  const [cachedCount, setCachedCount] = useState<number>(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncStats = async () => {
      const s = await imageCache.getStats();
      setCachedCount(Math.max(s.memoryEntries, s.cacheApiEntries));
    };
    void syncStats();
    const unsub = imageCache.subscribe(() => void syncStats());
    return unsub;
  }, []);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (!p.isActive) continue;
      map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.isActive && p.featured).slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== "all" && p.categoryId !== selectedCategory) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case "newest":
        sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
        break;
    }
    return sorted;
  }, [products, selectedCategory, searchQuery, sortBy, inStockOnly]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [selectedCategory, searchQuery, sortBy, inStockOnly]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (visibleCount >= filteredProducts.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filteredProducts.length, prev + BATCH_SIZE));
        }
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleCount, filteredProducts.length]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const activeCategoryObj = activeCategories.find((c) => c.id === selectedCategory);
  const hasFilters = selectedCategory !== "all" || searchQuery.trim() !== "" || inStockOnly;

  const scrollToCatalog = () => {
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} showSearch />

      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Split Storefront Hero */}
        <section className="grid grid-cols-1 gap-8 border-b border-line py-10 lg:grid-cols-12 lg:items-center lg:py-14">
          <div className="lg:col-span-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="h-1 w-8 bg-signal-red" />
              <span className="font-mono text-xs text-ink-secondary">
                {supabaseReady ? "Supabase live catalog" : "Local catalog engine"} · Service Worker cache
              </span>
            </div>

            <h1 className="max-w-xl text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-navy sm:text-[44px]">
              Everyday electronics, carry, beauty, and home goods stocked to ship
            </h1>

            <p className="mt-4 max-w-lg text-[15px] leading-6 text-ink-secondary">
              Browse {products.filter((p) => p.isActive).length} indexed SKUs across{" "}
              {activeCategories.length} departments. Images stream lazily through an immutable edge
              cache and persistent browser cache built for high daily traffic.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="flex h-11 items-center gap-2 rounded-[4px] bg-signal-red px-5 text-sm font-medium text-white transition-colors hover:bg-signal-red-hover"
              >
                Browse catalog
                <ArrowDownRight size={16} strokeWidth={1.5} />
              </button>
              <Link
                href="/admin"
                className="flex h-11 items-center gap-2 rounded-[4px] border border-navy bg-surface px-5 text-sm font-medium text-navy transition-colors hover:bg-navy hover:text-white"
              >
                Open admin panel
                <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
            </div>

            <dl className="mt-9 grid max-w-lg grid-cols-3 border-t border-line pt-6">
              <div>
                <dt className="text-xs text-ink-muted">Active SKUs</dt>
                <dd className="mt-1 font-mono text-xl font-medium tabular-nums text-ink">
                  {products.filter((p) => p.isActive).length}
                </dd>
              </div>
              <div className="border-l border-line pl-4">
                <dt className="text-xs text-ink-muted">Departments</dt>
                <dd className="mt-1 font-mono text-xl font-medium tabular-nums text-ink">
                  {activeCategories.length}
                </dd>
              </div>
              <div className="border-l border-line pl-4">
                <dt className="text-xs text-ink-muted">Cached images</dt>
                <dd className="mt-1 font-mono text-xl font-medium tabular-nums text-navy">
                  {cachedCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-line bg-surface p-4">
              <div className="mb-3 flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/logo.jpg"
                    alt="E-Plus Market mark"
                    className="h-7 w-7 rounded-[2px] border border-line object-contain"
                  />
                  <span className="text-sm font-medium text-ink">Featured dispatch</span>
                </div>
                <span className="font-mono text-[11px] text-ink-muted">Updated daily</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {featuredProducts.map((item) => (
                  <Link
                    key={item.id}
                    href={`/product/${item.slug}`}
                    className="group flex flex-col border border-line bg-background p-2 transition-colors hover:border-navy"
                  >
                    <CachedImage
                      src={item.imageUrl}
                      alt={item.name}
                      priority
                      aspectClass="aspect-[4/3]"
                    />
                    <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                      <span className="truncate text-xs font-medium text-ink group-hover:text-navy">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-ink">
                        {formatMoney(item.price)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Department Rail */}
        <section id="catalog" className="scroll-mt-20 pt-8">
          <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">
                {activeCategoryObj ? activeCategoryObj.name : "All departments"}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {activeCategoryObj
                  ? activeCategoryObj.description
                  : "Showing indexed inventory sorted by availability and demand"}
              </p>
            </div>
            <div className="hidden items-center gap-2 font-mono text-xs tabular-nums text-ink-muted sm:flex">
              <Database size={14} strokeWidth={1.5} />
              <span>
                {visibleProducts.length} / {filteredProducts.length} rendered
              </span>
            </div>
          </div>

          <div className="flex overflow-x-auto border-b border-line bg-surface">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`relative flex h-12 shrink-0 items-center gap-2 border-r border-line px-4 text-sm font-medium transition-colors ${
                selectedCategory === "all"
                  ? "bg-navy text-white"
                  : "text-ink-secondary hover:bg-background hover:text-ink"
              }`}
            >
              {selectedCategory === "all" && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-signal-red" />
              )}
              <span>All</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  selectedCategory === "all" ? "text-white/75" : "text-ink-muted"
                }`}
              >
                {products.filter((p) => p.isActive).length}
              </span>
            </button>

            {activeCategories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`relative flex h-12 shrink-0 items-center gap-2 border-r border-line px-4 text-sm font-medium transition-colors ${
                    active
                      ? "bg-navy text-white"
                      : "text-ink-secondary hover:bg-background hover:text-ink"
                  }`}
                >
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-signal-red" />
                  )}
                  <span>{cat.name}</span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? "text-white/75" : "text-ink-muted"
                    }`}
                  >
                    {countByCategory.get(cat.id) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-background py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-ink-secondary">
                <SlidersHorizontal size={14} strokeWidth={1.5} />
                <span>Filter</span>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-[4px] border border-line bg-surface px-3 py-1.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-3.5 w-3.5 accent-navy"
                />
                <span>In stock only</span>
              </label>

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                    setInStockOnly(false);
                  }}
                  className="flex items-center gap-1.5 rounded-[4px] border border-line bg-surface px-3 py-1.5 text-xs text-signal-red transition-colors hover:border-signal-red"
                >
                  <RotateCcw size={12} strokeWidth={1.5} />
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-ink-muted">
                Sort
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-8 rounded-[4px] border border-line bg-surface px-2.5 text-xs text-ink focus:border-navy focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="rating">Highest rated</option>
                <option value="newest">Recently updated</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {visibleProducts.length === 0 ? (
            <div className="my-12 border border-line bg-surface p-12 text-center">
              <p className="text-sm font-medium text-ink">No matching products found</p>
              <p className="mt-1 text-sm text-ink-muted">
                Adjust your search term or clear department filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          )}

          {/* Lazy-load Sentinel */}
          <div ref={sentinelRef} className="flex flex-col items-center justify-center border-t border-line py-8">
            <p className="font-mono text-xs tabular-nums text-ink-muted">
              Showing {visibleProducts.length} of {filteredProducts.length} products
            </p>
            {visibleCount < filteredProducts.length && (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(filteredProducts.length, prev + BATCH_SIZE))
                }
                className="mt-3 h-10 rounded-[4px] border border-navy bg-surface px-5 text-sm font-medium text-navy transition-colors hover:bg-navy hover:text-white"
              >
                Load next {Math.min(BATCH_SIZE, filteredProducts.length - visibleCount)} products
              </button>
            )}
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="E-Plus Market"
              className="h-9 w-9 rounded-[4px] border border-line object-contain"
            />
            <div>
              <div className="text-sm font-semibold text-navy">E-Plus Market</div>
              <div className="font-mono text-[11px] text-ink-muted">
                Edge-cached catalog · Ready for Vercel and Supabase
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ink-secondary">
            <Link href="/" className="hover:text-navy">
              Storefront
            </Link>
            <Link href="/checkout" className="hover:text-navy">
              Checkout
            </Link>
            <Link href="/admin" className="hover:text-navy">
              Admin panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
