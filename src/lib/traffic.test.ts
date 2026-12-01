import { describe, expect, it } from "vitest";
import { classifySource } from "./traffic";

describe("classifySource", () => {
  it("lit d'abord le paramètre utm_source", () => {
    expect(classifySource({ utm: "TikTok", referrer: "https://www.google.com/" })).toBe("tiktok");
    expect(classifySource({ utm: "ig" })).toBe("instagram");
    expect(classifySource({ utm: "newsletter" })).toBe("autre");
  });

  it("reconnaît le site d'origine", () => {
    expect(classifySource({ referrer: "https://l.instagram.com/?u=x" })).toBe("instagram");
    expect(classifySource({ referrer: "https://www.tiktok.com/@moi" })).toBe("tiktok");
    expect(classifySource({ referrer: "https://www.google.fr/" })).toBe("google");
    expect(classifySource({ referrer: "https://m.facebook.com/" })).toBe("facebook");
    expect(classifySource({ referrer: "https://youtu.be/abc" })).toBe("youtube");
    expect(classifySource({ referrer: "https://unblog.fr/article" })).toBe("autre");
  });

  it("compte comme direct l'absence d'origine ou une page du site", () => {
    expect(classifySource({})).toBe("direct");
    expect(classifySource({ referrer: "pas une adresse" })).toBe("direct");
    expect(classifySource({ referrer: "https://foliorive.fr/ebooks/x", ownHost: "www.foliorive.fr" })).toBe("direct");
  });
});
