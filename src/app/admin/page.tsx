"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  ExternalLink,
  FolderTree,
  Languages,
  LayoutDashboard,
  MapPin,
  Moon,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { imageCache } from "@/lib/image-cache";
import { calcProfitMetrics, formatMoney } from "@/lib/format";
import type { CacheStats, CostMode, OrderStatus, Product } from "@/lib/types";

type AdminTab = "overview" | "products" | "categories" | "orders" | "system";

const PAGE_SIZE = 18;
const ORDER_STATUSES: OrderStatus[] = ["Pending", "Packed", "Shipped", "Delivered", "Cancelled"];

interface ProductFormState {
  id?: string;
  name: string;
  nameAr: string;
  brand: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  costMode: CostMode;
  unitCost: string;
  packageCost: string;
  piecesPerPackage: string;
  stock: string;
  imageUrl: string;
  summary: string;
  summaryAr: string;
  featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  nameAr: "",
  brand: "",
  categoryId: "",
  price: "2.00",
  compareAtPrice: "",
  costMode: "package",
  unitCost: "",
  packageCost: "10.00",
  piecesPerPackage: "6",
  stock: "24",
  imageUrl: "",
  summary: "",
  summaryAr: "",
  featured: false,
};

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800";
    case "Shipped":
      return "bg-blue-50 text-[#071A4A] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800";
    case "Packed":
      return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800";
    case "Cancelled":
      return "bg-red-50 text-signal-red border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800";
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
    locale,
    toggleLocale,
    theme,
    toggleTheme,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    updateOrderStatus,
    resetDatabaseEmpty,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [prodSearch, setProdSearch] = useState("");
  const [prodCategory, setProdCategory] = useState("all");
  const [prodStockFilter, setProdStockFilter] = useState<"all" | "low" | "out">("all");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");

  const [newCatName, setNewCatName] = useState("");
  const [newCatNameAr, setNewCatNameAr] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatImage, setNewCatImage] = useState("");

  const [cacheStats, setCacheStats] = useState<CacheStats>({
    memoryEntries: 0,
    cacheApiEntries: 0,
    hits: 0,
    misses: 0,
    avgLoadMs: 0,
    serviceWorkerState: "registering",
  });
  const [statusNotice, setStatusNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const refreshCacheStats = async () => {
    setCacheStats(await imageCache.getStats());
  };

  useEffect(() => {
    void refreshCacheStats();
    const unsub = imageCache.subscribe(() => void refreshCacheStats());
    return unsub;
  }, []);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice((cur) => (cur === msg ? "" : cur)), 3500);
  };

  const metrics = useMemo(() => {
    const activeSkus = products.filter((p) => p.isActive).length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const openOrders = orders.filter((o) => o.status === "Pending" || o.status === "Packed").length;
    const orderRevenue = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((s, o) => s + o.total, 0);
    const inventoryValue = products.reduce((s, p) => s + p.price * p.stock, 0);
    const potentialProfit = products.reduce((s, p) => {
      const m = calcProfitMetrics({
        sellingPrice: p.price,
        costMode: p.costMode || "unit",
        unitCost: p.unitCost,
        packageCost: p.packageCost,
        piecesPerPackage: p.piecesPerPackage,
      });
      return s + (p.unitCost || p.packageCost ? m.profitPerUnit * p.stock : 0);
    }, 0);
    return { activeSkus, lowStock, outOfStock, openOrders, orderRevenue, inventoryValue, potentialProfit };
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
      if (prodStockFilter === "low" && !(p.stock > 0 && p.stock <= 5)) return false;
      if (prodStockFilter === "out" && p.stock !== 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameAr || "").toLowerCase().includes(q) ||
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

  const liveProfit = useMemo(
    () =>
      calcProfitMetrics({
        sellingPrice: Number(form.price) || 0,
        costMode: form.costMode,
        unitCost: Number(form.unitCost) || 0,
        packageCost: Number(form.packageCost) || 0,
        piecesPerPackage: Number(form.piecesPerPackage) || 1,
      }),
    [form.price, form.costMode, form.unitCost, form.packageCost, form.piecesPerPackage]
  );

  const openCreateModal = () => {
    if (categories.length === 0) {
      setTab("categories");
      flashNotice("Create at least one category first");
      return;
    }
    setFormError("");
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "",
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setFormError("");
    setForm({
      id: p.id,
      name: p.name,
      nameAr: p.nameAr || "",
      brand: p.brand,
      categoryId: p.categoryId,
      price: p.price.toFixed(2),
      compareAtPrice: p.compareAtPrice ? p.compareAtPrice.toFixed(2) : "",
      costMode: p.costMode || "unit",
      unitCost: p.unitCost !== undefined ? String(p.unitCost) : "",
      packageCost: p.packageCost !== undefined ? String(p.packageCost) : "",
      piecesPerPackage: p.piecesPerPackage ? String(p.piecesPerPackage) : "1",
      stock: String(p.stock),
      imageUrl: p.imageUrl,
      summary: p.summary,
      summaryAr: p.summaryAr || "",
      featured: p.featured,
    });
    setModalOpen(true);
  };

  const readFileAsDataUrl = (file: File, onDone: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError("Product name is required.");
      return;
    }
    if (!form.categoryId) {
      setFormError("Select a category.");
      return;
    }
    const price = Math.max(0, Number(form.price) || 0);
    const compare = form.compareAtPrice ? Number(form.compareAtPrice) : undefined;
    const stock = Math.max(0, Math.round(Number(form.stock) || 0));
    const unitCost = form.unitCost ? Math.max(0, Number(form.unitCost)) : undefined;
    const packageCost = form.packageCost ? Math.max(0, Number(form.packageCost)) : undefined;
    const piecesPerPackage = Math.max(1, Math.round(Number(form.piecesPerPackage) || 1));

    const payload = {
      name,
      nameAr: form.nameAr.trim() || undefined,
      brand: form.brand.trim(),
      categoryId: form.categoryId,
      price,
      compareAtPrice: compare && compare > price ? compare : undefined,
      costMode: form.costMode,
      unitCost: form.costMode === "unit" ? unitCost : liveProfit.effectiveUnitCost,
      packageCost: form.costMode === "package" ? packageCost : liveProfit.effectivePackageCost,
      piecesPerPackage,
      stock,
      imageUrl: form.imageUrl.trim(),
      summary: form.summary.trim(),
      summaryAr: form.summaryAr.trim() || undefined,
      featured: form.featured,
    };

    if (form.id) {
      updateProduct(form.id, payload);
      flashNotice(`Updated ${name}`);
    } else {
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
      addProduct({
        ...payload,
        slug,
        rating: 5.0,
        reviewCount: 0,
        specs: {},
        isActive: true,
      });
      flashNotice(`Added ${name}`);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const header = ["Name", "Brand", "Category", "Price (JOD)", "Unit Cost (JOD)", "Stock"];
    const rows = filteredProducts.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.brand.replace(/"/g, '""')}"`,
      p.categoryId,
      p.price.toFixed(2),
      (p.unitCost ?? 0).toFixed(2),
      String(p.stock),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eplus-market-products.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      nameAr: newCatNameAr.trim() || undefined,
      slug: newCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: newCatDesc.trim(),
      imageUrl: newCatImage.trim(),
      isActive: true,
    });
    setNewCatName("");
    setNewCatNameAr("");
    setNewCatDesc("");
    setNewCatImage("");
    flashNotice("Category added");
  };

  const handleResetDatabase = () => {
    resetDatabaseEmpty();
    setConfirmReset(false);
    flashNotice("Database reset to empty");
  };

  const totalRequests = cacheStats.hits + cacheStats.misses;
  const hitRate = totalRequests > 0 ? Math.round((cacheStats.hits / totalRequests) * 100) : 0;

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: locale === "ar" ? "نظرة عامة" : "Overview", icon: LayoutDashboard },
    { id: "categories", label: locale === "ar" ? "الأقسام" : "Categories", icon: FolderTree },
    { id: "products", label: locale === "ar" ? "المنتجات" : "Products", icon: Package },
    { id: "orders", label: locale === "ar" ? "الطلبات" : "Orders", icon: ShoppingBag },
    { id: "system", label: locale === "ar" ? "قاعدة البيانات" : "Database & Cache", icon: Database },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-e border-line bg-surface lg:flex">
        <div className="flex h-[72px] items-center gap-3 border-b border-line px-5">
          <img
            src="/logo.jpg"
            alt="E-Plus Market"
            className="h-10 w-10 rounded-xl border border-line bg-white object-contain p-0.5"
          />
          <div className="leading-tight">
            <div className="text-sm font-bold">
              <span className="text-[#071A4A] dark:text-white">E-</span>
              <span className="text-signal-red">Plus</span>
              <span className="ms-1 text-ink">Admin</span>
            </div>
            <div className="text-[11px] text-ink-muted">JOD · Private console</div>
          </div>
        </div>

        <nav className="flex-1 p-3">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex h-10 w-full items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#071A4A] text-white dark:bg-navy"
                        : "text-ink-secondary hover:bg-background hover:text-ink"
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-line p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-background text-xs font-semibold text-ink"
            >
              <Languages size={14} strokeWidth={1.75} />
              {locale === "ar" ? "EN" : "عربي"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-background text-ink"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
          <Link
            href="/"
            className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-xs font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
          >
            <ArrowLeft size={14} strokeWidth={1.75} className="rtl:rotate-180" />
            {locale === "ar" ? "العودة للمتجر" : "View storefront"}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-secondary lg:hidden"
              aria-label="View storefront"
            >
              <ArrowLeft size={16} strokeWidth={1.75} className="rtl:rotate-180" />
            </Link>
            <h1 className="text-lg font-bold text-ink sm:text-xl">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {statusNotice && (
              <span className="hidden rounded-xl border border-line bg-background px-3 py-1.5 text-xs font-medium text-ink sm:inline-block">
                {statusNotice}
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-background text-ink lg:hidden"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-signal-red px-4 text-xs font-semibold text-white transition-colors hover:bg-signal-red-hover"
            >
              <Plus size={15} strokeWidth={2} />
              <span>{locale === "ar" ? "إضافة منتج" : "Add product"}</span>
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
              className={`shrink-0 border-b-2 px-4 py-3 text-xs font-semibold ${
                tab === item.id
                  ? "border-signal-red text-navy"
                  : "border-transparent text-ink-secondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="mx-auto w-full max-w-[1380px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs font-medium text-ink-muted">Order revenue</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-navy">
                    {formatMoney(metrics.orderRevenue, locale)}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">{orders.length} total orders</div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs font-medium text-ink-muted">Potential profit (admin)</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatMoney(metrics.potentialProfit, locale)}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">Based on unit/package costs</div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs font-medium text-ink-muted">Products</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
                    {metrics.activeSkus}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {categories.length} categories
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs font-medium text-ink-muted">Open orders</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-signal-red">
                    {metrics.openOrders}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {metrics.outOfStock} out of stock
                  </div>
                </div>
              </div>

              {categories.length === 0 && products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
                  <h2 className="text-lg font-bold text-ink">Your database is clean and empty</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
                    Start by adding your categories with images, then add your products with cost &
                    profit tracking.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("categories")}
                    className="mt-6 h-11 rounded-xl bg-[#071A4A] px-6 text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
                  >
                    Create first category
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                  <h2 className="text-sm font-bold text-ink">Categories summary</h2>
                  <ul className="mt-4 divide-y divide-line">
                    {categoryBreakdown.map((cat) => (
                      <li key={cat.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <div className="flex items-center gap-3">
                          {cat.imageUrl ? (
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="h-10 w-10 rounded-lg border border-line object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-inset" />
                          )}
                          <div>
                            <div className="font-semibold text-ink">{cat.name}</div>
                            <div className="text-xs text-ink-muted">
                              {cat.count} products · {cat.units} units
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-ink">
                          {formatMoney(cat.value, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES */}
          {tab === "categories" && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-line bg-surface soft-shadow xl:col-span-7">
                <div className="border-b border-line px-6 py-4 text-sm font-bold text-ink">
                  Categories ({categories.length})
                </div>
                {categories.length === 0 ? (
                  <div className="p-10 text-center text-sm text-ink-muted">
                    No categories yet. Add one on the right.
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {categoryBreakdown.map((cat) => (
                      <li key={cat.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-inset">
                            {cat.imageUrl ? (
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-ink-muted">
                                No img
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-bold text-ink">{cat.name}</div>
                            {cat.nameAr && (
                              <div className="text-xs font-semibold text-ink-secondary">{cat.nameAr}</div>
                            )}
                            <div className="text-xs text-ink-muted">{cat.count} products</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCategory(cat.id, { isActive: !cat.isActive })}
                            className={`h-8 rounded-lg border px-3 text-xs font-semibold ${
                              cat.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                : "border-line bg-inset text-ink-muted"
                            }`}
                          >
                            {cat.isActive ? "Visible" : "Hidden"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteCategory(cat.id);
                              flashNotice(`Deleted ${cat.name}`);
                            }}
                            aria-label={`Delete ${cat.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary hover:border-signal-red hover:text-signal-red"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form
                onSubmit={handleAddCategory}
                className="h-fit rounded-2xl border border-line bg-surface p-6 soft-shadow xl:col-span-5"
              >
                <h2 className="text-base font-bold text-ink">Add category</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Name (English) *
                    </label>
                    <input
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Electronics"
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Name (Arabic - optional)
                    </label>
                    <input
                      dir="rtl"
                      value={newCatNameAr}
                      onChange={(e) => setNewCatNameAr(e.target.value)}
                      placeholder="إلكترونيات"
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm font-bold text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Category picture (upload or URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={newCatImage}
                        onChange={(e) => setNewCatImage(e.target.value)}
                        placeholder="https://..."
                        className="h-11 flex-1 rounded-xl border border-line bg-background px-3.5 text-xs text-ink focus:border-navy focus:outline-none"
                      />
                      <label className="flex h-11 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink hover:border-navy">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) readFileAsDataUrl(f, setNewCatImage);
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {newCatImage && (
                      <div className="mt-2 h-28 w-full overflow-hidden rounded-xl border border-line bg-inset">
                        <img
                          src={newCatImage}
                          alt="Category preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Description (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      className="w-full rounded-xl border border-line bg-background p-3 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-11 w-full rounded-xl bg-[#071A4A] text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
                  >
                    Create category
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PRODUCTS */}
          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 soft-shadow">
                <div className="flex flex-1 flex-wrap items-center gap-3">
                  <div className="relative min-w-[200px] max-w-sm flex-1">
                    <Search
                      className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                      size={15}
                    />
                    <input
                      type="search"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Search product name or brand"
                      className="h-10 w-full rounded-xl border border-line bg-background ps-9 pe-3 text-xs text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="h-10 rounded-xl border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                  >
                    <option value="all">All categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={prodStockFilter}
                    onChange={(e) => setProdStockFilter(e.target.value as "all" | "low" | "out")}
                    className="h-10 rounded-xl border border-line bg-background px-3 text-xs text-ink focus:border-navy focus:outline-none"
                  >
                    <option value="all">All stock</option>
                    <option value="low">Low stock (1–5)</option>
                    <option value="out">Out of stock (0)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-background px-3.5 text-xs font-semibold text-ink hover:border-navy"
                >
                  <Download size={14} />
                  Export CSV
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-line bg-surface soft-shadow">
                {pagedProducts.length === 0 ? (
                  <div className="p-14 text-center text-sm text-ink-muted">
                    No products yet. Click <strong>Add product</strong> to create one.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead className="border-b border-line bg-background text-xs text-ink-muted">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Product</th>
                          <th className="px-4 py-3 font-semibold">Category</th>
                          <th className="px-4 py-3 text-right font-semibold">Sell (JOD)</th>
                          <th className="px-4 py-3 text-right font-semibold">Profit / pc (admin)</th>
                          <th className="px-4 py-3 text-center font-semibold">Stock</th>
                          <th className="px-4 py-3 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {pagedProducts.map((p) => {
                          const profit = calcProfitMetrics({
                            sellingPrice: p.price,
                            costMode: p.costMode || "unit",
                            unitCost: p.unitCost,
                            packageCost: p.packageCost,
                            piecesPerPackage: p.piecesPerPackage,
                          });
                          const hasCost = p.unitCost !== undefined || p.packageCost !== undefined;
                          return (
                            <tr key={p.id} className="hover:bg-background/60">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-line bg-inset">
                                    {p.imageUrl && (
                                      <img
                                        src={p.imageUrl}
                                        alt={p.name}
                                        className="h-full w-full object-cover"
                                      />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="truncate font-semibold text-ink">{p.name}</div>
                                    <div className="text-xs text-ink-muted">{p.brand || "—"}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-ink-secondary">
                                {categoryById.get(p.categoryId)?.name ?? p.categoryId}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-ink">
                                {formatMoney(p.price, locale)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                                {hasCost ? (
                                  <span
                                    className={
                                      profit.profitPerUnit >= 0
                                        ? "font-semibold text-emerald-700 dark:text-emerald-400"
                                        : "font-semibold text-signal-red"
                                    }
                                  >
                                    {formatMoney(profit.profitPerUnit, locale)} (
                                    {profit.marginPct.toFixed(1)}%)
                                  </span>
                                ) : (
                                  <span className="text-ink-muted">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateProduct(p.id, { stock: Math.max(0, p.stock - 1) })
                                    }
                                    className="h-7 w-7 rounded-lg border border-line bg-background font-mono text-xs"
                                  >
                                    -
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs tabular-nums text-ink">
                                    {p.stock}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateProduct(p.id, { stock: p.stock + 1 })}
                                    className="h-7 w-7 rounded-lg border border-line bg-background font-mono text-xs"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(p)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary hover:border-navy hover:text-navy"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteProduct(p.id);
                                      flashNotice(`Deleted ${p.name}`);
                                    }}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary hover:border-signal-red hover:text-signal-red"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-line bg-background px-4 py-3 text-xs">
                    <span className="font-mono text-ink-muted">
                      Page {safePage} / {totalPages}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 disabled:opacity-40"
                      >
                        <ChevronLeft size={14} /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 disabled:opacity-40"
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-3 soft-shadow">
                <button
                  type="button"
                  onClick={() => setOrderFilter("all")}
                  className={`h-9 rounded-xl border px-3.5 text-xs font-semibold ${
                    orderFilter === "all"
                      ? "border-[#071A4A] bg-[#071A4A] text-white dark:bg-navy"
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
                    className={`h-9 rounded-xl border px-3.5 text-xs font-semibold ${
                      orderFilter === s
                        ? "border-[#071A4A] bg-[#071A4A] text-white dark:bg-navy"
                        : "border-line bg-background text-ink-secondary"
                    }`}
                  >
                    {s} ({orders.filter((o) => o.status === s).length})
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-2xl border border-line bg-surface soft-shadow">
                {filteredOrders.length === 0 ? (
                  <div className="p-14 text-center text-sm text-ink-muted">No orders yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left text-sm">
                      <thead className="border-b border-line bg-background text-xs text-ink-muted">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Order</th>
                          <th className="px-5 py-3 font-semibold">Customer & Phone</th>
                          <th className="px-5 py-3 font-semibold">Location Pin</th>
                          <th className="px-5 py-3 font-semibold">Payment</th>
                          <th className="px-5 py-3 text-right font-semibold">Total</th>
                          <th className="px-5 py-3 text-right font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="px-5 py-4 font-mono text-xs font-semibold text-navy">
                              {o.orderNumber}
                              <div className="mt-0.5 font-sans text-[11px] font-normal text-ink-muted">
                                {o.items.reduce((s, i) => s + i.quantity, 0)} items
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="font-semibold text-ink">{o.customerName}</div>
                              <a
                                href={`tel:${o.customerPhone}`}
                                dir="ltr"
                                className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-navy hover:underline"
                              >
                                <Phone size={12} />
                                {o.customerPhone}
                              </a>
                            </td>
                            <td className="px-5 py-4">
                              {o.mapsUrl ? (
                                <a
                                  href={o.mapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-semibold text-navy hover:border-navy"
                                >
                                  <MapPin size={13} className="text-signal-red" />
                                  Open in Maps
                                  <ExternalLink size={11} />
                                </a>
                              ) : (
                                <span className="text-xs text-ink-muted">No pin</span>
                              )}
                              {(o.shippingCity || o.shippingAddress) && (
                                <div className="mt-1 text-xs text-ink-muted">
                                  {[o.shippingCity, o.shippingAddress].filter(Boolean).join(" · ")}
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-4 text-xs text-ink-secondary">
                              <div className="font-semibold text-ink">{o.paymentMethod}</div>
                              {o.cliqAlias && (
                                <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                                  CliQ: {o.cliqAlias}
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-4 text-right font-mono text-xs font-bold tabular-nums text-ink">
                              {formatMoney(o.total, locale)}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <select
                                value={o.status}
                                onChange={(e) =>
                                  updateOrderStatus(o.id, e.target.value as OrderStatus)
                                }
                                className={`h-9 rounded-xl border px-2.5 text-xs font-semibold focus:outline-none ${statusStyle(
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
                )}
              </div>
            </div>
          )}

          {/* DATABASE & CACHE */}
          {tab === "system" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs text-ink-muted">Cache API entries</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-navy">
                    {cacheStats.cacheApiEntries}
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs text-ink-muted">Memory LRU entries</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
                    {cacheStats.memoryEntries}
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs text-ink-muted">Hit rate</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
                    {hitRate}%
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5 soft-shadow">
                  <div className="text-xs text-ink-muted">Backend</div>
                  <div className="mt-2 font-mono text-lg font-bold text-ink">
                    {supabaseReady ? "Supabase" : "Local storage"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                  <h2 className="text-base font-bold text-ink">Reset database (empty)</h2>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    Permanently clears all categories, products, orders, and cart items so the store
                    starts completely empty.
                  </p>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="mt-5 h-11 rounded-xl border border-signal-red bg-surface px-5 text-sm font-semibold text-signal-red hover:bg-signal-red hover:text-white"
                    >
                      Reset database to empty
                    </button>
                  ) : (
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleResetDatabase}
                        className="h-11 rounded-xl bg-signal-red px-5 text-sm font-semibold text-white hover:bg-signal-red-hover"
                      >
                        Confirm — wipe everything
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="h-11 rounded-xl border border-line bg-background px-4 text-sm font-semibold text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                  <h2 className="text-base font-bold text-ink">Image cache</h2>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    Persistent Service Worker cache ({cacheStats.serviceWorkerState}) with immutable
                    CDN headers for fast loading.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await imageCache.clear();
                      await refreshCacheStats();
                      flashNotice("Image cache cleared");
                    }}
                    className="mt-5 flex h-11 items-center gap-2 rounded-xl border border-line bg-background px-5 text-sm font-semibold text-ink hover:border-navy"
                  >
                    <RefreshCw size={15} />
                    Clear image cache
                  </button>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Create / Edit Modal with Admin-Only Profit Calculator */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSaveProduct}
            className="animate-fade-up relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-base font-bold text-ink">
                {form.id ? "Edit product" : "Add product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-secondary"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Product name (English) *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Product name (Arabic)
                </label>
                <input
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 text-sm font-bold text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Category *
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Stock quantity *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Selling price / piece (JOD) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Compare-at price (JOD, optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.compareAtPrice}
                  onChange={(e) => setForm((f) => ({ ...f, compareAtPrice: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-line bg-background px-3.5 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              {/* Admin-Only Profit & Package Cost Calculator */}
              <div className="rounded-2xl border border-line bg-background p-4 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-ink">
                      Cost & Profit Calculator (Admin only)
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      Hidden from customers. Calculate per piece or full package cost.
                    </p>
                  </div>
                  <div className="flex overflow-hidden rounded-xl border border-line bg-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, costMode: "package" }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        form.costMode === "package"
                          ? "bg-[#071A4A] text-white dark:bg-navy"
                          : "text-ink-secondary"
                      }`}
                    >
                      Package cost
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, costMode: "unit" }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        form.costMode === "unit"
                          ? "bg-[#071A4A] text-white dark:bg-navy"
                          : "text-ink-secondary"
                      }`}
                    >
                      Per piece
                    </button>
                  </div>
                </div>

                {form.costMode === "package" ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-secondary">
                        Package total cost (JOD)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.packageCost}
                        onChange={(e) => setForm((f) => ({ ...f, packageCost: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-secondary">
                        Pieces per package
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.piecesPerPackage}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, piecesPerPackage: e.target.value }))
                        }
                        className="h-10 w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      Original cost per piece (JOD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={form.unitCost}
                      onChange={(e) => setForm((f) => ({ ...f, unitCost: e.target.value }))}
                      className="h-10 w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                )}

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
                  <div>
                    <dt className="text-[11px] text-ink-muted">Cost / piece</dt>
                    <dd className="mt-0.5 font-mono text-xs font-bold tabular-nums text-ink">
                      {formatMoney(liveProfit.effectiveUnitCost)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Profit / piece</dt>
                    <dd
                      className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                        liveProfit.profitPerUnit >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-signal-red"
                      }`}
                    >
                      {formatMoney(liveProfit.profitPerUnit)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">
                      Profit / pack ({liveProfit.pieces})
                    </dt>
                    <dd
                      className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                        liveProfit.profitPerPackage >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-signal-red"
                      }`}
                    >
                      {formatMoney(liveProfit.profitPerPackage)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Margin</dt>
                    <dd
                      className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                        liveProfit.marginPct >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-signal-red"
                      }`}
                    >
                      {liveProfit.marginPct.toFixed(1)}%
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Product image (upload or URL)
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://..."
                    className="h-10 flex-1 rounded-xl border border-line bg-background px-3.5 text-xs text-ink focus:border-navy focus:outline-none"
                  />
                  <label className="flex h-10 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink hover:border-navy">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readFileAsDataUrl(f, (url) => setForm((prev) => ({ ...prev, imageUrl: url })));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-background p-3 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-signal-red/40 bg-signal-red/10 px-3.5 py-2 text-xs font-medium text-signal-red sm:col-span-2">
                  {formError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-line bg-background px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#071A4A] px-5 text-xs font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
              >
                {form.id ? "Save changes" : "Add product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
