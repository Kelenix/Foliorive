-- Avis des lecteurs (ADR-033). Seul un acheteur de l'ebook peut en donner un, un seul par ebook.
-- L'avis paraît tout de suite ; l'administrateur de la plateforme peut le masquer pour une raison
-- de la liste, que l'auteur voit. Si l'auteur le corrige, il paraît à nouveau.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid not null references public.ebooks (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 2000),
  status text not null default 'published' check (status in ('published', 'hidden')),
  moderation_reason text
    check (moderation_reason in ('propos', 'personnel', 'hors-sujet', 'publicite', 'interet')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ebook_id, user_id),
  constraint reviews_hidden_has_reason check ((status = 'hidden') = (moderation_reason is not null))
);

create index reviews_ebook_published_idx on public.reviews (ebook_id, created_at desc)
  where status = 'published';

create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

-- Un avis masqué que son auteur corrige redevient visible. Un changement de statut (masquer,
-- afficher) vient de l'administration et ne touche pas au texte.
create function public.republish_edited_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = old.status
    and (new.rating <> old.rating or new.body <> old.body or new.author_name <> old.author_name) then
    new.status := 'published';
    new.moderation_reason := null;
  end if;
  return new;
end;
$$;

create trigger reviews_republish_edited
before update on public.reviews
for each row execute function public.republish_edited_review();

alter table public.reviews enable row level security;
revoke all on table public.reviews from anon, authenticated;

-- Lecture : jamais le compte de l'auteur. Le serveur retrouve l'avis du lecteur connecté
-- avec la clé secrète, après avoir vérifié sa session.
grant select (id, ebook_id, author_name, rating, body, status, moderation_reason, created_at, updated_at)
  on public.reviews to anon, authenticated;
grant insert (ebook_id, user_id, author_name, rating, body) on public.reviews to authenticated;
grant update (author_name, rating, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant all on public.reviews to service_role;

create policy reviews_select_published on public.reviews
  for select to anon, authenticated using (status = 'published');
create policy reviews_select_own on public.reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy reviews_insert_buyer on public.reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.has_paid_for(ebook_id));
create policy reviews_update_own on public.reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy reviews_delete_own on public.reviews
  for delete to authenticated using (user_id = (select auth.uid()));

-- Note moyenne et nombre d'avis affichés, calculés avec les droits de celui qui lit.
create view public.ebook_ratings
with (security_invoker = true)
as
  select ebook_id, count(*)::integer as review_count, round(avg(rating), 1)::float8 as rating_avg
  from public.reviews
  where status = 'published'
  group by ebook_id;

grant select on public.ebook_ratings to anon, authenticated, service_role;
