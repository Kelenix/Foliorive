import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { EbookFormat } from "@/lib/format";
import { effectivePrice } from "@/lib/pricing";
import { SOCIAL_NETWORKS, type SocialNetwork } from "@/lib/social";
import { publicMediaUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

/** Étiquette de cache de la vitrine, invalidée à chaque modification dans l'administration. */
export const CATALOG_TAG = "catalog";

export type EbookCard = {
  id: string;
  slug: string;
  title: string;
  authorName: string;
  /** Prix payé aujourd'hui (prix promo pendant une promotion). */
  priceCents: number;
  /** Prix normal. */
  listPriceCents: number;
  onSale: boolean;
  discountPercent: number;
  saleEndsAt: string | null;
  currency: string;
  coverUrl: string;
  formats: EbookFormat[];
  sellerId: string;
  /** Note moyenne des avis publiés, ou null s'il n'y en a pas encore. */
  rating: { average: number; count: number } | null;
};

export type EbookDetail = EbookCard & {
  description: string;
  /** « Ce que tu vas apprendre », vide pour un roman. */
  learningPoints: string[];
  pageCount: number | null;
  category: Category | null;
  keywords: string[];
  /** Format de l'extrait gratuit, s'il y en a un. */
  sampleFormat: EbookFormat | null;
  seller: { slug: string; displayName: string; avatarUrl: string | null };
};

export type Category = { slug: string; name: string; description: string };

export type PublicSeller = {
  id: string;
  slug: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
};

export type StoreOperator = {
  displayName: string;
  legalName: string;
  legalAddress: string;
  legalSiret: string;
  contactEmail: string;
  vatNotice: string;
};

const CARD_COLUMNS =
  "id, slug, title, author_name, price_cents, sale_price_cents, sale_starts_at, sale_ends_at, currency, cover_path, seller_id, ebook_files(format), ebook_ratings(review_count, rating_avg)";

type CardRow = {
  id: string;
  slug: string;
  title: string;
  author_name: string;
  price_cents: number | null;
  sale_price_cents: number | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  currency: string;
  cover_path: string | null;
  seller_id: string;
  ebook_files: { format: EbookFormat }[];
  ebook_ratings: { review_count: number | null; rating_avg: number | null }[];
};

function toCard(row: CardRow): EbookCard {
  // Un ebook publié a toujours un prix et une couverture (contrainte en base).
  const price = effectivePrice({
    priceCents: row.price_cents,
    salePriceCents: row.sale_price_cents,
    saleStartsAt: row.sale_starts_at,
    saleEndsAt: row.sale_ends_at,
  });
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    authorName: row.author_name,
    priceCents: price?.amountCents ?? 0,
    listPriceCents: price?.listCents ?? 0,
    onSale: price?.onSale ?? false,
    discountPercent: price?.discountPercent ?? 0,
    saleEndsAt: price?.saleEndsAt ?? null,
    currency: row.currency,
    coverUrl: publicMediaUrl(row.cover_path) ?? "",
    formats: row.ebook_files.map((file) => file.format),
    sellerId: row.seller_id,
    rating: ratingOf(row.ebook_ratings),
  };
}

function ratingOf(rows: CardRow["ebook_ratings"]): EbookCard["rating"] {
  const [row] = rows;
  return row?.review_count && row.rating_avg ? { average: row.rating_avg, count: row.review_count } : null;
}

/*
 * Les lectures publiques sont mises en cache quelques minutes. Le début ou la fin d'une
 * promotion apparaît donc au plus tard une minute après l'heure prévue ; le paiement, lui,
 * recalcule toujours le prix au moment de l'achat.
 */

export async function getPublishedEbooks(): Promise<EbookCard[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("ebooks")
    .select(CARD_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Catalogue illisible : ${error.message}`);
  return data.map(toCard);
}

export async function getPublishedEbook(slug: string): Promise<EbookDetail | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("ebooks")
    .select(`${CARD_COLUMNS}, description, learning_points, page_count, keywords, sample_path, sellers(slug, display_name, avatar_path), categories(slug, name, description)`)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Ebook illisible : ${error.message}`);
  if (!data || !data.sellers) return null;
  return {
    ...toCard(data),
    description: data.description,
    learningPoints: data.learning_points,
    pageCount: data.page_count,
    category: data.categories,
    keywords: data.keywords,
    sampleFormat: data.sample_path ? (data.sample_path.endsWith(".epub") ? "epub" : "pdf") : null,
    seller: {
      slug: data.sellers.slug,
      displayName: data.sellers.display_name,
      avatarUrl: publicMediaUrl(data.sellers.avatar_path),
    },
  };
}

/** Catégories communes à toute la plateforme, dans l'ordre d'affichage. */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const { data, error } = await createPublicClient().from("categories").select("slug, name, description").order("position");
  if (error) throw new Error(`Catégories illisibles : ${error.message}`);
  return data;
}

/** Catégories qui ont au moins un ebook publié, avec leur nombre d'ebooks. */
export async function getActiveCategories(): Promise<(Category & { ebookCount: number })[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient().from("ebooks").select("category_slug").eq("status", "published").not("category_slug", "is", null);
  if (error) throw new Error(`Catégories illisibles : ${error.message}`);
  const counts = new Map<string, number>();
  for (const { category_slug: slug } of data) if (slug) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  return (await getCategories()).flatMap((category) => {
    const ebookCount = counts.get(category.slug);
    return ebookCount ? [{ ...category, ebookCount }] : [];
  });
}

/** Une catégorie et ses ebooks publiés, les plus récents d'abord. */
export async function getCategoryShelf(slug: string): Promise<{ category: Category; ebooks: EbookCard[] } | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const category = (await getCategories()).find((item) => item.slug === slug);
  if (!category) return null;
  const { data, error } = await createPublicClient()
    .from("ebooks")
    .select(CARD_COLUMNS)
    .eq("status", "published")
    .eq("category_slug", slug)
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Catégorie illisible : ${error.message}`);
  return { category, ebooks: data.map(toCard) };
}

export type SellerShop = {
  seller: PublicSeller & { bannerUrl: string | null; links: { network: SocialNetwork; url: string }[] };
  ebooks: (EbookCard & { description: string })[];
};

export async function getSellerShop(slug: string): Promise<SellerShop | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data: seller, error } = await supabase
    .from("sellers")
    .select("id, slug, display_name, bio, avatar_path, banner_path, link_tiktok, link_instagram, link_youtube, link_facebook, link_website")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Boutique illisible : ${error.message}`);
  if (!seller) return null;

  const { data: ebooks, error: ebooksError } = await supabase
    .from("ebooks")
    .select(`${CARD_COLUMNS}, description`)
    .eq("status", "published")
    .eq("seller_id", seller.id)
    .order("published_at", { ascending: false });
  if (ebooksError) throw new Error(`Catalogue illisible : ${ebooksError.message}`);

  return {
    seller: {
      id: seller.id,
      slug: seller.slug,
      displayName: seller.display_name,
      bio: seller.bio,
      avatarUrl: publicMediaUrl(seller.avatar_path),
      bannerUrl: publicMediaUrl(seller.banner_path),
      links: SOCIAL_NETWORKS.flatMap((network) => {
        const url = seller[`link_${network}`];
        return url ? [{ network, url }] : [];
      }),
    },
    ebooks: ebooks.map((row) => ({ ...toCard(row), description: row.description })),
  };
}

/** Vendeurs qui ont au moins un ebook publié, pour la vitrine. */
export async function getActiveSellers(): Promise<(PublicSeller & { ebookCount: number })[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("sellers")
    .select("id, slug, display_name, bio, avatar_path, ebooks(id)")
    .eq("ebooks.status", "published")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Vendeurs illisibles : ${error.message}`);
  return data
    .filter((seller) => seller.ebooks.length > 0)
    .map((seller) => ({
      id: seller.id,
      slug: seller.slug,
      displayName: seller.display_name,
      bio: seller.bio,
      avatarUrl: publicMediaUrl(seller.avatar_path),
      ebookCount: seller.ebooks.length,
    }));
}

/**
 * Exploitant de la boutique, affiché dans les pages légales. Pour cette première version,
 * c'est le premier vendeur créé (ADR-014).
 */
export async function getStoreOperator(): Promise<(StoreOperator & { shopSlug: string }) | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("sellers")
    .select("slug, display_name, legal_name, legal_address, legal_siret, contact_email, vat_notice")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Informations légales illisibles : ${error.message}`);
  if (!data) return null;
  return {
    shopSlug: data.slug,
    displayName: data.display_name,
    legalName: data.legal_name,
    legalAddress: data.legal_address,
    legalSiret: data.legal_siret,
    contactEmail: data.contact_email,
    vatNotice: data.vat_notice,
  };
}
