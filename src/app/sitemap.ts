import type { MetadataRoute } from "next";
import { getPublishedEbooks, getStoreOperator } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ebooks, operator] = await Promise.all([getPublishedEbooks(), getStoreOperator()]);
  return [
    { url: siteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...(operator ? [{ url: siteUrl(`/boutique/${operator.shopSlug}`), changeFrequency: "daily" as const, priority: 0.9 }] : []),
    ...ebooks.map((ebook) => ({ url: siteUrl(`/ebooks/${ebook.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
