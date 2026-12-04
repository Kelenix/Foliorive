import type { MetadataRoute } from "next";
import { getActiveCategories, getActiveSellers, getPublishedEbooks } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";

/** Pages publiques indexables : accueil, catégories non vides, boutiques, ebooks et pages d'information. */
const INFO_PAGES = ["/questions-frequentes", "/a-propos", "/cgv", "/mentions-legales", "/confidentialite"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ebooks, sellers, categories] = await Promise.all([getPublishedEbooks(), getActiveSellers(), getActiveCategories()]);
  return [
    { url: siteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...ebooks.map((ebook) => ({ url: siteUrl(`/ebooks/${ebook.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...categories.map((category) => ({ url: siteUrl(`/categories/${category.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...sellers.map((seller) => ({ url: siteUrl(`/boutique/${seller.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...INFO_PAGES.map((path) => ({ url: siteUrl(path), changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
