"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { LayoutDashboard, Search, ShoppingCart, X } from "lucide-react";
import { useStore } from "@/lib/store";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  showSearch?: boolean;
}

export function Header({ searchQuery = "", onSearchChange, showSearch = false }: HeaderProps) {
  const { cartCount, setCartOpen, categories } = useStore();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!showSearch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSearch]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy">
          <div className="h-10 w-10 overflow-hidden rounded-[4px] border border-line bg-white">
            <img
              src="/logo.jpg"
              alt="E-Plus Market"
              className="h-full w-full object-contain"
              width={40}
              height={40}
            />
          </div>
          <div className="leading-none">
            <div className="text-[17px] font-semibold tracking-[-0.02em]">
              <span className="text-navy">E-</span>
              <span className="text-signal-red">Plus</span>
              <span className="ml-1.5 text-ink">Market</span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-ink-muted">
              {categories.filter((c) => c.isActive).length} departments
            </div>
          </div>
        </Link>

        {showSearch ? (
          <div className="relative hidden max-w-xl flex-1 md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              size={16}
              strokeWidth={1.5}
            />
            <input
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search products, brands, or SKU"
              aria-label="Search products"
              className="h-10 w-full rounded-[4px] border border-line bg-background pl-9 pr-14 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-navy focus:bg-surface focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange?.("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-ink-muted hover:text-ink"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[2px] border border-line bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                /
              </kbd>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <nav className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/admin"
            className="flex h-10 items-center gap-2 rounded-[4px] border border-transparent px-3 text-sm font-medium text-ink-secondary transition-colors hover:border-line hover:bg-background hover:text-ink"
          >
            <LayoutDashboard size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-10 items-center gap-2 rounded-[4px] bg-navy px-3.5 text-sm font-medium text-white transition-colors hover:bg-navy-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-red"
          >
            <ShoppingCart size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">Cart</span>
            <span className="ml-0.5 border-l border-white/25 pl-2 font-mono text-xs tabular-nums">
              {cartCount}
            </span>
          </button>
        </nav>
      </div>
      {showSearch && (
        <div className="border-t border-line px-4 py-2 md:hidden">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              size={16}
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search products, brands, or SKU"
              aria-label="Search products"
              className="h-9 w-full rounded-[4px] border border-line bg-background pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-navy focus:bg-surface focus:outline-none"
            />
          </div>
        </div>
      )}
    </header>
  );
}
