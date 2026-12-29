import type { Category, DailyMetric, Order, Product } from "./types";

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: "electronics",
    name: "Electronics & Phones",
    slug: "electronics",
    description: "Smartphones, chargers, cables, cases, and daily desk hardware",
    accentHex: "#071A4A",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "audio",
    name: "Audio & Tech",
    slug: "audio",
    description: "Over-ear headphones, earbuds, portable speakers, and studio mics",
    accentHex: "#1E293B",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "fashion",
    name: "Fashion & Bags",
    slug: "fashion",
    description: "Totes, backpacks, wallets, travel organizers, and everyday carry",
    accentHex: "#D60A1E",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "beauty",
    name: "Beauty & Cosmetics",
    slug: "beauty",
    description: "Lipsticks, tints, brushes, compacts, and travel makeup kits",
    accentHex: "#9F1239",
    sortOrder: 4,
    isActive: true,
  },
  {
    id: "personal-care",
    name: "Personal Care",
    slug: "personal-care",
    description: "Skincare cleansers, lotions, serums, haircare, and bath essentials",
    accentHex: "#0F4C5C",
    sortOrder: 5,
    isActive: true,
  },
  {
    id: "home",
    name: "Home & Everyday",
    slug: "home",
    description: "Storage boxes, kitchen gear, lighting, desk lamps, and parcel kits",
    accentHex: "#334155",
    sortOrder: 6,
    isActive: true,
  },
];

interface CategoryBlueprint {
  categoryId: string;
  prefix: string;
  brands: string[];
  nouns: string[];
  modifiers: string[];
  priceRange: [number, number];
  specsTemplate: (brand: string, idx: number) => Record<string, string>;
}

const BLUEPRINTS: CategoryBlueprint[] = [
  {
    categoryId: "electronics",
    prefix: "EL",
    brands: ["Northline", "Kestrel", "Vektor", "Halcyon", "Bramwell", "AlderTech"],
    nouns: [
      "USB-C Fast Charger",
      "MagSafe Power Bank",
      "GaN Wall Adapter",
      "Braided Data Cable",
      "Aluminum Phone Stand",
      "Tempered Glass Shield",
      "Smart Plug Duo",
      "USB-C Hub 7-in-1",
      "Wireless Pad 15W",
      "Car Mount Pro",
    ],
    modifiers: ["65W", "100W", "20000mAh", "2m", "Matte Black", "Navy Alloy", "Compact", "Series 2", "Dual-Port", "Slim"],
    priceRange: [12, 189],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Interface: idx % 2 === 0 ? "USB-C PD 3.1" : "USB-C / USB-A",
      Warranty: idx % 3 === 0 ? "24 months" : "12 months",
      Origin: idx % 2 === 0 ? "CE / FCC Certified" : "RoHS Compliant",
      Weight: `${90 + (idx % 12) * 28} g`,
    }),
  },
  {
    categoryId: "audio",
    prefix: "AU",
    brands: ["Monolith", "Soren", "Arcadia", "Tactile", "LumenAudio", "Cinder"],
    nouns: [
      "Studio Headphones",
      "ANC Earbuds",
      "Bluetooth Speaker",
      "USB Condenser Mic",
      "Reference Monitor",
      "Audio DAC Dongle",
      "Neckband Headset",
      "Desktop Soundbar",
      "Headphone Stand",
      "Balanced Cable",
    ],
    modifiers: ["Pro", "Wireless", "Low-Latency", "Closed-Back", "Pocket", "Graphite", "Mk II", "Noise-Canceling", "Hi-Res", "Field"],
    priceRange: [24, 279],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Driver: `${idx % 2 === 0 ? "40 mm" : "11 mm"} Dynamic`,
      Battery: `${18 + (idx % 8) * 6} hours`,
      Connectivity: idx % 3 === 0 ? "Bluetooth 5.4 + 3.5 mm" : "Bluetooth 5.3",
      Weight: `${140 + (idx % 9) * 22} g`,
    }),
  },
  {
    categoryId: "fashion",
    prefix: "FA",
    brands: ["Mercer", "Harrow", "Stanton", "Kestrel", "Bramwell", "AlderGoods"],
    nouns: [
      "Canvas Tote Bag",
      "Commuter Backpack",
      "Leather Card Wallet",
      "Crossbody Sling",
      "Weekender Duffle",
      "Tech Organizer Pouch",
      "Insulated Lunch Bag",
      "Passport Sleeve",
      "Zipper Folio",
      "Packing Cube Set",
    ],
    modifiers: ["Crimson", "Deep Navy", "Slate", "Waxed Canvas", "Everyday", "24L", "18L", "Water-Resistant", "Structured", "Compact"],
    priceRange: [19, 165],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Material: idx % 2 === 0 ? "16oz Waxed Canvas" : "Recycled Ripstop Nylon",
      Capacity: `${4 + (idx % 6) * 4} L`,
      Hardware: "YKK Matte Metal",
      Care: "Spot clean cold",
    }),
  },
  {
    categoryId: "beauty",
    prefix: "BE",
    brands: ["Verbena", "SatinLab", "Koral", "Marlow", "Nora", "Linden"],
    nouns: [
      "Matte Lipstick",
      "Tinted Lip Balm",
      "Velvet Lip Liner",
      "Foundation Compact",
      "Kabuki Brush Set",
      "Brow Gel Clear",
      "Cream Blush Stick",
      "Setting Powder",
      "Eyeliner Pen",
      "Travel Mirror Case",
    ],
    modifiers: ["No. 04", "No. 09", "Rosewood", "Ruby", "Nude", "Longwear", "Mini", "Satin", "Refill", "Everyday"],
    priceRange: [11, 68],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Finish: idx % 2 === 0 ? "Soft Matte" : "Natural Satin",
      Volume: `${3.5 + (idx % 5) * 1.5} g`,
      Formula: "Dermatologist tested",
      ShelfLife: "24 months",
    }),
  },
  {
    categoryId: "personal-care",
    prefix: "PC",
    brands: ["Verbena", "Koral", "Alba", "Solis", "Nora", "Bramwell"],
    nouns: [
      "Foaming Face Wash",
      "Hydrating Lotion",
      "Body Wash Pump",
      "Hand Cream Tube",
      "Vitamin C Serum",
      "Mineral Sunscreen",
      "Shampoo Refill",
      "Conditioner Pump",
      "Exfoliating Scrub",
      "Night Repair Balm",
    ],
    modifiers: ["250ml", "500ml", "Unscented", "Gentle", "Daily", "SPF 50", "Soothing", "Sensitive", "Travel Size", "Botanical"],
    priceRange: [9, 74],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Volume: idx % 2 === 0 ? "250 ml" : "500 ml",
      SkinType: idx % 3 === 0 ? "All skin types" : "Sensitive / Dry",
      Packaging: "Recyclable pump bottle",
      ParabenFree: "Yes",
    }),
  },
  {
    categoryId: "home",
    prefix: "HM",
    brands: ["Stanton", "Harrow", "LumenHome", "AlderGoods", "Cinder", "Northline"],
    nouns: [
      "Storage Crate",
      "Ceramic Mug Set",
      "LED Desk Lamp",
      "Double-Wall Tumbler",
      "Shipping Box Pack",
      "Drawer Organizer",
      "Bamboo Cutting Board",
      "Glass Food Container",
      "Cable Tray Under-Desk",
      "Foldable Step Stool",
    ],
    modifiers: ["Set of 2", "Set of 4", "Large", "Medium", "Stackable", "Matte White", "Deep Navy", "Heavy-Duty", "Slim", "Compact"],
    priceRange: [14, 148],
    specsTemplate: (brand, idx) => ({
      Brand: brand,
      Dimensions: `${18 + (idx % 6) * 4} x ${12 + (idx % 5) * 3} cm`,
      Material: idx % 2 === 0 ? "Powder-coated steel" : "BPA-free polymer",
      Finish: "Matte industrial",
      Warranty: "24 months",
    }),
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function deterministic(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function generateSeedProducts(): Product[] {
  const products: Product[] = [];
  const baseTime = new Date("2026-12-29T10:00:00Z").getTime();

  BLUEPRINTS.forEach((bp, bpIdx) => {
    for (let i = 0; i < 60; i++) {
      const globalIndex = bpIdx * 60 + i + 1;
      const r1 = deterministic(globalIndex * 1.37);
      const r2 = deterministic(globalIndex * 2.91);
      const r3 = deterministic(globalIndex * 4.13);

      const brand = bp.brands[i % bp.brands.length];
      const noun = bp.nouns[i % bp.nouns.length];
      const modifier = bp.modifiers[Math.floor(i / 6) % bp.modifiers.length];
      const version = i >= 10 ? ` ${String(Math.floor(i / 10) + 1)}0${i % 10}` : "";
      const name = `${brand} ${noun} ${modifier}${version}`.trim();
      const sku = `EP-${bp.prefix}-${String(1001 + i).padStart(4, "0")}`;
      const slug = `${slugify(name)}-${sku.toLowerCase()}`;

      const rawPrice = bp.priceRange[0] + r1 * (bp.priceRange[1] - bp.priceRange[0]);
      const price = Math.round(rawPrice * 100) / 100;
      const hasDiscount = i % 4 === 0;
      const compareAtPrice = hasDiscount ? Math.round(price * 1.24 * 100) / 100 : undefined;

      const stock = i % 19 === 0 ? 0 : i % 7 === 0 ? Math.floor(3 + r2 * 6) : Math.floor(14 + r2 * 140);
      const rating = Math.round((4.1 + r3 * 0.85) * 10) / 10;
      const reviewCount = Math.floor(12 + r2 * 380);
      const updatedAt = new Date(baseTime - globalIndex * 3600 * 1000 * 2).toISOString();

      products.push({
        id: `prod-${sku.toLowerCase()}`,
        sku,
        slug,
        name,
        brand,
        categoryId: bp.categoryId,
        price,
        compareAtPrice,
        stock,
        rating,
        reviewCount,
        imageUrl: `/api/product-image/${sku}?cat=${bp.categoryId}&name=${encodeURIComponent(noun)}&brand=${encodeURIComponent(brand)}&variant=${i % 6}`,
        summary: `${brand} ${noun.toLowerCase()} in ${modifier.toLowerCase()} finish. Built for daily retail reliability with verified stock tracking and same-day dispatch across E-Plus Market fulfillment hubs.`,
        specs: bp.specsTemplate(brand, i),
        featured: i < 2,
        isActive: true,
        updatedAt,
      });
    }
  });

  return products;
}

export const INITIAL_PRODUCTS: Product[] = generateSeedProducts();

export const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-4821",
    orderNumber: "EP-4821",
    customerName: "Rami Haddad",
    customerEmail: "rami.haddad@mail.example",
    shippingCity: "Amman",
    shippingAddress: "14 King Abdullah II St, Suite 4B",
    status: "Delivered",
    subtotal: 214.0,
    shipping: 0,
    total: 214.0,
    paymentMethod: "Card",
    items: [
      { productId: INITIAL_PRODUCTS[0].id, sku: INITIAL_PRODUCTS[0].sku, name: INITIAL_PRODUCTS[0].name, unitPrice: INITIAL_PRODUCTS[0].price, quantity: 1 },
      { productId: INITIAL_PRODUCTS[60].id, sku: INITIAL_PRODUCTS[60].sku, name: INITIAL_PRODUCTS[60].name, unitPrice: INITIAL_PRODUCTS[60].price, quantity: 1 },
    ],
    createdAt: "2026-12-28T16:40:00Z",
  },
  {
    id: "ord-4822",
    orderNumber: "EP-4822",
    customerName: "Lina Al-Mansour",
    customerEmail: "lina.m@mail.example",
    shippingCity: "Dubai",
    shippingAddress: "Tower 2, Apt 1104, Business Bay",
    status: "Shipped",
    subtotal: 128.5,
    shipping: 0,
    total: 128.5,
    paymentMethod: "Card",
    items: [
      { productId: INITIAL_PRODUCTS[120].id, sku: INITIAL_PRODUCTS[120].sku, name: INITIAL_PRODUCTS[120].name, unitPrice: INITIAL_PRODUCTS[120].price, quantity: 1 },
      { productId: INITIAL_PRODUCTS[180].id, sku: INITIAL_PRODUCTS[180].sku, name: INITIAL_PRODUCTS[180].name, unitPrice: INITIAL_PRODUCTS[180].price, quantity: 2 },
    ],
    createdAt: "2026-12-28T19:12:00Z",
  },
  {
    id: "ord-4823",
    orderNumber: "EP-4823",
    customerName: "Omar Farouk",
    customerEmail: "omar.f@mail.example",
    shippingCity: "Riyadh",
    shippingAddress: "78 Olaya District, Floor 3",
    status: "Packed",
    subtotal: 86.2,
    shipping: 6.5,
    total: 92.7,
    paymentMethod: "Cash on delivery",
    items: [
      { productId: INITIAL_PRODUCTS[240].id, sku: INITIAL_PRODUCTS[240].sku, name: INITIAL_PRODUCTS[240].name, unitPrice: INITIAL_PRODUCTS[240].price, quantity: 2 },
    ],
    createdAt: "2026-12-29T07:25:00Z",
  },
  {
    id: "ord-4824",
    orderNumber: "EP-4824",
    customerName: "Nadia Khoury",
    customerEmail: "nadia.k@mail.example",
    shippingCity: "Beirut",
    shippingAddress: "22 Hamra Main Ave, Unit 9",
    status: "Pending",
    subtotal: 164.0,
    shipping: 0,
    total: 164.0,
    paymentMethod: "Wallet",
    items: [
      { productId: INITIAL_PRODUCTS[300].id, sku: INITIAL_PRODUCTS[300].sku, name: INITIAL_PRODUCTS[300].name, unitPrice: INITIAL_PRODUCTS[300].price, quantity: 2 },
      { productId: INITIAL_PRODUCTS[121].id, sku: INITIAL_PRODUCTS[121].sku, name: INITIAL_PRODUCTS[121].name, unitPrice: INITIAL_PRODUCTS[121].price, quantity: 1 },
    ],
    createdAt: "2026-12-29T11:08:00Z",
  },
  {
    id: "ord-4825",
    orderNumber: "EP-4825",
    customerName: "Tariq Darwish",
    customerEmail: "tariq.d@mail.example",
    shippingCity: "Cairo",
    shippingAddress: "55 Road 9, Maadi",
    status: "Pending",
    subtotal: 249.8,
    shipping: 0,
    total: 249.8,
    paymentMethod: "Card",
    items: [
      { productId: INITIAL_PRODUCTS[61].id, sku: INITIAL_PRODUCTS[61].sku, name: INITIAL_PRODUCTS[61].name, unitPrice: INITIAL_PRODUCTS[61].price, quantity: 1 },
      { productId: INITIAL_PRODUCTS[4].id, sku: INITIAL_PRODUCTS[4].sku, name: INITIAL_PRODUCTS[4].name, unitPrice: INITIAL_PRODUCTS[4].price, quantity: 2 },
    ],
    createdAt: "2026-12-29T12:42:00Z",
  },
  {
    id: "ord-4826",
    orderNumber: "EP-4826",
    customerName: "Maya Sleiman",
    customerEmail: "maya.s@mail.example",
    shippingCity: "Doha",
    shippingAddress: "West Bay Residence 11, Apt 604",
    status: "Delivered",
    subtotal: 73.4,
    shipping: 6.5,
    total: 79.9,
    paymentMethod: "Card",
    items: [
      { productId: INITIAL_PRODUCTS[181].id, sku: INITIAL_PRODUCTS[181].sku, name: INITIAL_PRODUCTS[181].name, unitPrice: INITIAL_PRODUCTS[181].price, quantity: 2 },
    ],
    createdAt: "2026-12-27T15:18:00Z",
  },
  {
    id: "ord-4827",
    orderNumber: "EP-4827",
    customerName: "Karim Nassar",
    customerEmail: "karim.n@mail.example",
    shippingCity: "Amman",
    shippingAddress: "9 Abdoun Circle, Villa 12",
    status: "Shipped",
    subtotal: 192.6,
    shipping: 0,
    total: 192.6,
    paymentMethod: "Card",
    items: [
      { productId: INITIAL_PRODUCTS[301].id, sku: INITIAL_PRODUCTS[301].sku, name: INITIAL_PRODUCTS[301].name, unitPrice: INITIAL_PRODUCTS[301].price, quantity: 1 },
      { productId: INITIAL_PRODUCTS[241].id, sku: INITIAL_PRODUCTS[241].sku, name: INITIAL_PRODUCTS[241].name, unitPrice: INITIAL_PRODUCTS[241].price, quantity: 3 },
    ],
    createdAt: "2026-12-28T09:50:00Z",
  },
  {
    id: "ord-4828",
    orderNumber: "EP-4828",
    customerName: "Hana Zaki",
    customerEmail: "hana.z@mail.example",
    shippingCity: "Kuwait City",
    shippingAddress: "Block 4, Salmiya Street 18",
    status: "Cancelled",
    subtotal: 54.0,
    shipping: 6.5,
    total: 60.5,
    paymentMethod: "Cash on delivery",
    items: [
      { productId: INITIAL_PRODUCTS[2].id, sku: INITIAL_PRODUCTS[2].sku, name: INITIAL_PRODUCTS[2].name, unitPrice: INITIAL_PRODUCTS[2].price, quantity: 1 },
    ],
    createdAt: "2026-12-26T18:05:00Z",
  },
];

export const DAILY_METRICS: DailyMetric[] = [
  { date: "Dec 16", revenue: 3820, orders: 29, visitors: 780 },
  { date: "Dec 17", revenue: 4190, orders: 33, visitors: 845 },
  { date: "Dec 18", revenue: 3960, orders: 31, visitors: 812 },
  { date: "Dec 19", revenue: 5120, orders: 41, visitors: 960 },
  { date: "Dec 20", revenue: 5480, orders: 44, visitors: 1020 },
  { date: "Dec 21", revenue: 4610, orders: 36, visitors: 895 },
  { date: "Dec 22", revenue: 4930, orders: 39, visitors: 930 },
  { date: "Dec 23", revenue: 5790, orders: 47, visitors: 1085 },
  { date: "Dec 24", revenue: 6420, orders: 52, visitors: 1190 },
  { date: "Dec 25", revenue: 5260, orders: 42, visitors: 990 },
  { date: "Dec 26", revenue: 4840, orders: 38, visitors: 915 },
  { date: "Dec 27", revenue: 5610, orders: 45, visitors: 1040 },
  { date: "Dec 28", revenue: 6180, orders: 50, visitors: 1135 },
  { date: "Dec 29", revenue: 4420, orders: 35, visitors: 868 },
];

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}
