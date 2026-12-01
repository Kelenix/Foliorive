"use client";

import { useState } from "react";

type Point = { day: string; cents: number; sales: number };

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value) ?? 10;
  return step * magnitude;
}

const WIDTH = 720;
const HEIGHT = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 52 };

/**
 * Revenus par jour sur 30 jours : une série, des colonnes fines au bout arrondi, une infobulle
 * au survol et un tableau pour les lecteurs d'écran.
 */
export function RevenueChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((point) => point.cents)));
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotWidth / data.length;
  const barWidth = Math.min(16, slot - 2);
  const ticks = [0, max / 2, max];
  const y = (cents: number) => PAD.top + plotHeight - (cents / max) * plotHeight;
  const total = data.reduce((sum, point) => sum + point.cents, 0);
  const hovered = active === null ? null : data[active];

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full" role="img" aria-label={`Revenus par jour sur 30 jours, ${money.format(total / 100)} au total`}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="#E8DCCB" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[11px]">
                {money.format(tick / 100).replace(/,00/, "")}
              </text>
            </g>
          ))}
          {data.map((point, index) => {
            const x = PAD.left + index * slot + (slot - barWidth) / 2;
            const top = y(point.cents);
            const height = PAD.top + plotHeight - top;
            const radius = Math.min(4, height);
            return (
              <g key={point.day} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}>
                <rect x={PAD.left + index * slot} y={PAD.top} width={slot} height={plotHeight} fill="transparent" />
                {point.cents > 0 ? (
                  <path
                    d={`M${x},${top + height} V${top + radius} Q${x},${top} ${x + radius},${top} H${x + barWidth - radius} Q${x + barWidth},${top} ${x + barWidth},${top + radius} V${top + height} Z`}
                    fill="#00987E"
                    opacity={active === null || active === index ? 1 : 0.45}
                  />
                ) : null}
                {(index % 7 === 0 && index < data.length - 4) || index === data.length - 1 ? (
                  <text x={x + barWidth / 2} y={HEIGHT - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    {shortDay.format(new Date(`${point.day}T00:00:00Z`))}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {hovered ? (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-xl bg-encre px-3 py-2 text-xs text-ivoire shadow-lg"
            style={{ left: `${((PAD.left + (active! + 0.5) * slot) / WIDTH) * 100}%` }}
          >
            <p className="font-semibold">{longDay.format(new Date(`${hovered.day}T00:00:00Z`))}</p>
            <p>
              {money.format(hovered.cents / 100)} pour {hovered.sales} vente{hovered.sales > 1 ? "s" : ""}
            </p>
          </div>
        ) : null}
      </div>
      {/* Masqué dans un bloc : un tableau ignore la hauteur de 1 px et agrandirait la page. */}
      <div className="sr-only">
        <table>
          <caption>Revenus par jour</caption>
          <thead>
            <tr>
              <th scope="col">Jour</th>
              <th scope="col">Revenus</th>
              <th scope="col">Ventes</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.day}>
                <td>{longDay.format(new Date(`${point.day}T00:00:00Z`))}</td>
                <td>{money.format(point.cents / 100)}</td>
                <td>{point.sales}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
