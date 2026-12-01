"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 40;

/** Recharge la page de confirmation tant que le paiement est en attente (2 minutes au plus). */
export function AutoRefresh() {
  const router = useRouter();
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (attempts >= MAX_ATTEMPTS) return;
    const timer = setTimeout(() => {
      router.refresh();
      setAttempts((count) => count + 1);
    }, INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [attempts, router]);

  return attempts >= MAX_ATTEMPTS ? (
    <p className="text-sm">
      La confirmation prend plus de temps que prévu. Tu recevras ton lien par e-mail dès qu&apos;elle arrive.
    </p>
  ) : (
    <p className="text-sm" role="status">
      Cette page se met à jour toute seule.
    </p>
  );
}
