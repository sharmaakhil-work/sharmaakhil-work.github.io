"use client";

import { useState } from "react";
import type { AvailabilityState } from "@/components/useAvailability";
import { formatDate, formatLongDate, formatTime, formatWeekday, groupByDay, zoneLabel } from "@/lib/time";

type Props = {
  availability: AvailabilityState;
  timeZone: string;
  selected: string[];
  onChange: (selected: string[]) => void;
  max: number;
  // Shown when there is nothing to pick: no free slots, or the calendar could not be read.
  fallback: React.ReactNode;
};

export function SlotPicker({ availability, timeZone, selected, onChange, max, fallback }: Props) {
  const [openDay, setOpenDay] = useState<string | null>(null);

  if (availability.status === "loading") {
    return (
      <div role="status">
        <p className="text-[15px] text-muted">Checking my calendar…</p>
        <div aria-hidden className="mt-4 grid animate-pulse grid-cols-3 gap-2 motion-reduce:animate-none sm:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => <div key={i} className="h-12 rounded-[10px] bg-surface" />)}
        </div>
      </div>
    );
  }

  if (availability.status === "error") {
    return (
      <div role="alert">
        <p className="font-medium">I couldn&apos;t load my calendar.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">{fallback}</div>
      </div>
    );
  }

  const { slots } = availability.data;
  if (!slots.some((s) => s.free)) {
    return (
      <div role="status">
        <p className="font-medium">No free times in the next two weeks.</p>
        <p className="mt-1 text-[15px] text-muted">Email me and we&apos;ll find one.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">{fallback}</div>
      </div>
    );
  }

  const days = groupByDay(slots, timeZone);
  const day =
    days.find((d) => d.key === openDay) ??
    days.find((d) => d.slots.some((s) => selected.includes(s.start))) ??
    days.find((d) => d.slots.some((s) => s.free))!;

  function toggle(start: string) {
    setOpenDay(day.key);
    if (selected.includes(start)) onChange(selected.filter((s) => s !== start));
    else if (max === 1) onChange([start]);
    else if (selected.length < max) onChange([...selected, start].sort());
  }

  return (
    <div>
      <p className="text-sm text-muted">
        Times are in your timezone: <span className="text-fg">{zoneLabel(timeZone, day.slots[0].start)}</span>
      </p>

      <div role="group" aria-label="Day" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:flex-wrap md:px-0">
        {days.map((d) => {
          const first = d.slots[0].start;
          const picked = d.slots.filter((s) => selected.includes(s.start)).length;
          const full = !d.slots.some((s) => s.free);
          return (
            <button
              key={d.key}
              type="button"
              aria-pressed={d.key === day.key}
              aria-label={`${formatLongDate(first, timeZone)}${full ? ", all blocked" : ""}${picked ? `, ${picked} chosen` : ""}`}
              onClick={() => setOpenDay(d.key)}
              className={`relative shrink-0 rounded-[10px] px-4 py-2 text-center transition-colors ${
                d.key === day.key ? "bg-surface text-fg ring-1 ring-line" : "text-muted hover:text-fg"
              } ${full ? "opacity-60" : ""}`}
            >
              <span className="block text-xs">{formatWeekday(first, timeZone)}</span>
              <span className="mt-0.5 block whitespace-nowrap text-[15px] font-medium">{formatDate(first, timeZone)}</span>
              {picked > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />}
            </button>
          );
        })}
      </div>

      <div role="group" aria-label={`Times on ${formatLongDate(day.slots[0].start, timeZone)}`} className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {day.slots.map((slot) => {
          const chosen = selected.includes(slot.start);
          const atLimit = max > 1 && selected.length >= max && !chosen;
          return (
            <button
              key={slot.start}
              type="button"
              disabled={!slot.free || atLimit}
              aria-pressed={slot.free ? chosen : undefined}
              onClick={() => toggle(slot.start)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-[10px] border px-2 py-1.5 font-mono text-sm tabular-nums transition-colors ${
                chosen
                  ? "border-accent bg-accent text-accent-fg"
                  : slot.free
                    ? "border-line hover:border-accent/70 disabled:opacity-50 disabled:hover:border-line"
                    : "border-transparent bg-surface text-muted"
              }`}
            >
              <span className={slot.free ? "" : "line-through opacity-70"}>{formatTime(slot.start, timeZone)}</span>
              {!slot.free && <span className="font-sans text-[11px]">Blocked</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
