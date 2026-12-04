import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import {
  cleanup,
  createPaidOrder,
  createReader,
  deleteEbookByTitle,
  deleteUserByEmail,
  DEMO_SELLER,
  latestLoginCode,
  service,
  signInBrowser,
} from "./helpers";

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const TIKTOK_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.4.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/fr Region/FR";

test.afterAll(cleanup);

test.describe("vitrine", () => {
  test("l'accueil présente les ebooks publiés, pas les brouillons", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trouve ta prochaine lecture.");
    const catalog = page.locator("#catalogue");
    await expect(catalog.getByRole("link", { name: /Les Jardins de minuit/ })).toBeVisible();
    await expect(catalog.getByRole("link", { name: /Petit traité du café/ })).toBeVisible();
    await expect(page.getByText("Carnets de la côte")).toHaveCount(0);
  });

  test("la fiche garde le bouton d'achat à portée de pouce sur téléphone", async ({ page }) => {
    await page.goto("/ebooks/les-jardins-de-minuit");
    const buy = page.getByRole("button", { name: /Acheter l'ebook/ });
    await expect(buy).toBeInViewport();
    await expect(page.getByText("Achat sans compte. Lien de téléchargement envoyé par e-mail.")).toBeVisible();
    await expect(page.getByText("9,90 €").first()).toBeVisible();
    await expect(page.getByRole("img", { name: "Couverture de Les Jardins de minuit" })).toBeVisible();
    const scrollsSideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrollsSideways).toBe(false);
  });

  test("la fiche porte les métadonnées de partage", async ({ page }) => {
    await page.goto("/ebooks/les-jardins-de-minuit");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Les Jardins de minuit");
    // Image de partage générée en 1200 × 630 (couverture, titre, prix).
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /\/ebooks\/les-jardins-de-minuit\/opengraph-image/);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /Lila/);
  });

  // La page est rendue en streaming : le statut HTTP part avant la vérification, la page
  // introuvable est donc signalée par son contenu et par la balise noindex.
  test("un brouillon n'a pas de fiche publique", async ({ page }) => {
    await page.goto("/ebooks/carnets-de-la-cote");
    await expect(page.getByText("Cette page n'existe pas, ou plus.")).toBeVisible();
    await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
    await expect(page.getByText("Brouillon en cours")).toHaveCount(0);
  });

  test("la page boutique sert de lien en bio", async ({ page }) => {
    await page.goto("/boutique/atelier-foliorive");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Atelier Foliorive");
    await expect(page.getByRole("link", { name: /Les Jardins de minuit/ })).toBeVisible();
  });
});

test.describe("se faire connaître", () => {
  test("le plan du site liste les pages publiques, robots.txt ne bloque que les routes techniques", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/ebooks/les-jardins-de-minuit", "/boutique/atelier-foliorive", "/categories/romans", "/questions-frequentes", "/a-propos", "/cgv"]) {
      expect(sitemap).toContain(`${path}</loc>`);
    }
    expect(sitemap).not.toContain("/admin");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /api/");
    expect(robots).not.toContain("Disallow: /connexion");
    expect(robots).toContain("/sitemap.xml");
  });

  test("une fiche ebook porte ses données structurées et son image de partage", async ({ page, request }) => {
    await page.goto("/ebooks/les-jardins-de-minuit");
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}");
    const book = data["@graph"].find((item: { "@type": string[] }) => Array.isArray(item["@type"]) && item["@type"].includes("Book"));
    expect(book.offers).toMatchObject({ priceCurrency: "EUR", availability: "https://schema.org/InStock" });
    const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    const response = await request.get(image!);
    expect(response.headers()["content-type"]).toBe("image/png");
    await expect(page.locator('meta[property="og:image:width"]').first()).toHaveAttribute("content", "1200");
  });

  test("les questions fréquentes et llms.txt présentent le site honnêtement", async ({ page, request }) => {
    await page.goto("/questions-frequentes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Questions fréquentes");
    await page.getByText("Faut-il créer un compte pour acheter un ebook ?").click();
    await expect(page.getByText(/Tu paies avec ton adresse e-mail/)).toBeVisible();
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toMatch(/^# Foliorive/);
    expect(llms).toContain("/ebooks/les-jardins-de-minuit");
  });

  test("aucune page ne déborde en largeur, du téléphone au grand écran", async ({ page }) => {
    test.slow(); // 4 largeurs × 5 pages
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/", "/ebooks/les-jardins-de-minuit", "/boutique/atelier-foliorive", "/connexion", "/questions-frequentes"]) {
        await page.goto(path);
        await page.getByRole("heading", { level: 1 }).first().waitFor();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} à ${width} px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("connexion par code", () => {
  test("un lecteur se connecte avec le code reçu par e-mail et retrouve son achat", async ({ page }) => {
    const email = `code-${Date.now()}@foliorive.test`;
    const order = await createPaidOrder("les-jardins-de-minuit", { email });
    try {
      await page.goto("/");
      await page.getByRole("link", { name: "Se connecter" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Connecte-toi pour retrouver tes ebooks");

      await page.getByLabel("Adresse e-mail").fill(email);
      await page.getByRole("button", { name: "Recevoir un code" }).click();
      await expect(page.getByText(`Code envoyé à ${email}.`)).toBeVisible();

      await page.getByLabel("Code à 6 chiffres").fill("000000");
      await page.getByRole("button", { name: "Se connecter" }).click();
      await expect(page.getByText("Code incorrect ou expiré.")).toBeVisible();

      await page.getByLabel("Code à 6 chiffres").fill(await latestLoginCode(email));
      await page.getByRole("button", { name: "Se connecter" }).click();
      await expect(page).toHaveURL(/\/bibliotheque$/);
      await expect(page.getByRole("heading", { name: order.title })).toBeVisible();
      await expect(page.getByRole("link", { name: "Se connecter" })).toHaveCount(0);
    } finally {
      await deleteUserByEmail(email);
    }
  });
});

test.describe("connexion Google", () => {
  test("propose « Continuer avec Google » dans un navigateur normal", async ({ page }) => {
    await page.goto("/connexion");
    await expect(page.getByRole("button", { name: "Continuer avec Google" })).toBeVisible();
  });

  test("explique comment sortir du navigateur de TikTok", async ({ browser }) => {
    const context = await browser.newContext({ userAgent: TIKTOK_UA });
    const page = await context.newPage();
    await page.goto("/connexion");
    await expect(page.getByText("Google ne fonctionne pas dans l'application TikTok.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continuer avec Google" })).toHaveCount(0);
    // La connexion par code reste disponible dans le navigateur de TikTok.
    await expect(page.getByRole("button", { name: "Recevoir un code" })).toBeVisible();
    await context.close();
  });
});

test.describe("accès protégés", () => {
  test("l'administration renvoie un visiteur vers la connexion", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/connexion\?suivant=%2Fadmin$/);
  });

  test("l'administration reste fermée à un compte lecteur", async ({ page, context }) => {
    await signInBrowser(context, await createReader());
    await page.goto("/admin");
    await expect(page.getByText("Cette page n'est pas accessible.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Administration" })).toHaveCount(0);
    await expect(page.getByText("Carnets de la côte")).toHaveCount(0);
  });

  test("une commande ne s'affiche pas sans la preuve d'achat", async ({ page }) => {
    const order = await createPaidOrder("petit-traite-du-cafe");
    await page.goto(`/commande/${order.orderId}`);
    await expect(page.getByText("Ta commande t'attend dans ta boîte mail.")).toBeVisible();
    await expect(page.getByText(order.title)).toHaveCount(0);
  });
});

test.describe("après l'achat", () => {
  test("la page de confirmation propose le téléchargement à l'acheteur", async ({ page, context }) => {
    const order = await createPaidOrder("les-jardins-de-minuit");
    await context.addCookies([
      { name: `foliorive_commande_${order.orderId}`, value: order.secret, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" },
    ]);
    await page.goto(`/commande/${order.orderId}`);
    await expect(page.getByText("Merci, ton ebook est à toi.")).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Télécharger mon ebook" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("les-jardins-de-minuit.pdf");
  });

  test("le lien de l'e-mail télécharge le fichier sans connexion", async ({ page }) => {
    const order = await createPaidOrder("petit-traite-du-cafe");
    await page.goto(`/telechargement/${order.token}`);
    await expect(page.getByRole("heading", { name: order.title })).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Télécharger mon ebook" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("petit-traite-du-cafe.pdf");
  });

  test("un lien invalide ne donne accès à rien", async ({ page }) => {
    await page.goto("/telechargement/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ");
    await expect(page.getByText("Ce lien ne fonctionne plus.")).toBeVisible();
  });

  test("un achat invité apparaît dans Ma bibliothèque après connexion avec la même adresse", async ({ page, context }) => {
    const reader = await createReader();
    const order = await createPaidOrder("les-jardins-de-minuit", { email: reader.email });
    await createPaidOrder("petit-traite-du-cafe", { email: "quelqu-un-d-autre@example.com" });
    await signInBrowser(context, reader);

    await page.goto("/bibliotheque");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ma bibliothèque");
    await expect(page.getByRole("heading", { name: order.title })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Petit traité du café" })).toHaveCount(0);

    const { data } = await service().from("orders").select("user_id").eq("id", order.orderId).single();
    expect(data?.user_id).toBe(reader.id);
  });
});

test.describe("avis des lecteurs", () => {
  test("un visiteur est invité à se connecter, un lecteur sans achat ne peut pas écrire", async ({ page, context }) => {
    await page.goto("/ebooks/petit-traite-du-cafe#avis");
    await expect(page.getByRole("heading", { name: "Avis des lecteurs" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Me connecter pour donner mon avis" })).toBeVisible();

    await signInBrowser(context, await createReader());
    await page.reload();
    await expect(page.getByText("Seuls les lecteurs qui ont acheté cet ebook peuvent donner un avis.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Publier mon avis" })).toHaveCount(0);
  });

  test("un acheteur publie son avis, visible sur la fiche et sur la carte", async ({ page, context }) => {
    test.slow();
    const reader = await createReader();
    await createPaidOrder("petit-traite-du-cafe", { email: reader.email, userId: reader.id });
    await signInBrowser(context, reader);

    await page.goto("/ebooks/petit-traite-du-cafe#avis");
    await page.getByRole("button", { name: "Publier mon avis" }).click();
    await expect(page.getByText("Choisis une note.")).toBeVisible();

    await page.getByRole("radio", { name: /^4 sur 5/ }).check({ force: true });
    await page.getByLabel("Ton prénom ou un pseudo").fill("Camille");
    await page.getByLabel("Ton avis (facultatif)").fill("Des recettes claires, je le relis souvent.");
    await page.getByRole("button", { name: "Publier mon avis" }).click();
    await expect(page.getByText("Merci ! Ton avis est publié.")).toBeVisible();

    const review = page.locator("#avis").getByRole("article").filter({ hasText: "Des recettes claires" });
    await expect(review).toContainText("Camille");
    await expect(review).toContainText("Achat vérifié");
    await expect(page.getByRole("link", { name: /avis vérifié/ })).toBeVisible();

    // Correction : la note change, le texte reste.
    await page.getByRole("radio", { name: /^5 sur 5/ }).check({ force: true });
    await page.getByRole("button", { name: "Mettre à jour mon avis" }).click();
    await expect(page.getByText("Ton avis est mis à jour.")).toBeVisible();
    await expect(review.getByRole("img", { name: "5,0 sur 5" })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("img", { name: "5,0 sur 5" }).first()).toBeVisible();

    await page.goto("/bibliotheque");
    await page.getByRole("link", { name: "Donner mon avis" }).click();
    await expect(page).toHaveURL(/\/ebooks\/petit-traite-du-cafe#avis$/);
    await expect(page.getByRole("heading", { name: "Ton avis" })).toBeVisible();
  });

  test("l'administrateur masque un avis : il disparaît et son auteur voit la raison", async ({ page, context, browser }) => {
    test.slow();
    const reader = await createReader();
    await createPaidOrder("les-jardins-de-minuit", { email: reader.email, userId: reader.id });
    const { data: ebook } = await service().from("ebooks").select("id").eq("slug", "les-jardins-de-minuit").single();
    await service()
      .from("reviews")
      .insert({ ebook_id: ebook!.id, user_id: reader.id, author_name: "Promo", rating: 5, body: "Achetez aussi sur mon-site.example !" })
      .throwOnError();

    const admin = await createReader();
    await service().from("platform_admins").insert({ user_id: admin.id });
    await signInBrowser(context, admin);
    await page.goto("/admin/avis");
    const row = page.getByRole("listitem").filter({ hasText: "mon-site.example" });
    await row.getByLabel("Raison").selectOption("publicite");
    await row.getByRole("button", { name: "Masquer" }).click();
    await expect(row.getByText("Avis masqué. Son auteur voit la raison sur la fiche.")).toBeVisible();
    await expect(row).toContainText("Masqué : publicité ou lien vers un autre site");
    await expect(row.getByRole("button", { name: "Afficher à nouveau" })).toBeVisible();

    const visitor = await browser.newPage();
    await visitor.goto("/ebooks/les-jardins-de-minuit#avis");
    await expect(visitor.getByRole("heading", { name: "Avis des lecteurs" })).toBeVisible();
    await expect(visitor.getByText("mon-site.example")).toHaveCount(0);
    await visitor.close();

    const authorContext = await browser.newContext();
    await signInBrowser(authorContext, reader);
    const author = await authorContext.newPage();
    await author.goto("/ebooks/les-jardins-de-minuit#avis");
    await expect(author.getByRole("region", { name: "Avis des lecteurs" }).getByRole("alert")).toContainText("publicité ou lien vers un autre site");
    await authorContext.close();
  });
});

test.describe("connexion locale à l'espace vendeur", () => {
  test("le lien de npm run connexion:locale ouvre l'admin une seule fois", async ({ page }) => {
    // Raccourci réservé au serveur de développement : coupé en production (donc en CI).
    test.skip(Boolean(process.env.CI), "lien local désactivé en production");
    const { data, error } = await service().auth.admin.generateLink({ type: "magiclink", email: DEMO_SELLER.email });
    if (error) throw error;
    const link = `/auth/confirm?token_hash=${data.properties.hashed_token}&suivant=/admin`;

    await page.goto(link);
    await expect(page.getByRole("heading", { name: /^Bonjour/ })).toBeVisible();

    await page.context().clearCookies();
    await page.goto(link);
    await expect(page.getByText("Ce lien de connexion a déjà servi ou a expiré.")).toBeVisible();
  });

  test("le pied de page mène à l'espace vendeur", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Espace vendeur" }).click();
    await expect(page).toHaveURL(/\/connexion\?suivant=%2Fadmin$/);
  });
});

test.describe("menu d'administration", () => {
  test("le vendeur ne voit pas les pages de l'administrateur", async ({ page, context }) => {
    await signInBrowser(context, DEMO_SELLER);
    await page.goto("/admin/journal");
    const menu = page.getByRole("navigation", { name: "Administration" }).first();
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(menu.getByRole("link", { name: "Ebooks" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Utilisateurs" })).toHaveCount(0);
    await page.goto("/admin/utilisateurs");
    await expect(page.getByText("Cette page n'est pas accessible.")).toBeVisible();
  });

  test("l'administrateur de la plateforme voit les comptes et l'état du système", async ({ page, context }) => {
    const admin = await createReader();
    await service().from("platform_admins").insert({ user_id: admin.id });
    await signInBrowser(context, admin);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/admin/utilisateurs");
    await expect(page.getByRole("heading", { name: "Utilisateurs" })).toBeVisible();
    // Un clic sur le nom ouvre la fiche du compte.
    await page.getByRole("row").filter({ hasText: DEMO_SELLER.email }).getByRole("link").click();
    await expect(page.getByRole("heading", { name: "Profil" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Boutique" })).toBeVisible();
    // La page précédente reste en mémoire, masquée : on vise l'adresse affichée sous le nom.
    await expect(page.getByRole("paragraph").filter({ hasText: DEMO_SELLER.email })).toBeVisible();
    // Recherche et filtre par rôle.
    await page.goto(`/admin/utilisateurs?role=admins&q=${encodeURIComponent(admin.email)}`);
    await expect(page.getByRole("heading", { name: "1 compte" })).toBeVisible();
    await page.goto("/admin/systeme");
    await expect(page.getByText("Base de données")).toBeVisible();
    // Sans profil vendeur, pas de pages de catalogue.
    const menu = page.getByRole("navigation", { name: "Administration" }).first();
    await expect(menu.getByRole("link", { name: "Ebooks" })).toHaveCount(0);
  });

  test("le rond du compte, en haut à droite, donne l'adresse, le retour au site et la déconnexion", async ({ page, context }) => {
    const admin = await createReader();
    await service().from("platform_admins").insert({ user_id: admin.id });
    await signInBrowser(context, admin);
    await page.goto("/admin/systeme");

    const account = page.getByRole("button", { name: "Mon compte" });
    await expect(account).toHaveText(admin.email[0].toUpperCase());
    const box = (await account.boundingBox())!;
    expect(box.x + box.width).toBeGreaterThan(page.viewportSize()!.width - 80);
    expect(box.y).toBeLessThan(80);
    await expect(page.getByRole("link", { name: "Retour au site" })).toHaveCount(0);

    await account.click();
    await expect(page.getByText(admin.email)).toBeVisible();
    await expect(page.getByRole("link", { name: "Retour au site" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "Retour au site" })).toHaveCount(0);
    await expect(account).toBeFocused();

    await account.click();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/connexion/);
  });
});

test.describe("espace vendeur @desktop", () => {
  test("le vendeur change la bannière de sa boutique", async ({ page, context }) => {
    await signInBrowser(context, DEMO_SELLER);
    const admin = service();
    const { data: before } = await admin.from("sellers").select("id, banner_path").eq("slug", "atelier-foliorive").single();
    try {
      await page.goto("/admin/profil");
      // Le fichier doit être choisi une fois la page interactive (serveur de production très rapide).
      await page.waitForLoadState("networkidle");
      await page.getByLabel(/(Ajouter|Remplacer) (une|la) bannière/).setInputFiles({ name: "banniere.png", mimeType: "image/png", buffer: PNG_1PX });
      await expect(page.getByText("Fichier enregistré.").first()).toBeVisible();
      const { data: after } = await admin.from("sellers").select("banner_path").eq("id", before!.id).single();
      expect(after!.banner_path).toMatch(new RegExp(`^banners/${before!.id}/`));

      await page.goto("/boutique/atelier-foliorive");
      await expect(page.locator('img[src*="banners"]').first()).toBeVisible();
    } finally {
      // Remet la boutique de démo dans son état d'origine.
      const { data: current } = await admin.from("sellers").select("banner_path").eq("id", before!.id).single();
      if (current?.banner_path && current.banner_path !== before!.banner_path) {
        await admin.storage.from("public-media").remove([current.banner_path]);
      }
      await admin.from("sellers").update({ banner_path: before!.banner_path }).eq("id", before!.id);
    }
  });

  test("le vendeur ajoute ses réseaux, affichés sur sa boutique", async ({ page, context }) => {
    await signInBrowser(context, DEMO_SELLER);
    const admin = service();
    const reset = { link_tiktok: null, link_instagram: null, link_youtube: null, link_facebook: null, link_website: null };
    try {
      await page.goto("/admin/profil");
      await page.getByLabel("TikTok").fill("@atelier.foliorive");
      await page.getByLabel("Instagram").fill("https://www.instagram.com/atelierfoliorive/");
      await page.getByLabel("YouTube").fill("https://exemple.fr/chaine");
      await page.getByRole("button", { name: "Enregistrer le profil" }).click();
      await expect(page.getByText("Lien YouTube non reconnu.", { exact: false })).toBeVisible();

      await page.getByLabel("YouTube").fill("");
      await page.getByRole("button", { name: "Enregistrer le profil" }).click();
      await expect(page.getByText("Profil enregistré.")).toBeVisible();

      await page.goto("/boutique/atelier-foliorive");
      await expect(page.getByRole("link", { name: "Atelier Foliorive sur TikTok" })).toHaveAttribute("href", "https://www.tiktok.com/@atelier.foliorive");
      await expect(page.getByRole("link", { name: "Atelier Foliorive sur Instagram" })).toHaveAttribute("href", "https://www.instagram.com/atelierfoliorive/");
      await expect(page.getByRole("link", { name: "Atelier Foliorive sur YouTube" })).toHaveCount(0);
    } finally {
      await admin.from("sellers").update(reset).eq("slug", "atelier-foliorive");
    }
  });

  test("le vendeur crée un lien court vers un ebook, compté pour son réseau, puis le supprime", async ({ page, context, request }) => {
    await signInBrowser(context, DEMO_SELLER);
    const code = `essai-${Date.now().toString(36)}`;
    try {
      await page.goto("/admin/liens");
      await page.getByLabel("Mot du lien").fill("admin");
      await page.getByRole("button", { name: "Créer le lien" }).click();
      await expect(page.getByText("Ce mot est déjà utilisé par une page du site.")).toBeVisible();

      await page.getByLabel("Mot du lien").fill(code.toUpperCase());
      await page.getByLabel("Il mène vers").selectOption({ label: "Petit traité du café" });
      await page.getByLabel("Partagé sur").selectOption({ label: "TikTok" });
      await page.getByRole("button", { name: "Créer le lien" }).click();
      await expect(page.getByText(new RegExp(`^Lien créé : .+/${code}$`))).toBeVisible();

      const visit = await request.get(`/${code}`, { maxRedirects: 0 });
      expect(visit.status()).toBe(307);
      expect(visit.headers().location).toMatch(new RegExp(`/ebooks/petit-traite-du-cafe\\?utm_source=tiktok$`));
      const preview = await request.get(`/${code}`, { maxRedirects: 0, headers: { "user-agent": "facebookexternalhit/1.1" } });
      expect(preview.status()).toBe(307);

      await page.reload();
      const row = page.getByRole("listitem").filter({ hasText: `/${code}` });
      // L'aperçu de lien d'Instagram ou de WhatsApp ne compte pas comme un clic.
      await expect(row).toContainText("Petit traité du café » · TikTok · 1 clic");
      await row.getByRole("button", { name: "Supprimer" }).click();
      await expect(row).toHaveCount(0);
      expect((await request.get(`/${code}`, { maxRedirects: 0 })).status()).toBe(404);
    } finally {
      await service().from("short_links").delete().eq("code", code);
    }
  });

  test("le vendeur crée un extrait gratuit : seules les 3 premières pages sortent du site", async ({ page, context, request }) => {
    test.slow(); // création de l'extrait, deux PDF relus, retrait : plus long que les autres parcours
    await signInBrowser(context, DEMO_SELLER);
    const admin = service();
    const { data: ebook } = await admin.from("ebooks").select("id").eq("slug", "les-jardins-de-minuit").single();
    const pageCount = async (response: { body(): Promise<Buffer> }) => (await PDFDocument.load(await response.body())).getPageCount();
    try {
      await page.goto(`/admin/ebooks/${ebook!.id}`);
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: /^(Créer|Refaire) l'extrait$/ }).click();
      await expect(page.getByText("Extrait créé : les 3 premières pages du PDF.")).toBeVisible();
      await expect(page.getByText(/Extrait en ligne/)).toBeVisible();

      await page.goto("/ebooks/les-jardins-de-minuit");
      await expect(page.getByRole("link", { name: /Lire un extrait gratuit \(3 pages\)/ })).toBeVisible();
      // Le PDF est envoyé par le site lui-même : aucun lien vers le fichier stocké.
      const sample = await request.get("/api/extrait?ebook=les-jardins-de-minuit", { maxRedirects: 0 });
      expect(sample.status()).toBe(200);
      expect(sample.headers()["content-type"]).toBe("application/pdf");
      expect(await pageCount(sample)).toBe(1); // le PDF de démonstration n'a qu'une page

      // Un extrait plus long, enregistré avant la règle des 3 pages, est recoupé à l'envoi.
      const long = await PDFDocument.create();
      for (let index = 0; index < 12; index += 1) long.addPage([300, 400]);
      const { data: current } = await admin.from("ebooks").select("sample_path").eq("id", ebook!.id).single();
      await admin.storage.from("ebook-files").update(current!.sample_path!, await long.save(), { contentType: "application/pdf", upsert: true });
      expect(await pageCount(await request.get("/api/extrait?ebook=les-jardins-de-minuit"))).toBe(3);

      await page.goto(`/admin/ebooks/${ebook!.id}`);
      await page.getByRole("button", { name: "Retirer l'extrait" }).click();
      await expect(page.getByText("Aucun extrait pour l'instant.")).toBeVisible();
      await page.goto("/ebooks/les-jardins-de-minuit");
      await expect(page.getByRole("link", { name: /Lire un extrait gratuit/ })).toHaveCount(0);

      // Sans extrait, ou pour un ebook inconnu, le lien ramène simplement à la fiche.
      const none = await request.get("/api/extrait?ebook=ebook-inconnu", { maxRedirects: 0 });
      expect(none.headers()["location"]).toMatch(/\/ebooks\/ebook-inconnu$/);
    } finally {
      const { data: current } = await admin.from("ebooks").select("sample_path").eq("id", ebook!.id).single();
      if (current?.sample_path) {
        await admin.storage.from("ebook-files").remove([current.sample_path]);
        await admin.from("ebooks").update({ sample_path: null }).eq("id", ebook!.id);
      }
    }
  });

  test("le vendeur indique ce que le lecteur va apprendre et le nombre de pages", async ({ page, context }) => {
    await signInBrowser(context, DEMO_SELLER);
    const admin = service();
    const { data: before } = await admin.from("ebooks").select("id, learning_points, page_count").eq("slug", "les-jardins-de-minuit").single();
    try {
      await page.goto(`/admin/ebooks/${before!.id}`);
      const points = page.getByLabel("Ce que tu vas apprendre (facultatif)");
      await points.fill(Array.from({ length: 9 }, (_, i) => `Point ${i + 1}`).join("\n"));
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect(page.getByText("8 points au maximum, un par ligne.")).toBeVisible();

      await points.fill("- Lire une scène en trois temps\n\n- Repérer les secrets de famille");
      await page.getByLabel("Nombre de pages (facultatif)").fill("128");
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect(page.getByText("Modifications enregistrées.")).toBeVisible();

      await page.goto("/ebooks/les-jardins-de-minuit");
      const block = page.getByRole("region", { name: "Ce que tu vas apprendre" });
      await expect(block.getByRole("listitem")).toHaveText(["Lire une scène en trois temps", "Repérer les secrets de famille"]);
      await expect(page.getByText(/Format PDF de 128 pages/)).toBeVisible();
    } finally {
      await admin.from("ebooks").update({ learning_points: before!.learning_points, page_count: before!.page_count }).eq("id", before!.id);
    }
  });

  test("le vendeur range son ebook dans une catégorie et ajoute des mots-clés", async ({ page, context, request }) => {
    await signInBrowser(context, DEMO_SELLER);
    const admin = service();
    const { data: before } = await admin.from("ebooks").select("id, category_slug, keywords").eq("slug", "les-jardins-de-minuit").single();
    try {
      await page.goto(`/admin/ebooks/${before!.id}`);
      await page.waitForLoadState("networkidle");
      await page.getByLabel("Catégorie").selectOption("polars-thrillers");
      const keywords = page.getByLabel("Mots-clés (facultatif)");
      await page.getByRole("button", { name: "Retirer le mot-clé jardin" }).click();
      await keywords.fill("Suspense");
      await keywords.press("Enter");
      // Plusieurs mots d'un coup, séparés par des virgules, et un doublon ignoré.
      await keywords.fill("#Enquête, nuit d'été, suspense,");
      await page.getByLabel("Mots-clés (facultatif)").fill("mystère");
      await page.getByRole("button", { name: "Ajouter le mot-clé" }).click();
      const chips = page.getByRole("list", { name: "Mots-clés ajoutés" }).getByRole("listitem");
      await expect(chips).toHaveText(["roman court", "secrets de famille", "suspense", "enquête", "nuit d'été", "mystère"]);
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect(page.getByText("Modifications enregistrées.")).toBeVisible();

      const { data: after } = await admin.from("ebooks").select("category_slug, keywords").eq("id", before!.id).single();
      expect(after).toEqual({ category_slug: "polars-thrillers", keywords: ["roman court", "secrets de famille", "suspense", "enquête", "nuit d'été", "mystère"] });

      await page.goto("/ebooks/les-jardins-de-minuit");
      await expect(page.getByRole("navigation", { name: "Fil d'Ariane" }).getByRole("link", { name: "Polars et thrillers" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Mots-clés" }).getByRole("listitem")).toHaveCount(6);
      const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}");
      const book = data["@graph"].find((item: { "@type": string[] }) => Array.isArray(item["@type"]) && item["@type"].includes("Book"));
      expect(book).toMatchObject({ genre: "Polars et thrillers", keywords: "roman court, secrets de famille, suspense, enquête, nuit d'été, mystère" });

      await page.goto("/categories/polars-thrillers");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Polars et thrillers");
      await expect(page.getByRole("link", { name: /Les Jardins de minuit/ })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Catégories" }).getByRole("link", { name: /Polars et thrillers/ })).toHaveAttribute("aria-current", "page");
      expect(await (await request.get("/sitemap.xml")).text()).toContain("/categories/polars-thrillers</loc>");
    } finally {
      await admin.from("ebooks").update({ category_slug: before!.category_slug, keywords: before!.keywords }).eq("id", before!.id);
    }
  });

  test("le vendeur gère son catalogue et voit ses ventes", async ({ page, context }) => {
    // Long parcours complet (création, fichiers, publication, deux promotions) : plus de temps.
    test.slow();
    await signInBrowser(context, DEMO_SELLER);
    await page.goto("/admin/ebooks");
    await expect(page.getByRole("heading", { name: "Mes ebooks" })).toBeVisible();
    await expect(page.getByText("Carnets de la côte")).toBeVisible();

    const title = `Ebook E2E ${Date.now()}`;
    try {
      await page.getByLabel("Nouvel ebook").fill(title);
      await page.getByRole("button", { name: "Créer un brouillon" }).click();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();

      await page.getByLabel("Prix (EUR, TTC)").fill("4,90");
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect(page.getByText("Modifications enregistrées.")).toBeVisible();

      await page.getByRole("button", { name: "Publier" }).click();
      await expect(page.getByText("Pour publier, il manque : une catégorie, une couverture, un fichier PDF ou EPUB.")).toBeVisible();
      await page.getByLabel("Catégorie").selectOption("romans");
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect(page.getByText("Modifications enregistrées.")).toBeVisible();

      // Envoi direct vers le stockage par adresse signée, puis contrôle côté serveur.
      await page.getByLabel("Ajouter une couverture").setInputFiles({ name: "couverture.png", mimeType: "image/png", buffer: PNG_1PX });
      await expect(page.getByText("Fichier enregistré.").first()).toBeVisible();
      await page.getByLabel("Ajouter un PDF").setInputFiles({ name: "livre.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
      await expect(page.getByText(/^PDF enregistré/)).toBeVisible();
      await page.getByLabel("Ajouter un EPUB").setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: PNG_1PX });
      await expect(page.getByText("Ce format de fichier n'est pas accepté ici.")).toBeVisible();

      await page.getByRole("button", { name: "Publier" }).click();
      await expect(page.getByText("Ebook publié. Son lien est prêt à partager.")).toBeVisible();
      const slug = (await page.locator("#slug").inputValue()).trim();
      await page.goto(`/ebooks/${slug}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByText("4,90 €").first()).toBeVisible();

      // Promotion programmée : enregistrée, signalée au vendeur, mais invisible sur la boutique.
      await page.goBack();
      await page.getByLabel("Prix promo (EUR, TTC)").fill("3,90");
      await expect(page.getByText("-20 %")).toBeVisible();
      await page.getByLabel("Début (facultatif)").fill("2099-01-01T10:00");
      await page.getByRole("button", { name: "Enregistrer la promotion" }).click();
      await expect(page.getByText("Elle sera visible sur la boutique à partir du 1 janvier à 10:00.")).toBeVisible();
      await expect(page.getByText("Promo programmée")).toBeVisible();
      await expect(page.getByText("pas encore visible sur la boutique")).toBeVisible();
      await page.goto(`/ebooks/${slug}`);
      await expect(page.getByText("4,90 €").first()).toBeVisible();
      await expect(page.locator("article s")).toHaveCount(0);

      // Sans date de début : prix réduit, ancien prix barré et remise sur la fiche publique.
      await page.goBack();
      await page.getByLabel("Début (facultatif)").fill("");
      await page.getByRole("button", { name: "Enregistrer la promotion" }).click();
      await expect(page.getByText("Promotion enregistrée. Elle est visible sur la boutique.")).toBeVisible();
      await expect(page.getByText("En promotion")).toBeVisible();
      await page.goto(`/ebooks/${slug}`);
      await expect(page.getByText("3,90 €").first()).toBeVisible();
      await expect(page.locator("s").filter({ hasText: "4,90 €" }).first()).toBeVisible();
      await expect(page.getByText("-20 %").first()).toBeVisible();

      await page.goto("/admin/revenus");
      await expect(page.getByRole("heading", { name: "Revenus et paiements" })).toBeVisible();
      await page.goto("/admin/journal");
      await expect(page.getByText(`Promotion enregistrée : « ${title} »`).first()).toBeVisible();
    } finally {
      await deleteEbookByTitle(title);
    }
  });
});
