-- Extrait gratuit (ADR-042) : désormais un PDF des 3 premières pages, créé par le site à partir du
-- livre. Un EPUB ne se découpe pas page par page : les extraits EPUB envoyés à la main sont
-- retirés de la fiche (le vendeur recrée l'extrait depuis son PDF en un clic).
update public.ebooks set sample_path = null where sample_path is not null and sample_path not like '%.pdf';
