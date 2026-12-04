// Données de démonstration pour le Supabase LOCAL : un vendeur, deux ebooks publiés, un brouillon.
// Usage : npm run seed (après « supabase start », « npm run db:reset » et « npm run env:local »).
// Le compte vendeur de démo se connecte par mot de passe : réservé au développement et aux tests.
import { createClient } from "@supabase/supabase-js";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Variables Supabase absentes : lance « npm run env:local ».");
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Ce script ne s'exécute que sur le Supabase local.");

export const DEMO_SELLER = { email: "vendeur@foliorive.test", password: "foliorive-demo-local" };

const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const BOOKS = [
  {
    slug: "les-jardins-de-minuit",
    title: "Les Jardins de minuit",
    author: "Claire Morel",
    price: 990,
    colors: ["#1F5950", "#FFC6A6"],
    description:
      "Une nuit d'été, Lila découvre que le jardin de sa grand-mère ne fleurit qu'après minuit.\n\nUn roman court et lumineux sur les secrets de famille et les promesses qu'on tient.",
    learning: [],
    pages: 96,
    category: "romans",
    keywords: ["roman court", "secrets de famille", "jardin"],
    published: true,
  },
  {
    slug: "petit-traite-du-cafe",
    title: "Petit traité du café",
    author: "Hugo Lenoir",
    price: 650,
    colors: ["#FFC6A6", "#1C2928"],
    description: "Torréfaction, mouture, extraction : tout ce qu'il faut savoir pour réussir son café à la maison, sans matériel hors de prix.",
    learning: [
      "Choisir un café adapté à ta façon de le préparer",
      "Régler la mouture sans matériel coûteux",
      "Doser l'eau et le café pour une tasse équilibrée",
      "Reconnaître et corriger un café trop amer ou trop acide",
    ],
    pages: 64,
    category: "cuisine-boissons",
    keywords: ["café", "barista", "torréfaction"],
    published: true,
  },
  {
    slug: "carnets-de-la-cote",
    title: "Carnets de la côte",
    author: "Inès Garnier",
    price: null,
    colors: ["#E8DCCB", "#1F5950"],
    description: "Brouillon en cours d'écriture.",
    learning: [],
    pages: null,
    category: null,
    keywords: [],
    published: false,
  },
] as const;

async function cover(title: string, author: string, [background, accent]: readonly [string, string]) {
  const dark = background !== "#FFC6A6" && background !== "#E8DCCB";
  const ink = dark ? "#FFF8F0" : "#1C2928";
  const image = new ImageResponse(
    h(
      "div",
      { style: { width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background, color: ink } },
      h("div", { style: { width: 120, height: 10, background: accent } }),
      h("div", { style: { display: "flex", flexDirection: "column" } },
        h("div", { style: { fontSize: 76, fontWeight: 700, lineHeight: 1.05 } }, title),
        h("div", { style: { fontSize: 34, marginTop: 28, opacity: 0.85 } }, author),
      ),
      h("div", { style: { fontSize: 26, letterSpacing: 4, opacity: 0.7 } }, "FOLIORIVE"),
    ),
    { width: 800, height: 1200 },
  );
  return new Uint8Array(await image.arrayBuffer());
}

/** PDF d'une page, valide, assez pour tester le téléchargement. */
function demoPdf(title: string): Uint8Array {
  const text = `Foliorive - ${title.normalize("NFD").replace(/[̀-ͯ]/g, "")} (ebook de demonstration)`;
  const stream = `BT /F1 18 Tf 72 720 Td (${text.replace(/[()\\]/g, "")}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

async function main() {
  const { data: existing } = await admin.from("sellers").select("id").eq("slug", "atelier-foliorive").maybeSingle();
  if (existing) {
    console.log("Données de démo déjà présentes (boutique /boutique/atelier-foliorive).");
    return;
  }

  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: DEMO_SELLER.email,
    password: DEMO_SELLER.password,
    email_confirm: true,
  });
  if (userError) throw userError;

  const { data: seller, error: sellerError } = await admin
    .from("sellers")
    .insert({
      user_id: created.user.id,
      slug: "atelier-foliorive",
      display_name: "Atelier Foliorive",
      bio: "Des histoires courtes et des guides pratiques, écrits pour être lus d'une traite.",
      legal_name: "Atelier Foliorive (démo)",
      legal_address: "1 rue de l'Exemple, 75000 Paris",
      contact_email: "bonjour@foliorive.test",
      vat_notice: "TVA non applicable, art. 293 B du CGI",
    })
    .select("id")
    .single();
  if (sellerError) throw sellerError;

  for (const book of BOOKS) {
    const coverPath = `covers/${seller.id}/${book.slug}.png`;
    const coverUpload = await admin.storage
      .from("public-media")
      .upload(coverPath, await cover(book.title, book.author, book.colors), { contentType: "image/png", upsert: true });
    if (coverUpload.error) throw coverUpload.error;

    const { data: ebook, error } = await admin
      .from("ebooks")
      .insert({
        seller_id: seller.id,
        slug: book.slug,
        title: book.title,
        author_name: book.author,
        description: book.description,
        learning_points: [...book.learning],
        page_count: book.pages,
        category_slug: book.category,
        keywords: [...book.keywords],
        price_cents: book.price,
        cover_path: coverPath,
      })
      .select("id")
      .single();
    if (error) throw error;

    const pdf = demoPdf(book.title);
    const filePath = `${seller.id}/${ebook.id}/pdf-demo.pdf`;
    const fileUpload = await admin.storage.from("ebook-files").upload(filePath, pdf, { contentType: "application/pdf", upsert: true });
    if (fileUpload.error) throw fileUpload.error;
    await admin
      .from("ebook_files")
      .insert({ ebook_id: ebook.id, format: "pdf", storage_path: filePath, file_name: `${book.slug}.pdf`, size_bytes: pdf.length })
      .throwOnError();

    if (book.published) {
      await admin.from("ebooks").update({ status: "published" }).eq("id", ebook.id).throwOnError();
    }
  }

  console.log("Données de démo créées : /boutique/atelier-foliorive");
  console.log(`Compte vendeur local : ${DEMO_SELLER.email} (mot de passe dans scripts/seed-dev.mts)`);
}

await main();
