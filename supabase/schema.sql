-- E-Plus Market schema for Supabase (PostgreSQL)
-- Run in Supabase SQL Editor on a clean project.

create table if not exists categories (
  id text primary key,
  name text not null,
  name_ar text,
  slug text not null unique,
  description text not null default '',
  description_ar text,
  image_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id text primary key,
  sku text not null unique,
  slug text not null unique,
  name text not null,
  name_ar text,
  brand text not null default '',
  category_id text not null references categories(id) on delete restrict,
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2),
  -- Admin-only profit tracking (never expose in public select views)
  cost_mode text not null default 'unit' check (cost_mode in ('unit', 'package')),
  unit_cost numeric(10, 3),
  package_cost numeric(10, 2),
  pieces_per_package integer,
  stock integer not null default 0 check (stock >= 0),
  rating numeric(2, 1) not null default 4.8,
  review_count integer not null default 0,
  image_url text not null default '',
  summary text not null default '',
  summary_ar text,
  specs jsonb not null default '{}'::jsonb,
  featured boolean not null default false,
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_active_updated on products(is_active, updated_at desc);

create table if not exists orders (
  id text primary key,
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  shipping_city text not null default '',
  shipping_address text not null default '',
  location_lat double precision,
  location_lng double precision,
  maps_url text not null,
  status text not null check (status in ('Pending', 'Packed', 'Shipped', 'Delivered', 'Cancelled')) default 'Pending',
  subtotal numeric(10, 2) not null,
  shipping numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  payment_method text not null check (payment_method in ('Cash on Delivery', 'CliQ (On Checkout)')) default 'Cash on Delivery',
  cliq_alias text,
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  id bigserial primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id text not null references products(id) on delete restrict,
  sku text not null,
  name text not null,
  unit_price numeric(10, 2) not null,
  quantity integer not null check (quantity > 0)
);

alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "Public read categories" on categories for select using (is_active = true);
create policy "Public read active products" on products for select using (is_active = true);
create policy "Create orders from checkout" on orders for insert with check (true);
create policy "Create order items from checkout" on order_items for insert with check (true);
