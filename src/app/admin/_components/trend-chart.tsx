"use client";

import { useId, useState } from "react";

export type TrendPoint = { day: string; value: number; detail?: string };

const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const COLOR = "#00987E";

const WIDTH = 520;
const HEIGHT = 240;
const PAD = { top: 14, right: 12, bottom: 28, left: 40 };

function niceMax(value: number): number {
  if (value <= 0) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value) ?? 10;
  return Math.max(step * magnitude, 4);
}

/** Courbe lissée qui ne dépasse jamais les points (méthode monotone, comme d3.curveMonotoneX). */
function monotonePath(points: [number, number][]): string {
  if (points.length < 2) return points.length ? `M${points[0][0]},${points[0][1]}` : "";
  const n = points.length;
  const slopes = points.slice(0, -1).map(([x, y], i) => (points[i + 1][1] - y) / (points[i + 1][0] - x));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === n - 1) return slopes[n - 2];
    const [a, b] = [slopes[i - 1], slopes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < n - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const dx = (x1 - x0) / 3;
    d += ` C${x0 + dx},${y0 + tangents[i] * dx} ${x1 - dx},${y1 - tangents[i + 1] * dx} ${x1},${y1}`;
  }
  return d;
}

/**
 * Une série par jour : courbe de 2 px, aire légère, infobulle et repère au survol, tableau pour
 * les lecteurs d'écran. Utilisée pour les visites et les ventes de la page Provenance.
 */
export function TrendChart({
  title,
  points,
  unit,
}: {
  title: string;
  points: TrendPoint[];
  unit: [singular: string, plural: string];
}) {
  const gradientId = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...points.map((point) => point.value), 0));
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const step = points.length > 1 ? plotWidth / (points.length - 1) : plotWidth;
  const x = (index: number) => PAD.left + index * step;
  const y = (value: number) => PAD.top + plotHeight - (value / max) * plotHeight;
  const coords = points.map((point, index) => [x(index), y(point.value)] as [number, number]);
  const line = monotonePath(coords);
  const area = coords.length ? `${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => share * max).filter((tick) => Number.isInteger(tick));
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const describe = (point: TrendPoint) => point.detail ?? `${point.value} ${point.value > 1 ? unit[1] : unit[0]}`;
  const hovered = active === null ? null : points[active];

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${title} : ${total} ${total > 1 ? unit[1] : unit[0]} sur la période`}
          onMouseLeave={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={COLOR} stopOpacity={0.22} />
              <stop offset="100%" stopColor={COLOR} stopOpacity={0} />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="#E8DCCB" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[12px]">
                {tick}
              </text>
            </g>
          ))}
          <path d={area} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke={COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.map((point, index) =>
            index % labelEvery === 0 || index === points.length - 1 ? (
              index !== points.length - 1 && points.length - 1 - index < labelEvery / 2 ? null : (
                <text
                  key={point.day}
                  x={x(index)}
                  y={HEIGHT - 8}
                  textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
                  className="fill-muted-foreground text-[12px]"
                >
                  {shortDay.format(new Date(`${point.day}T00:00:00Z`))}
                </text>
              )
            ) : null,
          )}
          {hovered ? (
            <g>
              <line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={y(0)} stroke="#1C2928" strokeOpacity={0.25} strokeDasharray="3 3" />
              <circle cx={x(active!)} cy={y(hovered.value)} r={5} fill={COLOR} stroke="#FFFDF9" strokeWidth={2} />
            </g>
          ) : null}
          {points.map((point, index) => (
            <rect
              key={point.day}
              x={x(index) - step / 2}
              y={PAD.top}
              width={Math.max(step, 4)}
              height={plotHeight}
              fill="transparent"
              onMouseEnter={() => setActive(index)}
            />
          ))}
        </svg>
        {hovered ? (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-encre px-3 py-2 text-xs text-ivoire shadow-lg"
            style={{ left: `${(x(active!) / WIDTH) * 100}%` }}
          >
            <p className="font-semibold">{longDay.format(new Date(`${hovered.day}T00:00:00Z`))}</p>
            <p>{describe(hovered)}</p>
          </div>
        ) : null}
      </div>
      {/* Masqué dans un bloc : un tableau ignore la hauteur de 1 px et agrandirait la page. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Jour</th>
              <th scope="col">{unit[1]}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.day}>
                <td>{longDay.format(new Date(`${point.day}T00:00:00Z`))}</td>
                <td>{describe(point)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
