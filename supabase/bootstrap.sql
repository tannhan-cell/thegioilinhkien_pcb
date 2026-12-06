-- New Supabase projects only. Creates the schema, final RLS and catalog atomically.
begin;
do $$ begin if to_regclass('public.products') is not null or to_regclass('public.orders') is not null or to_regclass('public.system_settings') is not null then raise exception 'Existing store detected. Use the upgrade migration instead of bootstrap.'; end if; end $$;
-- ================================================================
-- THE GIOI LINH KIEN & PCB - SUPABASE DATABASE SCHEMA MIGRATION
-- Generated for PostgreSQL / Supabase
-- ================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS public.system_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    shop_name TEXT NOT NULL DEFAULT 'Thế Giới Linh Kiện & PCB',
    hotline TEXT DEFAULT '0392.733.577',
    zalo_phone TEXT DEFAULT '0392733577',
    facebook_url TEXT DEFAULT 'https://www.facebook.com/nhan.votan.395',
    email TEXT DEFAULT 'contact@thegioilinhkienpcb.vn',
    address TEXT DEFAULT 'Hà Nội & TP. Hồ Chí Minh',
    bank_name TEXT DEFAULT 'MBBank',
    bank_account TEXT DEFAULT '0392733577',
    bank_owner TEXT DEFAULT 'VO TAN NHAN',
    default_shipping_fee NUMERIC DEFAULT 30000,
    free_shipping_threshold NUMERIC DEFAULT 500000,
    announcement_text TEXT DEFAULT 'Khuyến mãi gia công PCB: Đặt mạch 2 lớp chỉ từ 150.000đ - Miễn phí DFM!',
    show_announcement BOOLEAN DEFAULT true,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. PRODUCTS (Linh kiện điện tử)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    brand TEXT NOT NULL,
    price NUMERIC NOT NULL CHECK (price >= 0),
    compare_price NUMERIC CHECK (compare_price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    unit TEXT DEFAULT 'Cái',
    thumbnail TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    description TEXT,
    datasheet_url TEXT,
    attributes JSONB DEFAULT '[]'::jsonb,
    is_featured BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'draft', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. COMMERCE ORDERS (Đơn hàng linh kiện)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    customer_address TEXT NOT NULL,
    notes TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC NOT NULL,
    shipping_fee NUMERIC NOT NULL DEFAULT 0,
    discount NUMERIC NOT NULL DEFAULT 0,
    total_amount NUMERIC NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'cod',
    payment_status TEXT NOT NULL DEFAULT 'pending',
    order_status TEXT NOT NULL DEFAULT 'pending_payment',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 6. PCB REQUESTS (Yêu cầu gia công mạch in & lắp ráp)
CREATE TABLE IF NOT EXISTS public.pcb_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    customer_address TEXT,
    notes TEXT,
    specs JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending_quote',
    status_text TEXT DEFAULT 'Chờ báo giá',
    quote_price NUMERIC,
    admin_notes TEXT,
    estimated_price NUMERIC,
    files JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pcb_requests ENABLE ROW LEVEL SECURITY;

-- Public can read settings, categories, and active products
CREATE POLICY "Public read settings" ON public.system_settings FOR SELECT USING (true);
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (status = 'active');

-- Public can insert orders and pcb_requests
CREATE POLICY "Public insert orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read own orders by phone/code" ON public.orders FOR SELECT USING (true);

CREATE POLICY "Public insert pcb requests" ON public.pcb_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read own pcb requests" ON public.pcb_requests FOR SELECT USING (true);

-- Admin full access
CREATE POLICY "Admin manage products" ON public.products FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin manage orders" ON public.orders FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin manage pcb requests" ON public.pcb_requests FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin manage settings" ON public.system_settings FOR ALL USING (auth.role() = 'authenticated');

-- Apply AFTER 20261120_init_schema.sql. Transactional, safe to re-run.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;

create or replace function private.is_admin() returns boolean language sql stable
set search_path = '' as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin' $$;
grant execute on function private.is_admin() to authenticated, anon;

-- Remove all legacy policies, including unrestricted customer/order access.
do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public'
    and tablename in ('products','categories','system_settings','orders','pcb_requests')
  loop execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename); end loop;
end $$;
create policy catalog_read on public.products for select to anon, authenticated using (status = 'active' or private.is_admin());
create policy catalog_admin on public.products for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin on public.categories for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy settings_read on public.system_settings for select to anon, authenticated using (true);
create policy settings_admin on public.system_settings for all to authenticated using (private.is_admin()) with check (private.is_admin());

alter table public.system_settings add column if not exists bank_code text default 'MB';
alter table public.system_settings add column if not exists announcement_speed integer default 22;
alter table public.system_settings add column if not exists announcement_bg_color text default '#eff6ff';
alter table public.system_settings add column if not exists announcement_text_color text default '#1d4ed8';
alter table public.system_settings add column if not exists business_name text default '';
alter table public.system_settings add column if not exists business_tax_code text default '';
alter table public.system_settings add column if not exists business_address text default '';
alter table public.system_settings add column if not exists registration_url text default '';
-- Secrets must never be in a table with public SELECT permission.
alter table public.system_settings drop column if exists telegram_bot_token;
alter table public.system_settings drop column if exists telegram_chat_id;
alter table public.system_settings drop column if exists enable_telegram_notify;
insert into public.system_settings(id) values ('default') on conflict do nothing;

alter table public.orders add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.orders add column if not exists request_key uuid;
alter table public.orders add column if not exists consent_version text;
alter table public.orders add column if not exists consent_at timestamptz;
alter table public.pcb_requests add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.pcb_requests add column if not exists request_key uuid;
alter table public.pcb_requests add column if not exists consent_version text;
alter table public.pcb_requests add column if not exists consent_at timestamptz;
create unique index if not exists orders_request_key on public.orders(owner_id, request_key);
create unique index if not exists pcb_request_key on public.pcb_requests(owner_id, request_key);
create index if not exists orders_owner_created on public.orders(owner_id, created_at desc);
create index if not exists pcb_owner_created on public.pcb_requests(owner_id, created_at desc);

create policy orders_read on public.orders for select to authenticated using (private.is_admin() or owner_id = auth.uid());
create policy orders_admin_update on public.orders for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy pcb_admin_read on public.pcb_requests for select to authenticated using (private.is_admin());
create policy pcb_admin_update on public.pcb_requests for update to authenticated using (private.is_admin()) with check (private.is_admin());
-- No INSERT/DELETE grant via RLS. Customer creation goes through validated RPCs.
grant select on public.products, public.categories, public.system_settings to anon, authenticated;
grant insert, update, delete on public.products, public.categories, public.system_settings to authenticated;
grant select, update on public.orders, public.pcb_requests to authenticated;
revoke insert, delete on public.orders, public.pcb_requests from anon, authenticated;

create table if not exists private.request_limits (
  actor uuid not null, action text not null, bucket timestamptz not null, attempts integer not null default 0,
  primary key(actor, action, bucket)
);
create or replace function private.throttle(action_name text, max_attempts integer) returns void
language plpgsql security definer set search_path = '' as $$
declare attempts_count integer;
begin
  if auth.uid() is null then raise exception 'Vui lòng tạo phiên truy cập trước.'; end if;
  insert into private.request_limits(actor, action, bucket, attempts)
  values (auth.uid(), action_name, date_trunc('hour', now()), 1)
  on conflict(actor, action, bucket) do update set attempts = request_limits.attempts + 1
  returning attempts into attempts_count;
  if attempts_count > max_attempts then raise exception 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.'; end if;
end $$;
revoke all on function private.throttle(text, integer) from public;

create or replace function private.validate_contact(payload jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text) > 1048576
    or length(trim(coalesce(payload->>'customerName',''))) not between 2 and 150
    or coalesce(payload->>'customerPhone','') !~ '^0[0-9]{9}$'
    or length(coalesce(payload->>'customerAddress','')) > 1000
    or length(coalesce(payload->>'notes','')) > 5000
    or length(coalesce(payload->>'customerEmail','')) > 254
    or (coalesce(payload->>'customerEmail','') <> '' and payload->>'customerEmail' !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
  then raise exception 'Thông tin liên hệ không hợp lệ. Vui lòng kiểm tra tên, số điện thoại, email.'; end if;
  if payload->>'consentVersion' is distinct from '2026-12-06' then raise exception 'Vui lòng đồng ý điều khoản và chính sách xử lý dữ liệu.'; end if;
end $$;
revoke all on function private.validate_contact(jsonb) from public;

-- Keep category references valid, including legacy catalog rows.
insert into public.categories(name,slug)
select distinct on (category_slug) category, category_slug from public.products
where category_slug not in (select slug from public.categories) order by category_slug, created_at
on conflict(slug) do nothing;
do $$ begin
  if not exists(select 1 from pg_constraint where conname='products_category_slug_fkey') then
    alter table public.products add constraint products_category_slug_fkey foreign key(category_slug) references public.categories(slug);
  end if;
end $$;

create or replace function public.place_commerce_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  receipt public.orders; product_row public.products; item record;
  line_items jsonb := '[]'; item_total numeric := 0; shipping numeric; settings public.system_settings;
begin
  if auth.uid() is null then raise exception 'Phiên truy cập không hợp lệ.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':commerce', 0));
  select * into receipt from public.orders where owner_id = auth.uid() and request_key = (payload->>'requestKey')::uuid;
  if found then return to_jsonb(receipt); end if;
  perform private.validate_contact(payload);
  if payload->>'requestKey' is null or length(trim(coalesce(payload->>'customerAddress',''))) < 5
    or coalesce(payload->>'paymentMethod','') not in ('cod','bank_transfer')
    or jsonb_typeof(payload->'items') is distinct from 'array'
    or jsonb_array_length(payload->'items') not between 1 and 100
  then raise exception 'Đơn hàng không hợp lệ.'; end if;
  perform private.throttle('commerce', 5);
  select * into strict settings from public.system_settings where id = 'default';
  if exists(select 1 from jsonb_array_elements(payload->'items') v where
    (v->>'quantity') is null or (v->>'quantity')::numeric < 1 or
    (v->>'quantity')::numeric > 10000 or (v->>'quantity')::numeric <> trunc((v->>'quantity')::numeric))
  then raise exception 'Số lượng không hợp lệ.'; end if;
  -- Sorted row locks avoid deadlocks and prevent overselling across customers.
  for item in select (v->>'productId')::uuid as id, sum((v->>'quantity')::numeric) as qty
    from jsonb_array_elements(payload->'items') v group by 1 order by 1
  loop
    if item.qty is null or item.qty <> trunc(item.qty) or item.qty not between 1 and 10000 then raise exception 'Số lượng không hợp lệ.'; end if;
    select * into product_row from public.products where id = item.id and status = 'active' for update;
    if not found then raise exception 'Sản phẩm không còn được bán.'; end if;
    if product_row.stock < item.qty then raise exception 'Sản phẩm % chỉ còn % sản phẩm.', product_row.name, product_row.stock; end if;
    item_total := item_total + product_row.price * item.qty;
    line_items := line_items || jsonb_build_object('productId', product_row.id, 'productName', product_row.name,
      'sku', product_row.sku, 'price', product_row.price, 'quantity', item.qty, 'total', product_row.price * item.qty, 'thumbnail', product_row.thumbnail);
    update public.products set stock = stock - item.qty where id = item.id;
  end loop;
  shipping := case when item_total >= settings.free_shipping_threshold then 0 else settings.default_shipping_fee end;
  -- Reject a stale displayed total before taking the order. All stock changes roll back.
  if (payload->>'totalAmount')::numeric is distinct from item_total + shipping then raise exception 'Giá hoặc phí giao hàng đã thay đổi. Vui lòng tải lại giỏ hàng trước khi xác nhận.'; end if;
  insert into public.orders(order_code, owner_id, request_key, customer_name, customer_phone, customer_email, customer_address, notes,
    items, subtotal, shipping_fee, discount, total_amount, payment_method, payment_status, order_status, consent_version, consent_at)
  values ('TLK-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
    auth.uid(), (payload->>'requestKey')::uuid, trim(payload->>'customerName'), payload->>'customerPhone', payload->>'customerEmail',
    trim(payload->>'customerAddress'), payload->>'notes', line_items, item_total, shipping, 0, item_total+shipping, payload->>'paymentMethod',
    'pending', 'pending_payment', payload->>'consentVersion', now()) returning * into receipt;
  return to_jsonb(receipt);
end $$;

create or replace function public.place_pcb_request(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare receipt public.pcb_requests; spec jsonb; attachment jsonb;
begin
  if auth.uid() is null then raise exception 'Phiên truy cập không hợp lệ.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':pcb', 0));
  select * into receipt from public.pcb_requests where owner_id = auth.uid() and request_key = (payload->>'requestKey')::uuid;
  if found then return to_jsonb(receipt); end if;
  perform private.validate_contact(payload);
  if payload->>'requestKey' is null or jsonb_typeof(payload->'specs') is distinct from 'array'
    or jsonb_array_length(payload->'specs') not between 1 and 10 then raise exception 'Cần từ 1 đến 10 thông số mạch.'; end if;
  for spec in select value from jsonb_array_elements(payload->'specs') loop
    if coalesce(spec->>'serviceType','') not in ('pcb','assembly') or
      coalesce((spec->>'width')::numeric,0) not between 1 and 2000 or
      coalesce((spec->>'height')::numeric,0) not between 1 and 2000 or
      coalesce((spec->>'quantity')::numeric,0) not between 1 and 100000 or
      (spec->>'quantity')::numeric <> trunc((spec->>'quantity')::numeric)
    then raise exception 'Kích thước hoặc số lượng mạch không hợp lệ.'; end if;
    if jsonb_typeof(spec->'files') is distinct from 'array' or jsonb_array_length(spec->'files') > 5 then raise exception 'Mỗi thông số tối đa 5 file.'; end if;
    for attachment in select value from jsonb_array_elements(spec->'files') loop
      if not exists (select 1 from storage.objects where bucket_id = 'pcb-files' and name = attachment->>'fileKey'
        and split_part(name,'/',1) = auth.uid()::text) then raise exception 'File chưa được tải lên hoặc không thuộc phiên truy cập này.'; end if;
    end loop;
  end loop;
  perform private.throttle('pcb', 5);
  insert into public.pcb_requests(order_code, owner_id, request_key, customer_name, customer_phone, customer_email, customer_address,
    notes, specs, status, status_text, estimated_price, files, consent_version, consent_at)
  values ('PCB-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
    auth.uid(), (payload->>'requestKey')::uuid, trim(payload->>'customerName'), payload->>'customerPhone', payload->>'customerEmail',
    payload->>'customerAddress', payload->>'notes', payload->'specs', 'pending_quote', 'Chờ báo giá',
    nullif(payload->>'estimatedPrice','')::numeric, coalesce(payload->'files','[]'), payload->>'consentVersion', now()) returning * into receipt;
  return to_jsonb(receipt);
end $$;

create or replace function public.lookup_order(code text, phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  perform private.throttle('lookup', 30);
  if length(code) > 40 or phone !~ '^0[0-9]{9}$' then return '{"commerce":[],"pcb":[]}'; end if;
  -- Return only progress data: no addresses, names, designs, items or internal notes.
  select jsonb_build_object('commerce', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'order_code', order_code, 'created_at', created_at, 'order_status', order_status,
    'payment_status', payment_status, 'total_amount', total_amount, 'customer_name', 'Khách hàng', 'customer_phone', '******' || right(customer_phone,4), 'items', '[]'::jsonb))
    from public.orders where order_code = upper(trim(code)) and customer_phone = phone), '[]'),
    'pcb', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'order_code', order_code, 'created_at', created_at, 'status', status,
    'status_text', status_text, 'quote_price', quote_price, 'customer_name', 'Khách hàng', 'customer_phone', '******' || right(customer_phone,4), 'specs', '[]'::jsonb))
    from public.pcb_requests where order_code = upper(trim(code)) and customer_phone = phone), '[]')) into result;
  return result;
end $$;
revoke all on function public.place_commerce_order(jsonb), public.place_pcb_request(jsonb), public.lookup_order(text,text) from public, anon;
grant execute on function public.place_commerce_order(jsonb), public.place_pcb_request(jsonb), public.lookup_order(text,text) to authenticated;

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(), actor_id uuid, table_name text not null,
  record_id text, action text not null, created_at timestamptz not null default now()
);
alter table public.admin_audit enable row level security;
drop policy if exists admin_audit_read on public.admin_audit;
create policy admin_audit_read on public.admin_audit for select to authenticated using (private.is_admin());
grant select on public.admin_audit to authenticated;
create or replace function private.audit_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.is_admin() then insert into public.admin_audit(actor_id,table_name,record_id,action)
    values(auth.uid(),tg_table_name,coalesce(new.id::text,old.id::text),tg_op); end if;
  return coalesce(new, old);
end $$;
do $$ declare tab text; begin
  foreach tab in array array['products','categories','system_settings','orders','pcb_requests'] loop
    execute format('drop trigger if exists audit_write on public.%I', tab);
    execute format('create trigger audit_write after insert or update or delete on public.%I for each row execute function private.audit_change()',tab);
  end loop;
end $$;

create or replace function private.pcb_update() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status not in ('pending_quote','quoted','confirmed','producing','shipping','completed','cancelled')
    or new.quote_price < 0 then raise exception 'Trạng thái hoặc báo giá không hợp lệ.'; end if;
  new.updated_at := now(); return new;
end $$;
drop trigger if exists pcb_update on public.pcb_requests;
create trigger pcb_update before update on public.pcb_requests for each row execute function private.pcb_update();

create or replace function private.order_update() returns trigger language plpgsql security definer set search_path = '' as $$
declare item jsonb;
begin
  if new.order_status not in ('pending_payment','paid','processing','shipping','completed','cancelled')
    or new.payment_status not in ('pending','paid','failed','refunded') then raise exception 'Trạng thái không hợp lệ.'; end if;
  if old.order_status = 'cancelled' and new.order_status <> 'cancelled' then raise exception 'Đơn đã hủy không thể khôi phục. Vui lòng tạo đơn mới.'; end if;
  if new.order_status = 'cancelled' and old.order_status <> 'cancelled' and old.request_key is not null then
    for item in select value from jsonb_array_elements(old.items) loop
      update public.products set stock = stock + (item->>'quantity')::integer where id::text = item->>'productId';
    end loop;
  end if;
  new.updated_at := now(); return new;
end $$;
drop trigger if exists order_update on public.orders;
create trigger order_update before update on public.orders for each row execute function private.order_update();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('pcb-files','pcb-files',false,20971520,array['application/octet-stream'])
on conflict(id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function private.file_is_attached(file_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.pcb_requests r, jsonb_array_elements(r.specs) s, jsonb_array_elements(s->'files') f where f->>'fileKey' = file_name)
$$;
revoke all on function private.file_is_attached(text) from public;
grant execute on function private.file_is_attached(text) to authenticated;
drop policy if exists pcb_file_upload on storage.objects;
drop policy if exists pcb_file_read on storage.objects;
drop policy if exists pcb_file_delete on storage.objects;
create policy pcb_file_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'pcb-files' and (storage.foldername(name))[1] = auth.uid()::text
  and lower(storage.extension(name)) = any(array['zip','gbr','ger','gtl','gbl','gts','gbs','gto','gbo','gko','drl','csv','xlsx','xls','pdf','txt'])
);
create policy pcb_file_read on storage.objects for select to authenticated using (
  bucket_id = 'pcb-files' and (private.is_admin() or (storage.foldername(name))[1] = auth.uid()::text)
);
create policy pcb_file_delete on storage.objects for delete to authenticated using (
  bucket_id = 'pcb-files' and (private.is_admin() or ((storage.foldername(name))[1] = auth.uid()::text and
    not private.file_is_attached(name)))
);
-- Public catalog only. Private orders and files are never broadcast.
do $$ begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='products') then alter publication supabase_realtime add table public.products; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='categories') then alter publication supabase_realtime add table public.categories; end if;
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='system_settings') then alter publication supabase_realtime add table public.system_settings; end if;
  end if;
end $$;
-- Approved owner emails are configured privately by the database operator.
create table if not exists private.store_owners (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);
alter table private.store_owners enable row level security;
revoke all on private.store_owners from public, anon, authenticated;

create or replace function private.assign_verified_store_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and not coalesce(new.is_anonymous, false)
    and exists (select 1 from private.store_owners where email = lower(new.email)) then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb;
  end if;
  return new;
end $$;
revoke all on function private.assign_verified_store_owner() from public, anon, authenticated;
drop trigger if exists assign_verified_store_owner on auth.users;
create trigger assign_verified_store_owner before insert or update of email, email_confirmed_at
on auth.users for each row execute function private.assign_verified_store_owner();
-- Storage validates the multipart File MIME, even when the upload header is octet-stream.
-- Match the document formats already accepted by the form and extension RLS policy.
update storage.buckets
set allowed_mime_types = array[
  'application/octet-stream', 'application/zip', 'application/x-zip-compressed',
  'application/pdf', 'text/plain', 'text/csv', 'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/x-gerber', 'application/gerber'
]
where id = 'pcb-files';
update public.system_settings set "shop_name" = 'Thế Giới Linh Kiện & PCB', "hotline" = '0392.733.577', "zalo_phone" = '0392733577', "facebook_url" = 'https://www.facebook.com/nhan.votan.395', "email" = 'votannhan8@gmail.com', "address" = 'Làng Đại Học, Phường Đông Hòa, TP. Thủ Đức, TP. HCM (Giao hàng toàn quốc)', "bank_code" = 'MB', "bank_name" = 'MBBank (Quân Đội)', "bank_account" = '0392733577', "bank_owner" = 'VO TAN NHAN', "default_shipping_fee" = 30000, "free_shipping_threshold" = 500000, "announcement_text" = 'Nhận gia công PCB & PCBA từ số lượng nhỏ. Liên hệ để được tư vấn cấu hình phù hợp.', "show_announcement" = true, "announcement_speed" = 22, "announcement_bg_color" = '#0284c7', "announcement_text_color" = '#ffffff' where id = 'default';
-- Optional sample catalog. Review before running; existing rows are preserved.
insert into public.categories ("id","name","slug","description","icon") values ('c732dc8f-b8f9-773f-4265-f4b199ebe9df','ARDUINO','arduino','Arduino Uno R3, Mega 2560, Nano, Pro Mini và phụ kiện shield','fa-microchip') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('b6313f68-c031-a0f7-83d1-590514d28307','MÀN HÌNH LCD','man-hinh-lcd','Màn hình LCD 1602, OLED 0.96, TFT cảm ứng SPI/I2C','fa-tv') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('c2a8bc4a-224e-8faf-a84a-b544d758f311','MẠCH NẠP & KÍT PHÁT TRIỂN','mach-nap-kit','STM32, ESP32, ST-Link V2, J-Link, USB-UART CH340/CP2102','fa-laptop-code') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('2df4efb5-7a04-2c73-1751-69570b7f9ff7','MODULE CẢM BIẾN','module-cam-bien','Cảm biến nhiệt độ, khoảng cách, hồng ngoại, quang trở, gas','fa-satellite-dish') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('e0e8c8e7-4004-8b4f-1c52-9f83994d0656','NGUỒN & PIN','nguon-pin','Nguồn xung 5V/12V/24V, module hạ áp LM2596, pin sạc 18650','fa-bolt') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('3ffc89b5-711a-1624-9a99-3f8975da241d','ĐIỆN TRỞ','dien-tro','Điện trở cắm 1/4W, 1W, điện trở dán SMD, biến trở','fa-microchip') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('6d38decc-4c92-427f-e675-7e81c5180509','TỤ GỐM','tu-gom','Tụ gốm đa lớp, tụ cao áp, tụ dán SMD','fa-microchip') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('528091e6-4f78-c06e-8ac2-e4e0ab02a617','TỤ HÓA','tu-hoa','Tụ hóa nhôm 16V, 25V, 50V, 400V các loại','fa-microchip') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('4800a0d9-ab0d-8f7e-55e2-259382ce4739','CÔNG TẮC','cong-tac','Công tắc bập bênh, công tắc gạt, công tắc hành trình','fa-toggle-on') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('63be7062-c0df-9729-bea0-a26294919594','NÚT NHẤN','nut-nhan','Nút nhấn 2 chân, 4 chân, nút nhấn giữ, nút nhấn đề','fa-circle-dot') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('ccd6cecf-6fb7-e768-3bcf-053f206107b3','ĐÈN LED','den-led','LED 3mm, 5mm, LED RGB, LED 7 đoạn, LED dán SMD','fa-lightbulb') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('309066ab-8a1a-24f8-db57-73ec2a45b3a6','JACK','jack','Jack DC, Jack âm thanh, Header đực/cái, Domino, Type-C','fa-plug') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('28a63e2d-cb48-1b38-e8ca-3571691fb0c0','DÂY BUS, DÂY ĐIỆN','day-bus-day-dien','Dây cắm testboard đực-đực, đực-cái, cái-cái, dây điện nhiều màu','fa-cable-car') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('1e27f58a-c6db-5041-f71a-49e0a4714f8f','BREADBOARD','breadboard','Testboard 400 lỗ, 830 lỗ, board đồng đục lỗ','fa-border-all') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('d1e2afeb-00de-ede9-8833-1338183c583c','HỘP, NGĂN ĐỰNG','hop-ngan-dung','Hộp nhựa đựng linh kiện nhiều ngăn, hộp mạch điện tử','fa-box-open') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('24964d27-2e8f-2c04-15a1-400676b63630','GIA CÔNG MẠCH IN (PCB)','gia-cong-pcb','Gia công bo mạch in FR-4 chất lượng cao 1-32 lớp, xem 3D Gerber','fa-layer-group') on conflict (slug) do nothing;
insert into public.categories ("id","name","slug","description","icon") values ('0ffa4cf6-21d6-f777-3a93-54807d14f4f4','GIA CÔNG HÀN LẮP (PCBA)','gia-cong-pcba','Hàn dán SMT tự động, hàn cắm DIP, cắt Stencil laser','fa-screwdriver-wrench') on conflict (slug) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","datasheet_url","attributes","is_featured","status","created_at") values ('11ad9285-70fa-67f5-a96c-381263ec60d9','MCU-STM32F401','Kit STM32F401CCU6 BlackPill (ARM Cortex-M4 84MHz)','kit-stm32f401ccu6-blackpill','MẠCH NẠP & KÍT PHÁT TRIỂN','mach-nap-kit','WeAct Studio',85000,110000,120,'Cái','https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80","https://images.unsplash.com/photo-1608564697071-ddf911d81370?w=600&auto=format&fit=crop&q=80"]','Kit phát triển vi điều khiển STM32F401CCU6 với chip lõi ARM Cortex-M4 32-bit tốc độ 84MHz, bộ nhớ Flash 256KB, SRAM 64KB. Cổng nạp và giao tiếp USB Type-C hiện đại. Tương thích chuẩn lập trình Arduino IDE, Keil C, STM32CubeIDE.','https://www.st.com/resource/en/datasheet/stm32f401cc.pdf','[{"name":"Vi điều khiển","value":"STM32F401CCU6 (ARM Cortex-M4)"},{"name":"Xung nhịp","value":"84 MHz"},{"name":"Bộ nhớ Flash","value":"256 KB"},{"name":"SRAM","value":"64 KB"},{"name":"Cổng giao tiếp","value":"USB Type-C"},{"name":"Điện áp hoạt động","value":"3.3V DC (Nguồn vào 5V qua USB)"}]',true,'active','2026-11-15T08:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","datasheet_url","attributes","is_featured","status","created_at") values ('d64939ab-de20-0112-ac8b-33b48d2eb9b7','MCU-ESP32-WROOM','Module ESP32-WROOM-32D Type-C WiFi + Bluetooth Dual Core','module-esp32-wroom-32d-type-c','MẠCH NẠP & KÍT PHÁT TRIỂN','mach-nap-kit','Espressif Systems',95000,125000,85,'Cái','https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=600&auto=format&fit=crop&q=80"]','Bo mạch phát triển IoT ESP32 tích hợp vi xử lý 2 nhân Xtensa 32-bit LX6 240MHz, kết nối WiFi 802.11 b/g/n và Bluetooth 4.2 BR/EDR & BLE. Phiên bản nâng cấp Type-C truyền dữ liệu tốc độ cao, IC nạp CH340 / CP2102 ổn định.','https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32d_esp32-wroom-32u_datasheet_en.pdf','[{"name":"Nhân xử lý","value":"Dual-core Xtensa 32-bit LX6 @ 240MHz"},{"name":"Kết nối","value":"WiFi 2.4GHz + Bluetooth 4.2 BLE"},{"name":"Bộ nhớ Flash","value":"4 MB (32 Mbit)"},{"name":"SRAM","value":"520 KB"},{"name":"Cổng nạp","value":"USB Type-C"}]',true,'active','2026-11-16T09:30:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","datasheet_url","attributes","is_featured","status","created_at") values ('7804776a-3df1-a5dc-3508-699dc3392c9f','SEN-DHT22-AM2302','Cảm biến Nhiệt Độ & Độ Ẩm Kỹ Thuật Số DHT22 (AM2302)','cam-bien-nhiet-do-do-am-dht22','MODULE CẢM BIẾN','module-cam-bien','Aosong',65000,85000,64,'Cái','https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80"]','Cảm biến DHT22 (AM2302) đo nhiệt độ và độ ẩm kỹ thuật số với độ chính xác cao hơn so với DHT11. Thích hợp cho các trạm thời tiết, nhà kính thông minh, điều hòa tự động.','https://www.sparkfun.com/datasheets/Sensors/Temperature/DHT22.pdf','[{"name":"Dải đo độ ẩm","value":"0 - 100% RH (±2% RH)"},{"name":"Dải đo nhiệt độ","value":"-40 đến 80°C (±0.5°C)"},{"name":"Chuẩn giao tiếp","value":"1-Wire Digital"},{"name":"Điện áp hoạt động","value":"3.3V - 5.5V DC"}]',true,'active','2026-11-14T11:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","datasheet_url","attributes","is_featured","status","created_at") values ('ca0accdb-2a3b-4ec3-de4d-fcdd9438719c','SEN-MPU6050','Module Cảm Biến Góc Nghiêng & Gia Tốc 6 Trục MPU-6050 (GY-521)','module-cam-bien-gia-toc-mpu6050','MODULE CẢM BIẾN','module-cam-bien','InvenSense',45000,60000,90,'Cái','https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600&auto=format&fit=crop&q=80"]','Module tích hợp con quay hồi chuyển 3 trục (Gyroscope) và cảm biến gia tốc 3 trục (Accelerometer) cùng bộ xử lý chuyển động kỹ thuật số phần cứng DMP. Chuẩn giao tiếp I2C.','https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf','[{"name":"Cảm biến","value":"3 Trục Con quay + 3 Trục Gia tốc"},{"name":"Chuẩn giao tiếp","value":"I2C (tối đa 400kHz)"},{"name":"Bộ chuyển đổi ADC","value":"16-bit tích hợp"},{"name":"Điện áp cấp","value":"3V - 5V DC"}]',false,'active','2026-11-13T10:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","datasheet_url","attributes","is_featured","status","created_at") values ('6264990e-6459-cf3a-0624-5c5418316e40','PWR-LM2596-VOLT','Mạch Giảm Áp DC-DC LM2596 Có Màn Hình LED Đo Điện Áp 3A','mach-giam-ap-dc-dc-lm2596-co-led','NGUỒN & PIN','nguon-pin','OEM High-Grade',48000,65000,75,'Cái','https://images.unsplash.com/photo-1563770660941-20978e870e26?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1563770660941-20978e870e26?w=600&auto=format&fit=crop&q=80"]','Mạch Buck hạ áp xung tần số cao với hiệu suất chuyển đổi lên tới 92%. Tích hợp màn hình LED 3 số hiển thị điện áp vào/ra thuận tiện và nút bấm chuyển đổi đo kiểm.','https://www.ti.com/lit/ds/symlink/lm2596.pdf','[{"name":"Điện áp đầu vào","value":"4.0V - 40V DC"},{"name":"Điện áp đầu ra","value":"1.25V - 37V DC (Điều chỉnh biến trở)"},{"name":"Dòng điện ra tối đa","value":"3A (Khuyên dùng 2A nếu không tản nhiệt)"},{"name":"Tần số chuyển mạch","value":"150 kHz"}]',true,'active','2026-11-12T07:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","attributes","is_featured","status","created_at") values ('e1b0b747-3797-9907-50f9-159f69b9d8e8','SMD-RES-0805-KIT','Tập Sổ Điện Trở Dán SMD 0805 Chính Xác 1% (50 Giá Trị x 25 Con)','tap-so-dien-tro-dan-smd-0805','ĐIỆN TRỞ','dien-tro','Yageo',180000,220000,45,'Cuốn','https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600&auto=format&fit=crop&q=80"]','Sổ mẫu linh kiện điện trở dán SMD 0805 đóng gói dạng tập sổ tiện lợi cho kỹ sư R&D và sinh viên điện tử. Gồm 50 dải giá trị từ 10 Ohm đến 1 Mega Ohm, dung sai chuẩn 1%.','[{"name":"Kích thước đóng gói","value":"SMD 0805 (2.0 x 1.25mm)"},{"name":"Dung sai","value":"±1%"},{"name":"Công suất","value":"1/8W (0.125W)"},{"name":"Tổng số lượng","value":"1250 con (50 giá trị x 25 con)"}]',false,'active','2026-11-11T14:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","attributes","is_featured","status","created_at") values ('6b516ee6-0697-5878-7008-e5c4b36ea2cf','CONN-TYPEC-16P','Jack Cắm USB Type-C 16 Chân SMD Chân Cắm PCB (Gói 10 Cái)','jack-cam-usb-type-c-16p-smd','JACK','jack','Korean Precision',35000,45000,200,'Gói (10 cái)','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80"]','Cổng cắm USB Type-C 16 Pin chân dán bề mặt SMD kết hợp 4 chân định vị xuyên lỗ củng cố cơ khí, chịu lực cắm rút cao. Hỗ trợ sạc nhanh và truyền dữ liệu USB 2.0.','[{"name":"Kiểu chân","value":"16 Pin SMD + 4 DIP leg"},{"name":"Dòng định mức","value":"3A Max"},{"name":"Độ bền cơ khí","value":"> 10.000 lần cắm rút"}]',false,'active','2026-11-10T12:00:00Z') on conflict (sku) do nothing;
insert into public.products ("id","sku","name","slug","category","category_slug","brand","price","compare_price","stock","unit","thumbnail","images","description","attributes","is_featured","status","created_at") values ('850b7a8e-78a7-3fcf-f95e-2c79f18a3b1a','MOD-RL2-5V-OPTO','Module Relay 5V 2 Kênh Kích Cao/Thấp Cách Ly Quang Opto','module-relay-5v-2-kenh-opto','MẠCH NẠP & KÍT PHÁT TRIỂN','mach-nap-kit','Songle / OEM',32000,42000,110,'Cái','https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=600&auto=format&fit=crop&q=80','["https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=600&auto=format&fit=crop&q=80"]','Module điều khiển đóng cắt tải AC 250V 10A hoặc DC 30V 10A với 2 rơ-le Songle độc lập. Có Optocoupler cách ly an toàn bảo vệ vi điều khiển, jumper chọn kích mức Cao (High) hoặc Thấp (Low).','[{"name":"Điện áp cuộn hút","value":"5V DC"},{"name":"Tiếp điểm chịu tải","value":"10A 250VAC / 10A 30VDC"},{"name":"Cách ly","value":"Optocoupler cách ly quang"}]',false,'active','2026-11-09T09:00:00Z') on conflict (sku) do nothing;
commit;
