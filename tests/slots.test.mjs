import assert from "node:assert/strict";
import { test } from "node:test";
import { createBackend } from "./fake-google.mjs";

const { script } = createBackend();
const config = script.CONFIG;
const at = (iso) => Date.parse(iso);
const list = (now, busy = []) =>
  JSON.parse(JSON.stringify(script.listSlots_(at(now), busy.map(([s, e]) => ({ start: at(s), end: at(e) })), config)));
const free = (slots) => slots.filter((s) => s.free).map((s) => s.start);
const onDay = (slots, istDate) =>
  slots.filter((s) => new Date(at(s.start) + 5.5 * 3600e3).toISOString().startsWith(istDate));

// Sunday 3 January 2027, noon in India. Monday is the next working day.
const SUNDAY = "2027-01-03T12:00:00+05:30";

test("a working day runs 10:00 to 19:00 IST in half hours", () => {
  const monday = onDay(list(SUNDAY), "2027-01-04");
  assert.equal(monday.length, 18);
  assert.equal(at(monday[0].start), at("2027-01-04T10:00:00+05:30"));
  assert.equal(at(monday.at(-1).start), at("2027-01-04T18:30:00+05:30"));
});

test("weekends have no slots", () => {
  const slots = list(SUNDAY);
  for (const day of ["2027-01-03", "2027-01-09", "2027-01-10", "2027-01-16"]) assert.equal(onDay(slots, day).length, 0, day);
});

test("the working day follows India, not UTC", () => {
  // 01:00 Monday in India is still Sunday evening in UTC.
  const slots = list("2027-01-04T01:00:00+05:30");
  assert.equal(at(slots[0].start), at("2027-01-04T13:00:00+05:30"));
});

test("notice: exactly 12 hours ahead is allowed, a minute less is not", () => {
  assert.equal(at(list("2027-01-04T22:00:00+05:30")[0].start), at("2027-01-05T10:00:00+05:30"));
  assert.equal(at(list("2027-01-04T22:01:00+05:30")[0].start), at("2027-01-05T10:30:00+05:30"));
});

test("notice: today is not bookable during the working day", () => {
  assert.equal(onDay(list("2027-01-04T09:00:00+05:30"), "2027-01-04").length, 0);
});

test("the window ends 14 days ahead, to the minute", () => {
  const last = list("2027-01-04T11:00:00+05:30").at(-1);
  assert.equal(at(last.start), at("2027-01-18T11:00:00+05:30"));
});

test("a busy event blocks every slot it overlaps", () => {
  const monday = onDay(list(SUNDAY, [["2027-01-04T10:45:00+05:30", "2027-01-04T11:15:00+05:30"]]), "2027-01-04");
  assert.deepEqual(monday.slice(0, 4).map((s) => s.free), [true, false, false, true]);
});

test("events that only touch a slot leave it free", () => {
  const monday = onDay(list(SUNDAY, [
    ["2027-01-04T10:00:00+05:30", "2027-01-04T10:30:00+05:30"],
    ["2027-01-04T11:00:00+05:30", "2027-01-04T11:30:00+05:30"],
  ]), "2027-01-04");
  assert.deepEqual(monday.slice(0, 4).map((s) => s.free), [false, true, false, true]);
});

test("a short event inside a slot blocks it", () => {
  const monday = onDay(list(SUNDAY, [["2027-01-04T10:10:00+05:30", "2027-01-04T10:15:00+05:30"]]), "2027-01-04");
  assert.equal(monday[0].free, false);
});

test("an all-day event blocks its whole day and no other", () => {
  const slots = list(SUNDAY, [["2027-01-05T00:00:00+05:30", "2027-01-06T00:00:00+05:30"]]);
  assert.equal(free(onDay(slots, "2027-01-04")).length, 18);
  assert.equal(free(onDay(slots, "2027-01-05")).length, 0);
  assert.equal(free(onDay(slots, "2027-01-06")).length, 18);
});

test("a multi-day event blocks every day it covers", () => {
  const slots = list(SUNDAY, [["2027-01-04T00:00:00+05:30", "2027-01-30T00:00:00+05:30"]]);
  assert.ok(slots.length > 0);
  assert.equal(free(slots).length, 0);
});

test("busy times given in another timezone block the same moment", () => {
  // 00:30 in New York is 11:00 in India.
  const monday = onDay(list(SUNDAY, [["2027-01-04T00:30:00-05:00", "2027-01-04T01:00:00-05:00"]]), "2027-01-04");
  assert.deepEqual(monday.filter((s) => !s.free).map((s) => at(s.start)), [at("2027-01-04T11:00:00+05:30")]);
});
