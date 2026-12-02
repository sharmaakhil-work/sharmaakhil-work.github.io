"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { caseStudies } from "@/content";

export function CaseStudies() {
  const [active, setActive] = useState(caseStudies[0].id);
  const reduce = useReducedMotion();
  const study = caseStudies.find((c) => c.id === active)!;

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-12">
      <div
        role="tablist"
        aria-label="Case studies"
        aria-orientation="vertical"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:sticky md:top-24 md:mx-0 md:flex-col md:gap-1 md:self-start md:overflow-visible md:px-0"
      >
        {caseStudies.map((c) => {
          const selected = c.id === active;
          return (
            <button
              key={c.id}
              role="tab"
              id={`tab-${c.id}`}
              aria-selected={selected}
              aria-controls={`panel-${c.id}`}
              onClick={() => setActive(c.id)}
              className={`relative shrink-0 whitespace-nowrap rounded-[10px] px-4 py-3 text-left text-[15px] transition-colors md:whitespace-normal ${
                selected ? "text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId={reduce ? undefined : "case-pill"}
                  className="absolute inset-0 rounded-[10px] bg-surface ring-1 ring-line"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">{c.short}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.article
          key={study.id}
          role="tabpanel"
          id={`panel-${study.id}`}
          aria-labelledby={`tab-${study.id}`}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="min-w-0"
        >
          <p className="font-mono text-sm text-muted">{study.company}</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{study.title}</h3>

          <p className="mt-6 max-w-[65ch] text-[17px] leading-relaxed text-muted">{study.problem}</p>

          <h4 className="mt-8 text-sm font-medium text-fg">What I did</h4>
          <ul className="mt-3 max-w-[65ch] space-y-3">
            {study.approach.map((a) => (
              <li key={a} className="grid grid-cols-[14px_1fr] gap-3 leading-relaxed text-fg/90">
                <span aria-hidden className="mt-[10px] h-px w-3.5 bg-accent" />
                <span>{a}</span>
              </li>
            ))}
          </ul>

          {study.code && (
            <figure className="mt-8 overflow-hidden rounded-[10px] border border-line bg-surface">
              <figcaption className="border-b border-line px-4 py-2.5 font-mono text-xs text-muted">
                {study.code.caption}
              </figcaption>
              <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-fg/90">
                <code>{study.code.body}</code>
              </pre>
            </figure>
          )}

          <div className="mt-8 rounded-[10px] bg-accent-soft px-5 py-4">
            <p className="text-sm font-medium text-accent">Result</p>
            <p className="mt-1 leading-relaxed text-fg">{study.outcome}</p>
          </div>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Technologies">
            {study.tags.map((t) => (
              <li key={t} className="rounded-[10px] border border-line px-3 py-1 font-mono text-xs text-muted">
                {t}
              </li>
            ))}
          </ul>
        </motion.article>
      </AnimatePresence>
    </div>
  );
}
