-- Apply AFTER 20261120_init_schema.sql. Transactional, safe to re-run.
begin;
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
commit;
