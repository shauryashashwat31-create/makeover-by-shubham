-- =====================================================================
-- Makeover by Shubham — Supabase schema, RLS policies, seed
-- Run this in Supabase SQL Editor (Project → SQL Editor → New Query)
-- =====================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  role text not null default 'employee' check (role in ('admin','employee')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete cascade,
  employee_code text unique,
  designation text,
  phone text,
  joining_date date default current_date,
  commission_type text not null default 'percentage' check (commission_type in ('percentage','fixed')),
  commission_value numeric not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  price numeric not null default 0,
  duration integer not null default 30, -- minutes
  gst numeric not null default 18,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  notes text,
  total_visits integer not null default 0,
  lifetime_spend numeric not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists customers_phone_key on public.customers(phone);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null,
  customer_id uuid references public.customers(id) on delete set null,
  employee_id uuid references public.employees(id) on delete set null,  -- primary employee (biller)
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  gst numeric not null default 0,
  total numeric not null default 0,
  payment_method text not null default 'cash' check (payment_method in ('cash','upi','card','mixed')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  employee_id uuid references public.employees(id) on delete set null,
  service_name text not null,
  quantity integer not null default 1,
  price numeric not null default 0,
  gst numeric not null default 0
);
create index if not exists bill_items_bill_id_idx on public.bill_items(bill_id);
create index if not exists bill_items_employee_id_idx on public.bill_items(employee_id);

create table if not exists public.settings (
  id integer primary key default 1,
  salon_name text default 'Makeover by Shubham',
  address text,
  phone text,
  gst_number text,
  invoice_prefix text default 'MBS',
  logo_url text,
  theme text default 'light',
  updated_at timestamptz not null default now(),
  constraint singleton check (id = 1)
);
insert into public.settings (id) values (1) on conflict do nothing;

-- ---------- Helper: is_admin ----------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.active = true
  );
$$;

-- ---------- Enable RLS ----------
alter table public.profiles     enable row level security;
alter table public.employees    enable row level security;
alter table public.services     enable row level security;
alter table public.customers    enable row level security;
alter table public.bills        enable row level security;
alter table public.bill_items   enable row level security;
alter table public.settings     enable row level security;

-- ---------- Policies ----------
-- profiles
drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
on public.profiles for select
using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_self_or_admin" on public.profiles;
create policy "profiles_insert_self_or_admin"
on public.profiles for insert
with check (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
on public.profiles for update
using (public.is_admin() or auth.uid() = id)
with check (public.is_admin() or auth.uid() = id);

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
on public.profiles for delete using (public.is_admin());

-- employees
drop policy if exists "employees_select" on public.employees;
create policy "employees_select"
on public.employees for select
using (public.is_admin() or profile_id = auth.uid());

drop policy if exists "employees_admin_all" on public.employees;
create policy "employees_admin_all"
on public.employees for all
using (public.is_admin())
with check (public.is_admin());

-- services
drop policy if exists "services_read_all_auth" on public.services;
create policy "services_read_all_auth"
on public.services for select
using (auth.role() = 'authenticated');

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write"
on public.services for all
using (public.is_admin())
with check (public.is_admin());

-- customers
drop policy if exists "customers_read_all_auth" on public.customers;
create policy "customers_read_all_auth"
on public.customers for select
using (auth.role() = 'authenticated');

drop policy if exists "customers_write_auth" on public.customers;
create policy "customers_write_auth"
on public.customers for insert
with check (auth.role() = 'authenticated');

drop policy if exists "customers_update_auth" on public.customers;
create policy "customers_update_auth"
on public.customers for update
using (auth.role() = 'authenticated')
with check (auth.role() = 'authenticated');

drop policy if exists "customers_admin_delete" on public.customers;
create policy "customers_admin_delete"
on public.customers for delete using (public.is_admin());

-- bills: admin sees all; employee sees only bills where they are the biller OR any bill_item belongs to them
-- (See end of file for non-recursive helpers; policies here defer to can_see_bill)
drop policy if exists "bills_select" on public.bills;
create policy "bills_select"
on public.bills for select
using (public.is_admin());

drop policy if exists "bills_insert_auth" on public.bills;
create policy "bills_insert_auth"
on public.bills for insert with check (auth.role() = 'authenticated');

drop policy if exists "bills_admin_update" on public.bills;
create policy "bills_admin_update"
on public.bills for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bills_admin_delete" on public.bills;
create policy "bills_admin_delete"
on public.bills for delete using (public.is_admin());

-- bill_items
drop policy if exists "bill_items_select" on public.bill_items;
create policy "bill_items_select"
on public.bill_items for select
using (public.is_admin());

drop policy if exists "bill_items_insert_auth" on public.bill_items;
create policy "bill_items_insert_auth"
on public.bill_items for insert with check (auth.role() = 'authenticated');

drop policy if exists "bill_items_admin_write" on public.bill_items;
create policy "bill_items_admin_write"
on public.bill_items for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bill_items_admin_delete" on public.bill_items;
create policy "bill_items_admin_delete"
on public.bill_items for delete using (public.is_admin());

-- settings
drop policy if exists "settings_read_all_auth" on public.settings;
create policy "settings_read_all_auth"
on public.settings for select using (auth.role() = 'authenticated');

drop policy if exists "settings_admin_write" on public.settings;
create policy "settings_admin_write"
on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Seed admin profile ----------
-- Replace the UUID with the admin's auth.users id.
insert into public.profiles (id, full_name, email, role, active)
values ('d53c3ae6-b588-4a6e-9c66-11a45c6fdb88', 'Shubham (Owner)', 'admin@makeoverbyshubham.com', 'admin', true)
on conflict (id) do update set role = 'admin', active = true;

-- ---------- Invoice number generator ----------
create or replace function public.next_invoice_number(prefix text default 'MBS')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  yy text := to_char(now(), 'YY');
  mm text := to_char(now(), 'MM');
  seq int;
  inv text;
begin
  select count(*) + 1 into seq from public.bills
    where invoice_number like prefix || '-' || yy || mm || '-%';
  inv := prefix || '-' || yy || mm || '-' || lpad(seq::text, 4, '0');
  return inv;
end $$;

-- ---------- Update customer lifetime_spend/total_visits on bill insert ----------
create or replace function public.on_bill_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.customer_id is not null then
    update public.customers
      set total_visits = total_visits + 1,
          lifetime_spend = lifetime_spend + new.total
    where id = new.customer_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_on_bill_insert on public.bills;
create trigger trg_on_bill_insert
after insert on public.bills
for each row execute function public.on_bill_insert();
-- =====================================================================
-- Makeover by Shubham — FIX: RLS recursion on bills / bill_items
-- Run this in Supabase SQL Editor AFTER SUPABASE_SETUP.sql
-- =====================================================================

-- Helper that returns the caller's employee row id (bypasses RLS)
create or replace function public.my_employee_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select id from public.employees where profile_id = auth.uid() limit 1
$$;

-- Helper that returns whether the caller can see a given bill (biller OR has an item on it).
-- SECURITY DEFINER so its internal SELECT doesn't re-trigger RLS on bill_items.
create or replace function public.can_see_bill(p_bill_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  emp uuid;
  ok boolean;
begin
  emp := public.my_employee_id();
  if emp is null then return false; end if;
  select exists(
    select 1 from public.bills b where b.id = p_bill_id and b.employee_id = emp
  ) or exists(
    select 1 from public.bill_items bi where bi.bill_id = p_bill_id and bi.employee_id = emp
  ) into ok;
  return coalesce(ok, false);
end $$;

-- Replace recursive policies with non-recursive equivalents
drop policy if exists "bills_select" on public.bills;
create policy "bills_select"
on public.bills for select
using (public.is_admin() or public.can_see_bill(id));

drop policy if exists "bill_items_select" on public.bill_items;
create policy "bill_items_select"
on public.bill_items for select
using (
  public.is_admin()
  or employee_id = public.my_employee_id()
  or public.can_see_bill(bill_id)
);

-- Grant execute so authenticated role can call the helpers
grant execute on function public.my_employee_id()          to authenticated;
grant execute on function public.can_see_bill(uuid)        to authenticated;
grant execute on function public.next_invoice_number(text) to authenticated;
grant execute on function public.is_admin()                to authenticated;

-- Appended: helpers for non-recursive RLS on bills/bill_items
