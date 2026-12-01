import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { appEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client lié à la session du visiteur (cookies). Les règles RLS s'appliquent.
 * À créer à chaque requête.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const env = appEnv();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appel depuis un Server Component, où l'écriture de cookies est interdite.
            // Sans conséquence : le proxy (src/proxy.ts) rafraîchit la session à chaque requête.
          }
        },
      },
    },
  );
}
