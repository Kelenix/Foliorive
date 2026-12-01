// Enregistre tout ton travail en une commande, sans les messages de Git à déchiffrer :
//   npm run enregistrer -- "Ce que tu as changé"
// 1. ajoute tous les fichiers modifiés ou nouveaux ; 2. vérifie qu'aucune clé secrète ne part ;
// 3. crée le commit ; 4. l'envoie sur GitHub.
import { execFileSync, spawnSync } from "node:child_process";
import { findSecrets, reportSecrets } from "./secrets.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const message = process.argv.slice(2).join(" ").trim();

if (!message) {
  console.error('\nÉcris ce que tu as changé, par exemple :\n   npm run enregistrer -- "Nouvelle bannière de la boutique"\n');
  process.exit(1);
}

git("add", "-A");

const found = findSecrets();
if (found.length > 0) {
  git("reset", "-q"); // rien ne reste préparé à moitié
  reportSecrets(found);
  process.exit(1);
}

if (git("diff", "--cached", "--name-only")) {
  git("commit", "-q", "-m", message);
  console.log(`\n✅ Enregistré sur ton ordinateur : « ${message} »`);
} else {
  console.log("\nRien de nouveau à enregistrer : tout est déjà sauvegardé sur ton ordinateur.");
}

const hasRemote = git("remote").split("\n").includes("origin");
if (!hasRemote) {
  console.log("Pas de dépôt GitHub relié : rien n'est envoyé en ligne.\n");
  process.exit(0);
}

const push = spawnSync("git", ["push", "-u", "origin", "HEAD"], { encoding: "utf8" });
if (push.status === 0) {
  console.log("✅ Envoyé sur GitHub.\n");
} else {
  console.error("\n⚠️  Enregistré sur ton ordinateur, mais l'envoi sur GitHub a échoué :");
  console.error(`   ${(push.stderr || push.stdout).trim().split("\n").slice(-3).join("\n   ")}`);
  console.error("   Vérifie ta connexion à GitHub, puis relance la même commande.\n");
  process.exit(1);
}
