import type { Category, DailyMetric, Order, Product } from "./types";

// Empty database by default — no mock data.
// Categories, products, and orders are created by the store admin and real checkouts.
export const INITIAL_CATEGORIES: Category[] = [];
export const INITIAL_PRODUCTS: Product[] = [];
export const INITIAL_ORDERS: Order[] = [];
export const DAILY_METRICS: DailyMetric[] = [];

export { formatMoney } from "./format";
