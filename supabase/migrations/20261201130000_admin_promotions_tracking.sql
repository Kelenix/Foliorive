-- Foliorive : administration de la plateforme, promotions, provenance et journal d'activité.

-- Administrateurs de la plateforme ------------------------------------------------------------

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
revoke all on table public.platform_admins from anon, authenticated;
grant select on table public.platform_admins to authenticated;
grant all on table public.platform_admins to service_role;

create policy platform_admins_select_self on public.platform_admins
  for select to authenticated using (user_id = (select auth.uid()));

-- Promotions ----------------------------------------------------------------------------------
-- Un prix réduit, inférieur au prix normal, avec une période facultative.

alter table public.ebooks
  add column sale_price_cents integer,
  add column sale_starts_at timestamptz,
  add column sale_ends_at timestamptz,
  add constraint ebooks_sale_price check (
    sale_price_cents is null
    or (sale_price_cents >= 50 and price_cents is not null and sale_price_cents < price_cents)
  ),
  add constraint ebooks_sale_period check (
    sale_starts_at is null or sale_ends_at is null or sale_ends_at > sale_starts_at
  );

grant insert (sale_price_cents, sale_starts_at, sale_ends_at),
  update (sale_price_cents, sale_starts_at, sale_ends_at)
  on public.ebooks to authenticated;

-- Commandes : prix normal au moment de la vente, origine de la visite, pays de l'acheteur -------

create domain public.traffic_source as text
  check (value in ('tiktok', 'instagram', 'facebook', 'youtube', 'google', 'direct', 'autre'));

alter table public.orders
  add column list_price_cents integer check (list_price_cents is null or list_price_cents >= amount_cents),
  add column source public.traffic_source not null default 'direct',
  add column customer_country text check (customer_country ~ '^[A-Z]{2}$');

grant select (list_price_cents, source, customer_country) on public.orders to authenticated;

-- Visites : compteurs agrégés par jour, sans cookie ni donnée personnelle -----------------------

create table public.traffic_daily (
  day date not null default (now() at time zone 'Europe/Paris')::date,
  source public.traffic_source not null,
  page text not null check (page in ('accueil', 'boutique', 'ebook')),
  seller_id uuid references public.sellers (id) on delete cascade,
  ebook_id uuid references public.ebooks (id) on delete cascade,
  views integer not null default 0 check (views >= 0),
  constraint traffic_daily_key unique nulls not distinct (day, source, page, seller_id, ebook_id)
);

create index traffic_daily_day_idx on public.traffic_daily (day desc);

alter table public.traffic_daily enable row level security;
revoke all on table public.traffic_daily from anon, authenticated;
grant all on table public.traffic_daily to service_role;

create function public.record_visit(
  p_source public.traffic_source,
  p_page text,
  p_seller_id uuid default null,
  p_ebook_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.traffic_daily (source, page, seller_id, ebook_id, views)
  values (p_source, p_page, p_seller_id, p_ebook_id, 1)
  on conflict on constraint traffic_daily_key
  do update set views = public.traffic_daily.views + 1;
$$;

revoke execute on function public.record_visit(public.traffic_source, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.record_visit(public.traffic_source, text, uuid, uuid)
  to service_role;

-- Journal d'activité ----------------------------------------------------------------------------

create table public.activity_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  level text not null default 'info' check (level in ('info', 'warning', 'error')),
  action text not null,
  message text not null check (char_length(message) <= 500),
  actor_user_id uuid references auth.users (id) on delete set null,
  seller_id uuid references public.sellers (id) on delete set null,
  details jsonb not null default '{}'::jsonb
);

create index activity_log_created_idx on public.activity_log (created_at desc);
create index activity_log_seller_idx on public.activity_log (seller_id, created_at desc);

alter table public.activity_log enable row level security;
revoke all on table public.activity_log from anon, authenticated;
grant all on table public.activity_log to service_role;
