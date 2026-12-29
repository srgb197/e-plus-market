"use client";

import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { CachedImage } from "./CachedImage";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/seed-data";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart, categoryById } = useStore();
  const category = categoryById.get(product.categoryId);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 8;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col border border-line bg-surface transition-colors hover:border-navy">
      <Link href={`/product/${product.slug}`} className="relative block border-b border-line">
        <CachedImage
          src={product.imageUrl}
          alt={product.name}
          priority={priority}
          aspectClass="aspect-square"
        />
        {discountPct > 0 && (
          <span className="absolute left-2 top-2 rounded-[2px] bg-signal-red px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white">
            -{discountPct}%
          </span>
        )}
        {outOfStock && (
          <span className="absolute right-2 top-2 rounded-[2px] bg-ink px-2 py-0.5 font-mono text-[11px] text-white">
            Out of stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="truncate">{category?.name ?? product.categoryId}</span>
          <span className="shrink-0 font-mono tabular-nums">{product.sku}</span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-ink transition-colors group-hover:text-navy"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-center gap-2 text-xs text-ink-secondary">
          <span className="flex items-center gap-1 font-mono tabular-nums text-ink">
            <Star size={12} strokeWidth={1.5} className="fill-navy text-navy" />
            {product.rating.toFixed(1)}
          </span>
          <span className="text-ink-muted">·</span>
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {product.reviewCount} reviews
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-medium tabular-nums text-ink">
                {formatMoney(product.price)}
              </span>
              {product.compareAtPrice && (
                <span className="font-mono text-xs tabular-nums text-ink-muted line-through">
                  {formatMoney(product.compareAtPrice)}
                </span>
              )}
            </div>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                outOfStock
                  ? "text-signal-red"
                  : lowStock
                  ? "text-[#92400E]"
                  : "text-ink-muted"
              }`}
            >
              {outOfStock ? "0 left" : `${product.stock} in stock`}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className={`mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] border text-xs font-medium transition-colors ${
              outOfStock
                ? "cursor-not-allowed border-line bg-inset text-ink-muted"
                : "border-navy bg-surface text-navy hover:bg-navy hover:text-white"
            }`}
          >
            <Plus size={14} strokeWidth={1.5} />
            {outOfStock ? "Unavailable" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
