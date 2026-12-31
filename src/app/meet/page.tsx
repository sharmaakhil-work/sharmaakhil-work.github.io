import type { Metadata } from "next";
import { MeetBooking } from "@/components/MeetBooking";
import { person } from "@/content";

export const metadata: Metadata = {
  title: `Book a call | ${person.name}`,
  description: `Pick a free time for a call with ${person.name}.`,
  // Shared by link. Keeping it out of search results keeps strangers' bookings down.
  robots: { index: false },
};

export default function MeetPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 md:py-16">
      {/* A plain link: this page is a separate document on a static host. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="text-sm font-medium text-muted hover:text-fg">{person.name}</a>
      <div className="mt-10">
        <MeetBooking />
      </div>
    </main>
  );
}
