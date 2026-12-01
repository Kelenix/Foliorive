-- Bannière de la page boutique : image large choisie par le vendeur (ADR-028).
alter table public.sellers add column banner_path text;

-- Publique comme le reste du profil, modifiable par le vendeur lui-même (règle sellers_update_own).
grant select (banner_path) on public.sellers to anon;
grant update (banner_path) on public.sellers to authenticated;
