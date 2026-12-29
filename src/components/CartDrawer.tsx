"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/seed-data";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, cartSubtotal, updateCartQty, removeFromCart, clearCart } =
    useStore();

  if (!cartOpen) return null;

  const shipping = cartSubtotal >= 100 || cartSubtotal === 0 ? 0 : 6.5;
  const total = cartSubtotal + shipping;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-surface">
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-1 bg-signal-red" />
            <h2 className="text-base font-medium text-ink">Shopping cart</h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              ({cart.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-line text-ink-secondary transition-colors hover:bg-background hover:text-ink"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[4px] border border-line bg-background text-ink-muted">
                <ShoppingBag size={20} strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-ink">Your cart is empty</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                Add items from any department to prepare an order.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {cart.map((item) => (
                <li key={item.productId} className="flex gap-4 py-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[4px] border border-line bg-inset">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{item.sku}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-[2px] p-1 text-ink-muted transition-colors hover:bg-background hover:text-signal-red"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-line bg-background">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
                        >
                          <Minus size={13} strokeWidth={1.5} />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-ink-secondary hover:bg-surface hover:text-ink"
                        >
                          <Plus size={13} strokeWidth={1.5} />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-medium tabular-nums text-ink">
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-line bg-background px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-ink">{formatMoney(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-ink">
                  {shipping === 0 ? "Free" : formatMoney(shipping)}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-medium text-ink">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatMoney(total)}</span>
              </div>
            </div>
            {cartSubtotal < 100 && (
              <p className="mt-2 font-mono text-[11px] text-ink-muted">
                Add {formatMoney(100 - cartSubtotal)} more for free shipping
              </p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="h-11 rounded-[4px] border border-line bg-surface px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-inset hover:text-ink"
              >
                Clear
              </button>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-[4px] bg-signal-red text-sm font-medium text-white transition-colors hover:bg-signal-red-hover"
              >
                Proceed to checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
