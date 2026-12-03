"use client";

import { useState } from "react";

/**
 * Cost per agent run, drawn only from the five published figures (200 production runs).
 * Picking a ceiling shows what share of runs it would have cut off. Shares are read straight
 * from the percentile definitions, so nothing is interpolated or invented.
 */

const MAX_X = 0.9;
const W = 400;
const H = 150;
const PAD_L = 22;
const PAD_R = 16;
const BASE_Y = 92;

const points = [
  { key: "p50", label: "median", value: 0.18, above: true },
  { key: "p90", label: "p90", value: 0.44, above: true },
  { key: "p95", label: "p95", value: 0.54, above: false },
  { key: "max", label: "max", value: 0.71, above: true, end: true },
];

const stops = [
  { value: 0.18, verdict: "About half of all runs would be cut off." },
  { value: 0.44, verdict: "About 1 run in 10 would be cut off." },
  { value: 0.54, verdict: "About 1 run in 20 would be cut off." },
  { value: 0.71, verdict: "Only the single most expensive run would reach it." },
  { value: 0.8, verdict: "No observed run reaches it: $0.09 of headroom over the most expensive one.", chosen: true },
];

const x = (v: number) => PAD_L + (v / MAX_X) * (W - PAD_L - PAD_R);
const usd = (v: number) => `$${v.toFixed(2)}`;

export function CostLadder() {
  const [ceiling, setCeiling] = useState(0.8);
  const stop = stops.find((s) => s.value === ceiling)!;

  return (
    <figure className="w-full rounded-[10px] border border-line bg-surface p-5 md:p-6">
      <p className="text-sm font-medium text-fg">Cost per agent run, 200 production runs</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Each run is one AI agent working through one user&apos;s request. I set a hard limit, so a runaway run
        can&apos;t cost more than 80 cents.
      </p>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 block w-full"
        role="img"
        aria-label={`Run cost percentiles: median $0.18, p90 $0.44, p95 $0.54, max seen $0.71, hard kill at $0.80. Selected ceiling ${usd(ceiling)}.`}
      >
        {/* region a ceiling would cut off */}
        <rect
          x={x(ceiling)}
          y={BASE_Y - 40}
          width={x(MAX_X) - x(ceiling)}
          height={56}
          className="fill-[var(--accent-soft)] transition-all duration-300 motion-reduce:transition-none"
        />

        {/* axis */}
        <line x1={x(0)} x2={x(MAX_X)} y1={BASE_Y} y2={BASE_Y} className="stroke-[var(--line)]" strokeWidth={1} />
        {[0, 0.2, 0.4, 0.6, 0.8].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={BASE_Y} y2={BASE_Y + 5} className="stroke-[var(--line)]" />
            <text x={x(t)} y={BASE_Y + 20} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[13px] md:text-[12px]">
              {usd(t)}
            </text>
          </g>
        ))}

        {/* hard kill line */}
        <line
          x1={x(0.8)}
          x2={x(0.8)}
          y1={BASE_Y - 52}
          y2={BASE_Y + 8}
          className="stroke-[var(--accent)]"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <text x={x(0.8)} y={BASE_Y - 58} textAnchor="middle" className="fill-[var(--fg)] font-mono text-[13px] md:text-[12px]">
          hard kill
        </text>

        {/* selected ceiling */}
        {ceiling !== 0.8 && (
          <line
            x1={x(ceiling)}
            x2={x(ceiling)}
            y1={BASE_Y - 10}
            y2={BASE_Y + 10}
            className="stroke-[var(--fg)]"
            strokeWidth={2}
          />
        )}

        {/* percentile markers */}
        {points.map((p) => (
          <g key={p.key}>
            <title>{`${p.label}: ${usd(p.value)}`}</title>
            <circle
              cx={x(p.value)}
              cy={BASE_Y}
              r={6}
              className={p.value >= ceiling ? "fill-[var(--accent)]" : "fill-[var(--fg)]"}
              stroke="var(--surface)"
              strokeWidth={2}
            />
            <text
              x={x(p.value)}
              y={p.above ? BASE_Y - 15 : BASE_Y + 38}
              textAnchor={"end" in p ? "end" : "middle"}
              dx={"end" in p ? 6 : 0}
              className="fill-[var(--fg)] font-mono text-[13px] md:text-[12px]"
            >
              {p.label} {usd(p.value)}
            </text>
          </g>
        ))}
      </svg>

      <fieldset className="mt-4">
        <legend className="text-sm text-muted">Try a different kill ceiling</legend>
        <div className="mt-2 grid grid-cols-5 gap-1 rounded-[10px] bg-bg p-1">
          {stops.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={s.value === ceiling}
              onClick={() => setCeiling(s.value)}
              className={`rounded-[8px] px-1 py-2 font-mono text-xs tabular-nums transition-colors sm:text-sm ${
                s.value === ceiling ? "bg-fg text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {usd(s.value)}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="mt-4 min-h-[3rem] leading-relaxed text-fg" aria-live="polite">
        <span className="font-mono">{usd(ceiling)}</span>
        {stop.chosen ? " (the ceiling I chose): " : ": "}
        {stop.verdict}
      </p>

      <figcaption className="mt-3 text-sm leading-relaxed text-muted">
        From my LLM cost case study. A run that reaches the ceiling is terminated.
      </figcaption>
    </figure>
  );
}
