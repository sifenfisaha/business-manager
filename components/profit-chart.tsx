import type { TrendPoint } from "@/lib/queries/dashboard";
import { formatBirrCompact } from "@/lib/format";

// Lightweight, dependency-free SVG chart: revenue (area) + profit (line)
// across the last 6 months. Uses a 0..100 viewBox and scales with the card.
export function ProfitChart({ data }: { data: TrendPoint[] }) {
  const W = 700;
  const H = 240;
  const padX = 8;
  const padTop = 16;
  const padBottom = 28;
  const chartH = H - padTop - padBottom;
  const chartW = W - padX * 2;

  const max = Math.max(
    1,
    ...data.map((d) => Math.max(d.revenue, d.profit)),
  );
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

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-56 w-full"
        preserveAspectRatio="none"
        role="img"
        aria-label="Revenue and profit over the last 6 months"
      >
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
            <path d={revenueArea} className="fill-accent/10" />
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
            {data.map((d, i) => (
              <g key={d.month}>
                <circle
                  cx={x(i)}
                  cy={y(d.revenue)}
                  r={3}
                  className="fill-accent"
                />
                <circle
                  cx={x(i)}
                  cy={y(d.profit)}
                  r={3}
                  className="fill-positive"
                />
              </g>
            ))}
          </>
        )}
      </svg>

      {/* month labels */}
      <div className="mt-1 flex justify-between px-1 text-xs text-muted">
        {data.map((d) => (
          <span key={d.month}>{d.label}</span>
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
