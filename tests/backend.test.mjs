import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";
import { createBackend } from "./fake-google.mjs";

let clock;
let backend;
let slots;

beforeEach(() => {
  clock = Date.parse("2027-01-03T12:00:00+05:30");
  backend = createBackend({ now: () => clock });
  slots = backend.slots().slots.map((s) => s.start);
});

const contact = (extra = {}) => ({
  action: "contact", key: randomUUID(), reason: "other", name: "Asha Rao", email: "asha@example.com",
  timeZone: "America/New_York", message: "Hello", ...extra,
});
const timeRequest = (extra) => contact({ reason: "time", slots: slots.slice(0, 3), ...extra });
const booking = (extra = {}) => ({
  action: "book", key: randomUUID(), name: "Asha Rao", email: "asha@example.com",
  timeZone: "America/New_York", slot: slots[0], ...extra,
});
const tokens = (email = backend.state.emails.at(-1)) =>
  [...email.body.matchAll(/\?confirm=(\S+)/g)].map((m) => m[1]);
const takeSlot = (start) =>
  backend.state.busy.push({ start, end: new Date(Date.parse(start) + 30 * 60e3).toISOString() });

test("the slot list exposes only start times and free or not", () => {
  backend.state.busy.push({ start: slots[0], end: slots[1], summary: "Doctor", attendees: ["x@example.com"] });
  backend.state.cache.clear();
  const response = backend.slots();
  assert.deepEqual(Object.keys(response).sort(), ["minutes", "ok", "slots"]);
  for (const slot of response.slots) assert.deepEqual(Object.keys(slot).sort(), ["free", "start"]);
  assert.doesNotMatch(JSON.stringify(response), /Doctor|example\.com/);
});

test("an unreadable calendar is an error, not a free day", () => {
  backend.state.cache.clear();
  backend.state.calendarErrors = [{ reason: "notFound" }];
  assert.equal(backend.slots().error, "server_error");
});

test("a message reaches the owner with reply-to set to the visitor", () => {
  assert.deepEqual(backend.post(contact()), { ok: true });
  const [email] = backend.state.emails;
  assert.equal(email.to, backend.script.CONFIG.OWNER_EMAIL);
  assert.equal(email.replyTo, "asha@example.com");
  assert.equal(backend.state.events.length, 0);
});

test("visitor text is escaped in the email", () => {
  backend.post(contact({ message: `<img src=x onerror="alert(1)"> & 'hi'` }));
  const { htmlBody } = backend.state.emails[0];
  assert.doesNotMatch(htmlBody, /<img/);
  assert.match(htmlBody, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt; &amp; &#39;hi&#39;/);
});

test("a time request sends one link per slot and books nothing", () => {
  backend.post(timeRequest());
  assert.equal(tokens().length, 3);
  assert.match(backend.state.emails[0].body, /Mon 4 Jan 2027, 10:00 AM \(Asia\/Kolkata\)\nFor them: Sun 3 Jan 2027, 11:30 PM \(America\/New_York\)/);
  assert.equal(backend.state.events.length, 0);
});

test("opening a confirm link does nothing until the button is pressed", () => {
  backend.post(timeRequest());
  const [token] = tokens();
  for (let i = 0; i < 3; i++) assert.match(backend.get({ confirm: token }).content, /Confirm this call\?/);
  assert.equal(backend.state.events.length, 0);

  const result = backend.confirm(token);
  assert.equal(result.ok, true);
  const [event] = backend.state.events;
  assert.equal(event.start.dateTime, slots[0]);
  assert.deepEqual(JSON.parse(JSON.stringify(event.attendees)), [{ email: "asha@example.com", displayName: "Asha Rao" }]);
  assert.equal(event.options.sendUpdates, "all");
  assert.equal(event.options.conferenceDataVersion, 1);
});

test("a request can be confirmed once, whichever of its links is used", () => {
  backend.post(timeRequest());
  const [first, second] = tokens();
  assert.equal(backend.confirm(first).ok, true);
  assert.equal(backend.confirm(first).error, "used");
  assert.equal(backend.confirm(second).error, "used");
  assert.match(backend.get({ confirm: second }).content, /already confirmed/);
  assert.equal(backend.state.events.length, 1);
});

test("if the script dies after creating the event, a second press cannot create another", () => {
  backend.post(timeRequest());
  const [token, other] = tokens();
  const key = [...backend.state.properties.keys()].find((k) => k.startsWith("req:"));
  const unused = backend.state.properties.get(key);
  backend.confirm(token);
  backend.state.properties.set(key, unused);
  assert.equal(backend.confirm(other).error, "used");
  assert.equal(backend.state.events.length, 1);
});

test("altered, invented and malformed links are refused", () => {
  backend.post(timeRequest());
  const [token] = tokens();
  const [id, , expires, signature] = token.split(".");
  const attempts = [
    `${id}.1.${expires}.${signature}`,
    `${id}.0.${Number(expires) + 1}.${signature}`,
    `${"0".repeat(32)}.0.${expires}.${signature}`,
    `${token}x`, "", "constructor", null, { a: 1 },
    `"><script>alert(1)</script>`,
  ];
  for (const attempt of attempts) assert.equal(backend.confirm(attempt).error, "bad_link", String(attempt));
  assert.doesNotMatch(backend.get({ confirm: attempts.at(-1) }).content, /alert\(1\)/);
  assert.equal(backend.state.events.length, 0);
});

test("a link expires when its slot starts", () => {
  backend.post(timeRequest());
  const [token] = tokens();
  clock = Date.parse(slots[0]) - 1;
  assert.match(backend.get({ confirm: token }).content, /Confirm this call\?/);
  clock += 1;
  assert.equal(backend.confirm(token).error, "expired");
});

test("a slot is checked again at confirmation", () => {
  backend.post(timeRequest());
  const [first, second] = tokens();
  takeSlot(slots[0]);
  assert.equal(backend.confirm(first).error, "slot_taken");
  assert.equal(backend.confirm(second).ok, true);
});

test("a slot taken after the list loaded is refused, for requests and bookings", () => {
  takeSlot(slots[1]);
  assert.equal(backend.post(timeRequest()).error, "slot_taken");
  assert.equal(backend.post(booking({ slot: slots[1] })).error, "slot_taken");
  assert.equal(backend.state.emails.length + backend.state.events.length, 0);
  assert.equal(backend.slots().slots[1].free, false);
});

test("booking creates the event, returns the Meet link and tells the owner", () => {
  const result = backend.post(booking());
  assert.equal(result.start, slots[0]);
  assert.match(result.meetLink, /^https:\/\/meet\.google\.com\//);
  assert.equal(backend.state.events.length, 1);
  assert.match(backend.state.emails[0].subject, /^Call booked: Asha Rao/);
});

test("a booking survives a failed notice email", () => {
  backend.state.failMail = true;
  assert.equal(backend.post(booking()).ok, true);
});

test("times the picker never offers are refused", () => {
  const refused = [
    ["2027-01-04T03:00:00.000Z", "slot_taken"], // before opening
    ["2027-01-04T04:31:00.000Z", "slot_taken"], // off the grid
    ["2027-01-09T05:00:00.000Z", "slot_taken"], // Saturday
    ["2027-03-01T05:00:00.000Z", "slot_taken"], // beyond the window
    ["soon", "invalid"], [null, "invalid"], [{}, "invalid"],
  ];
  for (const [slot, error] of refused) assert.equal(backend.post(booking({ slot })).error, error, String(slot));
  assert.equal(backend.state.events.length, 0);
});

test("a retry with the same key does not send or book twice", () => {
  const message = contact();
  const call = booking();
  assert.deepEqual(backend.post(message), backend.post(message));
  assert.deepEqual(backend.post(call), backend.post(call));
  assert.equal(backend.state.events.length, 1);
  assert.equal(backend.state.emails.length, 2); // the message, and the booking notice
});

test("a failed send is reported, leaves no links behind and can be retried", () => {
  const request = timeRequest();
  backend.state.failMail = true;
  assert.equal(backend.post(request).error, "send_failed");
  assert.equal([...backend.state.properties.keys()].some((k) => k.startsWith("req:")), false);
  backend.state.failMail = false;
  assert.equal(backend.post(request).ok, true);
});

test("a calendar failure books nothing and the link still works afterwards", () => {
  backend.post(timeRequest());
  const [token] = tokens();
  backend.state.failCalendar = true;
  assert.equal(backend.confirm(token).error, "calendar_failed");
  backend.state.failCalendar = false;
  assert.equal(backend.confirm(token).ok, true);
});

test("bad input is refused with the field at fault", () => {
  const cases = [
    [{ name: "" }, "name"], [{ name: "x".repeat(81) }, "name"], [{ name: 5 }, "name"],
    [{ name: "Win at www.spam.test" }, "name"], [{ name: "<b>Bob</b>" }, "name"], [{ name: "Bob\nBcc: x" }, "name"],
    [{ email: "nope" }, "email"], [{ email: "a@example.com, b@example.com" }, "email"],
    [{ email: "a@example.com\nBcc: b@example.com" }, "email"], [{ email: ["a@example.com"] }, "email"],
    [{ message: "   " }, "message"], [{ message: "x".repeat(4001) }, "message"],
    [{ reason: "constructor" }, "reason"], [{ reason: undefined }, "reason"],
    [{ reason: "time", slots: [] }, "slots"], [{ reason: "time", slots: slots.slice(0, 4) }, "slots"],
    [{ reason: "time" }, "slots"],
  ];
  for (const [extra, field] of cases) {
    const result = backend.post(contact(extra));
    assert.deepEqual([result.error, result.field], ["invalid", field], JSON.stringify(extra).slice(0, 60));
  }
  for (const body of ["", "not json", "null", "[]", "x".repeat(10001), { action: "confirm" }, { action: "contact" }]) {
    assert.equal(backend.post(body).ok, false);
  }
  assert.equal(backend.state.emails.length, 0);
});

test("the honeypot stops a submission", () => {
  assert.equal(backend.post(contact({ fax: "123" })).error, "rejected");
  assert.equal(backend.post(booking({ fax: "123" })).error, "rejected");
  assert.equal(backend.state.emails.length + backend.state.events.length, 0);
});

test("limits per address, with +tags counted together, and they reset the next day", () => {
  const send = (email) => backend.post(contact({ email })).ok;
  assert.deepEqual(["a@example.com", "a+1@example.com", "A@example.com", "a+2@example.com"].map(send), [true, true, true, false]);
  assert.equal(send("b@example.com"), true);
  clock += 24 * 3600e3;
  assert.equal(send("a@example.com"), true);
});

test("total limits stop a flood from many addresses", () => {
  const { MESSAGES_PER_DAY, BOOKINGS_PER_DAY } = backend.script.CONFIG;
  const messages = Array.from({ length: MESSAGES_PER_DAY + 5 }, (_, i) => backend.post(contact({ email: `m${i}@example.com` })));
  assert.equal(messages.filter((r) => r.ok).length, MESSAGES_PER_DAY);
  assert.equal(messages.at(-1).error, "rate_limited");
  const calls = Array.from({ length: BOOKINGS_PER_DAY + 3 }, (_, i) =>
    backend.post(booking({ email: `c${i}@example.com`, slot: slots[i] })));
  assert.equal(calls.filter((r) => r.ok).length, BOOKINGS_PER_DAY);
});

test("only confirmBooking and checkSetup can be called from a web page", () => {
  const callable = Object.keys(backend.script).filter((name) =>
    typeof backend.script[name] === "function" && !name.endsWith("_"));
  assert.deepEqual(callable.sort(), ["checkSetup", "confirmBooking", "doGet", "doPost"]);
  assert.equal(backend.script.checkSetup(), undefined);
});
