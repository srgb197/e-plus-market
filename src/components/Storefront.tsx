"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, FolderOpen, RotateCcw, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ProductCard } from "./ProductCard";
import { CachedImage } from "./CachedImage";
import { useStore } from "@/lib/store";
import { t } from "@/lib/i18n";

const BATCH_SIZE = 24;

type SortOption = "featured" | "price-asc" | "price-desc" | "newest";

export function Storefront() {
  const { products, categories, locale } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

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

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== "all" && p.categoryId !== selectedCategory) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameAr || "").toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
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
      case "newest":
        sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.updatedAt.localeCompare(a.updatedAt));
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

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSelectCategoryCard = (categoryId: string) => {
    setSelectedCategory(categoryId);
    jumpTo("products");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} showSearch />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 lg:px-8">
        {/* Expanded Brand Hero (no mock products, no admin links, no tech jargon) */}
        <section className="py-8 sm:py-12 lg:py-16">
          <div className="overflow-hidden rounded-3xl border border-line bg-[#071A4A] text-white shadow-xl">
            <div className="grid grid-cols-1 items-center gap-10 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-16 lg:py-24">
              <div className="animate-fade-up lg:col-span-7">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-1.5 w-10 rounded-full bg-signal-red" />
                  <span className="text-sm font-semibold tracking-wide text-white/85">
                    {t(locale, "heroEyebrow")}
                  </span>
                </div>

                <h1 className="max-w-2xl text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-white sm:text-5xl lg:text-[56px]">
                  {t(locale, "heroTitle")}
                </h1>

                <p className="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
                  {t(locale, "heroBody")}
                </p>

                <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <button
                    type="button"
                    onClick={() => jumpTo("categories")}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl bg-signal-red px-7 text-sm font-semibold text-white transition-colors hover:bg-signal-red-hover sm:h-13 sm:text-[15px]"
                  >
                    <span>{t(locale, "heroCta")}</span>
                    <ArrowDown size={17} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo("products")}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:h-13 sm:text-[15px]"
                  >
                    <span>{t(locale, "heroSecondary")}</span>
                    <ArrowRight size={17} strokeWidth={2} className="rtl:rotate-180" />
                  </button>
                </div>
              </div>

              <div className="animate-fade-up-delay flex justify-center lg:col-span-5 lg:justify-end">
                <div className="relative flex w-full max-w-[300px] items-center justify-center sm:max-w-[340px]">
                  <div className="absolute -start-4 top-10 h-2.5 w-16 rounded-full bg-signal-red/90" />
                  <div className="absolute -start-8 top-18 h-2.5 w-20 rounded-full bg-signal-red/65" />
                  <div className="relative overflow-hidden rounded-[28px] border-4 border-white/15 bg-white p-5 shadow-2xl">
                    <img
                      src="/logo.jpg"
                      alt="E-Plus Market"
                      className="h-52 w-52 object-contain sm:h-64 sm:w-64"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="scroll-mt-24 py-8 sm:py-12">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
                {t(locale, "categoriesHeading")}
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary sm:text-base">
                {t(locale, "categoriesSub")}
              </p>
            </div>
          </div>

          {activeCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-inset text-ink-muted">
                <FolderOpen size={24} strokeWidth={1.5} />
              </div>
              <p className="text-base font-semibold text-ink">{t(locale, "categoriesEmptyTitle")}</p>
              <p className="mt-1.5 max-w-sm text-sm text-ink-muted">
                {t(locale, "categoriesEmptyBody")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
              {activeCategories.map((cat) => {
                const name = locale === "ar" && cat.nameAr ? cat.nameAr : cat.name;
                const count = countByCategory.get(cat.id) ?? 0;
                const selected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategoryCard(cat.id)}
                    className={`card-interactive group overflow-hidden rounded-2xl border bg-surface text-start soft-shadow ${
                      selected ? "border-signal-red ring-2 ring-signal-red/20" : "border-line hover:border-navy"
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-line bg-inset">
                      {cat.imageUrl ? (
                        <CachedImage
                          src={cat.imageUrl}
                          alt={name}
                          aspectClass="aspect-[4/3]"
                          className="transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ink-muted">
                          <FolderOpen size={30} strokeWidth={1.25} />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="truncate text-sm font-bold text-ink sm:text-base">{name}</h3>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {count} {locale === "ar" ? "منتج" : count === 1 ? "item" : "items"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Products Section */}
        <section id="products" className="scroll-mt-24 py-8 sm:py-12">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
                {activeCategoryObj
                  ? locale === "ar" && activeCategoryObj.nameAr
                    ? activeCategoryObj.nameAr
                    : activeCategoryObj.name
                  : t(locale, "productsHeading")}
              </h2>
              {activeCategoryObj && (
                <p className="mt-1 text-sm text-ink-secondary">
                  {locale === "ar" && activeCategoryObj.descriptionAr
                    ? activeCategoryObj.descriptionAr
                    : activeCategoryObj.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <SlidersHorizontal size={14} strokeWidth={1.75} />
              </div>

              <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink">
                <input
                  id="in-stock-filter"
                  name="in-stock-filter"
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#071A4A]"
                />
                <span>{t(locale, "inStockOnly")}</span>
              </label>

              <select
                id="sort-select"
                name="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label={t(locale, "sortLabel")}
                className="h-10 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink focus:border-navy focus:outline-none"
              >
                <option value="featured">{t(locale, "sortFeatured")}</option>
                <option value="price-asc">{t(locale, "sortPriceAsc")}</option>
                <option value="price-desc">{t(locale, "sortPriceDesc")}</option>
                <option value="newest">{t(locale, "sortNewest")}</option>
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                    setInStockOnly(false);
                  }}
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-signal-red/40 bg-surface px-3.5 text-xs font-semibold text-signal-red transition-colors hover:bg-signal-red hover:text-white"
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  {t(locale, "reset")}
                </button>
              )}
            </div>
          </div>

          {activeCategories.length > 0 && (
            <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`h-10 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                  selectedCategory === "all"
                    ? "border-[#071A4A] bg-[#071A4A] text-white dark:border-navy dark:bg-navy"
                    : "border-line bg-surface text-ink-secondary hover:border-navy hover:text-ink"
                }`}
              >
                {t(locale, "allCategories")}
              </button>
              {activeCategories.map((cat) => {
                const name = locale === "ar" && cat.nameAr ? cat.nameAr : cat.name;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`h-10 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                      active
                        ? "border-[#071A4A] bg-[#071A4A] text-white dark:border-navy dark:bg-navy"
                        : "border-line bg-surface text-ink-secondary hover:border-navy hover:text-ink"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}

          {visibleProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-20 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-inset text-ink-muted">
                <ShoppingBag size={24} strokeWidth={1.5} />
              </div>
              <p className="text-base font-semibold text-ink">{t(locale, "productsEmptyTitle")}</p>
              <p className="mt-1.5 max-w-sm text-sm text-ink-muted">
                {t(locale, "productsEmptyBody")}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                {visibleProducts.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 4} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div ref={sentinelRef} className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => Math.min(filteredProducts.length, prev + BATCH_SIZE))
                    }
                    className="h-12 rounded-xl border border-navy bg-surface px-6 text-sm font-semibold text-navy transition-colors hover:bg-navy hover:text-white"
                  >
                    {t(locale, "loadMore")}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
