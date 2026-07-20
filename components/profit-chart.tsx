"use client";

import { useState } from "react";

import type { TrendPoint } from "@/lib/queries/dashboard";
import { formatBirr, formatBirrCompact } from "@/lib/format";

// Lightweight, dependency-free SVG chart: revenue (area) + profit (line)
// across the last 6 months. Uses a fixed viewBox scaled to the card, plus a
// transparent hover overlay that drives a tooltip and guide line.
export function ProfitChart({ data }: { data: TrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);

  const W = 700;
  const H = 240;
  const padX = 8;
  const padTop = 16;
  const padBottom = 28;
  const chartH = H - padTop - padBottom;
  const chartW = W - padX * 2;

  const max = Math.max(1, ...data.map((d) => Math.max(d.revenue, d.profit)));
  const min = Math.min(0, ...data.map((d) => d.profit));
  const range = max - min || 1;

  const x = (i: number) =>
    padX + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
  const y = (v: number) => padTop + chartH - ((v - min) / range) * chartH;

  const line = (key: "revenue" | "profit") =>
    data.map((d, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(d[key])}`).join(" ");

  const revenueArea =
    `M ${x(0)} ${y(0)} ` +
    data.map((d, i) => `L ${x(i)} ${y(d.revenue)}`).join(" ") +
    ` L ${x(data.length - 1)} ${y(0)} Z`;

  const zeroY = y(0);
  const hasData = data.some((d) => d.revenue !== 0 || d.profit !== 0);
  const activePoint = active !== null ? data[active] : null;

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-56 w-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          aria-label="Revenue and profit over the last 6 months"
        >
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="currentColor"
                className="text-accent"
                stopOpacity={0.22}
              />
              <stop
                offset="100%"
                stopColor="currentColor"
                className="text-accent"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>

          {/* horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <line
              key={t}
              x1={padX}
              x2={W - padX}
              y1={padTop + chartH * t}
              y2={padTop + chartH * t}
              className="stroke-border"
              strokeWidth={1}
            />
          ))}

          {/* zero baseline (if profit dips negative) */}
          {min < 0 && (
            <line
              x1={padX}
              x2={W - padX}
              y1={zeroY}
              y2={zeroY}
              className="stroke-border-strong"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          )}

          {hasData && (
            <>
              <path d={revenueArea} fill="url(#revenueFill)" />
              <path
                d={line("revenue")}
                className="stroke-accent"
                strokeWidth={2.5}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={line("profit")}
                className="stroke-positive"
                strokeWidth={2.5}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />

              {/* hover guide line */}
              {active !== null && (
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1={padTop}
                  y2={padTop + chartH}
                  className="stroke-border-strong"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {data.map((d, i) => {
                const on = active === i;
                return (
                  <g key={d.month}>
                    <circle
                      cx={x(i)}
                      cy={y(d.revenue)}
                      r={on ? 5 : 3}
                      className="fill-accent stroke-surface"
                      strokeWidth={on ? 2 : 0}
                    />
                    <circle
                      cx={x(i)}
                      cy={y(d.profit)}
                      r={on ? 5 : 3}
                      className="fill-positive stroke-surface"
                      strokeWidth={on ? 2 : 0}
                    />
                  </g>
                );
              })}
            </>
          )}
        </svg>

        {/* transparent hover columns (one per month) */}
        {hasData && (
          <div
            className="absolute inset-0 flex"
            onMouseLeave={() => setActive(null)}
          >
            {data.map((d, i) => (
              <button
                key={d.month}
                type="button"
                tabIndex={-1}
                aria-hidden
                className="h-full flex-1 cursor-default"
                onMouseEnter={() => setActive(i)}
              />
            ))}
          </div>
        )}

        {/* tooltip */}
        {activePoint && (
          <div
            className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md"
            style={{ left: `${(x(active!) / W) * 100}%` }}
          >
            <p className="mb-1 font-semibold text-foreground">
              {activePoint.label}
            </p>
            <p className="flex items-center gap-1.5 whitespace-nowrap text-muted">
              <span className="inline-block size-2 rounded-full bg-accent" />
              Revenue
              <span className="ml-auto pl-3 font-medium tabular text-foreground">
                {formatBirr(activePoint.revenue)}
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-muted">
              <span className="inline-block size-2 rounded-full bg-positive" />
              Profit
              <span className="ml-auto pl-3 font-medium tabular text-foreground">
                {formatBirr(activePoint.profit)}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* month labels */}
      <div className="mt-1 flex justify-between px-1 text-xs text-muted">
        {data.map((d, i) => (
          <span
            key={d.month}
            className={active === i ? "font-medium text-foreground" : undefined}
          >
            {d.label}
          </span>
        ))}
      </div>

      {/* legend + peak */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-accent" />
          Revenue
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-positive" />
          Gross profit
        </span>
        <span className="ml-auto tabular">
          Peak month {formatBirrCompact(max)}
        </span>
      </div>
    </div>
  );
}
