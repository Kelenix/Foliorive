"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NEXT_PATH_COOKIE } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export async function signInWithGoogle(formData: FormData) {
  const next = safeRedirectPath(String(formData.get("next") ?? ""), "/bibliotheque");
  const cookieStore = await cookies();
  cookieStore.set(NEXT_PATH_COOKIE, next, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: siteUrl("/auth/callback"),
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[auth] connexion Google impossible", error?.message);
    redirect(`/connexion?erreur=google&suivant=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
