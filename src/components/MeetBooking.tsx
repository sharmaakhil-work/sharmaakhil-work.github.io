"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { SlotPicker } from "@/components/SlotPicker";
import { Field, focusOnMount, Honeypot, Notice, primaryButton, secondaryButton } from "@/components/ui";
import { useAvailability } from "@/components/useAvailability";
import { BookingError, bookCall, mailto, slotLines, type Booking } from "@/lib/booking";
import { formatFull, localTimeZone, zoneLabel } from "@/lib/time";

const ERRORS: Record<string, string> = {
  slot_taken: "That time was just taken, so nothing was booked. Please choose another.",
  unreachable: "I couldn't confirm that this was booked. Check your inbox for an invite before you try again, or email me.",
  rate_limited: "Online booking has reached its limit for today. Please email me instead.",
};

const FIELD_ERRORS: Record<string, string> = {
  name: "Enter your name, without links or symbols like @ and /.",
  email: "Enter a valid email address.",
};

type Status = { kind: "idle" | "booking" } | { kind: "failed"; code: string; field?: string } | { kind: "booked"; booking: Booking };

export function MeetBooking() {
  // The timezone is only known in the browser.
  const timeZone = useSyncExternalStore(() => () => {}, localTimeZone, () => "UTC");
  const { availability, reload } = useAvailability(true);
  const [slot, setSlot] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [fax, setFax] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Kept for retries, so that the backend never books the same call twice.
  const key = useRef<string | null>(null);

  function changed() {
    key.current = null;
    if (status.kind === "failed") setStatus({ kind: "idle" });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!slot.length || status.kind === "booking") return;
    setStatus({ kind: "booking" });
    key.current ??= crypto.randomUUID();
    try {
      const booking = await bookCall({ key: key.current, slot: slot[0], name, email, fax, timeZone });
      setStatus({ kind: "booked", booking });
    } catch (error) {
      const { code, field } = error instanceof BookingError ? error : new BookingError("server_error");
      if (code === "slot_taken") {
        key.current = null;
        setSlot([]);
        reload();
      }
      setStatus({ kind: "failed", code, field });
    }
  }

  if (status.kind === "booked") {
    const { start, meetLink } = status.booking;
    return (
      <div ref={focusOnMount} tabIndex={-1} role="status" className="outline-none">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">You&apos;re booked.</h1>
        <p className="mt-4 text-lg">{formatFull(start, timeZone)}</p>
        <p className="mt-1 text-sm text-muted">{zoneLabel(timeZone, start)}</p>
        {meetLink && (
          <a href={meetLink} target="_blank" rel="noreferrer" className="mt-6 inline-block break-all font-mono text-accent underline underline-offset-4">
            {meetLink.replace("https://", "")}
          </a>
        )}
        <p className="mt-6 max-w-[48ch] leading-relaxed text-muted">
          An invite is on its way to {email}{meetLink ? "." : " with the Google Meet link."}
        </p>
      </div>
    );
  }

  const failed = status.kind === "failed" ? status : null;
  const body = `Hi Akhil,\n\nI'd like to book a call.\n\n${slotLines(slot, timeZone)}`;
  const canPick = availability.status === "ready" && availability.data.slots.some((s) => s.free);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Book a call with me</h1>
      <p className="mt-3 text-lg text-muted">
        {availability.status === "ready" ? `${availability.data.minutes} minutes` : "A short call"} on Google Meet.
      </p>

      <form onSubmit={submit} className="relative mt-10 space-y-8">
        {failed?.code === "slot_taken" && <Notice>{ERRORS.slot_taken}</Notice>}
        <SlotPicker
          availability={availability}
          timeZone={timeZone}
          selected={slot}
          onChange={(next) => { changed(); setSlot(next); }}
          max={1}
          fallback={
            <>
              <a href={mailto("Book a call", body)} className={primaryButton}>Email me instead</a>
              {availability.status === "error" && (
                <button type="button" onClick={reload} className={secondaryButton}>Try again</button>
              )}
            </>
          }
        />

        {canPick && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="meet-name" label="Your name" name="name" autoComplete="name" required maxLength={80} value={name}
                error={failed?.field === "name" ? FIELD_ERRORS.name : undefined}
                onChange={(e) => { changed(); setName(e.target.value); }}
              />
              <Field
                id="meet-email" label="Your email" name="email" type="email" autoComplete="email" required maxLength={254} value={email}
                error={failed?.field === "email" ? FIELD_ERRORS.email : undefined}
                onChange={(e) => { changed(); setEmail(e.target.value); }}
              />
            </div>
            <Honeypot value={fax} onChange={setFax} />

            {failed && failed.code !== "slot_taken" && !FIELD_ERRORS[failed.field ?? ""] && (
              <Notice>
                {ERRORS[failed.code] ?? "Nothing was booked. Try again, or email me."}{" "}
                <a href={mailto("Book a call", body)} className="font-medium underline underline-offset-4">Email me</a>
              </Notice>
            )}

            <div>
              <button type="submit" disabled={!slot.length || status.kind === "booking"} className={`w-full sm:w-auto ${primaryButton}`}>
                {status.kind === "booking" ? "Booking…" : slot.length ? `Book ${formatFull(slot[0], timeZone)}` : "Choose a time to book"}
              </button>
            </div>
          </>
        )}
      </form>
    </>
  );
}
