// Every claim on the site lives here. Each one traces to ~/job-agent/profile/bank/*.txt
// and respects its markers: [DESIGN-ONLY] work is framed as a guarantee, never as scale,
// and [NOT SHIPPED] work is not presented as shipped. Do not add numbers that aren't there.

export const person = {
  name: "Akhil Sharma",
  role: "Backend Engineer",
  focus: "LLM systems",
  email: "sharmaakhil.work@gmail.com",
  linkedin: "https://www.linkedin.com/in/akhilsharma-work",
  github: "https://github.com/sharmaakhil-work",
  // Your Medium username without the "@". While it is empty, the Writing section and the
  // Medium link stay hidden.
  medium: "sharmaakhil.work",
  resume: "/Akhil-Sharma-Resume.pdf",
  notice: "Notice period: 30 days, can be shortened to 15",
};

// Address of the deployed Apps Script web app, ending in /exec. It is public by design.
// While it is empty, the contact form falls back to the visitor's own email app.
// `npm run dev:mock` points it at the local mock instead.
const deployedBookingApi =
  "https://script.google.com/macros/s/AKfycbzru-Pbjtfd3RUMOBFPozUCZ5tPNLSM2bKxaUas5PlCTkpV43tA4O1yRx4ntjalHrNf/exec";
export const bookingApi = process.env.NEXT_PUBLIC_BOOKING_API || deployedBookingApi;

export const recent = [
  { title: "Support assistant", line: "Tickets reaching the support team fell from about 800 a day to 180." },
  { title: "Auto-sending AI email", line: "Reviewer edits went from 17% to zero before the human approval step came out." },
  { title: "Agents on production data", line: "An ops copilot over live warehouses that cannot write, whatever it is told." },
  { title: "AI engineering platform", line: "One Claude Code toolkit for six departments, with tool definitions generated from the API." },
];

export const impact = [
  {
    value: "800 → 180",
    label: "support tickets a day reaching the support team, after the AI assistant I built took over 89% of incoming issues",
  },
  {
    value: "17% → 0",
    label: "reviewer edit rate on AI-drafted customer emails, the evidence used to remove the human review gate",
  },
  {
    value: "$0.18",
    label: "median cost per agent run across 200 production runs, with a $0.80 per-run ceiling",
  },
  {
    value: "$6–7K",
    label: "a month in repeat customer charges, stopped by collapsing a five-query flow into one statement",
  },
];

export type CaseStudy = {
  id: string;
  group: "AI systems in production" | "Backend correctness" | "Earlier work";
  result?: string; // one line shown under the tab label
  short: string;
  title: string;
  company: string;
  plain: string; // one sentence a non-engineer can follow
  problem: string;
  approach: string[];
  outcome: string;
  tags: string[];
  table?: { caption: string; head: string[]; rows: string[][] };
  code?: { caption: string; body: string };
};

export const caseStudies: CaseStudy[] = [
  {
    id: "support",
    result: "800 → 180 tickets a day",
    group: "AI systems in production",
    short: "Support assistant",
    title: "A support assistant that cut daily tickets from 800 to 180",
    company: "Smartlead.ai",
    plain:
      "Customers were leaving because support was slow. I built an AI assistant that now resolves most of their issues itself, so the support team only sees the ones that need a person.",
    problem:
      "About 800 tickets reached the support team every day, and poor support was one of the reasons customers gave for leaving. The team had no time left for the issues that actually needed them.",
    approach: [
      "Analysed the incoming tickets and sorted them into categories, so the work could be taken on one category at a time instead of all at once.",
      "Worked from the support team's reviews: CS reviewers score assistant conversations, and each failure they flag becomes a written rule tied to the conversation it came from.",
      "Built the smart assistant and extended it category by category until it covered 89% of incoming issues, with answers about 82% correct.",
    ],
    outcome:
      "Tickets reaching the support team fell from about 800 a day to about 180. Customers get answers straight away, the team has time for the issues that need a person, and the complaints about poor support that were driving customers away largely stopped.",
    tags: ["AI assistant", "Customer support", "Product outcome"],
  },
  {
    id: "autonomy",
    result: "Edit rate 17% → 0 over 1,707 drafts",
    group: "AI systems in production",
    short: "Auto-sending AI emails",
    title: "Letting an AI send customer email, once the data said it was safe",
    company: "Smartlead.ai",
    plain:
      "An AI drafts emails to customers at risk of churning. I made the drafts good enough that reviewers stopped editing them, then proved it before letting it send.",
    problem:
      "A nightly pipeline turned churn predictions into personalised outreach, but every draft waited for a human. Removing that gate is a real risk decision, so it needed evidence, not optimism.",
    approach: [
      "Measured what reviewers actually changed across 1,707 sent drafts: 17% had an edit, and 274 of the 289 edits were the same transformation (capitalising the call to action), so it moved out of the prompt and into deterministic code.",
      "Fixed greeting names for role mailboxes like info@, which reviewers had been correcting by hand, and kept moving corrections into code until the edit rate reached zero: 313 of 313 drafts approved without edits in a single day. That is one day, so I read it as \"the true rate is at least 99%\" (95% confidence), not as perfection.",
      "Made the case to remove the gate with that data, and the ops lead who owned the outreach signed off. A one-hour scheduled-send floor stays, so a person can still cancel anything before it goes out.",
      "Caught the side effect: removing the review step also removed a tag write that suppressed a parallel campaign, causing a double send. Fixed by tagging at both draft and send time.",
    ],
    outcome: "Reviewer edit rate fell from 17% to zero, and the outreach now runs without a manual approval step.",
    tags: ["LLM pipelines", "Structured output", "Human in the loop"],
  },
  {
    id: "handoff",
    result: "Every handoff is a counted tool call",
    group: "AI systems in production",
    short: "AI agent handoff",
    title: "Knowing when an AI agent should hand off to a person",
    company: "Smartlead.ai",
    plain: "Smartlead's in-app AI agent answers users' questions and acts for them. I built the part that decides when it should stop and hand the user to a human, and makes sure that handoff really happens.",
    problem: "Requests to talk to a person were 2.6% of 8,077 user messages, and escalation was left to the model's prose. It could say it had contacted support when it hadn't, offer follow-ups it couldn't perform, or fire the same ticket event twice, and nobody could see how often it gave up.",
    approach: [
      "Took the decision out of free text: a four-path routing rule (a cold request gets asked first, a user already stuck goes straight to a handoff) and a dedicated handoff card the model is forced to call through tool_choice when the intent matches, instead of writing a handoff in prose.",
      "Created support tickets server-side, routed by form type, with an atomic dedup on ticket-created events so retries and re-renders can't file duplicates.",
      "Added guards for the failure modes testing turned up: the model claiming it had escalated when it hadn't, internal context leaking into the handoff text, and follow-up suggestions for actions it couldn't take.",
      "Logged every handoff and every click on its options, so support and product can see how often, and why, the agent hands off.",
      "Earlier, moved run suspension (a run waiting for the user to confirm an action) from process memory into Redis, so any server in the cluster can resume it.",
    ],
    outcome: "A handoff is now a tool call the system can see and count, not a sentence the model may or may not mean. A later review of 1,758 conversations used that logging: of 375 sampled escalations, 47% were the assistant failing (diagnostic loops, repeated rephrasing) rather than a user who needed a person, which set the next round of fixes.",
    tags: ["Agents", "Tool use", "Human in the loop", "Observability"],
  },
  {
    id: "cost",
    result: "Median $0.18 a run, 200 runs measured",
    group: "AI systems in production",
    short: "LLM cost and latency",
    title: "LLM cost with a measured ceiling on every run",
    company: "Smartlead.ai",
    plain:
      "AI calls cost money. I measured what each run really costs, set a ceiling on every run, and sent bulk jobs down the cheaper slow lane only where waiting a day was acceptable.",
    problem:
      "Agent runs had no cost ceiling, and backfills across 250,000 campaigns had to be affordable without slowing the jobs that run every few minutes.",
    approach: [
      "Routed by how fresh the answer has to be, not by price: the recurring path is hard-blocked from the batch API because its window can't absorb a 24-hour turnaround, and only backfills go to batch. The half price is the provider's; my part was deciding which work can wait a day. Batches are capped at 25,000 requests, because at about 9 KB a request the 256 MB size limit binds before the request cap.",
      "Set cost targets from 200 production runs (median $0.18, p95 $0.54) and a $0.80 per-run ceiling, above the highest run seen ($0.71). Every breach is logged as an error today; stopping the run is built, but behind a flag that isn't on in production yet.",
      "Designed a per-user daily cap on budget escalation, so prompt injection can't drive cost up. It isn't switched on in production yet: its counter is per process and has to move to shared state first.",
      "Rebuilt the system prompt so a ~6,200-token base is identical for every user and can be cached, and warm the top three intents every four minutes, inside the five-minute cache lifetime, against cold runs of 39 to 45 seconds. I didn't record latency after the change, so I don't claim an improvement.",
    ],
    outcome:
      "Every agent run has a measured cost profile and a ceiling that flags runaways, and the jobs that need fresh answers never wait on a 24-hour batch.",
    tags: ["Anthropic API", "Batch API", "Prompt caching", "Cost limits"],
    table: {
      caption: "Cost per agent run, from 200 production runs",
      head: ["Median", "p90", "p95", "Max seen", "Ceiling (alerts)"],
      rows: [["$0.18", "$0.44", "$0.54", "$0.71", "$0.80"]],
    },
  },
  {
    id: "retrieval",
    result: "58-question gate on every change",
    group: "AI systems in production",
    short: "Retrieval and evals",
    title: "Hybrid retrieval with an eval gate in CI",
    company: "Smartlead.ai",
    plain:
      "The AI looks up the right reference material before answering. I measured how often it finds it, improved that, and made it impossible to ship a version that finds it less often.",
    problem:
      "Retrieval quality was being tuned by feel, and an eval that fails the same way for a quality drop and for its own crash quietly stops protecting anything.",
    approach: [
      "Combined meaning-based (vector) search with keyword search, merged the two rankings (reciprocal rank fusion), then had an LLM re-rank the combined list. If the re-ranker fails, the original order is kept, so no result is ever silently dropped.",
      "Recorded every tuning change against a 58-question golden set: how often the right document is found, how often it makes it into the prompt, and how high it ranks, per coverage class. Recall moved from 72.4% to 74.1%, which is about one question, so I treat single-query moves as noise and the regression gate as the real product.",
      "Gated CI on the harness with distinct exit codes: 1 for a quality regression, 2 for infrastructure failure, so a crashed run can never pass for a clean one.",
    ],
    outcome: "Every change to how the AI finds information is now measured before it ships, and a change that makes it worse cannot be merged.",
    tags: ["RAG", "pgvector", "Reranking", "Evals", "CI"],
  },
  {
    id: "safety",
    result: "Read-only by construction",
    group: "AI systems in production",
    short: "Agents on production data",
    title: "Agents that query production without being trusted to",
    company: "Smartlead.ai",
    plain:
      "Ops and finance staff ask an AI assistant questions about live company data. Whatever it is told, it cannot change anything.",
    problem:
      "An internal copilot answers questions over two production Postgres warehouses that also hold PII, auth tables, audit trails and secrets. Prompt instructions are not a security boundary.",
    approach: [
      "Made the database enforce what matters most: a role that can only read, inside a read-only transaction (BEGIN READ ONLY), with a 5-second statement timeout. On top of that, an application-level table allowlist by prefix and an explicit denylist, including the copilot's own chat history so it can't surface other users' conversations.",
      "Routed common questions to the dashboard's own API endpoints, carrying the user's session, so answers match the UI exactly and inherit that user's permissions.",
      "Resolved every tool call to an operation id checked against a code-owned risk registry with required validators. A CI script reconciles the rules against the registry, and tools a user isn't eligible for are removed before the model ever sees them.",
      "Built post-generation guards for two real failure modes (numbers that don't match job results, and claimed actions with no successful tool call) as staged rollouts: off, shadow, refuse, rewrite, with a written promotion bar of under 2% false positives over seven days in shadow. The number guard now runs at refuse in production.",
    ],
    outcome:
      "Writes are impossible by construction: a read-only role, and no tool that can write. The table filter is a second line of defence, not a guarantee, and I treat it that way. The mutation guard's patterns each map to one of eight real production incidents.",
    tags: ["Agents", "Text-to-SQL", "Postgres", "Guardrails", "Evals"],
  },
  {
    id: "platform",
    result: "Six departments on one toolkit",
    group: "AI systems in production",
    short: "AI engineering platform",
    title: "One AI engineering platform for six departments",
    company: "Smartlead.ai",
    plain:
      "Every team was using AI coding tools differently. I built one shared toolkit for six departments, then reviewed it to see which of its safety rules were actually enforced.",
    problem:
      "AI tooling across the company was unstandardised, agents had no grounding in our codebases, and hand-written tool definitions could quietly drift from the real API.",
    approach: [
      "Built an internal Claude Code plugin marketplace: six department bundles (base, engineering, operations, support, product, marketing), each with agents, skills and commands, plus per-repo context files so agents understand the code they touch.",
      "Generated the agents' tool definitions from the Swagger document instead of writing them by hand, so the API and what agents can call cannot drift apart.",
      "Wrote pre-tool-use hooks to block agent queries on ten large partitioned tables that skip the partition key, plus writes, SELECT * and credential leakage. A later review of my own platform found the partition-key hook wasn't wired to the path the busiest plugin uses, so as of that review it had never fired in production.",
      "Made three agents first-class CI steps (nightly failure triage, a flake fixer, a PR reviewer), each with narrowed credentials and hard limits: the fixer may push only after three consecutive passing runs, and only as a draft PR.",
    ],
    outcome:
      "Six department bundles on one standard, tool definitions that cannot drift from the API, and CI agents with narrowed credentials. The same review measured about 1 enforced control for every 90 written rules, which tells me where the next round of work goes: turning instructions into enforcement.",
    tags: ["Claude Code", "Agents", "MCP", "Guardrails", "CI"],
  },
  {
    id: "selfheal",
    result: "Every build runs once before it is saved",
    group: "AI systems in production",
    short: "Self-healing workflows",
    title: "Workflow builds that test and repair themselves",
    company: "Smartlead.ai",
    plain: "Users describe an automation in plain English and an AI builds the workflow. I made the builder run what it built and fix its own mistakes before the user ever runs it.",
    problem: "A generated workflow could look right and still fail on its first real run: a data transformation that throws, or a step whose output doesn't match what the next step expects. Users were the ones finding those failures.",
    approach: [
      "Built a dry-run executor that runs the whole workflow at build time against mock API responses generated from each tool's output schema, and captures any failure with its step, transformation and schema.",
      "Built an error analyzer that separates fixable from unfixable failures and writes targeted fix instructions for the model.",
      "Wired a staged repair loop into the builder: fix the failing transformations (up to three tries), regenerate the workflow structure once if that fails, then fix the regenerated version (up to three tries), streaming progress to the user.",
      "Also built the event triggers workflows start from (email sent, opened, clicked, bounced, campaign status changed, manual step reached) and the template catalogue users begin with.",
    ],
    outcome: "Every generated workflow runs once before it is saved, so a transformation that throws, or a step whose output doesn't fit the next one, is caught and repaired at build time instead of on a customer's first run. The mocks only match each tool's schema, so this catches crashes and broken data shapes, not wrong business logic, and I don't have a repair success rate to publish.",
    tags: ["Agents", "LLM code generation", "Testing", "Workflows"],
  },
  {
    id: "batch",
    result: "Pays only for campaigns that changed",
    group: "AI systems in production",
    short: "LLM batch pipeline",
    title: "An LLM classification pipeline on the Batch API",
    company: "Smartlead.ai",
    plain: "Every campaign on the platform gets labelled by an AI (what it offers, who it targets) so leads can be profiled. I built the pipeline that does it on a schedule, at batch prices, without paying twice for the same work.",
    problem: "Re-classifying every campaign on every run is slow and wasteful when most campaigns haven't changed, and the provider's batch API has hard size limits.",
    approach: [
      "Built two pipelines in one service: a weekly classifier that labels campaigns against four taxonomies with Claude Haiku, with a confidence score, and a daily job that builds a profile for each lead from reply behaviour, deliverability and those labels.",
      "Sent classification through the Batch API, which the provider prices at half, and partitioned batches so none exceeds the 256 MB size limit, the limit that binds first.",
      "Hashed each campaign's subject and body and skipped unchanged campaigns, so a re-run only pays for what changed.",
      "Gave each pipeline its own Postgres advisory lock, held on one dedicated connection for the whole run, so the two run side by side and neither ever overlaps with itself.",
      "Recorded token use and dollar cost on every run, so what a re-run costs is visible rather than guessed.",
    ],
    outcome: "Campaign labels and lead profiles rebuild on schedule at half the standard price, and a re-run pays only for campaigns that changed.",
    tags: ["Anthropic Batch API", "Claude Haiku", "PostgreSQL", "Pipelines"],
  },
  {
    id: "titles",
    result: "Equivalent titles, exact match first",
    group: "AI systems in production",
    short: "Semantic title search",
    title: "Job-title search that understands equivalent roles",
    company: "Smartlead.ai",
    plain: "People searching for leads type job titles like \"CTO\". I made the search also find equivalent titles, like \"Chief Technology Officer\", without burying the exact match.",
    problem: "Exact-match title filters miss the many ways people write the same role, but naive expansion floods results with loosely related titles and pushes the exact match down.",
    approach: [
      "Expanded include and exclude title filters with the nearest neighbours of each title in embedding space, computed live with bounded, parallel embedding calls.",
      "Scored expansions with a hybrid, acronym-aware score, so \"CTO\" and \"Chief Technology Officer\" match even where their embeddings disagree.",
      "Kept the user's exact title as the top result, matching original titles fuzzily and expansions exactly, so recall for the original query never drops.",
      "Capped expansions per title and in total behind configuration, so the feature can be tuned in production without a deploy.",
    ],
    outcome: "Title search finds equivalent roles while the exact title the user typed stays on top.",
    tags: ["Embeddings", "Search ranking", "TypeScript"],
  },
  {
    id: "ratelimit",
    result: "~2,000 req/s brought under one cap",
    group: "Backend correctness",
    short: "Cluster-wide rate limiting",
    title: "Capping a vendor API across every pod",
    company: "Smartlead.ai",
    plain: "Our servers were calling a data vendor's API far faster than our agreement allowed. I put one shared cap in front of every call.",
    problem: "Phone enrichment fanned out batches of requests in parallel with no throttle, and the only limiter covered one code path inside one process. Across all pods, traffic reached about 2,000 requests a second against an agreed cap of 10,000 a minute, and it was destabilising the vendor's service during US business hours, the service our phone enrichment depends on.",
    approach: [
      "Wrapped every call site (mobile finder, email finder, email verifier) in one Redis-backed limiter shared by the whole cluster, with a per-second burst ceiling and a per-minute hard cap set below the agreed limit.",
      "Added a shaping queue and a drainer worker, so background jobs wait their turn for capacity instead of failing and retrying.",
      "Chose to fail open if Redis is down, because failing closed would halt all enrichment. The exposure is real: for as long as Redis is down, calls run unthrottled, back toward the roughly 120,000 a minute we saw before, against 10,000 allowed. Every limit is tunable without a redeploy.",
      "When a burst at a window boundary later reached 13,897 requests in a rolling minute, a teammate replaced my fixed windows with a token bucket that bounds any rolling minute by construction. The lesson I took: a fixed window caps each clock minute, not every 60 seconds.",
    ],
    outcome: "Every call to the vendor goes through one cluster-wide cap, and background enrichment waits for capacity instead of overrunning it.",
    tags: ["Redis", "Rate limiting", "Queues", "TypeScript"],
  },
  {
    id: "pooling",
    result: "$6–7K a month stopped",
    group: "Backend correctness",
    short: "Double-charge bug",
    title: "Customers charged twice, caused by connection pooling",
    company: "Smartlead.ai",
    plain:
      "A large share of customers were billed again for contacts they already owned, costing the company $6,000 to $7,000 a month. I found the cause in how database connections were shared, and removed it for good.",
    problem:
      "The owned-contact exclusion staged IDs in a Postgres TEMP TABLE across 4 to 5 separate queries on a 20-connection pool with no transaction pinning. Temp tables are per-connection, so a later query could land elsewhere, throw, be swallowed, and leave the exclusion set empty.",
    approach: [
      "Proved the charges were real from production rows first: the same record re-written under three filter IDs minutes apart.",
      "Collapsed the whole flow into one statement that takes the batch as a single array parameter. One statement can't span connections, so there is no session state left to leak.",
    ],
    outcome: "The $6,000 to $7,000 monthly loss stopped, and the whole failure class is gone, not just the one incident.",
    tags: ["PostgreSQL", "Connection pooling", "Incident analysis"],
    code: {
      caption: "Shape of the fix (simplified)",
      body: `-- before: CREATE TEMP TABLE, INSERT, then 3-4 more queries
-- that each might run on a different pooled connection
-- after: one statement, nothing session-local
SELECT contact_id
FROM owned_contacts
WHERE user_id = $1
  AND contact_id = ANY ($2::text[]);`,
    },
  },
  {
    id: "billing",
    result: "Charged once, even when workers crash",
    group: "Backend correctness",
    short: "Exactly-once charging",
    title: "Charging customers exactly once under concurrent retries",
    company: "Smartlead.ai",
    plain:
      "When a lookup is paid for, customers must be charged exactly once, even if servers crash halfway. I designed the pipeline so anything else is impossible.",
    problem:
      "A batch-of-25 phone-number enrichment job could double-charge a customer, or deliver without charging, whenever a worker died mid-batch.",
    approach: [
      "Rebuilt it as a per-lead queue in Postgres: idempotent enqueue through a unique constraint, and workers claiming rows with FOR UPDATE SKIP LOCKED, so no message broker is needed.",
      "Reserved a wallet hold before delivering, so parallel enrichment can never deliver more than the customer has paid for. The worker that wins the delivery (an INSERT ... ON CONFLICT DO NOTHING) captures its hold, and any other worker refunds its own.",
      "Gated enrichment on the customer's balance, falling back to email-only instead of delivering phone numbers that can't be paid for.",
      "Made every ambiguous error on crash-resume fail in the direction that costs us money, never the customer.",
    ],
    outcome:
      "Customers are charged exactly once and never receive numbers they haven't paid for. The trade-off is on our side: if the same lead is in two jobs running at once, both workers can call the vendor before one wins, so we can pay the vendor twice for a lookup we charge once. Production volume is still small, so this is a correctness guarantee, not a scale claim.",
    tags: ["PostgreSQL", "Idempotency", "Queues", "TypeScript"],
    code: {
      caption: "Shape of the winner election (simplified)",
      body: `INSERT INTO deliveries (lead_key, job_txn_id, hold_id)
VALUES ($1, $2, $3)
ON CONFLICT (lead_key) DO NOTHING
RETURNING id;
-- one row: this worker won, so it captures its own hold
-- zero rows: another worker already delivered, so refund our hold`,
    },
  },
  {
    id: "engagedly",
    result: "Streaming, scheduling, HRIS integrations",
    group: "Earlier work",
    short: "5+ years at Engagedly",
    title: "Five years of shipping at Engagedly",
    company: "Engagedly",
    plain:
      "Before my recent roles, I spent more than five years building HR and learning software, from video streaming to payroll-system integrations.",
    problem:
      "A growing HR and performance platform needed reliable video for learners, jobs that ran correctly across time zones, and integrations with the HR systems customers already used.",
    approach: [
      "Built a high-concurrency HLS adaptive-bitrate streaming server in Node.js for learner video.",
      "Built a scheduler for asynchronous jobs across time zones, with retries and failure notifications.",
      "Led the Node.js integration service for HRIS platforms (BambooHR, ADP, Gusto), automating syncs.",
      "Moved the content library from relational tables to MongoDB documents in a Rails 7 service.",
    ],
    outcome:
      "Streaming latency down 45% and learner participation up 25%; job failures down 48%; 100+ integrations with zero downtime and 40% less support dependency; about 32% better content library performance.",
    tags: ["Node.js", "Rails", "MongoDB", "HLS", "Integrations"],
  },
];

export const projects = [
  {
    name: "hopgraph",
    href: "https://github.com/sharmaakhil-work/hopgraph",
    summary:
      "Multi-hop question answering over SEC filings. A knowledge graph handles the hops, vector search supplies the text, and every claim carries a citation checked against what was retrieved.",
    status:
      "Graph built from 25 proxy statements and 11 10-Ks: 2,782 entities, 3,840 relationships, every edge checked against a verbatim quote. Entity resolution: 38 of 42 true matches found, no false merges (64 labelled pairs, so the intervals are wide). The graph vs vector benchmark is next.",
    stack: ["Python", "Neo4j", "pgvector", "Claude", "FastAPI"],
    visual: "NVIDIA ←SUPPLIES─ supplier ←DIRECTOR_OF─ person ─DIRECTOR_OF→ company",
  },
  {
    name: "risk-engine",
    href: "https://github.com/sharmaakhil-work/risk-engine",
    summary:
      "A real-time crypto portfolio risk engine for learning: idempotent settlement into an append-only ledger, tiered margin, historical VaR, auto-liquidation and reconciliation sweeps.",
    status: "50 tests covering ledger invariants, margin, precision, rate limiting and reconciliation.",
    stack: ["TypeScript", "PostgreSQL", "Redis Streams", "Docker"],
    visual: "SERIALIZABLE tx  /  append-only ledger  /  reconcile every 15s",
  },
];

export const experience = [
  {
    company: "Smartlead.ai",
    role: "Senior Software Engineer",
    period: "Nov 2025 - Present",
    note: "A support assistant (800 to 180 tickets a day), auto-sending AI outreach, an ops copilot over production data, hybrid retrieval with an eval gate, LLM cost limits and the company's AI engineering platform; plus agent handoff, self-healing workflow builds, a Batch API pipeline, semantic title search and billing correctness.",
  },
  {
    company: "GoHighLevel",
    role: "Software Development Engineer 3",
    period: "Apr 2025 - Nov 2025",
    note: "Owned the payments data layer in a small team. Wrote the query standards the team used, set the review bar on payments queries, wrote design documents the team debated and adopted, mentored engineers, and cut response times on critical endpoints by up to 40%. During the UI revamp I built an MCP server that let developers migrate screens from the old component library to the new one from inside Cursor. I joined for backend payments work and payment integrations, and left when the roadmap became a UI revamp that was about 90% frontend.",
  },
  {
    company: "Engagedly",
    role: "Senior Software Engineer",
    period: "Jun 2023 - Apr 2025",
    note: "HLS streaming server (45% lower latency), HRIS integration service for BambooHR, ADP and Gusto, and a Rails to MongoDB content library migration.",
  },
  {
    company: "Engagedly",
    role: "Software Engineer",
    period: "Dec 2019 - May 2023",
    note: "Timezone-aware job scheduler with retries (48% fewer failures), goal management service, and report generation tuning.",
  },
];

export const stack = [
  { group: "AI / LLM", items: ["Anthropic API", "Agents", "MCP", "RAG", "Evals", "Batch API", "Prompt caching", "Embeddings"] },
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Ruby", "SQL"] },
  { group: "Data", items: ["PostgreSQL", "pgvector", "Redis", "MongoDB", "Elasticsearch", "Neo4j"] },
  { group: "Infrastructure", items: ["Node.js", "NestJS", "Rails", "FastAPI", "PgBouncer", "BullMQ", "Docker", "AWS", "GCP"] },
];

export type AppShot = { src: string; alt: string; w: number; h: number; label: string };
export type AppProject = {
  name: string;
  tagline: string;
  summary: string;
  points: string[];
  status: string;
  href?: string;
  stack: string[];
  frame: "desktop" | "phone";
  shots: AppShot[];
};

// Apps built end to end. Screenshots are from the running apps (seed and demo data).
export const apps: AppProject[] = [
  {
    name: "Grove",
    tagline: "A calm, keyboard-first task manager",
    summary:
      "Plan the day on a dashboard, work through tasks as a list or a kanban board, schedule them on a calendar and see how things are going in analytics.",
    points: [
      "Every create, edit, move and filter is a Turbo Stream, so the page never reloads.",
      "Calendar with month and week views and drag-to-reschedule; a command palette on ⌘K.",
      "Light and dark themes, a strict Content Security Policy, and model, request and system tests in CI.",
    ],
    status: "Private repository. Screenshots from the running app with seed data.",
    stack: ["Rails 8.1", "Hotwire", "PostgreSQL", "Tailwind v4", "Chart.js"],
    frame: "desktop",
    shots: [
      { src: "/apps/grove-dashboard-desktop-light.jpg", alt: "Grove dashboard: completion ring, overdue, active and scheduled counts, focus list and weekly completion chart", w: 1400, h: 1120, label: "Dashboard" },
      { src: "/apps/grove-calendar-desktop-light.jpg", alt: "Grove calendar month view with tasks on their due dates and an unscheduled list", w: 1400, h: 735, label: "Calendar" },
      { src: "/apps/grove-detail-desktop-light.jpg", alt: "Grove task detail with status, priority, due date, tags and subtasks", w: 1400, h: 735, label: "Task detail" },
      { src: "/apps/grove-dashboard-desktop-dark.jpg", alt: "Grove dashboard in the deep-green dark theme", w: 1400, h: 1120, label: "Dark theme" },
    ],
  },
  {
    name: "Snap-it",
    tagline: "A QR-code disposable camera for weddings",
    summary:
      "Guests scan a QR card on their table and shoot a limited number of photos per event in the phone browser, with no app and no login. The photos land in the couple's Google Drive, one folder per event.",
    points: [
      "No photo is lost: phones queue shots in IndexedDB and retry, uploads go straight to S3 with a presigned POST, and Drive sync is asynchronous and idempotent.",
      "Per-guest photo limits stay exact under races, using DynamoDB transactions with conditional counters, and never rely on the IP address, so a whole venue can share one Wi-Fi.",
      "Designed for 500 guests arriving within a minute; the API only signs URLs and writes small records.",
    ],
    status:
      "Built and tested locally (141 tests, plus Playwright on iPhone and Pixel profiles); not deployed yet, and the load test hasn't been run. Guest screens after the redesign, in light and dark.",
    stack: ["TypeScript", "React", "AWS Lambda", "DynamoDB", "S3", "AWS CDK", "Google Drive API"],
    frame: "phone",
    shots: [
      { src: "/apps/snaps-camera-light.jpg", alt: "Snap-it guest camera screen in the light theme: couple names, live event card, shots left and a large shutter button", w: 554, h: 1200, label: "Camera" },
      { src: "/apps/snaps-camera-dark.jpg", alt: "Snap-it guest camera screen in the dark Sangeet Night theme", w: 554, h: 1200, label: "Dark theme" },
      { src: "/apps/snaps-name-prompt.jpg", alt: "Snap-it first-visit prompt asking the guest for an optional first name", w: 537, h: 1200, label: "First visit" },
    ],
  },
  {
    name: "Wallet System",
    tagline: "A wallet API that stays correct under retries and races",
    summary:
      "Create a wallet, credit and debit it, sort the history and export it as CSV. A small interface over a backend built around one question: what happens when requests collide or repeat?",
    points: [
      "Money is stored as integer paise and parsed from decimal text, so 0.1 + 0.2 is exactly 0.3.",
      "The balance check is part of the update itself: 30 parallel debits of ₹100 on a ₹1,000 wallet, and exactly 10 succeed.",
      "An Idempotency-Key makes retries safe: 20 identical requests at once move the money one time, backed by a unique index.",
    ],
    status: "Public code. 51 tests, run against a real MongoDB replica set. No authentication: it's a demo, not a hosted service.",
    href: "https://github.com/sharmaakhil-work/wallet-system",
    stack: ["Node.js", "Express", "MongoDB", "Mongoose", "Vitest", "Bootstrap"],
    frame: "desktop",
    shots: [
      { src: "/apps/wallet-transactions.jpg", alt: "Wallet transaction history with credit and debit badges, signed rupee amounts and running balance", w: 1400, h: 875, label: "Transactions" },
      { src: "/apps/wallet-home.jpg", alt: "Wallet page showing the balance and a form for making a credit or debit", w: 1400, h: 875, label: "Wallet" },
    ],
  },
];
