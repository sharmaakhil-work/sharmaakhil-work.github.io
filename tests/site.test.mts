import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseContributions, parsePosts } from "../src/lib/feeds.ts";
import { formatFull, groupByDay, zoneLabel } from "../src/lib/time.ts";

const at = (iso: string, free = true) => ({ start: new Date(iso).toISOString(), free });

test("one working day in India is one day there and two in Los Angeles", () => {
  const slots = [at("2027-01-04T10:00:00+05:30"), at("2027-01-04T13:00:00+05:30"), at("2027-01-04T14:00:00+05:30")];
  assert.deepEqual(groupByDay(slots, "Asia/Kolkata").map((d) => [d.key, d.slots.length]), [["2027-01-04", 3]]);
  assert.deepEqual(groupByDay(slots, "America/Los_Angeles").map((d) => [d.key, d.slots.length]), [
    ["2027-01-03", 2],
    ["2027-01-04", 1],
  ]);
});

test("the same India time moves by an hour when New York changes its clocks", () => {
  // Clocks go forward on 14 March 2027.
  assert.match(formatFull("2027-03-12T18:00:00+05:30", "America/New_York"), /\b0?7:30/);
  assert.match(formatFull("2027-03-15T18:00:00+05:30", "America/New_York"), /\b0?8:30/);
  assert.equal(zoneLabel("America/New_York", "2027-03-12T12:00:00Z"), "Eastern Standard Time (America/New_York)");
  assert.equal(zoneLabel("America/New_York", "2027-03-15T12:00:00Z"), "Eastern Daylight Time (America/New_York)");
});

function contributionsPage(days: number) {
  const start = Date.UTC(2026, 0, 1);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(start + i * 864e5).toISOString().slice(0, 10);
    const count = i === 1 ? 1204 : 0;
    return `<td tabindex="0" data-date="${date}" id="day-${i}" data-level="${count ? 4 : 0}" class="ContributionCalendar-day"></td>
<tool-tip id="tip-${i}" for="day-${i}" popover="manual">${count ? "1,204 contributions" : "No contributions"} on a day.</tool-tip>`;
  }).reverse().join("\n");
}

test("contributions are read in date order", () => {
  const days = parseContributions(contributionsPage(365));
  assert.equal(days.length, 365);
  assert.deepEqual(days.slice(0, 2), [["2026-01-01", 0, 0], ["2026-01-02", 4, 1204]]);
});

test("a changed or partial GitHub page is refused, so the saved data stays", () => {
  assert.throws(() => parseContributions("<html>Sign in</html>"));
  assert.throws(() => parseContributions(contributionsPage(20)));
  assert.throws(() => parseContributions(contributionsPage(365).replaceAll("tool-tip", "div")));
});

test("the two newest Medium posts become clean previews", () => {
  const posts = parsePosts(readFileSync(new URL("fixtures/medium.xml", import.meta.url), "utf8"));
  assert.deepEqual(posts.map((p) => p.title), ["Why “exactly once” is a lie & what to do", "Plain & simple"]);
  assert.equal(posts[0].url, "https://medium.com/@test/exactly-once-bbb222");
  assert.equal(posts[0].date, "2026-05-30");
  assert.match(posts[0].excerpt, /^Queues deliver at least once, so your handler's job .*harmless & cheap\..*…$/);
  assert.ok(posts[0].excerpt.length <= 161);
  assert.equal(posts[1].excerpt, "Text in a description.");
  assert.throws(() => parsePosts("<html>Too many requests</html>"));
});
