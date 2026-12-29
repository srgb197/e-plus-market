export type OrderStatus =
  | "Pending"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentHex: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  summary: string;
  specs: Record<string, string>;
  featured: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: "Card" | "Cash on delivery" | "Wallet";
  items: OrderItem[];
  createdAt: string;
}

export interface DailyMetric {
  date: string;
  revenue: number;
  orders: number;
  visitors: number;
}

export interface CacheStats {
  memoryEntries: number;
  cacheApiEntries: number;
  hits: number;
  misses: number;
  avgLoadMs: number;
  serviceWorkerState: "active" | "registering" | "unsupported";
}
