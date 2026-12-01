// Écrit les clés du Supabase local (Docker) dans .env.local, sans toucher aux autres valeurs.
// Usage : npm run env:local (après "supabase start").
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const status = execSync("supabase status -o env", { encoding: "utf8" });
const local = Object.fromEntries(
  status
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((match) => [match[1], match[2]]),
);

const values = {
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: local.SECRET_KEY,
};

if (Object.values(values).some((value) => !value)) {
  throw new Error("Supabase local introuvable : lance d'abord « supabase start ».");
}

const target = existsSync(".env.local") ? ".env.local" : ".env.example";
let content = readFileSync(target, "utf8");
for (const [key, value] of Object.entries(values)) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  content = pattern.test(content) ? content.replace(pattern, line) : `${content.trimEnd()}\n${line}\n`;
}
writeFileSync(".env.local", content);
console.log(".env.local mis à jour avec les clés du Supabase local.");
