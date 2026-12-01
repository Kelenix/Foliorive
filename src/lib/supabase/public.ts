import "server-only";
import { createClient } from "@supabase/supabase-js";
import { appEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client anonyme sans cookies, pour les lectures publiques mises en cache (vitrine).
 * Il ne voit que ce que la RLS autorise à tout le monde.
 */
export function createPublicClient() {
  const env = appEnv();
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
