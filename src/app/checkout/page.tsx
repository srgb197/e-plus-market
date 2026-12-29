"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { Header } from "@/components/Header";
import { useStore } from "@/lib/store";
import { formatMoney } from "@/lib/seed-data";
import type { Order } from "@/lib/types";

export default function CheckoutPage() {
  const { cart, cartSubtotal, placeOrder } = useStore();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<Order["paymentMethod"]>("Card");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const shipping = cartSubtotal >= 100 || cartSubtotal === 0 ? 0 : 6.5;
  const total = cartSubtotal + shipping;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim() || !shippingCity.trim() || !shippingAddress.trim()) {
      setError("Please complete all required shipping fields.");
      return;
    }
    setError("");
    const order = placeOrder({
      customerName,
      customerEmail,
      shippingCity,
      shippingAddress,
      paymentMethod,
    });
    setPlacedOrder(order);
  };

  if (placedOrder) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
          <div className="border border-line bg-surface p-8">
            <div className="flex items-center gap-3 text-[#166534]">
              <CheckCircle2 size={22} strokeWidth={1.5} />
              <span className="font-mono text-xs font-medium">Order confirmed</span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink">
              Order {placedOrder.orderNumber} recorded
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Inventory has been updated and the order is queued in the admin panel under{" "}
              <span className="font-medium text-ink">Pending</span>.
            </p>

            <dl className="mt-6 divide-y divide-line border border-line bg-background text-sm">
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">Customer</dt>
                <dd className="text-ink">{placedOrder.customerName}</dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">Destination</dt>
                <dd className="text-ink">{placedOrder.shippingCity}</dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">Payment</dt>
                <dd className="text-ink">{placedOrder.paymentMethod}</dd>
              </div>
              <div className="flex justify-between px-4 py-3 font-medium">
                <dt className="text-ink">Total</dt>
                <dd className="font-mono tabular-nums text-navy">{formatMoney(placedOrder.total)}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="flex h-10 items-center rounded-[4px] bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover"
              >
                Continue shopping
              </Link>
              <Link
                href="/admin"
                className="flex h-10 items-center rounded-[4px] border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-background"
              >
                View in admin panel
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-navy">
          <ArrowLeft size={15} strokeWidth={1.5} />
          Back to storefront
        </Link>

        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-ink">Checkout</h1>

        {cart.length === 0 ? (
          <div className="mt-6 border border-line bg-surface p-10 text-center">
            <p className="text-sm text-ink-secondary">Your cart is empty.</p>
            <Link
              href="/"
              className="mt-4 inline-flex h-10 items-center rounded-[4px] bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
              <div className="border border-line bg-surface p-6">
                <h2 className="text-sm font-medium text-ink">Shipping details</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">Full name</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Rami Haddad"
                      className="h-10 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">Email</label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="h-10 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">City</label>
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Amman"
                      className="h-10 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">Street address</label>
                    <input
                      type="text"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="14 Main Street, Apt 4"
                      className="h-10 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border border-line bg-surface p-6">
                <h2 className="text-sm font-medium text-ink">Payment method</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(["Card", "Cash on delivery", "Wallet"] as Order["paymentMethod"][]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`h-11 rounded-[4px] border px-3 text-sm font-medium transition-colors ${
                        paymentMethod === method
                          ? "border-navy bg-navy text-white"
                          : "border-line bg-background text-ink-secondary hover:border-navy hover:text-ink"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="border border-signal-red bg-[#FDEEEF] px-4 py-3 text-sm text-signal-red">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center rounded-[4px] bg-signal-red text-sm font-medium text-white transition-colors hover:bg-signal-red-hover"
              >
                Place order — {formatMoney(total)}
              </button>
            </form>

            <aside className="lg:col-span-5">
              <div className="border border-line bg-surface p-6">
                <h2 className="border-b border-line pb-3 text-sm font-medium text-ink">
                  Order summary ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                <ul className="divide-y divide-line">
                  {cart.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{item.name}</p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono tabular-nums text-ink">
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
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
                    <span className="font-mono tabular-nums text-navy">{formatMoney(total)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-xs text-ink-muted">
                  <ShieldCheck size={14} strokeWidth={1.5} className="text-navy" />
                  <span>Orders persist locally and sync to Supabase once connected</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
