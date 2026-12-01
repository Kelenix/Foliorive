/**
 * Données structurées pour les moteurs de recherche. « < » est échappé : un titre ou une
 * description saisis par un vendeur ne peuvent jamais fermer la balise script.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
