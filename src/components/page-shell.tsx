import { CircleAlert, CircleCheck, Clock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Conteneur de page centré, avec les marges de la charte. */
export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8", className)}>{children}</div>;
}

const TONES: Record<"succes" | "attente" | "alerte", { icon: LucideIcon; className: string }> = {
  succes: { icon: CircleCheck, className: "bg-vert text-ivoire" },
  attente: { icon: Clock, className: "bg-peche text-encre" },
  alerte: { icon: CircleAlert, className: "bg-encre/10 text-encre" },
};

/** Bloc de message (succès, attente, alerte), centré et lisible sur téléphone. */
export function Notice({
  title,
  children,
  action,
  tone,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof TONES;
}) {
  const Icon = tone ? TONES[tone].icon : null;
  return (
    <div className="mx-auto max-w-xl rounded-[2rem] bg-papier px-6 py-12 text-center ring-1 ring-encre/10 sm:px-10">
      {Icon && tone ? (
        <span className={cn("mx-auto mb-6 flex size-14 items-center justify-center rounded-full", TONES[tone].className)}>
          <Icon className="size-7" aria-hidden="true" />
        </span>
      ) : null}
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {children ? <div className="mt-4 space-y-2 text-muted-foreground">{children}</div> : null}
      {action ? <div className="mt-8 flex flex-col items-center gap-3">{action}</div> : null}
    </div>
  );
}
