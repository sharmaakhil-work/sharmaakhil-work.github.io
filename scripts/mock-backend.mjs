// Local stand-in for the deployed Apps Script. It runs the real backend code against fake
// Google services, so no email or invite is ever sent. Open http://localhost:8787 to read
// the emails it would have sent and to switch failures on and off.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { createBackend } from "../tests/fake-google.mjs";

const PORT = Number(process.env.MOCK_PORT ?? 8787);
const ORIGIN = `http://localhost:${PORT}`;
const MODES = ["normal", "full", "down", "slow", "mail-fails", "calendar-fails"];

let mode;
let backend;
const replies = new Map();

function reset() {
  mode = "normal";
  backend = createBackend({ url: `${ORIGIN}/exec` });
  // A believable calendar: an all-day event, a long block and a few meetings.
  const starts = backend.slots().slots.map((s) => Date.parse(s.start));
  const days = Object.values(Object.groupBy(starts, (s) => new Date(s + 5.5 * 3600e3).toISOString().slice(0, 10)));
  const busy = (start, minutes) =>
    backend.state.busy.push({ start: new Date(start).toISOString(), end: new Date(start + minutes * 60e3).toISOString() });
  days.forEach((day, i) => {
    if (i === 2) busy(day[0] - 10 * 3600e3, 24 * 60);
    else {
      busy(day[Math.floor(day.length / 3)], 60);
      busy(day[Math.floor(day.length / 2) + (i % 4)], i % 3 === 0 ? 150 : 30);
    }
  });
  backend.state.cache.clear();
}

function setMode(next) {
  mode = MODES.includes(next) ? next : "normal";
  backend.state.failMail = mode === "mail-fails";
  backend.state.failCalendar = mode === "calendar-fails";
  backend.state.busy = backend.state.busy.filter((b) => !b.full);
  if (mode === "full") {
    const now = Date.now();
    backend.state.busy.push({ start: new Date(now).toISOString(), end: new Date(now + 30 * 864e5).toISOString(), full: true });
  }
  backend.state.cache.delete("slots");
}

const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function dashboard() {
  const { emails, events } = backend.state;
  return `<!doctype html><meta charset="utf-8"><title>Mock backend</title>
<style>body{font:15px/1.5 system-ui;max-width:46rem;margin:2rem auto;padding:0 1rem}article{border:1px solid #ddd;border-radius:10px;padding:1rem;margin:1rem 0}b.on{color:#c2410c}</style>
<h1>Mock backend</h1><p>Mode: ${MODES.map((m) => (m === mode ? `<b class="on">${m}</b>` : `<a href="/control?mode=${m}">${m}</a>`)).join(" | ")} | <a href="/control?reset=1">reset</a></p>
<h2>Emails (${emails.length})</h2>${emails.map((m) => `<article><p>To: ${escapeHtml(m.to)}<br>Reply-to: ${escapeHtml(m.replyTo)}<br>Subject: ${escapeHtml(m.subject)}</p><hr>${m.htmlBody}</article>`).reverse().join("")}
<h2>Events (${events.length})</h2>${events.map((e) => `<article>${escapeHtml(e.summary)}<br>${escapeHtml(new Date(e.start.dateTime).toString())}<br>Guest: ${escapeHtml(e.attendees[0].email)}</article>`).reverse().join("")}`;
}

// Apps Script pages call the server through google.script.run. This is the same interface over fetch.
const RUN_SHIM = `<script>var google={script:{run:{withSuccessHandler(ok){return{withFailureHandler(no){return{
confirmBooking(token){fetch("/run",{method:"POST",body:token}).then(r=>r.json()).then(ok,no)}}}}}}}};</script>`;

async function readBody(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body;
}

async function handle(request, response) {
  const url = new URL(request.url, ORIGIN);
  const send = (status, type, body, headers = {}) => response.writeHead(status, { "content-type": type, ...headers }).end(body);

  if (url.pathname === "/") return send(200, "text/html; charset=utf-8", dashboard());
  if (url.pathname === "/state") return send(200, "application/json", JSON.stringify({ mode, emails: backend.state.emails, events: backend.state.events }));
  if (url.pathname === "/control") {
    if (url.searchParams.has("reset")) reset();
    if (url.searchParams.has("mode")) setMode(url.searchParams.get("mode"));
    // Takes a slot without telling the page, as another booking would.
    const take = url.searchParams.get("take");
    if (take) backend.state.busy.push({ start: take, end: new Date(Date.parse(take) + 30 * 60e3).toISOString() });
    return send(302, "text/plain", "", { location: "/" });
  }

  if (mode === "down") return request.socket.destroy();
  if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 4000));

  if (url.pathname === "/run") return send(200, "application/json", JSON.stringify(backend.confirm(await readBody(request))));
  if (url.pathname === "/exec") {
    // Like Google, refuse the preflight that a non-simple request would trigger.
    if (request.method === "OPTIONS") return send(405, "text/plain", "");
    if (url.searchParams.has("confirm")) {
      const page = backend.get(Object.fromEntries(url.searchParams));
      return send(200, "text/html; charset=utf-8", `<!doctype html><title>${page.title}</title>${page.meta}${RUN_SHIM}${page.content}`);
    }
    // Like Google, answer with a redirect to a one-time address.
    const output = request.method === "POST"
      ? JSON.stringify(backend.post(await readBody(request)))
      : backend.get(Object.fromEntries(url.searchParams)).content;
    const id = randomUUID();
    replies.set(id, output);
    return send(302, "text/html", "", { location: `/echo?id=${id}`, "access-control-allow-origin": "*" });
  }
  if (url.pathname === "/echo" && replies.has(url.searchParams.get("id"))) {
    const id = url.searchParams.get("id");
    const output = replies.get(id);
    replies.delete(id);
    return send(200, "application/json", output, { "access-control-allow-origin": "*" });
  }
  return send(404, "text/plain", "Not found");
}

reset();
createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error);
    response.writeHead(500).end();
  });
}).listen(PORT, () => console.log(`Mock backend: ${ORIGIN}`));
