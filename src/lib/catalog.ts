import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { EbookFormat } from "@/lib/format";
import { publicMediaUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

/** Étiquette de cache de la vitrine, invalidée à chaque modification dans l'administration. */
export const CATALOG_TAG = "catalog";

export type EbookCard = {
  id: string;
  slug: string;
  title: string;
  authorName: string;
  priceCents: number;
  currency: string;
  coverUrl: string;
  formats: EbookFormat[];
};

export type EbookDetail = EbookCard & {
  description: string;
  seller: { slug: string; displayName: string };
};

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
  "id, slug, title, author_name, price_cents, currency, cover_path, ebook_files(format)";

type CardRow = {
  id: string;
  slug: string;
  title: string;
  author_name: string;
  price_cents: number | null;
  currency: string;
  cover_path: string | null;
  ebook_files: { format: EbookFormat }[];
};

function toCard(row: CardRow): EbookCard {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    authorName: row.author_name,
    // Un ebook publié a toujours un prix et une couverture (contrainte en base).
    priceCents: row.price_cents ?? 0,
    currency: row.currency,
    coverUrl: publicMediaUrl(row.cover_path) ?? "",
    formats: row.ebook_files.map((file) => file.format),
  };
}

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
    .select(`${CARD_COLUMNS}, description, sellers(slug, display_name)`)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Ebook illisible : ${error.message}`);
  if (!data || !data.sellers) return null;
  return {
    ...toCard(data),
    description: data.description,
    seller: { slug: data.sellers.slug, displayName: data.sellers.display_name },
  };
}

export async function getSellerShop(
  slug: string,
): Promise<{ seller: PublicSeller; ebooks: EbookCard[] } | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data: seller, error } = await supabase
    .from("sellers")
    .select("id, slug, display_name, bio, avatar_path")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Boutique illisible : ${error.message}`);
  if (!seller) return null;

  const { data: ebooks, error: ebooksError } = await supabase
    .from("ebooks")
    .select(CARD_COLUMNS)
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
    },
    ebooks: ebooks.map(toCard),
  };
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
