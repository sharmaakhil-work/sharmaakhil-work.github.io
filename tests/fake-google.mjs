// Runs the real files in apps-script/ with stand-ins for the Google services they use.
// Nothing here touches the network: emails and events are collected in arrays.
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (name) => readFileSync(new URL(`../apps-script/${name}`, import.meta.url), "utf8");

// The one date pattern each caller uses, in the given zone.
function formatDate(date, timeZone, pattern) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true,
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  if (pattern === "yyyy-MM-dd") return new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);
  if (pattern === "EEE d MMM yyyy, h:mm a") {
    return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
  }
  throw new Error(`fake formatDate does not know "${pattern}"`);
}

export function createBackend({ now = () => Date.now(), url = "https://script.example/exec" } = {}) {
  const state = {
    busy: [], // { start, end } in ISO, as Google's free/busy API returns them
    emails: [],
    events: [],
    properties: new Map(),
    cache: new Map(),
    failMail: false,
    failCalendar: false,
    calendarErrors: null,
    logs: [],
  };

  const context = vm.createContext({
    console: {
      log: (...args) => state.logs.push(args.join(" ")),
      error: (...args) => state.logs.push(args.join(" ")),
    },
    Calendar: {
      Freebusy: {
        query: ({ timeMin, timeMax, items }) => ({
          calendars: Object.fromEntries(items.map(({ id }) => [id, state.calendarErrors
            ? { errors: state.calendarErrors }
            : {
                busy: [...state.busy, ...state.events.map((e) => ({ start: e.start.dateTime, end: e.end.dateTime }))]
                  .filter((b) => Date.parse(b.start) < Date.parse(timeMax) && Date.parse(b.end) > Date.parse(timeMin)),
              }])),
        }),
      },
      Events: {
        insert: (event, calendarId, options) => {
          if (state.failCalendar) throw new Error("Backend Error");
          if (!/^[a-v0-9]{5,1024}$/.test(event.id)) throw new Error("Invalid resource id value.");
          if (state.events.some((e) => e.id === event.id)) throw new Error("The requested identifier already exists.");
          const created = { ...event, calendarId, options, hangoutLink: "https://meet.google.com/abc-mock-xyz" };
          state.events.push(created);
          return created;
        },
      },
    },
    MailApp: {
      sendEmail: (message) => {
        if (state.failMail) throw new Error("Service invoked too many times for one day: email.");
        state.emails.push(message);
      },
      getRemainingDailyQuota: () => 100 - state.emails.length,
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => state.properties.get(key) ?? null,
        getProperties: () => Object.fromEntries(state.properties),
        setProperty: (key, value) => state.properties.set(key, String(value)),
        deleteProperty: (key) => state.properties.delete(key),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => {
          const hit = state.cache.get(key);
          return hit && hit.expires > now() ? hit.value : null;
        },
        put: (key, value, seconds) => state.cache.set(key, { value, expires: now() + seconds * 1000 }),
        remove: (key) => state.cache.delete(key),
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    Utilities: {
      getUuid: () => randomUUID(),
      formatDate,
      // Google returns signed bytes.
      computeHmacSha256Signature: (value, key) => [...new Int8Array(createHmac("sha256", key).update(value).digest())],
      base64EncodeWebSafe: (bytes) =>
        Buffer.from(Int8Array.from(bytes).buffer).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
    },
    ScriptApp: { getService: () => ({ getUrl: () => url }) },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (content) => ({ content, setMimeType(type) { this.type = type; return this; } }),
    },
    HtmlService: {
      createHtmlOutput: (content) => ({
        content, type: "text/html", meta: "",
        setTitle(title) { this.title = title; return this; },
        addMetaTag(name, value) { this.meta += `<meta name="${name}" content="${value}">`; return this; },
      }),
    },
  });

  for (const file of ["Config.js", "Slots.js", "Code.js"]) vm.runInContext(read(file), context, { filename: file });
  context.now_ = now;

  return {
    state,
    script: context,
    get: (parameter = {}) => context.doGet({ parameter }),
    post: (body) => JSON.parse(
      context.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).content,
    ),
    slots: () => JSON.parse(context.doGet({ parameter: { action: "slots" } }).content),
    // Values cross the vm boundary as plain data, as they do through google.script.run.
    confirm: (token) => JSON.parse(JSON.stringify(context.confirmBooking(token))),
  };
}
