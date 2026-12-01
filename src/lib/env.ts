import "server-only";
import { z } from "zod";

/**
 * Variables d'environnement, validées au premier usage et par service : la vitrine fonctionne
 * sans clés Stripe ni Resend, et une variable manquante est nommée dans l'erreur.
 */
function lazy<T extends z.ZodType>(schema: T) {
  let cached: z.infer<T> | undefined;
  return (): z.infer<T> => {
    if (cached) return cached;
    const input = Object.fromEntries(
      Object.entries(process.env).filter(([, value]) => value !== ""),
    );
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
      throw new Error(`Configuration incomplète ou invalide : ${names}. Voir .env.example.`);
    }
    cached = parsed.data;
    return parsed.data;
  };
}

export const appEnv = lazy(
  z.object({
    NEXT_PUBLIC_SITE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
    STORE_CURRENCY: z
      .string()
      .regex(/^[a-z]{3}$/)
      .default("eur"),
  }),
);

export const supabaseSecretEnv = lazy(z.object({ SUPABASE_SECRET_KEY: z.string().min(1) }));

export const stripeEnv = lazy(
  z.object({
    STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  }),
);

export const emailEnv = lazy(
  z.object({
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().min(3),
    NODE_ENV: z.string().default("development"),
  }),
);

/** Adresse absolue d'une page du site. */
export function siteUrl(path = "/"): string {
  return new URL(path, appEnv().NEXT_PUBLIC_SITE_URL).toString();
}
