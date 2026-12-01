-- « Ce que tu vas apprendre » et nombre de pages sur la fiche d'un ebook (ADR-034).
-- Jusqu'à 8 points de 160 caractères ; le nombre de pages est facultatif (un EPUB n'en a pas).

create function public.valid_learning_points(p_points text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(p_points) <= 8
    and not exists (select 1 from unnest(p_points) as point where char_length(point) not between 1 and 160);
$$;

alter table public.ebooks
  add column learning_points text[] not null default '{}'
    constraint ebooks_learning_points_valid check (public.valid_learning_points(learning_points)),
  add column page_count integer check (page_count between 1 and 10000);

grant update (learning_points, page_count) on public.ebooks to authenticated;
