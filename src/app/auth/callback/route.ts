import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { NEXT_PATH_COOKIE } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

/** Retour de Google : ouvre la session, rattache les achats invités, renvoie à la page d'origine. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const cookieStore = await cookies();
  const next = safeRedirectPath(cookieStore.get(NEXT_PATH_COOKIE)?.value, "/bibliotheque");
  cookieStore.delete(NEXT_PATH_COOKIE);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { error: claimError } = await supabase.rpc("claim_guest_orders");
      if (claimError) console.error("[auth] rattachement des achats impossible", claimError.message);
      return NextResponse.redirect(siteUrl(next), 303);
    }
    console.error("[auth] échange du code Google impossible", error.message);
  }
  return NextResponse.redirect(siteUrl(`/connexion?erreur=google&suivant=${encodeURIComponent(next)}`), 303);
}
