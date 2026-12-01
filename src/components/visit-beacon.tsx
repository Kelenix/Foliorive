"use client";

import { useEffect } from "react";
import { countryFromTimeZone } from "@/lib/timezone-country";
import { classifySource, isTrafficSource, type TrafficSource } from "@/lib/traffic";

const SOURCE_KEY = "foliorive_origine";

/** « Ne pas me pister » ou Global Privacy Control : aucune mesure, l'achat compte en accès direct. */
function declinesTracking(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || navigator.doNotTrack === "1";
}

/**
 * Origine de la visite en cours, gardée le temps de l'onglet (sessionStorage, pas de cookie)
 * pour être jointe à l'achat. Un nouveau lien avec utm_source la remplace.
 */
export function currentSource(): TrafficSource {
  if (declinesTracking()) return "direct";
  try {
    const stored = sessionStorage.getItem(SOURCE_KEY);
    return isTrafficSource(stored) ? stored : "direct";
  } catch {
    return "direct";
  }
}

function resolveSource(): TrafficSource {
  const params = new URLSearchParams(window.location.search);
  const utm = params.get("utm_source") ?? params.get("ref");
  const fresh = classifySource({ utm, referrer: document.referrer, ownHost: window.location.hostname });
  try {
    const stored = sessionStorage.getItem(SOURCE_KEY);
    // La première origine de la visite compte, sauf si un lien explicite (utm) la remplace.
    const source = utm || !isTrafficSource(stored) ? fresh : stored;
    sessionStorage.setItem(SOURCE_KEY, source);
    return source;
  } catch {
    return fresh;
  }
}

/** Signale une visite (page, origine) au serveur, une fois par affichage de page. */
export function VisitBeacon({
  page,
  sellerId = null,
  ebookId = null,
}: {
  page: "accueil" | "boutique" | "ebook";
  sellerId?: string | null;
  ebookId?: string | null;
}) {
  useEffect(() => {
    if (declinesTracking()) return;
    const country = countryFromTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const body = JSON.stringify({ source: resolveSource(), page, sellerId, ebookId, country });
    const sent = navigator.sendBeacon?.("/api/visite", new Blob([body], { type: "application/json" }));
    if (!sent) {
      // Mesure d'audience facultative : un échec ne doit jamais gêner la visite.
      fetch("/api/visite", { method: "POST", body, keepalive: true }).catch(() => undefined);
    }
  }, [page, sellerId, ebookId]);
  return null;
}
