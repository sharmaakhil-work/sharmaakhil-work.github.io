import {
  ArrowUpRightIcon,
  EnvelopeSimpleIcon,
  GithubLogoIcon,
  LinkedinLogoIcon,
  MediumLogoIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Hero } from "@/components/Hero";
import { CaseStudies } from "@/components/CaseStudies";
import { AppShowcase } from "@/components/AppShowcase";
import { ContactForm } from "@/components/ContactForm";
import { ContributionGrid } from "@/components/ContributionGrid";
import { Reveal } from "@/components/Reveal";
import { Writing } from "@/components/Writing";
import { apps, experience, impact, person, projects, stack } from "@/content";

function Nav() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-bg/80 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <a href="#top" className="font-semibold tracking-tight">
          Akhil Sharma
        </a>
        <div className="flex items-center gap-1 text-sm text-muted">
          <a href="#work" className="hidden rounded-[10px] px-3 py-2 hover:text-fg sm:block">Work</a>
          <a href="#projects" className="hidden rounded-[10px] px-3 py-2 hover:text-fg sm:block">Projects</a>
          <a href="#apps" className="hidden rounded-[10px] px-3 py-2 hover:text-fg md:block">Apps</a>
          <a href="#experience" className="hidden rounded-[10px] px-3 py-2 hover:text-fg md:block">Experience</a>
          <a href="#contact" className="rounded-[10px] px-3 py-2 hover:text-fg">Contact</a>
          <a
            href={person.resume}
            className="ml-2 rounded-[10px] border border-line px-3 py-2 text-fg transition-colors hover:bg-surface"
          >
            Resume
          </a>
        </div>
      </nav>
    </header>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{children}</h2>;
}

export default function Home() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />

        {/* Impact: four real numbers from production, plain layout, no cards */}
        <section aria-label="Impact" className="border-y border-line">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-y-10 px-5 py-14 sm:grid-cols-2 md:px-8 lg:grid-cols-4 lg:gap-x-10">
            {impact.map((m, i) => (
              <Reveal key={m.value} delay={i * 0.06}>
                <p className="whitespace-nowrap font-mono text-4xl font-medium tracking-tight tabular-nums lg:text-[2.6rem]">{m.value}</p>
                <p className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-muted">{m.label}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="work" className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-32">
          <Reveal>
            <SectionHeading>Selected work</SectionHeading>
            <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">
              AI systems I built for production, and the backend correctness work underneath them.
            </p>
          </Reveal>
          <Reveal className="mt-14">
            <CaseStudies />
          </Reveal>
        </section>

        <section id="projects" className="bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-28">
            <Reveal>
              <SectionHeading>Side projects</SectionHeading>
              <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">
                Open source, built to be read. Each README explains the design decisions.
              </p>
            </Reveal>
            <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              {projects.map((p, i) => (
                <Reveal key={p.name} delay={i * 0.08}>
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`group flex h-full flex-col justify-between rounded-[10px] border border-line p-7 transition-colors md:p-9 ${
                      i === 0 ? "border-accent/40 bg-accent-soft hover:border-accent/70" : "bg-bg hover:border-muted/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="font-mono text-2xl font-medium">{p.name}</h3>
                        <ArrowUpRightIcon
                          size={22}
                          className="shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </div>
                      <p className={`mt-4 max-w-[52ch] leading-relaxed text-muted`}>
                        {p.summary}
                      </p>
                      <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-fg/80">{p.status}</p>
                    </div>
                    <div>
                      <p
                        className={`mt-8 overflow-x-auto whitespace-nowrap rounded-[10px] px-4 py-3 font-mono text-[13px] ${
                          i === 0 ? "bg-bg/60 text-accent" : "bg-surface text-accent"
                        }`}
                      >
                        {p.visual}
                      </p>
                      <p className={`mt-5 font-mono text-xs text-muted`}>
                        {p.stack.join("  /  ")}
                      </p>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="apps" className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-28">
          <Reveal>
            <SectionHeading>Apps I&apos;ve built</SectionHeading>
            <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">
              Full products, front to back. Screenshots are from the running apps with demo data.
            </p>
          </Reveal>
          <div className="mt-14 space-y-24">
            {apps.map((a) => (
              <Reveal key={a.name}>
                <AppShowcase app={a} />
              </Reveal>
            ))}
          </div>
        </section>

        <section id="experience" className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-32">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <Reveal>
              <SectionHeading>Experience</SectionHeading>
              <div className="mt-10 space-y-8">
                {stack.map((s) => (
                  <div key={s.group}>
                    <h3 className="text-sm font-medium text-fg">{s.group}</h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {s.items.map((it) => (
                        <li key={it} className="rounded-[10px] bg-surface px-3 py-1.5 font-mono text-xs text-muted">
                          {it}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Reveal>

            <ol className="relative border-l border-line">
              {experience.map((e, i) => (
                <li key={e.role + e.period} className="relative pb-12 pl-8 last:pb-0">
                  <Reveal delay={i * 0.06}>
                    <span
                      aria-hidden
                      className={`absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full ${
                        i === 0 ? "bg-accent" : "border border-line bg-bg"
                      }`}
                    />
                    <p className="font-mono text-sm text-muted">{e.period}</p>
                    <h3 className="mt-1.5 text-xl font-semibold tracking-tight">
                      {e.role}, <span className="text-muted">{e.company}</span>
                    </h3>
                    <p className="mt-3 max-w-[60ch] leading-relaxed text-muted">{e.note}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="github" className="border-t border-line">
          <Reveal className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
            <SectionHeading>GitHub</SectionHeading>
            <ContributionGrid />
          </Reveal>
        </section>

        {person.medium && (
          <section id="writing" className="border-t border-line">
            <Reveal className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
              <SectionHeading>Writing</SectionHeading>
              <Writing />
            </Reveal>
          </section>
        )}

        <section id="contact" className="border-t border-line">
          <Reveal className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-32">
            <h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.08] tracking-tighter md:text-6xl">
              Building LLM systems that have to be correct? Let&apos;s talk.
            </h2>
            <p className="mt-6 max-w-[55ch] text-lg leading-relaxed text-muted">
              I&apos;m looking for senior backend roles on AI platform, LLM infrastructure or AI
              product teams. Based in Bengaluru, open to roles across India or remote.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${person.email}`}
                className="inline-flex items-center gap-2 rounded-[10px] bg-accent px-5 py-3 text-[15px] font-medium text-accent-fg transition-transform hover:-translate-y-[1px] active:scale-[0.98]"
              >
                <EnvelopeSimpleIcon size={18} weight="bold" />
                Email me
              </a>
              <a
                href={person.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-[10px] border border-line px-5 py-3 text-[15px] font-medium transition-colors hover:bg-surface"
              >
                <LinkedinLogoIcon size={18} />
                LinkedIn
              </a>
              <a
                href={person.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-[10px] border border-line px-5 py-3 text-[15px] font-medium transition-colors hover:bg-surface"
              >
                <GithubLogoIcon size={18} />
                GitHub
              </a>
              {person.medium && (
                <a
                  href={`https://medium.com/@${person.medium}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-line px-5 py-3 text-[15px] font-medium transition-colors hover:bg-surface"
                >
                  <MediumLogoIcon size={18} />
                  Medium
                </a>
              )}
            </div>
            <p className="mt-6 font-mono text-sm text-muted">{person.email}</p>
            <p className="mt-2 font-mono text-sm text-muted">{person.notice}</p>
          </Reveal>
          <div className="mx-auto max-w-6xl px-5 pb-24 md:px-8 md:pb-32">
            <ContactForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm text-muted md:px-8">
          <p>© 2026 Akhil Sharma</p>
          <p>Bengaluru, India</p>
        </div>
      </footer>
    </>
  );
}
