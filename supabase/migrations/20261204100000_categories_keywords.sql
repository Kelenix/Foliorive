-- Catégorie et mots-clés d'un ebook, pour le référencement et une vitrine à plusieurs vendeurs (ADR-041).
-- Les catégories sont communes à toute la plateforme (même rangement pour tous les vendeurs) ;
-- les mots-clés sont libres : jusqu'à 15, de 2 à 40 caractères, en minuscules.

create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null unique check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 300),
  position integer not null default 0
);

insert into public.categories (slug, name, position, description) values
  ('romans', 'Romans', 10, 'Romans contemporains, historiques et littéraires.'),
  ('polars-thrillers', 'Polars et thrillers', 20, 'Enquêtes, suspense et romans noirs.'),
  ('imaginaire', 'Science-fiction et fantasy', 30, 'Mondes imaginaires, futurs possibles et magie.'),
  ('romance', 'Romance', 40, 'Histoires d''amour, de la comédie romantique à la saga.'),
  ('jeunesse', 'Jeunesse', 50, 'Livres pour les enfants et les adolescents.'),
  ('poesie-theatre', 'Poésie et théâtre', 60, 'Recueils de poèmes, pièces et textes courts.'),
  ('biographies', 'Biographies et témoignages', 70, 'Récits de vie, mémoires et témoignages.'),
  ('developpement-personnel', 'Développement personnel', 80, 'Confiance en soi, habitudes, organisation et motivation.'),
  ('business-entrepreneuriat', 'Business et entrepreneuriat', 90, 'Créer, lancer et faire grandir une activité.'),
  ('argent-finances', 'Argent et finances personnelles', 100, 'Budget, épargne et gestion de son argent.'),
  ('marketing-reseaux', 'Marketing et réseaux sociaux', 110, 'Se faire connaître, vendre en ligne, créer du contenu.'),
  ('informatique-numerique', 'Informatique et numérique', 120, 'Outils numériques, programmation et intelligence artificielle.'),
  ('etudes-langues', 'Études et langues', 130, 'Réviser, apprendre une langue, réussir ses examens.'),
  ('sante-bien-etre', 'Santé et bien-être', 140, 'Alimentation, sommeil, forme et équilibre.'),
  ('sport', 'Sport', 150, 'Entraînement, préparation et pratique sportive.'),
  ('cuisine-boissons', 'Cuisine et boissons', 160, 'Recettes, techniques et boissons.'),
  ('maison-jardin', 'Maison, jardin et bricolage', 170, 'Aménager, cultiver et réparer soi-même.'),
  ('parentalite-famille', 'Parentalité et famille', 180, 'Grossesse, éducation et vie de famille.'),
  ('voyages', 'Voyages', 190, 'Guides, carnets et récits de voyage.'),
  ('arts-loisirs', 'Arts et loisirs créatifs', 200, 'Dessin, photo, musique, couture et autres loisirs.'),
  ('histoire-societe', 'Histoire et société', 210, 'Histoire, actualité, culture et idées.'),
  ('spiritualite', 'Spiritualité et religion', 220, 'Foi, méditation et quête de sens.');

alter table public.categories enable row level security;
revoke all on table public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;
create policy categories_select_all on public.categories for select to anon, authenticated using (true);

create function public.valid_keywords(p_keywords text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(p_keywords) <= 15
    and not exists (
      select 1 from unnest(p_keywords) as keyword
      where char_length(keyword) not between 2 and 40 or keyword <> lower(keyword)
    )
    and cardinality(p_keywords) = (select count(distinct keyword) from unnest(p_keywords) as keyword);
$$;

alter table public.ebooks
  add column category_slug text references public.categories (slug) on update cascade on delete set null,
  add column keywords text[] not null default '{}'
    constraint ebooks_keywords_valid check (public.valid_keywords(keywords));

create index ebooks_category_slug_idx on public.ebooks (category_slug) where status = 'published';

grant update (category_slug, keywords) on public.ebooks to authenticated;

-- Les pages de catégorie comptent leurs visites comme les autres pages publiques.
alter table public.traffic_daily
  drop constraint traffic_daily_page_check,
  add constraint traffic_daily_page_check check (page in ('accueil', 'boutique', 'ebook', 'categorie'));
