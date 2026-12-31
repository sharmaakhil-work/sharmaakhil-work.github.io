// Turns the GitHub contributions page and the Medium feed into the small JSON files the site uses.
// Both throw when the input does not look right, so a changed page never replaces good saved data.

export type ContributionDay = [date: string, level: number, count: number];
export type Post = { title: string; url: string; date: string; excerpt: string };

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

export function parseContributions(html: string): ContributionDay[] {
  const counts = new Map<string, number>();
  for (const [, tag, text] of html.matchAll(/<tool-tip([^>]*)>([^<]*)</g)) {
    const id = attribute(tag, "for");
    if (id) counts.set(id, Number(text.match(/^([\d,]+) contribution/)?.[1].replace(/,/g, "") ?? 0));
  }

  const days: ContributionDay[] = [];
  for (const [tag] of html.matchAll(/<td[^>]*data-date="[^>]*>/g)) {
    const date = attribute(tag, "data-date") ?? "";
    const level = Number(attribute(tag, "data-level"));
    if (/^\d{4}-\d\d-\d\d$/.test(date) && level >= 0 && level <= 4) {
      days.push([date, level, counts.get(attribute(tag, "id") ?? "") ?? 0]);
    }
  }
  // The page lists a row per weekday.
  days.sort(([a], [b]) => a.localeCompare(b));
  if (days.length < 350) throw new Error(`found ${days.length} days, expected a year`);
  if (days.some(([, level, count]) => level > 0 !== count > 0)) throw new Error("levels and counts disagree");
  return days;
}

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : decimal ? String.fromCodePoint(Number(decimal)) : (NAMED[name] ?? whole));

const plainText = (html: string) =>
  decode(html.replace(/<(figure|figcaption|style|script|pre|h[1-6])\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").replace(/ ([.,;:!?])/g, "$1").trim();

function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "").replace(/[\s.,;:!?—–-]+$/, "")}…`;
}

// The text of an XML element, whether or not it is wrapped in CDATA.
function element(xml: string, name: string) {
  const inner = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1].trim() ?? "";
  const cdata = inner.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return cdata ? cdata[1].trim() : decode(inner);
}

export function parsePosts(xml: string, limit = 2): Post[] {
  if (!/<rss[\s>]/.test(xml)) throw new Error("not an RSS feed");
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => {
      const url = new URL(element(item, "link"));
      if (url.protocol !== "https:") throw new Error(`unexpected post address ${url}`);
      return {
        title: plainText(element(item, "title")),
        url: url.origin + url.pathname, // without Medium's tracking parameters
        date: new Date(element(item, "pubDate")).toISOString().slice(0, 10),
        excerpt: shorten(plainText(element(item, "content:encoded") || element(item, "description")), 160),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}
