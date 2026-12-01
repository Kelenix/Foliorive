// Affiche un lien de connexion à usage unique vers l'espace vendeur, sur le Supabase LOCAL.
// Usage : npm run connexion:locale            (compte vendeur de démo)
//         npm run connexion:locale -- ton@email (un autre compte déjà créé en local)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url || !/127\.0\.0\.1|localhost/.test(url)) {
  throw new Error("Réservé au Supabase local : lance « npm run env:local ».");
}

const email = process.argv[2] ?? "vendeur@foliorive.test";
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
if (error) throw new Error(`Lien impossible pour ${email} : ${error.message}`);

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
console.log(`\nOuvre ce lien dans ton navigateur (valable une seule fois) :\n`);
console.log(`${site}/auth/confirm?token_hash=${data.properties.hashed_token}&suivant=/admin\n`);
