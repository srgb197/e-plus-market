export type Locale = "en" | "ar";
export type Theme = "light" | "dark";

export type OrderStatus =
  | "Pending"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "Cash on Delivery" | "CliQ (On Checkout)";

export type CostMode = "unit" | "package";

export interface Category {
  id: string;
  name: string;
  nameAr?: string;
  slug: string;
  description: string;
  descriptionAr?: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  nameAr?: string;
  brand: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  costMode?: CostMode;
  unitCost?: number;
  packageCost?: number;
  piecesPerPackage?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  /** Always equals images[0] when images are provided */
  imageUrl: string;
  /** Multiple product images; first image is the hero image */
  images?: string[];
  summary: string;
  summaryAr?: string;
  specs: Record<string, string>;
  featured: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  nameAr?: string;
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
  customerEmail?: string;
  customerPhone: string;
  provinceId: string;
  provinceName: string;
  shippingCity?: string;
  shippingAddress?: string;
  locationLat?: number;
  locationLng?: number;
  mapsUrl: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  cliqSenderName?: string;
  cliqProofImage?: string;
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
