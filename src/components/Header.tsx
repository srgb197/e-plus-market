"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Languages, Moon, Search, ShoppingCart, Sun, User, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/i18n";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  showSearch?: boolean;
}

export function Header({ searchQuery = "", onSearchChange, showSearch = false }: HeaderProps) {
  const { cartCount, setCartOpen, locale, toggleLocale, theme, toggleTheme } = useStore();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!showSearch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSearch]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-navy"
        >
          <div className="h-11 w-11 overflow-hidden rounded-xl border border-line bg-white p-0.5 shadow-sm">
            <img
              src="/logo.jpg?v=3"
              alt="E-Plus Market"
              className="h-full w-full rounded-[10px] object-contain"
              width={44}
              height={44}
            />
          </div>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-[-0.02em] sm:text-lg">
              <span className="text-[#071A4A] dark:text-white">E-</span>
              <span className="text-signal-red">Plus</span>
              <span className="ms-1 text-ink">Market</span>
            </div>
            <div className="hidden text-[11px] font-medium text-ink-muted sm:block">
              {t(locale, "brandSub")}
            </div>
          </div>
        </Link>

        {showSearch ? (
          <div className="relative hidden max-w-md flex-1 md:block lg:max-w-lg">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
              size={16}
              strokeWidth={1.75}
            />
            <input
              id="header-search"
              name="search"
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={t(locale, "searchPlaceholder")}
              aria-label={t(locale, "searchPlaceholder")}
              className="h-11 w-full rounded-xl border border-line bg-background ps-10 pe-10 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-navy focus:bg-surface focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange?.("")}
                aria-label="Clear search"
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <nav className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-background px-3 text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy sm:h-11"
          >
            <Languages size={15} strokeWidth={1.75} />
            <span>{t(locale, "langSwitch")}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-background text-ink transition-colors hover:border-navy hover:text-navy sm:h-11 sm:w-11"
          >
            {theme === "dark" ? (
              <Sun size={16} strokeWidth={1.75} />
            ) : (
              <Moon size={16} strokeWidth={1.75} />
            )}
          </button>

          <Link
            href="/account"
            aria-label={user ? user.fullName || user.email : "Account"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-background text-ink transition-colors hover:border-navy hover:text-navy sm:h-11 sm:w-11"
          >
            <User size={16} strokeWidth={1.75} className={user?.emailVerified ? "text-emerald-600 dark:text-emerald-400" : ""} />
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#071A4A] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E2C73] dark:bg-navy dark:hover:bg-navy-hover sm:h-11 sm:px-4"
          >
            <ShoppingCart size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">{t(locale, "cart")}</span>
            <span className="border-s border-white/25 ps-2 font-mono text-xs tabular-nums">
              {cartCount}
            </span>
          </button>
        </nav>
      </div>

      {showSearch && (
        <div className="border-t border-line px-4 py-2.5 md:hidden">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
              size={16}
              strokeWidth={1.75}
            />
            <input
              id="mobile-search"
              name="mobile-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={t(locale, "searchPlaceholder")}
              aria-label={t(locale, "searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-line bg-background ps-10 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-navy focus:bg-surface focus:outline-none"
            />
          </div>
        </div>
      )}
    </header>
  );
}
