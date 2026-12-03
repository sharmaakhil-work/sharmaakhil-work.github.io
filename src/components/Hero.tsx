"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowDownIcon, FileArrowDownIcon } from "@phosphor-icons/react";
import { person } from "@/content";
import { CostLadder } from "./CostLadder";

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
          Production LLM systems, built like billing systems.
        </motion.h1>
        <motion.p {...item(2)} className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted">
          Seven years in backend, now shipping AI to production with hard limits on cost and risk. Most
          recent: I cut the reviewer edit rate on AI-drafted customer emails from 17% to zero, which
          was the evidence for removing the human approval step.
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

      <motion.div {...item(2)}>
        <CostLadder />
      </motion.div>
    </section>
  );
}
