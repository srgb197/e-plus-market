"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FolderTree,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { AdminChart } from "@/components/AdminChart";
import { useStore } from "@/lib/store";
import { imageCache } from "@/lib/image-cache";
import { DAILY_METRICS, formatMoney } from "@/lib/seed-data";
import type { CacheStats, OrderStatus, Product } from "@/lib/types";

type AdminTab = "overview" | "products" | "categories" | "orders" | "system";

const PAGE_SIZE = 18;
const ORDER_STATUSES: OrderStatus[] = ["Pending", "Packed", "Shipped", "Delivered", "Cancelled"];

interface ProductFormState {
  id?: string;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  summary: string;
  featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  sku: "",
  name: "",
  brand: "",
  categoryId: "electronics",
  price: "49.00",
  compareAtPrice: "",
  stock: "25",
  imageUrl: "",
  summary: "",
  featured: false,
};

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case "Delivered":
      return "bg-[#EEF7F1] text-[#166534] border-[#C6E6D0]";
    case "Shipped":
      return "bg-[#EFF3FA] text-navy border-[#CBD7EB]";
    case "Packed":
      return "bg-[#FDF6E7] text-[#92400E] border-[#F0DCAA]";
    case "Cancelled":
      return "bg-[#FDEEEF] text-signal-red border-[#F5C6CB]";
    default:
      return "bg-inset text-ink-secondary border-line";
  }
}

export default function AdminPage() {
  const {
    products,
    categories,
    orders,
    supabaseReady,
    categoryById,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    updateOrderStatus,
    resetDemoData,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [prodSearch, setProdSearch] = useState("");
  const [prodCategory, setProdCategory] = useState("all");
  const [prodStockFilter, setProdStockFilter] = useState<"all" | "low" | "out">("all");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const [cacheStats, setCacheStats] = useState<CacheStats>({
    memoryEntries: 0,
    cacheApiEntries: 0,
    hits: 0,
    misses: 0,
    avgLoadMs: 0,
    serviceWorkerState: "registering",
  });
  const [warming, setWarming] = useState(false);
  const [statusNotice, setStatusNotice] = useState("");

  const refreshCacheStats = async () => {
    setCacheStats(await imageCache.getStats());
  };

  useEffect(() => {
    void refreshCacheStats();
    const unsub = imageCache.subscribe(() => void refreshCacheStats());
    return unsub;
  }, []);

  const metrics = useMemo(() => {
    const activeSkus = products.filter((p) => p.isActive).length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 8).length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const openOrders = orders.filter((o) => o.status === "Pending" || o.status === "Packed").length;
    const orderRevenue = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((s, o) => s + o.total, 0);
    const chartRevenue14d = DAILY_METRICS.reduce((s, d) => s + d.revenue, 0);
    const inventoryValue = products.reduce((s, p) => s + p.price * p.stock, 0);
    return { activeSkus, lowStock, outOfStock, openOrders, orderRevenue, chartRevenue14d, inventoryValue };
  }, [products, orders]);

  const categoryBreakdown = useMemo(() => {
    return categories.map((cat) => {
      const items = products.filter((p) => p.categoryId === cat.id);
      const units = items.reduce((s, p) => s + p.stock, 0);
      const value = items.reduce((s, p) => s + p.price * p.stock, 0);
      return { ...cat, count: items.length, units, value };
    });
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCategory !== "all" && p.categoryId !== prodCategory) return false;
      if (prodStockFilter === "low" && !(p.stock > 0 && p.stock <= 8)) return false;
      if (prodStockFilter === "out" && p.stock !== 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, prodSearch, prodCategory, prodStockFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [prodSearch, prodCategory, prodStockFilter]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      sku: `EP-NW-${String(2000 + products.length).padStart(4, "0")}`,
      categoryId: categories[0]?.id ?? "electronics",
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setForm({
      id: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId,
      price: p.price.toFixed(2),
      compareAtPrice: p.compareAtPrice ? p.compareAtPrice.toFixed(2) : "",
      stock: String(p.stock),
      imageUrl: p.imageUrl,
      summary: p.summary,
      featured: p.featured,
    });
    setModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.max(0, Number(form.price) || 0);
    const compare = form.compareAtPrice ? Number(form.compareAtPrice) : undefined;
    const stock = Math.max(0, Math.round(Number(form.stock) || 0));
    const sku = form.sku.trim().toUpperCase();
    const name = form.name.trim();
    const brand = form.brand.trim() || "E-Plus";
    if (!sku || !name) return;

    const imageUrl =
      form.imageUrl.trim() ||
      `/api/product-image/${encodeURIComponent(sku)}?cat=${form.categoryId}&name=${encodeURIComponent(
        name
      )}&brand=${encodeURIComponent(brand)}&variant=0`;

    if (form.id) {
      updateProduct(form.id, {
        sku,
        name,
        brand,
        categoryId: form.categoryId,
        price,
        compareAtPrice: compare && compare > price ? compare : undefined,
        stock,
        imageUrl,
        summary: form.summary.trim() || `${brand} ${name}`,
        featured: form.featured,
      });
      setStatusNotice(`Updated ${sku}`);
    } else {
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${sku.toLowerCase()}`;
      addProduct({
        sku,
        slug,
        name,
        brand,
        categoryId: form.categoryId,
        price,
        compareAtPrice: compare && compare > price ? compare : undefined,
        stock,
        rating: 4.6,
        reviewCount: 0,
        imageUrl,
        summary: form.summary.trim() || `${brand} ${name} added via admin panel.`,
        specs: { Brand: brand, SKU: sku, Source: "Admin catalog" },
        featured: form.featured,
        isActive: true,
      });
      setStatusNotice(`Created ${sku}`);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const header = ["SKU", "Name", "Brand", "Category", "Price", "Stock", "Rating"];
    const rows = filteredProducts.map((p) => [
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.brand.replace(/"/g, '""')}"`,
      p.categoryId,
      p.price.toFixed(2),
      String(p.stock),
      p.rating.toFixed(1),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eplus-market-catalog.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWarmCache = async () => {
    setWarming(true);
    const warmed = await imageCache.warmUrls(products.slice(0, 60).map((p) => p.imageUrl));
    await refreshCacheStats();
    setWarming(false);
    setStatusNotice(`Pre-warmed ${warmed} product images into cache`);
  };

  const handleClearCache = async () => {
    await imageCache.clear();
    await refreshCacheStats();
    setStatusNotice("Image cache cleared");
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      slug: newCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: newCatDesc.trim() || "Managed department",
      accentHex: "#071A4A",
      isActive: true,
    });
    setNewCatName("");
    setNewCatDesc("");
    setStatusNotice("Department created");
  };

  const totalRequests = cacheStats.hits + cacheStats.misses;
  const hitRate = totalRequests > 0 ? Math.round((cacheStats.hits / totalRequests) * 100) : 0;
  const maxCatValue = Math.max(...categoryBreakdown.map((c) => c.value), 1);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "categories", label: "Categories", icon: FolderTree },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "system", label: "Cache & backend", icon: Database },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-line px-5">
          <img
            src="/logo.jpg"
            alt="E-Plus Market"
            className="h-9 w-9 rounded-[4px] border border-line object-contain"
          />
          <div className="leading-none">
            <div className="text-sm font-semibold tracking-[-0.01em]">
              <span className="text-navy">E-</span>
              <span className="text-signal-red">Plus</span>
              <span className="ml-1 text-ink">Admin</span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-ink-muted">Operations console</div>
          </div>
        </div>

        <nav className="flex-1 p-3">
          <div className="mb-2 px-3 text-xs text-ink-muted">Workspace</div>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`relative flex h-9 w-full items-center gap-2.5 rounded-[4px] px-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-navy text-white"
                        : "text-ink-secondary hover:bg-background hover:text-ink"
                    }`}
                  >
                    {active && (
                      <span className="absolute bottom-1 left-0 top-1 w-[3px] bg-signal-red" />
                    )}
                    <Icon size={16} strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-line p-4">
          <div className="mb-3 border border-line bg-background p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted">Data source</span>
              <span className="font-mono text-[11px] text-navy">
                {supabaseReady ? "Supabase" : "Local"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Image cache</span>
              <span className="font-mono text-[11px] tabular-nums text-ink">
                {Math.max(cacheStats.memoryEntries, cacheStats.cacheApiEntries)} imgs
              </span>
            </div>
          </div>
          <Link
            href="/"
            className="flex h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-line bg-surface text-xs font-medium text-ink transition-colors hover:border-navy hover:text-navy"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            Back to storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-line text-ink-secondary lg:hidden"
              aria-label="Back to storefront"
            >
              <ArrowLeft size={15} strokeWidth={1.5} />
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-[-0.02em] text-ink">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {statusNotice && (
              <span className="hidden rounded-[4px] border border-line bg-background px-2.5 py-1 font-mono text-xs text-ink-secondary sm:inline-block">
                {statusNotice}
              </span>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-9 items-center gap-1.5 rounded-[4px] bg-signal-red px-3.5 text-xs font-medium text-white transition-colors hover:bg-signal-red-hover"
            >
              <Plus size={14} strokeWidth={1.5} />
              Add product
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="flex overflow-x-auto border-b border-line bg-surface lg:hidden">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 border-b-2 px-4 py-2.5 text-xs font-medium ${
                tab === item.id
                  ? "border-signal-red text-navy"
                  : "border-transparent text-ink-secondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">14-day revenue</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-navy">
                    {formatMoney(metrics.chartRevenue14d)}
                  </div>
                  <div className="mt-1 text-xs text-[#166534]">+14% vs prior 14 days</div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Active catalog SKUs</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
                    {metrics.activeSkus}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    Across {categories.length} departments
                  </div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Open orders</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
                    {metrics.openOrders}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {orders.length} total recorded
                  </div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Stock alerts</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-signal-red">
                    {metrics.lowStock + metrics.outOfStock}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {metrics.outOfStock} out · {metrics.lowStock} low stock
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <section className="border border-line bg-surface p-6 xl:col-span-8">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-medium text-ink">Revenue trend</h2>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Daily gross merchandise volume (peak highlighted in red)
                      </p>
                    </div>
                    <span className="font-mono text-xs text-ink-muted">Dec 16 – Dec 29</span>
                  </div>
                  <AdminChart data={DAILY_METRICS} />
                </section>

                <section className="border border-line bg-surface p-6 xl:col-span-4">
                  <h2 className="text-sm font-medium text-ink">Inventory value by department</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Total {formatMoney(metrics.inventoryValue)}
                  </p>
                  <ul className="mt-5 space-y-4">
                    {categoryBreakdown.map((cat) => (
                      <li key={cat.id}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{cat.name}</span>
                          <span className="font-mono tabular-nums text-ink-secondary">
                            {formatMoney(cat.value)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full bg-inset">
                          <div
                            className="h-full bg-navy"
                            style={{ width: `${Math.max(4, (cat.value / maxCatValue) * 100)}%` }}
                          />
                        </div>
                        <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                          {cat.count} SKUs · {cat.units} units
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <section className="border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-6 py-4">
                  <h2 className="text-sm font-medium text-ink">Recent orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab("orders")}
                    className="text-xs font-medium text-navy hover:underline"
                  >
                    Manage all
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-line bg-background text-xs text-ink-muted">
                      <tr>
                        <th className="px-6 py-3 font-medium">Order</th>
                        <th className="px-6 py-3 font-medium">Customer</th>
                        <th className="px-6 py-3 font-medium">City</th>
                        <th className="px-6 py-3 font-medium">Status</th>
                        <th className="px-6 py-3 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.id} className="hover:bg-background/70">
                          <td className="px-6 py-3 font-mono text-xs text-navy">{o.orderNumber}</td>
                          <td className="px-6 py-3 text-ink">{o.customerName}</td>
                          <td className="px-6 py-3 text-ink-secondary">{o.shippingCity}</td>
                          <td className="px-6 py-3">
                            <span
                              className={`inline-block rounded-[2px] border px-2 py-0.5 text-[11px] font-medium ${statusStyle(
                                o.status
                              )}`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-right font-mono text-xs tabular-nums text-ink">
                            {formatMoney(o.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* PRODUCTS */}
          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-surface p-4">
                <div className="flex flex-1 flex-wrap items-center gap-3">
                  <div className="relative min-w-[220px] flex-1 max-w-sm">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                      size={15}
                      strokeWidth={1.5}
                    />
                    <input
                      type="search"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Filter by SKU, name, or brand"
                      className="h-9 w-full rounded-[4px] border border-line bg-background pl-9 pr-3 text-xs text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="h-9 rounded-[4px] border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                  >
                    <option value="all">All departments</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={prodStockFilter}
                    onChange={(e) => setProdStockFilter(e.target.value as "all" | "low" | "out")}
                    className="h-9 rounded-[4px] border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                  >
                    <option value="all">All stock levels</option>
                    <option value="low">Low stock (1–8)</option>
                    <option value="out">Out of stock (0)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-background px-3 text-xs font-medium text-ink transition-colors hover:border-navy hover:text-navy"
                >
                  <Download size={14} strokeWidth={1.5} />
                  Export CSV
                </button>
              </div>

              <div className="border border-line bg-surface">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="border-b border-line bg-background text-xs text-ink-muted">
                      <tr>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">SKU</th>
                        <th className="px-4 py-3 font-medium">Department</th>
                        <th className="px-4 py-3 text-right font-medium">Price</th>
                        <th className="px-4 py-3 text-center font-medium">Stock</th>
                        <th className="px-4 py-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {pagedProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-background/60">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                loading="lazy"
                                className="h-10 w-10 shrink-0 rounded-[2px] border border-line bg-inset object-cover"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-ink">
                                  {p.name}
                                </div>
                                <div className="text-xs text-ink-muted">{p.brand}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary">
                            {p.sku}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-ink-secondary">
                            {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-ink">
                            {formatMoney(p.price)}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateProduct(p.id, { stock: Math.max(0, p.stock - 1) })
                                }
                                className="h-6 w-6 border border-line bg-background font-mono text-xs text-ink hover:border-navy"
                                aria-label="Decrease stock"
                              >
                                -
                              </button>
                              <span
                                className={`w-9 text-center font-mono text-xs tabular-nums ${
                                  p.stock === 0
                                    ? "text-signal-red"
                                    : p.stock <= 8
                                    ? "text-[#92400E]"
                                    : "text-ink"
                                }`}
                              >
                                {p.stock}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateProduct(p.id, { stock: p.stock + 1 })}
                                className="h-6 w-6 border border-line bg-background font-mono text-xs text-ink hover:border-navy"
                                aria-label="Increase stock"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                aria-label={`Edit ${p.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-line text-ink-secondary hover:border-navy hover:text-navy"
                              >
                                <Pencil size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteProduct(p.id);
                                  setStatusNotice(`Deleted ${p.sku}`);
                                }}
                                aria-label={`Delete ${p.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-line text-ink-secondary hover:border-signal-red hover:text-signal-red"
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-line bg-background px-4 py-3 text-xs text-ink-secondary">
                  <span className="font-mono tabular-nums">
                    {filteredProducts.length} products · Page {safePage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex h-8 items-center gap-1 rounded-[4px] border border-line bg-surface px-2.5 disabled:opacity-40"
                    >
                      <ChevronLeft size={14} strokeWidth={1.5} />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="flex h-8 items-center gap-1 rounded-[4px] border border-line bg-surface px-2.5 disabled:opacity-40"
                    >
                      Next
                      <ChevronRight size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {tab === "categories" && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="border border-line bg-surface xl:col-span-8">
                <div className="border-b border-line px-6 py-4 text-sm font-medium text-ink">
                  Departments ({categories.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-line bg-background text-xs text-ink-muted">
                      <tr>
                        <th className="px-6 py-3 font-medium">Name</th>
                        <th className="px-6 py-3 text-right font-medium">SKUs</th>
                        <th className="px-6 py-3 text-right font-medium">Units</th>
                        <th className="px-6 py-3 text-right font-medium">Value</th>
                        <th className="px-6 py-3 text-right font-medium">Visible</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {categoryBreakdown.map((cat) => (
                        <tr key={cat.id}>
                          <td className="px-6 py-3.5">
                            <div className="font-medium text-ink">{cat.name}</div>
                            <div className="text-xs text-ink-muted">{cat.description}</div>
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-ink">
                            {cat.count}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-ink-secondary">
                            {cat.units}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-ink">
                            {formatMoney(cat.value)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => updateCategory(cat.id, { isActive: !cat.isActive })}
                              className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-medium ${
                                cat.isActive
                                  ? "border-[#C6E6D0] bg-[#EEF7F1] text-[#166534]"
                                  : "border-line bg-inset text-ink-muted"
                              }`}
                            >
                              {cat.isActive ? "Active" : "Hidden"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <form onSubmit={handleAddCategory} className="h-fit border border-line bg-surface p-6 xl:col-span-4">
                <h2 className="text-sm font-medium text-ink">Add department</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">Name</label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Office Supplies"
                      className="h-10 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-ink-secondary">Description</label>
                    <textarea
                      rows={3}
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      placeholder="Notebooks, pens, desk organizers, and paper"
                      className="w-full rounded-[4px] border border-line bg-background p-3 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 w-full rounded-[4px] bg-navy text-sm font-medium text-white hover:bg-navy-hover"
                  >
                    Create department
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 border border-line bg-surface p-3">
                <button
                  type="button"
                  onClick={() => setOrderFilter("all")}
                  className={`h-8 rounded-[4px] border px-3 text-xs font-medium ${
                    orderFilter === "all"
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-background text-ink-secondary"
                  }`}
                >
                  All ({orders.length})
                </button>
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setOrderFilter(s)}
                    className={`h-8 rounded-[4px] border px-3 text-xs font-medium ${
                      orderFilter === s
                        ? "border-navy bg-navy text-white"
                        : "border-line bg-background text-ink-secondary"
                    }`}
                  >
                    {s} ({orders.filter((o) => o.status === s).length})
                  </button>
                ))}
              </div>

              <div className="border border-line bg-surface">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-line bg-background text-xs text-ink-muted">
                      <tr>
                        <th className="px-6 py-3 font-medium">Order</th>
                        <th className="px-6 py-3 font-medium">Customer</th>
                        <th className="px-6 py-3 font-medium">Items</th>
                        <th className="px-6 py-3 font-medium">Payment</th>
                        <th className="px-6 py-3 text-right font-medium">Total</th>
                        <th className="px-6 py-3 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-6 py-3.5 font-mono text-xs text-navy">
                            {o.orderNumber}
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="text-sm font-medium text-ink">{o.customerName}</div>
                            <div className="text-xs text-ink-muted">
                              {o.shippingCity} · {o.customerEmail}
                            </div>
                          </td>
                          <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-ink-secondary">
                            {o.items.reduce((s, i) => s + i.quantity, 0)} units
                          </td>
                          <td className="px-6 py-3.5 text-xs text-ink-secondary">
                            {o.paymentMethod}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-ink">
                            {formatMoney(o.total)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <select
                              value={o.status}
                              onChange={(e) =>
                                updateOrderStatus(o.id, e.target.value as OrderStatus)
                              }
                              className={`h-8 rounded-[4px] border px-2 text-xs font-medium focus:outline-none ${statusStyle(
                                o.status
                              )}`}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SYSTEM / CACHE */}
          {tab === "system" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Cache API entries</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-navy">
                    {cacheStats.cacheApiEntries}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">Cap: 450 images (LRU)</div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Memory LRU entries</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
                    {cacheStats.memoryEntries}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">Instant re-mount hits</div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Session hit rate</div>
                  <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
                    {hitRate}%
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                    {cacheStats.hits} hits · {cacheStats.misses} fetches
                  </div>
                </div>
                <div className="border border-line bg-surface p-5">
                  <div className="text-xs text-ink-muted">Service worker</div>
                  <div className="mt-2 font-mono text-xl font-medium text-ink">
                    {cacheStats.serviceWorkerState}
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                    Avg fetch: {cacheStats.avgLoadMs} ms
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="border border-line bg-surface p-6">
                  <h2 className="text-sm font-medium text-ink">Image cache controls</h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Images use immutable 1-year edge headers (
                    <code className="font-mono text-xs text-ink">vercel.json</code> +{" "}
                    <code className="font-mono text-xs text-ink">next.config.ts</code>) combined
                    with a persistent Service Worker cache (
                    <code className="font-mono text-xs text-ink">/sw.js</code>).
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={warming}
                      onClick={handleWarmCache}
                      className="flex h-10 items-center gap-2 rounded-[4px] bg-navy px-4 text-sm font-medium text-white hover:bg-navy-hover disabled:opacity-50"
                    >
                      <RefreshCw size={14} strokeWidth={1.5} className={warming ? "animate-spin" : ""} />
                      {warming ? "Warming…" : "Pre-warm top 60 images"}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCache}
                      className="h-10 rounded-[4px] border border-line bg-background px-4 text-sm font-medium text-ink hover:border-signal-red hover:text-signal-red"
                    >
                      Clear image cache
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setStatusNotice("Reset demo catalog to 360 SKUs");
                      }}
                      className="h-10 rounded-[4px] border border-line bg-background px-4 text-sm font-medium text-ink-secondary hover:border-navy hover:text-ink"
                    >
                      Reset demo data
                    </button>
                  </div>
                </section>

                <section className="border border-line bg-surface p-6">
                  <h2 className="text-sm font-medium text-ink">Supabase & Vercel status</h2>
                  <dl className="mt-4 divide-y divide-line border border-line bg-background text-xs">
                    <div className="flex justify-between px-4 py-3">
                      <dt className="text-ink-muted">Supabase connection</dt>
                      <dd className="font-mono text-ink">
                        {supabaseReady ? "Connected via .env.local" : "Local mode (add .env.local)"}
                      </dd>
                    </div>
                    <div className="flex justify-between px-4 py-3">
                      <dt className="text-ink-muted">Database schema</dt>
                      <dd className="font-mono text-ink">supabase/schema.sql</dd>
                    </div>
                    <div className="flex justify-between px-4 py-3">
                      <dt className="text-ink-muted">Edge cache rules</dt>
                      <dd className="font-mono text-ink">vercel.json · next.config.ts</dd>
                    </div>
                    <div className="flex justify-between px-4 py-3">
                      <dt className="text-ink-muted">CDN optimization target</dt>
                      <dd className="font-mono text-ink">360+ SKUs · 1,000+ DAU</dd>
                    </div>
                  </dl>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-ink/45" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto border border-line bg-surface"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-base font-medium text-ink">
                {form.id ? "Edit product" : "Create product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-line text-ink-secondary"
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">SKU</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 font-mono text-xs text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Department</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-ink-secondary">Product name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Stock quantity</label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 font-mono text-xs text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 font-mono text-xs text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Compare-at price</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.compareAtPrice}
                  onChange={(e) => setForm((f) => ({ ...f, compareAtPrice: e.target.value }))}
                  placeholder="Optional"
                  className="h-9 w-full rounded-[4px] border border-line bg-background px-3 font-mono text-xs text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-ink-secondary">
                  Image URL or upload file
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="Leave blank for auto-generated SKU card"
                    className="h-9 flex-1 rounded-[4px] border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <label className="flex h-9 cursor-pointer items-center rounded-[4px] border border-line bg-surface px-3 text-xs font-medium text-ink hover:border-navy">
                    Upload
                    <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-ink-secondary">Summary</label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  className="w-full rounded-[4px] border border-line bg-background p-3 text-xs text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-navy"
                />
                Feature on storefront hero
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-line bg-background px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-[4px] border border-line bg-surface px-4 text-xs font-medium text-ink-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-[4px] bg-navy px-4 text-xs font-medium text-white hover:bg-navy-hover"
              >
                {form.id ? "Save changes" : "Create product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
