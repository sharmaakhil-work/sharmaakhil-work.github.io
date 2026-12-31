"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { AppProject } from "@/content";

function BrowserFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-surface shadow-[0_20px_60px_-30px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2.5" aria-hidden>
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
      </div>
      {children}
    </div>
  );
}

function DesktopGallery({ app }: { app: AppProject }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const shot = app.shots[i];
  return (
    <div className="min-w-0">
      <BrowserFrame>
        <div className="relative aspect-[16/10] overflow-hidden bg-bg">
          <AnimatePresence mode="wait" initial={false}>
            <motion.img
              key={shot.src}
              src={shot.src}
              alt={shot.alt}
              width={shot.w}
              height={shot.h}
              loading="lazy"
              decoding="async"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 h-full w-full object-cover object-left-top"
            />
          </AnimatePresence>
        </div>
      </BrowserFrame>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={`${app.name} screenshots`}>
        {app.shots.map((s, n) => (
          <button
            key={s.src}
            onClick={() => setI(n)}
            aria-pressed={n === i}
            className={`rounded-[10px] px-3 py-1.5 text-sm transition-colors ${
              n === i ? "bg-surface text-fg ring-1 ring-line" : "text-muted hover:text-fg"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function PhoneGallery({ app }: { app: AppProject }) {
  return (
    <div className="-mx-5 flex gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
      {app.shots.map((s) => (
        <figure key={s.src} className="w-[62%] shrink-0 md:w-auto">
          <div className="overflow-hidden rounded-[22px] border-[5px] border-surface bg-surface shadow-[0_20px_60px_-30px_rgba(0,0,0,0.6)] ring-1 ring-line">
            <img
              src={s.src}
              alt={s.alt}
              width={s.w}
              height={s.h}
              loading="lazy"
              decoding="async"
              className="block aspect-[554/1100] h-auto w-full object-cover object-left-top"
            />
          </div>
          <figcaption className="mt-2 text-center font-mono text-xs text-muted">{s.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function AppShowcase({ app }: { app: AppProject }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14">
      <div className="min-w-0">
        <h3 className="text-2xl font-semibold tracking-tight">{app.name}</h3>
        <p className="mt-1 text-muted">{app.tagline}</p>
        <p className="mt-5 max-w-[52ch] leading-relaxed">{app.summary}</p>
        <ul className="mt-5 max-w-[52ch] space-y-3 text-[15px] leading-relaxed text-muted">
          {app.points.map((p) => (
            <li key={p} className="relative pl-5">
              <span aria-hidden className="absolute left-0 top-[0.7em] h-px w-2.5 bg-accent" />
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-[52ch] text-sm leading-relaxed text-fg/80">{app.status}</p>
        <p className="mt-4 font-mono text-xs text-muted">{app.stack.join("  /  ")}</p>
        {app.href && (
          <a
            href={app.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-block text-sm underline decoration-line underline-offset-4 transition-colors hover:decoration-accent"
          >
            View {app.name} on GitHub
          </a>
        )}
      </div>
      {app.frame === "desktop" ? <DesktopGallery app={app} /> : <PhoneGallery app={app} />}
    </div>
  );
}
