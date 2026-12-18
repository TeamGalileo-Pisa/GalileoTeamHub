-- Contatore anonimo del link pubblico del merchandising.
-- Si registra solo un identificativo casuale generato dal browser (nessun dato personale):
-- un visitatore conta una volta al giorno. Le statistiche le legge solo il team leader.
create table if not exists public.merch_link_visits(
  day date not null default (now() at time zone 'Europe/Rome')::date,
  visitor_id uuid not null,
  first_seen timestamptz not null default now(),
  primary key (day, visitor_id)
);
alter table public.merch_link_visits enable row level security;
revoke all on public.merch_link_visits from public, anon, authenticated;

create or replace function public.record_merch_link_visit(p_visitor uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if p_visitor is null then return; end if;
  insert into public.merch_link_visits(visitor_id) values (p_visitor) on conflict do nothing;
end; $$;
revoke all on function public.record_merch_link_visit(uuid) from public;
grant execute on function public.record_merch_link_visit(uuid) to anon, authenticated;

create or replace function public.merch_link_stats()
returns table(visitors_today integer, visitors_total integer, buyers integer, orders integer)
language plpgsql stable security definer set search_path=''
as $$
begin
  if not exists(select 1 from public.system_roles where user_id = auth.uid() and role = 'team_leader') then
    raise exception 'FORBIDDEN';
  end if;
  return query select
    (select count(*)::integer from public.merch_link_visits where day = (now() at time zone 'Europe/Rome')::date),
    (select count(distinct visitor_id)::integer from public.merch_link_visits),
    (select count(distinct coalesce(lower(buyer_email), lower(buyer_first_name || ' ' || buyer_last_name)))::integer
       from public.merch_orders where status in ('ordered','paid') and (buyer_email is not null or buyer_first_name is not null)),
    (select count(*)::integer from public.merch_orders where status in ('ordered','paid'));
end; $$;
revoke all on function public.merch_link_stats() from public, anon;
grant execute on function public.merch_link_stats() to authenticated;
