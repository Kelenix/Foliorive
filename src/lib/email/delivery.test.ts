import { describe, expect, it } from "vitest";
import { brand } from "@/lib/brand";
import { renderDeliveryEmail } from "./delivery";

describe("renderDeliveryEmail", () => {
  const email = renderDeliveryEmail({
    ebookTitle: "Les <Jardins> de minuit",
    downloadUrl: "https://foliorive.fr/telechargement/abc_DEF-123",
  });

  it("annonce le livre, au tutoiement", () => {
    expect(email.subject).toBe("Ton ebook « Les <Jardins> de minuit » est prêt");
    expect(email.text).toContain("Ton ebook t'attend.");
    expect(email.text).toContain("Télécharger mon ebook : https://foliorive.fr/telechargement/abc_DEF-123");
  });

  it("porte l'identité Foliorive", () => {
    expect(email.html).toContain(brand.colors.vert);
    expect(email.html).toContain(brand.colors.ivoire);
    expect(email.html).toContain("Fraunces");
    expect(email.html).toContain(">Télécharger mon ebook</a>");
  });

  it("échappe le titre dans le HTML", () => {
    expect(email.html).toContain("Les &lt;Jardins&gt; de minuit");
    expect(email.html).not.toContain("<Jardins>");
  });
});
