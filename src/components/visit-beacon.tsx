"use client";

import { useEffect } from "react";
import { classifySource, isTrafficSource, type TrafficSource } from "@/lib/traffic";

const SOURCE_KEY = "foliorive_origine";

/**
 * Origine de la visite en cours, gardée le temps de l'onglet (sessionStorage, pas de cookie)
 * pour être jointe à l'achat. Un nouveau lien avec utm_source la remplace.
 */
export function currentSource(): TrafficSource {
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
    const body = JSON.stringify({ source: resolveSource(), page, sellerId, ebookId });
    const sent = navigator.sendBeacon?.("/api/visite", new Blob([body], { type: "application/json" }));
    if (!sent) {
      // Mesure d'audience facultative : un échec ne doit jamais gêner la visite.
      fetch("/api/visite", { method: "POST", body, keepalive: true }).catch(() => undefined);
    }
  }, [page, sellerId, ebookId]);
  return null;
}
