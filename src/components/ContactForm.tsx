"use client";

import { useRef, useState } from "react";
import { SlotPicker } from "@/components/SlotPicker";
import { Field, focusOnMount, Honeypot, Notice, TextArea, primaryButton, secondaryButton } from "@/components/ui";
import { useAvailability } from "@/components/useAvailability";
import { BookingError, MAX_SLOTS, mailto, reasons, sendMessage, slotLines, template, type Reason } from "@/lib/booking";
import { localTimeZone } from "@/lib/time";

const FIELD_ERRORS: Record<string, string> = {
  name: "Enter your name, without links or symbols like @ and /.",
  email: "Enter a valid email address.",
  message: "Write a message of up to 4,000 characters.",
};

type Status = { kind: "idle" | "sending" | "sent" } | { kind: "failed"; code: string; field?: string };

export function ContactForm() {
  const [reason, setReason] = useState<Reason | null>(null);
  const [step, setStep] = useState<"slots" | "message">("message");
  const [slots, setSlots] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Partial<Record<Reason, string>>>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [fax, setFax] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // One key per message, kept for retries so that the backend never sends it twice.
  const key = useRef<string | null>(null);
  // The list of times as it appears in an edited message.
  const draftLines = useRef("");
  const { availability, reload } = useAvailability(reason === "time");

  // Only read after a click, so the server-rendered page never contains a timezone.
  const timeZone = reason ? localTimeZone() : "UTC";
  const message = reason ? (drafts[reason] ?? template(reason, slots, timeZone)) : "";
  const subject = `${reasons.find((r) => r.id === reason)?.label ?? "Hello"}${name ? `: ${name}` : ""}`;
  const emailLink = mailto(subject, message);
  const fieldError = (field: string) =>
    status.kind === "failed" && status.code === "invalid" && status.field === field ? FIELD_ERRORS[field] : undefined;

  function changed() {
    key.current = null;
    if (status.kind === "failed") setStatus({ kind: "idle" });
  }

  function chooseReason(next: Reason) {
    changed();
    setReason(next);
    setStep(next === "time" ? "slots" : "message");
  }

  function chooseSlots(next: string[]) {
    changed();
    // An edited message keeps the visitor's words. Only the list of times inside it is replaced.
    if (drafts.time && next.length) {
      const lines = slotLines(next, timeZone);
      setDrafts({ ...drafts, time: drafts.time.replace(draftLines.current, () => lines) });
      draftLines.current = lines;
    }
    setSlots(next);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!reason || status.kind === "sending") return;
    setStatus({ kind: "sending" });
    key.current ??= crypto.randomUUID();
    try {
      await sendMessage({
        key: key.current, reason, name, email, fax, timeZone, message,
        slots: reason === "time" ? slots : [],
      });
      setStatus({ kind: "sent" });
    } catch (error) {
      const { code, field } = error instanceof BookingError ? error : new BookingError("server_error");
      if (code === "slot_taken") {
        chooseSlots([]);
        reload();
        setStep("slots");
      }
      setStatus({ kind: "failed", code, field });
    }
  }

  function startOver() {
    key.current = null;
    setReason(null);
    setSlots([]);
    setDrafts({});
    setStatus({ kind: "idle" });
  }

  if (status.kind === "sent") {
    return (
      <div ref={focusOnMount} tabIndex={-1} role="status" className="rounded-[10px] border border-line bg-surface/60 p-6 outline-none md:p-8">
        <p className="text-xl font-semibold tracking-tight">Message sent.</p>
        <p className="mt-2 max-w-[52ch] leading-relaxed text-muted">
          {reason === "time"
            ? "I'll confirm one of your times. You'll then get a calendar invite with a Google Meet link."
            : "I'll reply to the email address you gave."}
        </p>
        <button type="button" onClick={startOver} className={`mt-6 ${secondaryButton}`}>Send another</button>
      </div>
    );
  }

  const failedField = status.kind === "failed" && status.code === "invalid" && !!FIELD_ERRORS[status.field ?? ""];
  const slotTaken = status.kind === "failed" && status.code === "slot_taken";

  return (
    <div>
      <fieldset>
        <legend className="text-lg font-medium">What would you like to talk about?</legend>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map((r) => (
            <label
              key={r.id}
              className="cursor-pointer rounded-[10px] border border-line px-4 py-3 text-[15px] font-medium transition-colors hover:bg-surface has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="reason"
                value={r.id}
                checked={reason === r.id}
                onChange={() => chooseReason(r.id)}
                className="sr-only"
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>

      {reason && step === "slots" && (
        <div className="mt-8 max-w-3xl">
          {slotTaken && (
            <div className="mb-6">
              <Notice>One of those times was just taken, so nothing was sent. Please choose again.</Notice>
            </div>
          )}
          <SlotPicker
            availability={availability}
            timeZone={timeZone}
            selected={slots}
            onChange={chooseSlots}
            max={MAX_SLOTS}
            fallback={
              <>
                <a href={mailto("Request a time", "Hi Akhil,\n\nI'd like to talk. These times work for me:\n\n")} className={primaryButton}>
                  Email me instead
                </a>
                {availability.status === "error" && (
                  <button type="button" onClick={reload} className={secondaryButton}>Try again</button>
                )}
              </>
            }
          />
          {availability.status === "ready" && availability.data.slots.some((s) => s.free) && (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button type="button" disabled={!slots.length} onClick={() => setStep("message")} className={primaryButton}>
                Continue
              </button>
              <p aria-live="polite" className="text-sm text-muted">
                {slots.length ? `${slots.length} of ${MAX_SLOTS} chosen` : `Choose up to ${MAX_SLOTS} times`}
              </p>
            </div>
          )}
        </div>
      )}

      {reason && step === "message" && (
        <form
          // Reached with the Continue button for times, which has just disappeared.
          ref={reason === "time" ? focusOnMount : undefined}
          tabIndex={-1}
          onSubmit={submit}
          className="relative mt-8 max-w-3xl space-y-5 outline-none"
        >
          <TextArea
            id="contact-message"
            label="Message"
            required
            rows={reason === "other" ? 6 : 11}
            maxLength={4000}
            value={message}
            error={fieldError("message")}
            onChange={(e) => {
              changed();
              if (reason === "time") draftLines.current = slotLines(slots, timeZone);
              setDrafts({ ...drafts, [reason]: e.target.value });
            }}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="contact-name" label="Your name" name="name" autoComplete="name" required maxLength={80}
              value={name} error={fieldError("name")}
              onChange={(e) => { changed(); setName(e.target.value); }}
            />
            <Field
              id="contact-email" label="Your email" name="email" type="email" autoComplete="email" required maxLength={254}
              value={email} error={fieldError("email")}
              onChange={(e) => { changed(); setEmail(e.target.value); }}
            />
          </div>
          <Honeypot value={fax} onChange={setFax} />

          {status.kind === "failed" && !failedField && (
            <Notice>
              {status.code === "unreachable" && "I couldn't confirm that this was sent. Try again, or send it from your own email app."}
              {status.code === "rate_limited" && "This form has reached its limit for today. Your own email app still works."}
              {!["unreachable", "rate_limited"].includes(status.code) && "Your message wasn't sent. Try again, or send it from your own email app."}{" "}
              <a href={emailLink} className="font-medium underline underline-offset-4">Open this message in email</a>
            </Notice>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={status.kind === "sending"} className={primaryButton}>
              {status.kind === "sending" ? "Sending…" : "Send"}
            </button>
            {reason === "time" && (
              <button type="button" disabled={status.kind === "sending"} onClick={() => setStep("slots")} className={secondaryButton}>
                Change times
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
