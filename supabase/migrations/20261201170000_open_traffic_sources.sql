-- Mesure par canal (ADR-031) : toute valeur utm_source (annuaire, campagne) et tout site
-- d'origine sont gardés sous leur nom, au lieu d'une liste fermée.
alter domain public.traffic_source drop constraint traffic_source_check;
alter domain public.traffic_source add constraint traffic_source_format
  check (value ~ '^[a-z0-9]+([.-][a-z0-9]+)*$' and char_length(value) <= 60);

-- Compteurs gardés 25 mois au plus (recommandation CNIL pour la mesure d'audience).
create function public.purge_old_traffic()
returns integer
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from public.traffic_daily
    where day < (current_date - interval '25 months')
    returning 1
  )
  select count(*)::integer from deleted;
$$;

revoke execute on function public.purge_old_traffic() from public, anon, authenticated;
grant execute on function public.purge_old_traffic() to service_role;
