/**
 * Identité Foliorive. Les mêmes valeurs alimentent le thème CSS (src/app/globals.css),
 * les e-mails et les métadonnées : toute modification se fait ici et dans globals.css.
 */
export const brand = {
  name: "Foliorive",
  tagline: "Des ebooks à découvrir, à lire, à garder.",
  colors: {
    ivoire: "#FFF8F0",
    encre: "#1C2928",
    vert: "#1F5950",
    peche: "#FFC6A6",
    bordure: "#E8DCCB",
    encreDouce: "#4B5A58",
  },
  fonts: {
    titres: "Fraunces",
    textes: "Inter",
  },
} as const;
