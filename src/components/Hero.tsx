"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowDownIcon, FileArrowDownIcon } from "@phosphor-icons/react";
import { person, recent } from "@/content";

export function Hero() {
  const reduce = useReducedMotion();
  const item = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: 0.08 * i, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 md:px-8 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      <div>
        <motion.p {...item(0)} className="font-mono text-sm text-accent">
          {person.name}, {person.role}, {person.focus}
        </motion.p>
        <motion.h1
          {...item(1)}
          className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tighter md:text-5xl lg:text-6xl"
        >
          AI product features, built like billing systems.
        </motion.h1>
        <motion.p {...item(2)} className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted">
          Seven years in backend. At Smartlead I build features for an in-app AI agent and its workflow
          builder: when it hands off to a person, how it repairs its own broken builds, and the billing
          underneath that has to charge exactly once.
        </motion.p>
        <motion.div {...item(3)} className="mt-9 flex flex-wrap gap-3">
          <a
            href="#work"
            className="inline-flex items-center gap-2 rounded-[10px] bg-fg px-5 py-3 text-[15px] font-medium text-bg transition-transform hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98]"
          >
            Read case studies
            <ArrowDownIcon size={16} weight="bold" />
          </a>
          <a
            href={person.resume}
            className="inline-flex items-center gap-2 rounded-[10px] border border-line px-5 py-3 text-[15px] font-medium text-fg transition-colors hover:bg-surface active:scale-[0.98]"
          >
            Resume
            <FileArrowDownIcon size={16} weight="bold" />
          </a>
        </motion.div>
      </div>

      <motion.div {...item(2)} className="rounded-[10px] border border-line bg-surface/60 p-7 md:p-8">
        <p className="font-mono text-xs uppercase tracking-wider text-muted">Recent work at Smartlead</p>
        <ul className="mt-5 divide-y divide-line">
          {recent.map((r) => (
            <li key={r.title} className="py-4 first:pt-0 last:pb-0">
              <p className="font-medium">{r.title}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{r.line}</p>
            </li>
          ))}
        </ul>
        <a href="#work" className="mt-6 inline-block font-mono text-sm text-accent hover:underline">
          Read the case studies
        </a>
      </motion.div>
    </section>
  );
}
