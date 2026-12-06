-- Approved owner emails are configured privately by the database operator.
begin;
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
commit;
