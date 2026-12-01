import { defineConfig, devices } from "@playwright/test";

/**
 * Parcours de bout en bout contre l'application lancée en local, avec le Supabase local et les
 * données de démo (npm run seed). Les tests créent leurs propres commandes et les suppriment.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // En mode développement, la première visite d'une page la compile : on laisse le temps.
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    locale: "fr-FR",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, grep: /@desktop/ },
  ],
  webServer: {
    // En CI, le build vient d'être fait : on teste le serveur de production.
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
