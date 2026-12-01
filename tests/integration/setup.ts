import { execSync } from "node:child_process";

/*
 * Les tests d'intégration tournent contre le Supabase local (Docker) : vraie base, vraies
 * règles RLS, vrai stockage. Stripe et Resend sont remplacés par des doubles dans chaque test.
 */
function localSupabase(): Record<string, string> {
  const output = execSync("supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return Object.fromEntries(
    output
      .split(/\r?\n/)
      .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => [match[1], match[2]]),
  );
}

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_JWT_SECRET) {
  const local = localSupabase();
  process.env.NEXT_PUBLIC_SUPABASE_URL = local.API_URL;
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = local.PUBLISHABLE_KEY;
  process.env.SUPABASE_SECRET_KEY = local.SECRET_KEY;
  process.env.SUPABASE_JWT_SECRET = local.JWT_SECRET;
}

Object.assign(process.env, {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  STRIPE_SECRET_KEY: "sk_test_foliorive_integration",
  STRIPE_WEBHOOK_SECRET: "whsec_foliorive_integration",
  EMAIL_FROM: "Foliorive <test@foliorive.test>",
  STORE_CURRENCY: "eur",
});
delete process.env.RESEND_API_KEY;
