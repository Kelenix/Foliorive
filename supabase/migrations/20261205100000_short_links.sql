-- Liens courts (ADR-043) : foliorive.com/<code> mène à une boutique ou à un ebook, et la visite
-- est comptée pour le réseau choisi (Instagram, TikTok…) sans écrire utm_source dans le lien.
create table public.short_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(code) between 2 and 30),
  seller_id uuid not null references public.sellers (id) on delete cascade,
  -- Vide : le lien mène à la boutique.
  ebook_id uuid references public.ebooks (id) on delete cascade,
  source public.traffic_source not null,
  clicks integer not null default 0 check (clicks >= 0),
  created_at timestamptz not null default now()
);

create index short_links_seller_idx on public.short_links (seller_id, created_at desc);

alter table public.short_links enable row level security;
revoke all on table public.short_links from anon, authenticated;
grant select, delete on public.short_links to authenticated;
grant insert (code, seller_id, ebook_id, source) on public.short_links to authenticated;
grant all on table public.short_links to service_role;

-- Le vendeur ne voit et ne gère que ses liens, et seulement vers ses propres ebooks.
create policy short_links_select_own on public.short_links
  for select to authenticated using (public.owns_seller(seller_id));
create policy short_links_insert_own on public.short_links
  for insert to authenticated
  with check (
    public.owns_seller(seller_id)
    and (ebook_id is null or exists (
      select 1 from public.ebooks e where e.id = ebook_id and e.seller_id = short_links.seller_id
    ))
  );
create policy short_links_delete_own on public.short_links
  for delete to authenticated using (public.owns_seller(seller_id));

-- Suivi d'un lien : compte le clic et donne la destination. Un ebook qui n'est plus publié
-- renvoie vers la boutique. Réservé au serveur.
create function public.follow_short_link(p_code text, p_count boolean default true)
returns table (seller_slug text, ebook_slug text, source text)
language sql
volatile
security definer
set search_path = ''
as $$
  with link as (
    select l.id, l.seller_id, l.ebook_id, l.source from public.short_links l where l.code = p_code
  ), hit as (
    update public.short_links l set clicks = l.clicks + 1
    from link where l.id = link.id and p_count
  )
  select s.slug, e.slug, link.source::text
  from link
  join public.sellers s on s.id = link.seller_id
  left join public.ebooks e on e.id = link.ebook_id and e.status = 'published';
$$;

revoke execute on function public.follow_short_link(text, boolean) from public, anon, authenticated;
grant execute on function public.follow_short_link(text, boolean) to service_role;
