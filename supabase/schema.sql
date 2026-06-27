create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null,
  details text,
  image_url text,
  category text not null,
  price_inr integer not null check (price_inr >= 0),
  stock integer not null default 0 check (stock >= 0),
  accent text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  customer_name text not null,
  email text not null,
  address text not null,
  note text,
  items jsonb not null,
  total_inr integer not null check (total_inr >= 0),
  status text not null check (status in ('new', 'paid', 'shipped', 'delivered')),
  created_at timestamptz not null default now()
);

create table if not exists public.customer_queries (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'manager', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.sync_user_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists sync_user_roles_updated_at on public.user_roles;
create trigger sync_user_roles_updated_at
before update on public.user_roles
for each row execute function public.sync_user_updated_at();

drop trigger if exists sync_user_profiles_updated_at on public.user_profiles;
create trigger sync_user_profiles_updated_at
before update on public.user_profiles
for each row execute function public.sync_user_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (user_id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (user_id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.user_profiles.full_name),
    updated_at = now();

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.products add column if not exists details text;
alter table public.products add column if not exists image_url text;

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.customer_queries enable row level security;
alter table public.categories enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_profiles enable row level security;

drop policy if exists "public read products" on public.products;
drop policy if exists "public insert products" on public.products;
drop policy if exists "public update products" on public.products;
drop policy if exists "public read orders" on public.orders;
drop policy if exists "public insert orders" on public.orders;
drop policy if exists "public update orders" on public.orders;
drop policy if exists "public read queries" on public.customer_queries;
drop policy if exists "public insert queries" on public.customer_queries;
drop policy if exists "public update queries" on public.customer_queries;
drop policy if exists "public read categories" on public.categories;
drop policy if exists "authenticated read own role" on public.user_roles;
drop policy if exists "authenticated create own default role" on public.user_roles;
drop policy if exists "authenticated read own profile" on public.user_profiles;
drop policy if exists "authenticated upsert own profile" on public.user_profiles;

create policy "public read products"
  on public.products
  for select
  to anon
  using (true);

create policy "public insert orders"
  on public.orders
  for insert
  to anon
  with check (true);

create policy "public insert queries"
  on public.customer_queries
  for insert
  to anon
  with check (true);

create policy "public read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

create policy "authenticated read own role"
  on public.user_roles
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "authenticated create own default role"
  on public.user_roles
  for insert
  to authenticated
  with check (auth.uid() = user_id and role = 'customer');

create policy "authenticated read own profile"
  on public.user_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "authenticated upsert own profile"
  on public.user_profiles
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
