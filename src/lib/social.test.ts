import { describe, expect, it } from "vitest";
import { normalizeSocialLink } from "./social";

describe("liens vers les réseaux", () => {
  it("complète un nom de compte", () => {
    expect(normalizeSocialLink("tiktok", "@kelenix.tech")).toBe("https://www.tiktok.com/@kelenix.tech");
    expect(normalizeSocialLink("instagram", "kelenix")).toBe("https://www.instagram.com/kelenix");
    expect(normalizeSocialLink("youtube", "@Kelenix")).toBe("https://www.youtube.com/@Kelenix");
  });

  it("garde un lien de profil du bon réseau, en https", () => {
    expect(normalizeSocialLink("instagram", "instagram.com/kelenix")).toBe("https://instagram.com/kelenix");
    expect(normalizeSocialLink("tiktok", "http://www.tiktok.com/@kelenix")).toBe("https://www.tiktok.com/@kelenix");
    expect(normalizeSocialLink("facebook", "https://m.facebook.com/kelenix")).toBe("https://m.facebook.com/kelenix");
  });

  it("refuse un lien d'un autre site ou sans profil", () => {
    expect(normalizeSocialLink("tiktok", "https://exemple.fr/@kelenix")).toBe("invalide");
    expect(normalizeSocialLink("instagram", "https://instagram.com")).toBe("invalide");
    expect(normalizeSocialLink("youtube", "javascript:alert(1)")).toBe("invalide");
  });

  it("accepte un site web et laisse un champ vide", () => {
    expect(normalizeSocialLink("website", "kelenix.fr")).toBe("https://kelenix.fr/");
    expect(normalizeSocialLink("website", "pas un site")).toBe("invalide");
    expect(normalizeSocialLink("tiktok", "   ")).toBeNull();
  });
});
