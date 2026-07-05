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
