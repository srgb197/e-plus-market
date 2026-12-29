"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    locale,
  } = useStore();

  if (!cartOpen) return null;

  const shipping = cartSubtotal >= 50 || cartSubtotal === 0 ? 0 : 2.5;
  const total = cartSubtotal + shipping;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, "shoppingCart")}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={() => setCartOpen(false)}
      />
      <aside className="animate-slide-in relative z-10 flex h-full w-full max-w-md flex-col border-s border-line bg-surface shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-5 w-1.5 rounded-sm bg-signal-red" />
            <h2 className="text-base font-semibold text-ink">{t(locale, "shoppingCart")}</h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              ({cart.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-secondary transition-colors hover:bg-background hover:text-ink"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-background text-ink-muted">
                <ShoppingBag size={22} strokeWidth={1.5} />
              </div>
              <p className="text-sm font-semibold text-ink">{t(locale, "emptyCartTitle")}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                {t(locale, "emptyCartBody")}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {cart.map((item) => {
                const displayName = locale === "ar" && item.nameAr ? item.nameAr : item.name;
                return (
                  <li key={item.productId} className="flex gap-4 py-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-inset">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-ink-muted">
                          E+
                        </div>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                          {item.brand && (
                            <p className="mt-0.5 text-xs text-ink-muted">{item.brand}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          aria-label={`Remove ${displayName}`}
                          className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-background hover:text-signal-red"
                        >
                          <Trash2 size={15} strokeWidth={1.75} />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center overflow-hidden rounded-lg border border-line bg-background">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
                          >
                            <Minus size={13} strokeWidth={1.75} />
                          </button>
                          <span className="w-8 text-center font-mono text-xs tabular-nums text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
                          >
                            <Plus size={13} strokeWidth={1.75} />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                          {formatMoney(item.price * item.quantity, locale)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-line bg-background px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>{t(locale, "subtotal")}</span>
                <span className="font-mono tabular-nums text-ink">
                  {formatMoney(cartSubtotal, locale)}
                </span>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <span>{t(locale, "shipping")}</span>
                <span className="font-mono tabular-nums text-ink">
                  {shipping === 0 ? t(locale, "free") : formatMoney(shipping, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-2.5 text-base font-bold text-ink">
                <span>{t(locale, "total")}</span>
                <span className="font-mono tabular-nums">{formatMoney(total, locale)}</span>
              </div>
            </div>
            {cartSubtotal < 50 && (
              <p className="mt-2 text-xs text-ink-muted">{t(locale, "freeShippingHint")}</p>
            )}
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={clearCart}
                className="h-12 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-inset hover:text-ink"
              >
                {t(locale, "clear")}
              </button>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-signal-red text-sm font-semibold text-white transition-colors hover:bg-signal-red-hover"
              >
                {t(locale, "proceedCheckout")}
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
