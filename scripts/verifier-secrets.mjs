// Lancé par Git avant chaque commit (.githooks/pre-commit) : refuse le commit si une clé
// secrète se trouve dans les fichiers enregistrés.
import { findSecrets, reportSecrets } from "./secrets.mjs";

const found = findSecrets();
if (found.length > 0) {
  reportSecrets(found);
  process.exit(1);
}
