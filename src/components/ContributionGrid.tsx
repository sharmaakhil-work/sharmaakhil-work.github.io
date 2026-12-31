import { person } from "@/content";
import github from "@/data/github.json";

type Cell = { date: string; level: number; count: number };

// Shades of the accent colour, from no contributions to the most.
const LEVELS = ["bg-surface", "bg-accent/30", "bg-accent/50", "bg-accent/75", "bg-accent"];

const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(date));

function toWeeks(days: Cell[]) {
  const weeks: (Cell | null)[][] = [];
  for (const day of days) {
    const weekday = new Date(day.date).getUTCDay();
    if (!weeks.length || weekday === 0) weeks.push(Array(7).fill(null));
    weeks[weeks.length - 1][weekday] = day;
  }
  return weeks;
}

function Weeks({ weeks }: { weeks: (Cell | null)[][] }) {
  const monthOf = (week: (Cell | null)[]) => formatDay(week.find((d) => d)!.date, { month: "short" });
  const months = weeks.map(monthOf);
  // Side by side, each half grows with its number of weeks, so squares are the same size in both.
  return (
    <div
      className="grid min-w-0 gap-[3px] md:shrink md:grow-(--weeks) md:basis-[calc((var(--weeks)-1)*3px)]"
      style={{ "--weeks": weeks.length, gridTemplateColumns: "repeat(var(--weeks), minmax(0, 1fr))" } as React.CSSProperties}
    >
      {months.map((month, i) => (
        // Labels the first week of each month, unless the next label would run into it.
        <span key={i} className="h-5 w-0 overflow-visible whitespace-nowrap font-mono text-[11px] text-muted">
          {month !== months[i - 1] && (i > 0 || months[2] === month) && i < weeks.length - 1 ? month : ""}
        </span>
      ))}
      {Array.from({ length: 7 }, (_, weekday) =>
        weeks.map((week, i) => {
          const day = week[weekday];
          return (
            <span
              key={`${i}-${weekday}`}
              title={day ? `${day.count || "No"} contribution${day.count === 1 ? "" : "s"} on ${formatDay(day.date, { day: "numeric", month: "long", year: "numeric" })}` : undefined}
              className={`aspect-square rounded-[2px] ${day ? LEVELS[day.level] : ""}`}
            />
          );
        }),
      )}
    </div>
  );
}

export function ContributionGrid() {
  const days = github.days.map(([date, level, count]) => ({ date, level, count }) as Cell);
  if (!days.length) return null;
  const weeks = toWeeks(days);
  const half = Math.ceil(weeks.length / 2);
  const label = `GitHub contributions from ${formatDay(days[0].date, { month: "long", year: "numeric" })} to ${formatDay(days[days.length - 1].date, { month: "long", year: "numeric" })}. Open my GitHub profile.`;
  return (
    // One row on wide screens. On phones the two halves stack, which keeps the squares readable.
    <a
      href={person.github}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="mt-10 flex flex-col gap-5 rounded-[10px] md:flex-row md:gap-[3px]"
    >
      <Weeks weeks={weeks.slice(0, half)} />
      <Weeks weeks={weeks.slice(half)} />
    </a>
  );
}
