-- Liens vers les réseaux du vendeur, affichés sur sa page boutique (ADR-030).
-- L'application les vérifie et les complète ; la base refuse tout ce qui n'est pas une adresse web.
alter table public.sellers
  add column link_tiktok text check (link_tiktok ~ '^https://' and char_length(link_tiktok) <= 300),
  add column link_instagram text check (link_instagram ~ '^https://' and char_length(link_instagram) <= 300),
  add column link_youtube text check (link_youtube ~ '^https://' and char_length(link_youtube) <= 300),
  add column link_facebook text check (link_facebook ~ '^https://' and char_length(link_facebook) <= 300),
  add column link_website text check (link_website ~ '^https?://' and char_length(link_website) <= 300);

grant select (link_tiktok, link_instagram, link_youtube, link_facebook, link_website) on public.sellers to anon;
grant update (link_tiktok, link_instagram, link_youtube, link_facebook, link_website) on public.sellers to authenticated;
