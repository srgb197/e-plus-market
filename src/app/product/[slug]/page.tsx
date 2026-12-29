"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CachedImage } from "@/components/CachedImage";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const { productBySlug, categoryById, products, addToCart, locale } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const product = slug ? productBySlug.get(slug) : undefined;

  const gallery = useMemo(() => {
    if (!product) return [];
    const list = product.images && product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];
    return list.filter(Boolean);
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.isActive && p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-line bg-surface p-12 text-center soft-shadow">
            <h1 className="text-xl font-bold text-ink">{t(locale, "productNotFound")}</h1>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#071A4A] px-5 text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
            >
              <ArrowLeft size={16} strokeWidth={1.75} className="rtl:rotate-180" />
              {t(locale, "backToStore")}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const category = categoryById.get(product.categoryId);
  const outOfStock = product.stock <= 0;
  const displayName = locale === "ar" && product.nameAr ? product.nameAr : product.name;
  const displaySummary =
    locale === "ar" && product.summaryAr ? product.summaryAr : product.summary;
  const displayCategory =
    category && (locale === "ar" && category.nameAr ? category.nameAr : category.name);
  const heroImg = gallery[Math.min(activeImageIdx, Math.max(gallery.length - 1, 0))] || "";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-navy"
        >
          <ArrowLeft size={16} strokeWidth={1.75} className="rtl:rotate-180" />
          {t(locale, "backToStore")}
        </Link>

        <section className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface p-3 soft-shadow sm:p-4">
              {heroImg ? (
                <CachedImage
                  src={heroImg}
                  alt={displayName}
                  priority
                  aspectClass="aspect-square"
                  className="rounded-xl"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-xl bg-inset text-ink-muted">
                  <ShoppingBag size={40} strokeWidth={1.25} />
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-surface transition-all ${
                      idx === activeImageIdx
                        ? "border-signal-red shadow-sm"
                        : "border-line opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${displayName} ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow sm:p-8">
              {displayCategory && (
                <span className="text-xs font-semibold text-signal-red">{displayCategory}</span>
              )}

              <h1 className="mt-2 text-2xl font-bold leading-tight tracking-[-0.02em] text-ink sm:text-3xl">
                {displayName}
              </h1>

              {product.brand && <p className="mt-2 text-sm text-ink-muted">{product.brand}</p>}

              <div className="mt-6 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-bold tabular-nums text-ink">
                  {formatMoney(product.price, locale)}
                </span>
                {product.compareAtPrice && (
                  <span className="font-mono text-base tabular-nums text-ink-muted line-through">
                    {formatMoney(product.compareAtPrice, locale)}
                  </span>
                )}
              </div>

              {displaySummary && (
                <p className="mt-5 text-sm leading-7 text-ink-secondary">{displaySummary}</p>
              )}

              <div className="mt-5 flex items-center gap-2 text-sm font-medium">
                <Check
                  size={16}
                  strokeWidth={2}
                  className={outOfStock ? "text-signal-red" : "text-emerald-600 dark:text-emerald-400"}
                />
                <span className={outOfStock ? "text-signal-red" : "text-emerald-700 dark:text-emerald-400"}>
                  {outOfStock
                    ? t(locale, "outOfStock")
                    : `${product.stock} ${t(locale, "inStock")}`}
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
                <div className="flex h-12 w-fit items-center overflow-hidden rounded-xl border border-line bg-background">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-11 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-40"
                  >
                    <Minus size={15} strokeWidth={1.75} />
                  </button>
                  <span className="w-11 text-center font-mono text-sm font-semibold tabular-nums text-ink">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-full w-11 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-40"
                  >
                    <Plus size={15} strokeWidth={1.75} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product, quantity)}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-signal-red px-6 text-sm font-semibold text-white transition-colors hover:bg-signal-red-hover disabled:cursor-not-allowed disabled:bg-inset disabled:text-ink-muted"
                >
                  {outOfStock
                    ? t(locale, "outOfStock")
                    : `${t(locale, "addToCart")} — ${formatMoney(product.price * quantity, locale)}`}
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-line pt-5 text-xs font-medium text-ink-secondary sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Truck size={16} strokeWidth={1.75} className="text-navy" />
                  <span>{t(locale, "deliveryPerk")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} strokeWidth={1.75} className="text-navy" />
                  <span>{t(locale, "returnPerk")}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <h2 className="text-xl font-bold text-ink">{t(locale, "moreInCategory")}</h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
