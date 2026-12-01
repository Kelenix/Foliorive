// Bloque un commit qui contiendrait une clé secrète (Anthropic, Stripe, Supabase, Resend, Google).
// Utilisé avant chaque commit (scripts/verifier-secrets.mjs) et par « npm run enregistrer ».
import { execFileSync } from "node:child_process";

const PATTERNS = [
  ["Anthropic", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["Stripe", /\b(sk|rk)_(live|test)_[A-Za-z0-9]{20,}/],
  ["webhook Stripe", /\bwhsec_[A-Za-z0-9]{20,}/],
  ["Supabase", /\bsb_secret_[A-Za-z0-9_-]{20,}/],
  ["Resend", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}/],
  ["Google", /\bGOCSPX-[A-Za-z0-9_-]{20,}/],
];

/** Lignes ajoutées dans ce qui va être enregistré, avec leur fichier. */
export function findSecrets() {
  const diff = execFileSync("git", ["diff", "--cached", "-U0", "--no-color"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const found = [];
  let file = "";
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ b/")) file = line.slice(6);
    else if (line.startsWith("+") && !line.startsWith("+++")) {
      for (const [name, pattern] of PATTERNS) {
        if (pattern.test(line)) found.push({ file, name });
      }
    }
  }
  return found;
}

export function reportSecrets(found) {
  console.error("\n⛔ Arrêt : une clé secrète allait être enregistrée dans Git.\n");
  for (const { file, name } of found) console.error(`   • clé ${name} dans ${file}`);
  console.error("\n   Les clés vont uniquement dans .env.local (ou deploy/.env sur le VPS), jamais ailleurs.");
  console.error("   Retire-la du fichier indiqué, puis recommence.\n");
}
