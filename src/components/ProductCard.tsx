"use client";

import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { CachedImage } from "./CachedImage";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart, categoryById, locale } = useStore();
  const category = categoryById.get(product.categoryId);
  const outOfStock = product.stock <= 0;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  const displayName = locale === "ar" && product.nameAr ? product.nameAr : product.name;
  const displayCategory =
    category && (locale === "ar" && category.nameAr ? category.nameAr : category.name);

  return (
    <article className="card-interactive group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface soft-shadow hover:border-navy">
      <Link href={`/product/${product.slug}`} className="relative block border-b border-line">
        {product.imageUrl ? (
          <CachedImage
            src={product.imageUrl}
            alt={displayName}
            priority={priority}
            aspectClass="aspect-square"
          />
        ) : (
          <div className="flex aspect-square items-center justify-center bg-inset text-ink-muted">
            <ShoppingBag size={32} strokeWidth={1.25} />
          </div>
        )}
        {discountPct > 0 && (
          <span className="absolute start-3 top-3 rounded-lg bg-signal-red px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white shadow-sm">
            -{discountPct}%
          </span>
        )}
        {outOfStock && (
          <span className="absolute end-3 top-3 rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold text-surface">
            {t(locale, "outOfStock")}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {displayCategory && (
          <span className="text-xs font-medium text-ink-muted">{displayCategory}</span>
        )}

        <Link
          href={`/product/${product.slug}`}
          className="mt-1 line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-snug text-ink transition-colors group-hover:text-navy sm:text-[15px]"
        >
          {displayName}
        </Link>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-base font-semibold tabular-nums text-ink sm:text-lg">
                {formatMoney(product.price, locale)}
              </span>
              {product.compareAtPrice && (
                <span className="font-mono text-xs tabular-nums text-ink-muted line-through">
                  {formatMoney(product.compareAtPrice, locale)}
                </span>
              )}
            </div>
            <span
              className={`text-xs font-medium ${
                outOfStock ? "text-signal-red" : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {outOfStock ? t(locale, "outOfStock") : `${product.stock} ${t(locale, "inStock")}`}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className={`mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
              outOfStock
                ? "cursor-not-allowed border border-line bg-inset text-ink-muted"
                : "bg-[#071A4A] text-white hover:bg-[#0E2C73] dark:bg-navy dark:hover:bg-navy-hover"
            }`}
          >
            <Plus size={16} strokeWidth={2} />
            {outOfStock ? t(locale, "unavailable") : t(locale, "addToCart")}
          </button>
        </div>
      </div>
    </article>
  );
}
