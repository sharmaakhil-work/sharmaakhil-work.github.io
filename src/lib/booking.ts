import { bookingApi, person } from "@/content";
import { formatFull, zoneLabel, type Slot } from "@/lib/time";

export type Reason = "time" | "role" | "project" | "other";
export type Availability = { minutes: number; slots: Slot[] };
export type Booking = { start: string; meetLink: string | null };
export type Visitor = { name: string; email: string; timeZone: string; fax: string };

export const MAX_SLOTS = 3;

export const reasons: { id: Reason; label: string }[] = [
  { id: "time", label: "Request a time" },
  { id: "role", label: "Hire me for a role" },
  { id: "project", label: "Freelance or project work" },
  { id: "other", label: "Something else" },
];

export function slotLines(slots: string[], timeZone: string) {
  if (!slots.length) return "";
  return `${slots.map((s) => `- ${formatFull(s, timeZone)}`).join("\n")}\nTimes are in ${zoneLabel(timeZone, slots[0])}.`;
}

export function template(reason: Reason, slots: string[], timeZone: string) {
  switch (reason) {
    case "time":
      return `Hi Akhil,\n\nI'd like to talk. ${
        slots.length > 1 ? "Could you confirm one of these times?" : "Could you confirm this time?"
      }\n\n${slotLines(slots, timeZone)}\n\nI'd like to discuss: `;
    case "role":
      return "Hi Akhil,\n\nI'd like to talk to you about a role.\n\nCompany: \nRole: \nLocation: \n";
    case "project":
      return "Hi Akhil,\n\nI have a project I'd like your help with.\n\nScope: \nTimeline: \nBudget: \n";
    case "other":
      return "Hi Akhil,\n\n";
  }
}

export function mailto(subject: string, body: string) {
  return `mailto:${person.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// `code` is what the backend reported, or "unreachable" when no usable answer came back.
export class BookingError extends Error {
  constructor(
    public code: string,
    public field?: string,
  ) {
    super(code);
  }
}

async function call<T>(init: RequestInit, query = "", timeout = 30_000): Promise<T> {
  if (!bookingApi) throw new BookingError("unreachable");
  let reply: { ok: boolean; error?: string; field?: string } & T;
  try {
    // Cookies are left out: a visitor signed in to several Google accounts can otherwise get an error page.
    const response = await fetch(bookingApi + query, {
      ...init,
      credentials: "omit",
      signal: AbortSignal.timeout(timeout),
    });
    reply = await response.json();
  } catch {
    throw new BookingError("unreachable");
  }
  if (!reply.ok) throw new BookingError(reply.error ?? "server_error", reply.field);
  return reply;
}

export const fetchAvailability = () => call<Availability>({}, "?action=slots", 20_000);

// A string body is sent as text/plain, which needs no preflight. Apps Script cannot answer one.
const post = <T>(body: object) => call<T>({ method: "POST", body: JSON.stringify(body) });

export const sendMessage = (
  message: Visitor & { key: string; reason: Reason; message: string; slots: string[] },
) => post<object>({ action: "contact", ...message });

export const bookCall = (booking: Visitor & { key: string; slot: string }) =>
  post<Booking>({ action: "book", ...booking });
