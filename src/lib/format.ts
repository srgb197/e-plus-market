import type { Locale, Product } from "./types";

export function formatMoney(amount: number, locale: Locale = "en"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString(locale === "ar" ? "ar-JO" : "en-JO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return locale === "ar" ? `${formatted} د.أ` : `${formatted} JOD`;
}

export function calcProfitMetrics(input: {
  sellingPrice: number;
  costMode: "unit" | "package";
  unitCost?: number;
  packageCost?: number;
  piecesPerPackage?: number;
}) {
  const price = Math.max(0, input.sellingPrice || 0);
  const pieces = Math.max(1, Math.round(input.piecesPerPackage || 1));

  const effectiveUnitCost =
    input.costMode === "package"
      ? (Math.max(0, input.packageCost || 0) / pieces)
      : Math.max(0, input.unitCost || 0);

  const effectivePackageCost =
    input.costMode === "package"
      ? Math.max(0, input.packageCost || 0)
      : effectiveUnitCost * pieces;

  const profitPerUnit = price - effectiveUnitCost;
  const profitPerPackage = price * pieces - effectivePackageCost;
  const marginPct = price > 0 ? (profitPerUnit / price) * 100 : 0;

  return {
    effectiveUnitCost,
    effectivePackageCost,
    pieces,
    profitPerUnit,
    profitPerPackage,
    marginPct,
  };
}

export function generateUniqueSku(existingProducts: Product[], seed = ""): string {
  const existing = new Set(existingProducts.map((p) => p.sku.trim().toUpperCase()));
  const cleanPrefix = seed
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 2)
    .padEnd(2, "X");

  for (let attempt = 0; attempt < 500; attempt++) {
    const num = Math.floor(10000 + Math.random() * 89999);
    const candidate = `EP-${cleanPrefix}-${num}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `EP-${cleanPrefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function isValidMapsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return (
      host.includes("google.com") ||
      host.includes("goo.gl") ||
      host.includes("maps.app.goo.gl")
    );
  } catch {
    return false;
  }
}
