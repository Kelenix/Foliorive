import { CircleAlert, CircleCheck, CircleMinus, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePlatformAdmin } from "@/lib/auth";
import { type CheckStatus, getSystemStatus } from "@/lib/system-status";
import { cn } from "@/lib/utils";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { PageHeader, Panel } from "../_components/dashboard";

export const metadata: Metadata = { title: "État du système" };

const STATUS: Record<CheckStatus, { icon: typeof CircleCheck; label: string; className: string }> = {
  ok: { icon: CircleCheck, label: "Fonctionne", className: "text-vert" },
  warning: { icon: TriangleAlert, label: "À surveiller", className: "text-[#9a5b00]" },
  error: { icon: CircleAlert, label: "En panne", className: "text-destructive" },
  off: { icon: CircleMinus, label: "Non configuré", className: "text-muted-foreground" },
};

export default function SystemPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <SystemStatus />
    </Suspense>
  );
}

async function SystemStatus() {
  await requirePlatformAdmin("/admin/systeme");
  const { checks, info } = await getSystemStatus();
  const problems = checks.filter((check) => check.status === "error").length;

  return (
    <>
      <PageHeader
        title="État du système"
        description={
          problems > 0
            ? `${problems} service${problems > 1 ? "s" : ""} en panne. Le détail est ci-dessous.`
            : "Chaque service nécessaire à la boutique, vérifié à l'ouverture de cette page."
        }
      />
      <Panel>
        <ul className="divide-y divide-encre/10">
          {checks.map((check) => {
            const { icon: Icon, label, className } = STATUS[check.status];
            return (
              <li key={check.key} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="font-medium">{check.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{check.detail}</p>
                </div>
                <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", className)}>
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Serveur" className="mt-6">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {info.map((item) => (
            <div key={item.label}>
              <dt className="text-muted-foreground">{item.label}</dt>
              <dd className="mt-0.5 font-medium">{item.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
