import { brand } from "@/lib/brand";
import { getActiveCategories, getActiveSellers, getPublishedEbooks } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";
import { FAQ } from "@/lib/faq";
import { formatList, formatPrice } from "@/lib/format";

/**
 * Présentation du site pour les assistants IA (format llmstxt.org), générée depuis le catalogue :
 * ce qui est gratuit, ce qui est payant, les pages utiles, les ebooks et les boutiques.
 */
export async function GET() {
  const [ebooks, sellers, categories] = await Promise.all([getPublishedEbooks(), getActiveSellers(), getActiveCategories()]);
  const lines = [
    `# ${brand.name}`,
    "",
    `> ${brand.name} est une boutique d'ebooks en français où des auteurs vendent directement à leurs lecteurs. Chaque ebook est payant, à prix fixe ; l'achat se fait sans compte et l'ebook (PDF ou EPUB) se télécharge tout de suite. Certains ebooks ont un extrait gratuit, lisible sans inscription.`,
    "",
    "## Pages principales",
    "",
    `- [Accueil et catalogue](${siteUrl("/")}) : tous les ebooks publiés`,
    `- [Questions fréquentes](${siteUrl("/questions-frequentes")}) : achat, livraison, formats, paiement, remboursement`,
    `- [À propos](${siteUrl("/a-propos")}) : qui exploite le site, comment l'IA est utilisée`,
    `- [Conditions générales de vente](${siteUrl("/cgv")})`,
    "",
    ...(categories.length > 0
      ? [
          "## Catégories",
          "",
          ...categories.map((category) => `- [${category.name}](${siteUrl(`/categories/${category.slug}`)}) : ${category.description}`),
          "",
        ]
      : []),
    "## Ebooks",
    "",
    ...ebooks.map(
      (ebook) =>
        `- [${ebook.title}](${siteUrl(`/ebooks/${ebook.slug}`)}) : de ${ebook.authorName}, ${formatPrice(ebook.priceCents, ebook.currency)}, ${formatList(ebook.formats)}`,
    ),
    "",
    "## Boutiques d'auteurs",
    "",
    ...sellers.map((seller) => `- [${seller.displayName}](${siteUrl(`/boutique/${seller.slug}`)}) : ${seller.ebookCount} ebook${seller.ebookCount > 1 ? "s" : ""}`),
    "",
    "## Questions fréquentes",
    "",
    ...FAQ.flatMap(({ question, answer }) => [`### ${question}`, "", answer, ""]),
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
