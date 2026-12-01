-- Foliorive : schéma initial, règles d'accès (RLS) et espaces de stockage.
-- Principe : le navigateur ne lit que ce que les politiques autorisent. Toute écriture sensible
-- (commandes, paiements, livraisons) passe par le serveur avec la clé secrète.

create type public.ebook_status as enum ('draft', 'published', 'unpublished');
create type public.ebook_format as enum ('pdf', 'epub');
create type public.order_status as enum ('pending', 'paid', 'expired', 'failed', 'refunded');
create type public.delivery_status as enum ('pending', 'sending', 'sent', 'failed');

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Vendeurs ------------------------------------------------------------------------------------

create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete restrict,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  display_name text not null check (char_length(display_name) between 1 and 80),
  bio text not null default '' check (char_length(bio) <= 1000),
  avatar_path text,
  legal_name text not null default '' check (char_length(legal_name) <= 160),
  legal_address text not null default '' check (char_length(legal_address) <= 300),
  legal_siret text not null default '' check (char_length(legal_siret) <= 40),
  contact_email text not null default '' check (char_length(contact_email) <= 254),
  vat_notice text not null default '' check (char_length(vat_notice) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger sellers_set_updated_at
before update on public.sellers
for each row execute function public.set_updated_at();

-- Ebooks --------------------------------------------------------------------------------------

create table public.ebooks (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete restrict,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 80),
  title text not null default '' check (char_length(title) <= 160),
  author_name text not null default '' check (char_length(author_name) <= 120),
  description text not null default '' check (char_length(description) <= 5000),
  price_cents integer check (price_cents is null or price_cents between 50 and 100000),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  cover_path text,
  status public.ebook_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ebooks_publishable check (
    status <> 'published'
    or (
      char_length(title) > 0
      and char_length(author_name) > 0
      and price_cents is not null
      and cover_path is not null
    )
  )
);

create index ebooks_seller_id_idx on public.ebooks (seller_id);
create index ebooks_published_idx on public.ebooks (published_at desc) where status = 'published';

create trigger ebooks_set_updated_at
before update on public.ebooks
for each row execute function public.set_updated_at();

create table public.ebook_files (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid not null references public.ebooks (id) on delete restrict,
  format public.ebook_format not null,
  storage_path text not null,
  file_name text not null check (char_length(file_name) between 1 and 200),
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ebook_id, format)
);

create trigger ebook_files_set_updated_at
before update on public.ebook_files
for each row execute function public.set_updated_at();

-- Adresse stable : le slug se fige à la première publication, la propriété ne change jamais,
-- et un ebook ne peut être publié qu'avec au moins un fichier.
create function public.guard_ebook_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.seller_id <> old.seller_id then
      raise exception 'ebook_owner_locked' using errcode = 'check_violation';
    end if;
    if old.published_at is not null and new.slug <> old.slug then
      raise exception 'ebook_slug_locked' using errcode = 'check_violation';
    end if;
    new.published_at := coalesce(old.published_at, new.published_at);
  end if;

  if new.status = 'published' then
    if not exists (select 1 from public.ebook_files f where f.ebook_id = new.id) then
      raise exception 'ebook_file_missing' using errcode = 'check_violation';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;

  return new;
end;
$$;

create trigger ebooks_guard_changes
before insert or update on public.ebooks
for each row execute function public.guard_ebook_changes();

-- Commandes -----------------------------------------------------------------------------------

create table public.orders (
  id uuid primary key,
  ebook_id uuid not null references public.ebooks (id) on delete restrict,
  seller_id uuid not null references public.sellers (id) on delete restrict,
  user_id uuid references auth.users (id) on delete set null,
  ebook_title text not null,
  amount_cents integer not null check (amount_cents >= 50),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  customer_email text check (customer_email = lower(customer_email)),
  status public.order_status not null default 'pending',
  stripe_checkout_session_id text not null unique,
  stripe_payment_intent_id text unique,
  confirmation_secret_hash text not null,
  download_token_hash text unique,
  delivery_status public.delivery_status not null default 'pending',
  delivery_attempts integer not null default 0,
  delivery_error text,
  delivered_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_seller_created_idx on public.orders (seller_id, created_at desc);
create index orders_user_id_idx on public.orders (user_id);
create index orders_guest_email_idx on public.orders (customer_email) where user_id is null;

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- Fonctions utilisées par les politiques ------------------------------------------------------

create function public.owns_seller(p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sellers s
    where s.id = p_seller_id and s.user_id = (select auth.uid())
  );
$$;

create function public.has_paid_for(p_ebook_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.ebook_id = p_ebook_id
      and o.user_id = (select auth.uid())
      and o.status = 'paid'
  );
$$;

-- Rattache au compte connecté les achats faits sans compte avec la même adresse e-mail,
-- uniquement si cette adresse est confirmée par le fournisseur d'identité (Google).
create function public.claim_guest_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_count integer;
begin
  select lower(u.email) into v_email
  from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null;

  if v_email is null then
    return 0;
  end if;

  update public.orders
  set user_id = (select auth.uid())
  where user_id is null and customer_email = v_email;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Droits et politiques ------------------------------------------------------------------------

alter table public.sellers enable row level security;
alter table public.ebooks enable row level security;
alter table public.ebook_files enable row level security;
alter table public.orders enable row level security;

revoke all on table public.sellers, public.ebooks, public.ebook_files, public.orders
  from anon, authenticated;
revoke execute on function public.owns_seller(uuid), public.has_paid_for(uuid),
  public.claim_guest_orders(), public.guard_ebook_changes()
  from public, anon;
grant execute on function public.owns_seller(uuid), public.has_paid_for(uuid),
  public.claim_guest_orders()
  to authenticated;

-- Profil vendeur : public (page boutique, pages légales), modifiable par son propriétaire.
grant select (id, slug, display_name, bio, avatar_path, legal_name, legal_address, legal_siret,
  contact_email, vat_notice, created_at)
  on public.sellers to anon;
grant select on public.sellers to authenticated;
grant update (slug, display_name, bio, avatar_path, legal_name, legal_address, legal_siret,
  contact_email, vat_notice)
  on public.sellers to authenticated;

create policy sellers_select_all on public.sellers
  for select to anon, authenticated using (true);
create policy sellers_update_own on public.sellers
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Ebooks : publiés visibles par tous, le reste par le vendeur, et par les acheteurs.
grant select on public.ebooks to anon, authenticated;
grant insert (seller_id, slug, title, author_name, description, price_cents, currency,
  cover_path, status)
  on public.ebooks to authenticated;
grant update (slug, title, author_name, description, price_cents, currency, cover_path, status)
  on public.ebooks to authenticated;

create policy ebooks_select_published on public.ebooks
  for select to anon, authenticated using (status = 'published');
create policy ebooks_select_own on public.ebooks
  for select to authenticated using (public.owns_seller(seller_id));
create policy ebooks_select_purchased on public.ebooks
  for select to authenticated using (public.has_paid_for(id));
create policy ebooks_insert_own on public.ebooks
  for insert to authenticated with check (public.owns_seller(seller_id));
create policy ebooks_update_own on public.ebooks
  for update to authenticated
  using (public.owns_seller(seller_id))
  with check (public.owns_seller(seller_id));

-- Fichiers : la ligne (format, nom) est lisible pour un ebook visible. Le fichier lui-même
-- reste dans un espace privé et ne sort que par un lien signé produit côté serveur.
grant select on public.ebook_files to anon, authenticated;
grant insert (ebook_id, format, storage_path, file_name, size_bytes)
  on public.ebook_files to authenticated;
grant update (storage_path, file_name, size_bytes) on public.ebook_files to authenticated;

create policy ebook_files_select_visible on public.ebook_files
  for select to anon, authenticated
  using (exists (select 1 from public.ebooks e where e.id = ebook_id));
create policy ebook_files_insert_own on public.ebook_files
  for insert to authenticated
  with check (exists (
    select 1 from public.ebooks e where e.id = ebook_id and public.owns_seller(e.seller_id)
  ));
create policy ebook_files_update_own on public.ebook_files
  for update to authenticated
  using (exists (
    select 1 from public.ebooks e where e.id = ebook_id and public.owns_seller(e.seller_id)
  ))
  with check (exists (
    select 1 from public.ebooks e where e.id = ebook_id and public.owns_seller(e.seller_id)
  ));

-- Commandes : lecture seule pour l'acheteur et le vendeur, jamais les empreintes de secrets.
grant select (id, ebook_id, seller_id, user_id, ebook_title, amount_cents, currency,
  customer_email, status, delivery_status, delivery_attempts, delivered_at, paid_at, created_at)
  on public.orders to authenticated;

create policy orders_select_buyer_or_seller on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_seller(seller_id));

grant all on table public.sellers, public.ebooks, public.ebook_files, public.orders
  to service_role;

-- Stockage ------------------------------------------------------------------------------------
-- Aucune politique sur storage.objects : seul le serveur (clé secrète) écrit et signe des liens.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp']),
  ('ebook-files', 'ebook-files', false, 52428800,
    array['application/pdf', 'application/epub+zip'])
on conflict (id) do nothing;
