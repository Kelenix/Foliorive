import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/env";
import { firstPages } from "@/lib/sample";
import { SLUG_PATTERN } from "@/lib/slug";
import { FILES_BUCKET } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Extrait gratuit d'un ebook publié : un PDF des 3 premières pages, envoyé directement par le
 * site. Aucun lien vers le fichier stocké n'est donné, et même un extrait plus long enregistré
 * avant cette règle est recoupé : le reste du livre ne quitte jamais le serveur.
 */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("ebook") ?? "";
  const validSlug = SLUG_PATTERN.test(slug);

  if (validSlug) {
    const { data } = await createPublicClient()
      .from("ebooks")
      .select("slug, sample_path")
      .eq("status", "published")
      .eq("slug", slug)
      .maybeSingle();
    if (data?.sample_path?.endsWith(".pdf")) {
      const { data: file, error } = await createAdminClient().storage.from(FILES_BUCKET).download(data.sample_path);
      if (error) console.error("[extrait] fichier introuvable", { slug, message: error.message });
      else {
        try {
          const sample = await firstPages(new Uint8Array(await file.arrayBuffer()));
          return new Response(Buffer.from(sample), {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `inline; filename="extrait-${data.slug}.pdf"`,
              "Cache-Control": "private, max-age=300",
              "X-Robots-Tag": "noindex",
            },
          });
        } catch (cause) {
          console.error("[extrait] PDF illisible", { slug, message: cause instanceof Error ? cause.message : String(cause) });
        }
      }
    }
  }

  const response = NextResponse.redirect(siteUrl(validSlug ? `/ebooks/${slug}` : "/"), 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
