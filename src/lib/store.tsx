"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_CATEGORIES, INITIAL_ORDERS, INITIAL_PRODUCTS } from "./seed-data";
import { imageCache } from "./image-cache";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase/client";
import type { CartItem, Category, Order, OrderStatus, Product } from "./types";

const STORAGE_KEYS = {
  products: "eplus_products_v1",
  categories: "eplus_categories_v1",
  orders: "eplus_orders_v1",
  cart: "eplus_cart_v1",
};

interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  paymentMethod: Order["paymentMethod"];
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
  addProduct: (product: Omit<Product, "id" | "updatedAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (category: Omit<Category, "id" | "sortOrder">) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  resetDemoData: () => void;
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
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProducts(safeRead<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS));
    setCategories(safeRead<Category[]>(STORAGE_KEYS.categories, INITIAL_CATEGORIES));
    setOrders(safeRead<Order[]>(STORAGE_KEYS.orders, INITIAL_ORDERS));
    setCart(safeRead<CartItem[]>(STORAGE_KEYS.cart, []));
    setHydrated(true);
    imageCache.registerServiceWorker();
  }, []);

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
          sku: product.sku,
          name: product.name,
          brand: product.brand,
          price: product.price,
          imageUrl: product.imageUrl,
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
      const shipping = subtotal >= 100 ? 0 : 6.5;
      const total = Math.round((subtotal + shipping) * 100) / 100;
      const nextNum = 4829 + orders.length;
      const newOrder: Order = {
        id: `ord-${nextNum}`,
        orderNumber: `EP-${nextNum}`,
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim(),
        shippingCity: input.shippingCity.trim(),
        shippingAddress: input.shippingAddress.trim(),
        status: "Pending",
        subtotal,
        shipping,
        total,
        paymentMethod: input.paymentMethod,
        items: cart.map((i) => ({
          productId: i.productId,
          sku: i.sku,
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
          return { ...p, stock: Math.max(0, p.stock - ordered.quantity), updatedAt: new Date().toISOString() };
        })
      );
      setCart([]);

      const sb = getSupabaseBrowserClient();
      if (sb) {
        void sb.from("orders").insert({
          id: newOrder.id,
          order_number: newOrder.orderNumber,
          customer_name: newOrder.customerName,
          customer_email: newOrder.customerEmail,
          shipping_city: newOrder.shippingCity,
          shipping_address: newOrder.shippingAddress,
          status: newOrder.status,
          subtotal: newOrder.subtotal,
          shipping: newOrder.shipping,
          total: newOrder.total,
          payment_method: newOrder.paymentMethod,
        });
      }

      return newOrder;
    },
    [cart, orders.length]
  );

  const addProduct = useCallback((product: Omit<Product, "id" | "updatedAt">): Product => {
    const created: Product = {
      ...product,
      id: `prod-${product.sku.toLowerCase()}-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setProducts((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p))
    );
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.productId !== id));
  }, []);

  const addCategory = useCallback(
    (category: Omit<Category, "id" | "sortOrder">): Category => {
      const id = category.slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
      const created: Category = {
        ...category,
        id,
        slug: id,
        sortOrder: categories.length + 1,
      };
      setCategories((prev) => [...prev, created]);
      return created;
    },
    [categories.length]
  );

  const updateCategory = useCallback((id: string, patch: Partial<Category>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  const resetDemoData = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setOrders(INITIAL_ORDERS);
    setCart([]);
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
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
      updateOrderStatus,
      resetDemoData,
    }),
    [
      products,
      categories,
      orders,
      cart,
      cartOpen,
      hydrated,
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
      updateOrderStatus,
      resetDemoData,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
