-- Pays des visiteurs (ADR-032) : estimé dans le navigateur d'après le fuseau horaire de
-- l'appareil, sans adresse IP ni cookie. Les compteurs restent des totaux par jour.
alter table public.traffic_daily add column country text check (country ~ '^[A-Z]{2}$');

alter table public.traffic_daily drop constraint traffic_daily_key;
alter table public.traffic_daily add constraint traffic_daily_key
  unique nulls not distinct (day, source, page, seller_id, ebook_id, country);

drop function public.record_visit(public.traffic_source, text, uuid, uuid);

create function public.record_visit(
  p_source public.traffic_source,
  p_page text,
  p_seller_id uuid default null,
  p_ebook_id uuid default null,
  p_country text default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.traffic_daily (source, page, seller_id, ebook_id, country, views)
  values (p_source, p_page, p_seller_id, p_ebook_id, p_country, 1)
  on conflict on constraint traffic_daily_key
  do update set views = public.traffic_daily.views + 1;
$$;

revoke execute on function public.record_visit(public.traffic_source, text, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.record_visit(public.traffic_source, text, uuid, uuid, text)
  to service_role;
