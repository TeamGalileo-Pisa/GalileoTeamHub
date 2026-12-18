-- Codice di sicurezza del magazzino.
-- Ogni scrittura sulle tabelle del magazzino fatta dall'app (API PostgREST) deve portare
-- l'header "x-inventory-code" con il codice corretto. Senza codice, o con codice errato,
-- l'operazione viene annullata dal database: non basta saltare l'interfaccia.
-- Il codice è conservato solo come hash bcrypt e NON è in questo file: si imposta con
-- public.inventory_set_security_code(). Finché non è impostato le scritture sono bloccate.
-- SQL editor, migrazioni e service_role (nessun header PostgREST / ruolo service_role) restano esenti.

create table if not exists public.inventory_security(
  id boolean primary key default true check (id),
  code_hash text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.inventory_security enable row level security;
revoke all on public.inventory_security from public, anon, authenticated;

create or replace function private.inventory_require_security_code()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
  v_headers text := current_setting('request.headers', true);
  v_hash text;
  v_code text;
begin
  -- Fuori da PostgREST (SQL editor, migrazioni) o con ruolo service_role: nessun controllo.
  if coalesce(v_headers, '') = '' or coalesce(auth.role(), '') = 'service_role' then return null; end if;
  select code_hash into v_hash from public.inventory_security where id;
  if v_hash is null then raise exception 'SECURITY_CODE_NOT_SET'; end if;
  v_code := coalesce(v_headers::json ->> 'x-inventory-code', '');
  if v_code = '' then raise exception 'SECURITY_CODE_REQUIRED'; end if;
  if v_hash <> extensions.crypt(v_code, v_hash) then raise exception 'SECURITY_CODE_INVALID'; end if;
  return null;
end; $$;
revoke all on function private.inventory_require_security_code() from public, anon;
grant execute on function private.inventory_require_security_code() to authenticated, service_role;

do $$
declare t text;
begin
  foreach t in array array['inventory_warehouses','inventory_items','inventory_movements','inventory_locations','inventory_purchase_requests','inventory_settings'] loop
    execute format('drop trigger if exists inventory_security_code on public.%I', t);
    execute format('create trigger inventory_security_code before insert or update or delete on public.%I for each statement execute function private.inventory_require_security_code()', t);
  end loop;
end $$;

-- Imposta o cambia il codice. Se esiste già serve il codice attuale.
create or replace function public.inventory_set_security_code(p_new text, p_current text default '')
returns void language plpgsql security definer set search_path=''
as $$
declare v_hash text;
begin
  if not private.can_manage_logistics_inventory() then raise exception 'FORBIDDEN'; end if;
  if char_length(coalesce(p_new, '')) not between 8 and 64 or p_new !~ '^[A-Za-z0-9-]+$' then raise exception 'SECURITY_CODE_WEAK'; end if;
  select code_hash into v_hash from public.inventory_security where id;
  if v_hash is not null and v_hash <> extensions.crypt(coalesce(p_current, ''), v_hash) then raise exception 'SECURITY_CODE_INVALID'; end if;
  insert into public.inventory_security(id, code_hash, updated_by)
  values (true, extensions.crypt(p_new, extensions.gen_salt('bf', 10)), auth.uid())
  on conflict (id) do update set code_hash = excluded.code_hash, updated_at = now(), updated_by = excluded.updated_by;
end; $$;
revoke all on function public.inventory_set_security_code(text, text) from public, anon;
grant execute on function public.inventory_set_security_code(text, text) to authenticated, service_role;
