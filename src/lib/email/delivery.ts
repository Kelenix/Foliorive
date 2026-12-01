import "server-only";
import { Resend } from "resend";
import { brand } from "@/lib/brand";
import { emailEnv } from "@/lib/env";

export type DeliveryEmailInput = {
  ebookTitle: string;
  downloadUrl: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** E-mail de livraison aux couleurs de Foliorive, au tutoiement. */
export function renderDeliveryEmail({ ebookTitle, downloadUrl }: DeliveryEmailInput) {
  const { colors } = brand;
  const title = escapeHtml(ebookTitle);
  const url = escapeHtml(downloadUrl);
  const serif = `'${brand.fonts.titres}', Georgia, 'Times New Roman', serif`;
  const sans = `'${brand.fonts.textes}', Helvetica, Arial, sans-serif`;

  const subject = `Ton ebook « ${ebookTitle} » est prêt`;

  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Inter:wght@400;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${colors.ivoire};color:${colors.encre};font-family:${sans};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colors.ivoire};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding-bottom:24px;font-family:${serif};font-size:24px;font-weight:600;color:${colors.encre};">
<span style="display:inline-block;width:16px;height:18px;background-color:${colors.vert};background-image:linear-gradient(225deg,${colors.peche} 0 27%,${colors.vert} 27%);border-radius:4px;margin-right:8px;vertical-align:-2px;"></span>${brand.name}
</td></tr>
<tr><td style="background:#ffffff;border:1px solid ${colors.bordure};border-radius:16px;padding:32px 28px;">
<p style="margin:0 0 8px;font-size:15px;color:${colors.encreDouce};">Merci pour ton achat.</p>
<h1 style="margin:0 0 20px;font-family:${serif};font-size:26px;line-height:1.25;font-weight:600;color:${colors.encre};">${title}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.6;">Ton ebook t'attend. Garde cet e-mail : ce lien te permet de le télécharger à nouveau quand tu veux, sans compte.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:10px;background:${colors.vert};">
<a href="${url}" style="display:inline-block;padding:14px 24px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">Télécharger mon ebook</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:${colors.encreDouce};">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${url}" style="color:${colors.vert};word-break:break-all;">${url}</a></p>
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:13px;line-height:1.6;color:${colors.encreDouce};">
<span style="display:inline-block;width:24px;height:3px;background:${colors.peche};vertical-align:middle;margin-right:8px;"></span>${brand.tagline}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Merci pour ton achat.`,
    ``,
    ebookTitle,
    ``,
    `Ton ebook t'attend. Garde cet e-mail : ce lien te permet de le télécharger à nouveau quand tu veux, sans compte.`,
    ``,
    `Télécharger mon ebook : ${downloadUrl}`,
    ``,
    `${brand.name}. ${brand.tagline}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Envoie l'e-mail de livraison. Lève une erreur en cas d'échec : l'appelant note la livraison
 * en « échec » sans toucher à l'accès au téléchargement.
 */
export async function sendDeliveryEmail(
  input: DeliveryEmailInput & { to: string; idempotencyKey: string },
): Promise<void> {
  const env = emailEnv();
  const { subject, html, text } = renderDeliveryEmail(input);

  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV !== "production") {
      console.info(`[e-mail désactivé] ${input.to} : ${subject}\n${input.downloadUrl}`);
    }
    throw new Error("Envoi désactivé : RESEND_API_KEY absente");
  }

  const { error } = await new Resend(env.RESEND_API_KEY).emails.send(
    { from: env.EMAIL_FROM, to: input.to, subject, html, text },
    { idempotencyKey: input.idempotencyKey },
  );
  if (error) throw new Error(`Resend : ${error.message}`);
}
