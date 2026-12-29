"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, ShieldCheck, Star, Truck } from "lucide-react";
import { Header } from "@/components/Header";
import { CachedImage } from "@/components/CachedImage";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/seed-data";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const { productBySlug, categoryById, products, addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);

  const product = slug ? productBySlug.get(slug) : undefined;

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.isActive && p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="border border-line bg-surface p-12 text-center">
            <h1 className="text-lg font-medium text-ink">Product not found</h1>
            <p className="mt-2 text-sm text-ink-muted">
              This SKU may have been removed or renamed in the admin panel.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-[4px] bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover"
            >
              <ArrowLeft size={15} strokeWidth={1.5} />
              Back to storefront
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const category = categoryById.get(product.categoryId);
  const outOfStock = product.stock <= 0;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-secondary transition-colors hover:text-navy"
        >
          <ArrowLeft size={15} strokeWidth={1.5} />
          Back to {category?.name ?? "catalog"}
        </Link>

        <section className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="border border-line bg-surface p-4">
              <CachedImage src={product.imageUrl} alt={product.name} priority aspectClass="aspect-square" />
            </div>
          </div>

          <div className="flex flex-col lg:col-span-6">
            <div className="border border-line bg-surface p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <span className="text-xs font-medium text-ink-secondary">
                  {category?.name ?? product.categoryId}
                </span>
                <span className="font-mono text-xs text-ink-muted">{product.sku}</span>
              </div>

              <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-3 flex items-center gap-3 text-sm text-ink-secondary">
                <span className="flex items-center gap-1 font-mono tabular-nums text-ink">
                  <Star size={14} strokeWidth={1.5} className="fill-navy text-navy" />
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-ink-muted">·</span>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {product.reviewCount} verified reviews
                </span>
                <span className="text-ink-muted">·</span>
                <span className="text-xs text-ink-secondary">{product.brand}</span>
              </div>

              <div className="mt-6 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-medium tabular-nums text-navy">
                  {formatMoney(product.price)}
                </span>
                {product.compareAtPrice && (
                  <span className="font-mono text-base tabular-nums text-ink-muted line-through">
                    {formatMoney(product.compareAtPrice)}
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-ink-secondary">{product.summary}</p>

              <div className="mt-6 flex items-center gap-2 text-xs">
                <Check size={14} strokeWidth={1.5} className={outOfStock ? "text-signal-red" : "text-[#166534]"} />
                <span className={outOfStock ? "text-signal-red" : "text-[#166534]"}>
                  {outOfStock ? "Currently out of stock" : `${product.stock} units ready to dispatch`}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-6">
                <div className="flex h-11 items-center border border-line bg-background">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-10 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-40"
                  >
                    <Minus size={14} strokeWidth={1.5} />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums text-ink">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-full w-10 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-40"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product, quantity)}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[4px] bg-signal-red px-6 text-sm font-medium text-white transition-colors hover:bg-signal-red-hover disabled:cursor-not-allowed disabled:bg-inset disabled:text-ink-muted"
                >
                  {outOfStock ? "Out of stock" : `Add to cart — ${formatMoney(product.price * quantity)}`}
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-line pt-5 text-xs text-ink-secondary sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Truck size={15} strokeWidth={1.5} className="text-navy" />
                  <span>Free shipping on orders over $100</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} strokeWidth={1.5} className="text-navy" />
                  <span>30-day verified return policy</span>
                </div>
              </div>
            </div>

            <div className="mt-6 border border-line bg-surface">
              <div className="border-b border-line px-6 py-3.5 text-sm font-medium text-ink">
                Specifications
              </div>
              <dl className="divide-y divide-line text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-6 py-3">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="col-span-2 font-mono text-xs text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14 border-t border-line pt-8">
            <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">
              More in {category?.name ?? "this department"}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
