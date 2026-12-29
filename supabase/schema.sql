-- E-Plus Market schema for Supabase (PostgreSQL)
-- Run this in Supabase SQL Editor for a fresh project.

create table if not exists categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  accent_hex text not null default '#071A4A',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id text primary key,
  sku text not null unique,
  slug text not null unique,
  name text not null,
  brand text not null,
  category_id text not null references categories(id) on delete restrict,
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2),
  stock integer not null default 0 check (stock >= 0),
  rating numeric(2, 1) not null default 4.5,
  review_count integer not null default 0,
  image_url text not null,
  summary text not null default '',
  specs jsonb not null default '{}'::jsonb,
  featured boolean not null default false,
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_featured on products(featured) where featured = true;
create index if not exists idx_products_active_updated on products(is_active, updated_at desc);
create index if not exists idx_products_name_search on products using gin (to_tsvector('english', name || ' ' || brand || ' ' || sku));

create table if not exists orders (
  id text primary key,
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  shipping_city text not null,
  shipping_address text not null,
  status text not null check (status in ('Pending', 'Packed', 'Shipped', 'Delivered', 'Cancelled')) default 'Pending',
  subtotal numeric(10, 2) not null,
  shipping numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  payment_method text not null default 'Card',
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

-- Public read access for storefront catalog; restrict writes to authenticated admins.
alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "Public read categories" on categories for select using (true);
create policy "Public read active products" on products for select using (is_active = true);
create policy "Create orders from checkout" on orders for insert with check (true);
create policy "Create order items from checkout" on order_items for insert with check (true);

-- Storage bucket for uploaded product imagery (configure as public read, CDN cached).
-- insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict do nothing;
