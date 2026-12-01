import { describe, expect, it } from "vitest";
import { classifySource, isTrafficSource, sourceChannel, sourceLabel } from "./traffic";

describe("classifySource", () => {
  it("lit d'abord le paramètre utm_source", () => {
    expect(classifySource({ utm: "TikTok", referrer: "https://www.google.com/" })).toBe("tiktok");
    expect(classifySource({ utm: "ig" })).toBe("instagram");
  });

  it("garde toute autre valeur utm_source sous son nom (annuaire, campagne)", () => {
    expect(classifySource({ utm: "producthunt" })).toBe("producthunt");
    expect(classifySource({ utm: "Newsletter Décembre" })).toBe("newsletter-decembre");
    expect(classifySource({ utm: "!!!" })).toBe("autre");
  });

  it("reconnaît le site d'origine, et garde le nom des autres sites", () => {
    expect(classifySource({ referrer: "https://l.instagram.com/?u=x" })).toBe("instagram");
    expect(classifySource({ referrer: "https://www.tiktok.com/@moi" })).toBe("tiktok");
    expect(classifySource({ referrer: "https://www.google.fr/" })).toBe("google");
    expect(classifySource({ referrer: "https://m.facebook.com/" })).toBe("facebook");
    expect(classifySource({ referrer: "https://youtu.be/abc" })).toBe("youtube");
    expect(classifySource({ referrer: "https://www.bing.com/search" })).toBe("bing");
    expect(classifySource({ referrer: "https://chatgpt.com/" })).toBe("chatgpt.com");
  });

  it("compte comme direct l'absence d'origine ou une page du site", () => {
    expect(classifySource({})).toBe("direct");
    expect(classifySource({ referrer: "pas une adresse" })).toBe("direct");
    expect(classifySource({ referrer: "https://foliorive.fr/ebooks/x", ownHost: "www.foliorive.fr" })).toBe("direct");
  });

  it("range les sources par canal d'arrivée", () => {
    expect(classifySource({ referrer: "https://gemini.google.com/app" })).toBe("gemini.google.com");
    expect(classifySource({ referrer: "https://checkout.stripe.com/c/pay" })).toBe("direct");
    expect(sourceChannel("direct")).toBe("direct");
    expect(sourceChannel("google")).toBe("moteurs");
    expect(sourceChannel("duckduckgo.com")).toBe("moteurs");
    expect(sourceChannel("tiktok")).toBe("reseaux");
    expect(sourceChannel("t.co")).toBe("reseaux");
    expect(sourceChannel("chatgpt.com")).toBe("assistants");
    expect(sourceChannel("gemini.google.com")).toBe("assistants");
    expect(sourceChannel("unblog.fr")).toBe("sites");
    expect(sourceChannel("producthunt")).toBe("campagnes");
  });

  it("valide et nomme les sources comme la base", () => {
    expect(isTrafficSource("saashub")).toBe(true);
    expect(isTrafficSource("PAS VALIDE")).toBe(false);
    expect(sourceLabel("direct")).toBe("Accès direct");
    expect(sourceLabel("producthunt")).toBe("producthunt");
  });
});
