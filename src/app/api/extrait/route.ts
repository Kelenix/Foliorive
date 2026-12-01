import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/env";
import { SLUG_PATTERN } from "@/lib/slug";
import { DOWNLOAD_LINK_TTL_SECONDS, FILES_BUCKET } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Extrait gratuit : lien de fichier valable 5 minutes, délivré seulement pour un ebook publié
 * qui a un extrait. Le PDF s'ouvre dans le navigateur, l'EPUB se télécharge.
 */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("ebook") ?? "";
  const validSlug = SLUG_PATTERN.test(slug);
  let link: string | null = null;

  if (validSlug) {
    const { data } = await createPublicClient()
      .from("ebooks")
      .select("slug, sample_path")
      .eq("status", "published")
      .eq("slug", slug)
      .maybeSingle();
    if (data?.sample_path) {
      const isEpub = data.sample_path.endsWith(".epub");
      const { data: signed } = await createAdminClient()
        .storage.from(FILES_BUCKET)
        .createSignedUrl(data.sample_path, DOWNLOAD_LINK_TTL_SECONDS, isEpub ? { download: `extrait-${data.slug}.epub` } : undefined);
      link = signed?.signedUrl ?? null;
    }
  }

  const response = NextResponse.redirect(link ?? siteUrl(validSlug ? `/ebooks/${slug}` : "/"), 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
