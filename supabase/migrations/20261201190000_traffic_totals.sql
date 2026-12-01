-- Totaux de visites pour la page Provenance, calculés en base : par jour, par source et par pays.
-- p_seller_id null = toute la plateforme (administrateur). Réservé au serveur.
create function public.traffic_totals(p_since date, p_seller_id uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with rows as (
    select day, source, country, views
    from public.traffic_daily
    where day >= p_since and (p_seller_id is null or seller_id = p_seller_id)
  )
  select jsonb_build_object(
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'views', total) order by day)
      from (select day, sum(views)::integer as total from rows group by day) d), '[]'::jsonb),
    'by_source', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'views', total) order by total desc)
      from (select source, sum(views)::integer as total from rows group by source) s), '[]'::jsonb),
    'by_country', coalesce((select jsonb_agg(jsonb_build_object('country', country, 'views', total) order by total desc)
      from (select country, sum(views)::integer as total from rows group by country) c), '[]'::jsonb)
  );
$$;

revoke execute on function public.traffic_totals(date, uuid) from public, anon, authenticated;
grant execute on function public.traffic_totals(date, uuid) to service_role;
