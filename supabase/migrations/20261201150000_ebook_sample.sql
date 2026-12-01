-- Extrait gratuit d'un ebook (ADR-029). Le fichier reste dans l'espace privé « ebook-files » :
-- la boutique délivre un lien temporaire, seulement pour un ebook publié.
alter table public.ebooks add column sample_path text;

grant update (sample_path) on public.ebooks to authenticated;
