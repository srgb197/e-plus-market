"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_CATEGORIES, INITIAL_ORDERS, INITIAL_PRODUCTS } from "./seed-data";
import { generateUniqueSku } from "./format";
import { getShippingFeeByProvince } from "./jordan";
import { imageCache } from "./image-cache";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase/client";
import type {
  CartItem,
  Category,
  Locale,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Theme,
} from "./types";

const STORAGE_KEYS = {
  products: "eplus_products_v2",
  categories: "eplus_categories_v2",
  orders: "eplus_orders_v2",
  cart: "eplus_cart_v2",
  locale: "eplus_locale_v2",
  theme: "eplus_theme_v2",
};

interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  provinceId: string;
  provinceName: string;
  shippingCity?: string;
  shippingAddress?: string;
  locationLat?: number;
  locationLng?: number;
  mapsUrl: string;
  paymentMethod: PaymentMethod;
  cliqSenderName?: string;
  cliqProofImage?: string;
}

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  orders: Order[];
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  hydrated: boolean;
  supabaseReady: boolean;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  productById: Map<string, Product>;
  productBySlug: Map<string, Product>;
  categoryById: Map<string, Category>;
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => Order;
  addProduct: (
    product: Omit<Product, "id" | "updatedAt" | "sku"> & { sku?: string }
  ) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (category: Omit<Category, "id" | "sortOrder">) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  resetDatabaseEmpty: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<Theme>("light");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProducts(safeRead<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS));
    setCategories(safeRead<Category[]>(STORAGE_KEYS.categories, INITIAL_CATEGORIES));
    setOrders(safeRead<Order[]>(STORAGE_KEYS.orders, INITIAL_ORDERS));
    setCart(safeRead<CartItem[]>(STORAGE_KEYS.cart, []));
    const savedLocale = safeRead<Locale>(STORAGE_KEYS.locale, "en");
    const savedTheme = safeRead<Theme>(STORAGE_KEYS.theme, "light");
    setLocale(savedLocale === "ar" ? "ar" : "en");
    setTheme(savedTheme === "dark" ? "dark" : "light");
    setHydrated(true);
    imageCache.registerServiceWorker();
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.locale, JSON.stringify(locale));
      } catch {
        // Ignore
      }
    }
  }, [locale, hydrated]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
      } catch {
        // Ignore
      }
    }
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore quota exceeded
    }
  }, [products, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
    } catch {
      // Ignore quota exceeded
    }
  }, [categories, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // Ignore quota exceeded
    }
  }, [orders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore quota exceeded
    }
  }, [cart, hydrated]);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === "en" ? "ar" : "en"));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const productBySlug = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.slug, p);
    return map;
  }, [products]);

  const categoryById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const addToCart = useCallback((product: Product, quantity = 1) => {
    if (product.stock <= 0) return;
    const heroImage = product.images?.[0] || product.imageUrl || "";
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          nameAr: product.nameAr,
          brand: product.brand,
          price: product.price,
          imageUrl: heroImage,
          quantity: Math.min(product.stock, quantity),
        },
      ];
    });
    setCartOpen(true);
  }, []);

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const stockLimit = productById.get(productId)?.stock ?? 99;
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.min(stockLimit, quantity) } : i
        )
      );
    },
    [productById]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order => {
      const subtotal = Math.round(cart.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
      const shipping = getShippingFeeByProvince(input.provinceId);
      const total = Math.round((subtotal + shipping) * 100) / 100;
      const nextNum = 1001 + orders.length;
      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `EP-${nextNum}`,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail?.trim() || undefined,
        provinceId: input.provinceId,
        provinceName: input.provinceName,
        shippingCity: input.shippingCity?.trim() || undefined,
        shippingAddress: input.shippingAddress?.trim() || undefined,
        locationLat: input.locationLat,
        locationLng: input.locationLng,
        mapsUrl: input.mapsUrl.trim(),
        status: "Pending",
        subtotal,
        shipping,
        total,
        paymentMethod: input.paymentMethod,
        cliqSenderName: input.cliqSenderName?.trim() || undefined,
        cliqProofImage: input.cliqProofImage || undefined,
        items: cart.map((i) => ({
          productId: i.productId,
          sku: productById.get(i.productId)?.sku ?? "EP-AUTO",
          name: i.name,
          unitPrice: i.price,
          quantity: i.quantity,
        })),
        createdAt: new Date().toISOString(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setProducts((prev) =>
        prev.map((p) => {
          const ordered = cart.find((i) => i.productId === p.id);
          if (!ordered) return p;
          return {
            ...p,
            stock: Math.max(0, p.stock - ordered.quantity),
            updatedAt: new Date().toISOString(),
          };
        })
      );
      setCart([]);

      const sb = getSupabaseBrowserClient();
      if (sb) {
        void sb.from("orders").insert({
          id: newOrder.id,
          order_number: newOrder.orderNumber,
          customer_name: newOrder.customerName,
          customer_phone: newOrder.customerPhone,
          customer_email: newOrder.customerEmail ?? "",
          shipping_city: newOrder.provinceName,
          shipping_address: newOrder.shippingAddress ?? "",
          location_lat: newOrder.locationLat ?? null,
          location_lng: newOrder.locationLng ?? null,
          maps_url: newOrder.mapsUrl,
          status: newOrder.status,
          subtotal: newOrder.subtotal,
          shipping: newOrder.shipping,
          total: newOrder.total,
          payment_method: newOrder.paymentMethod,
          cliq_alias: newOrder.cliqSenderName ?? null,
        });
      }

      return newOrder;
    },
    [cart, orders.length, productById]
  );

  // Silent backend SKU uniqueness guarantee + hero image sync
  const addProduct = useCallback(
    (product: Omit<Product, "id" | "updatedAt" | "sku"> & { sku?: string }): Product => {
      const imgs = (product.images ?? (product.imageUrl ? [product.imageUrl] : [])).filter(Boolean);
      const heroImage = imgs[0] ?? product.imageUrl ?? "";
      let created!: Product;
      setProducts((prev) => {
        const existingSkus = new Set(prev.map((p) => p.sku.trim().toUpperCase()));
        let resolvedSku = (product.sku || "").trim().toUpperCase();
        if (!resolvedSku || existingSkus.has(resolvedSku)) {
          resolvedSku = generateUniqueSku(prev, product.categoryId || product.name);
        }
        const safeSlug = `${product.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "item"}-${Date.now().toString(36)}`;
        created = {
          ...product,
          images: imgs,
          imageUrl: heroImage,
          id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sku: resolvedSku,
          slug: product.slug || safeSlug,
          updatedAt: new Date().toISOString(),
        };
        return [created, ...prev];
      });
      return created;
    },
    []
  );

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        let nextSku = p.sku;
        if (patch.sku !== undefined) {
          const desired = patch.sku.trim().toUpperCase();
          const collides = prev.some(
            (other) => other.id !== id && other.sku.trim().toUpperCase() === desired
          );
          nextSku = !desired || collides ? generateUniqueSku(prev, p.categoryId || p.name) : desired;
        }
        const nextImages = patch.images !== undefined ? patch.images.filter(Boolean) : p.images;
        const nextHero = nextImages && nextImages.length > 0 ? nextImages[0] : patch.imageUrl ?? p.imageUrl;
        return {
          ...p,
          ...patch,
          images: nextImages,
          imageUrl: nextHero,
          sku: nextSku,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.productId !== id));
  }, []);

  const addCategory = useCallback(
    (category: Omit<Category, "id" | "sortOrder">): Category => {
      const baseSlug =
        category.slug
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-|-$/g, "") || `cat-${Date.now().toString(36)}`;
      const exists = categories.some((c) => c.id === baseSlug);
      const id = exists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
      const created: Category = {
        ...category,
        id,
        slug: id,
        sortOrder: categories.length + 1,
      };
      setCategories((prev) => [...prev, created]);
      return created;
    },
    [categories]
  );

  const updateCategory = useCallback((id: string, patch: Partial<Category>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  const resetDatabaseEmpty = useCallback(() => {
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setCart([]);
    [
      STORAGE_KEYS.products,
      STORAGE_KEYS.categories,
      STORAGE_KEYS.orders,
      STORAGE_KEYS.cart,
      "eplus_products_v1",
      "eplus_categories_v1",
      "eplus_orders_v1",
      "eplus_cart_v1",
    ].forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    });
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      products,
      categories,
      orders,
      cart,
      cartOpen,
      setCartOpen,
      hydrated,
      supabaseReady: isSupabaseConfigured,
      locale,
      setLocale,
      toggleLocale,
      theme,
      setTheme,
      toggleTheme,
      productById,
      productBySlug,
      categoryById,
      cartCount,
      cartSubtotal,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      placeOrder,
      addProduct,
      updateProduct,
      deleteProduct,
      addCategory,
      updateCategory,
      deleteCategory,
      updateOrderStatus,
      resetDatabaseEmpty,
    }),
    [
      products,
      categories,
      orders,
      cart,
      cartOpen,
      hydrated,
      locale,
      toggleLocale,
      theme,
      toggleTheme,
      productById,
      productBySlug,
      categoryById,
      cartCount,
      cartSubtotal,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      placeOrder,
      addProduct,
      updateProduct,
      deleteProduct,
      addCategory,
      updateCategory,
      deleteCategory,
      updateOrderStatus,
      resetDatabaseEmpty,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
