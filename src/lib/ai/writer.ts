import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/** Modèle par défaut recommandé par Anthropic ; effort faible : de courts textes marketing. */
export const WRITER_MODEL = "claude-opus-5-5";
const PRICE_PER_MTOK = { input: 4, output: 20 };

const WritingSchema = z.object({
  description: z.string().describe("Description de la fiche ebook, 2 à 4 paragraphes courts."),
  hooks: z.array(z.string()).describe("3 accroches pour une vidéo TikTok ou un post Instagram."),
  promotion: z.string().describe("Texte court qui annonce l'ebook ou sa promotion."),
  hashtags: z.array(z.string()).describe("5 à 8 hashtags pertinents, sans le #."),
});

export type Writing = z.infer<typeof WritingSchema>;

export type WritingRequest = {
  title: string;
  authorName: string;
  summary: string;
  promotion?: string;
};

export type WritingResult =
  | { ok: true; writing: Writing; costDollars: number }
  | { ok: false; message: string };

const SYSTEM = `Tu écris pour Foliorive, une boutique d'ebooks en français. Ton : chaleureux, éditorial et direct. Tu tutoies toujours le lecteur.

Règles d'écriture :
- Phrases simples et concrètes, adaptées à des lecteurs qui arrivent depuis TikTok ou Instagram sur téléphone.
- Pas de tiret cadratin, pas de formules creuses ni de superlatifs vides.
- N'invente aucun fait absent du résumé (prix, nombre de pages, avis, récompenses).
- Les accroches font moins de 150 caractères et donnent envie d'ouvrir le lien en bio.
- Les hashtags sont en français quand c'est naturel, sans le caractère #.`;

export function isWriterConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Propose une description, des accroches et un texte de promotion pour un ebook. */
export async function writeEbookCopy(request: WritingRequest): Promise<WritingResult> {
  if (!isWriterConfigured()) {
    return { ok: false, message: "Ajoute ta clé ANTHROPIC_API_KEY dans la configuration pour utiliser l'assistant." };
  }

  const brief = [
    `Titre : ${request.title}`,
    `Auteur : ${request.authorName}`,
    `Résumé fourni par le vendeur :\n${request.summary}`,
    request.promotion ? `Promotion en cours : ${request.promotion}` : "Pas de promotion en cours.",
  ].join("\n\n");

  try {
    const response = await new Anthropic().beta.messages.parse({
      model: WRITER_MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: "low", format: betaZodOutputFormat(WritingSchema) },
      // Si le modèle refuse pour une raison de sécurité, Anthropic relance sur son modèle de repli.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content: `Rédige les textes de vente de cet ebook.\n\n${brief}` }],
    });

    if (response.stop_reason === "refusal") {
      return { ok: false, message: "L'assistant n'a pas pu traiter ce texte. Reformule le résumé et réessaie." };
    }
    if (!response.parsed_output) {
      return { ok: false, message: "La réponse de l'assistant était incomplète. Réessaie." };
    }

    const { input_tokens, output_tokens } = response.usage;
    const costDollars = (input_tokens * PRICE_PER_MTOK.input + output_tokens * PRICE_PER_MTOK.output) / 1_000_000;
    return { ok: true, writing: response.parsed_output, costDollars: costDollars };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return { ok: false, message: "Clé ANTHROPIC_API_KEY refusée. Vérifie-la dans la configuration." };
    }
    if (error instanceof Anthropic.RateLimitError) {
      return { ok: false, message: "Trop de demandes en même temps. Réessaie dans une minute." };
    }
    if (error instanceof Anthropic.APIError) {
      console.error("[ia] erreur de l'API", { status: error.status, message: error.message });
      return { ok: false, message: "Le service d'IA ne répond pas pour le moment. Réessaie plus tard." };
    }
    throw error;
  }
}
