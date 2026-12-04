// Every claim on the site lives here. Each one traces to ~/job-agent/profile/bank/*.txt
// and, for Smartlead work, to the user's own git commits (authorship audit 2026-12-04).
// and respects its markers: [DESIGN-ONLY] work is framed as a guarantee, never as scale,
// and [NOT SHIPPED] work is not presented as shipped. Do not add numbers that aren't there.

export const person = {
  name: "Akhil Sharma",
  role: "Backend Engineer",
  focus: "LLM systems",
  email: "sharmaakhil.work@gmail.com",
  linkedin: "https://www.linkedin.com/in/akhilsharma-work",
  github: "https://github.com/sharmaakhil-work",
  resume: "/Akhil-Sharma-Resume.pdf",
  notice: "Notice period: 30 days, can be shortened to 15",
};

export const recent = [
  { title: "AI agent handoff", line: "The agent hands users to a person through a tool call it is forced to make, not a sentence it may not mean." },
  { title: "Self-healing workflow builds", line: "AI-built workflows are dry-run against mock APIs and repaired before anyone runs them." },
  { title: "LLM batch pipeline", line: "Weekly Claude Haiku classification at batch prices, skipping campaigns that haven't changed." },
  { title: "Exactly-once billing", line: "Phone enrichment charges each lead once, even when workers crash or race." },
];

export const impact = [
  {
    value: "$6–7K",
    label: "a month in repeat customer charges, stopped by collapsing a five-query flow into one statement",
  },
  {
    value: "2,000/s",
    label: "requests to a vendor at peak against a 10,000-a-minute agreement, until I put one shared cap in front of every call",
  },
  {
    value: "7 years",
    label: "building backend systems in production; the last year shipping AI agent features and LLM pipelines",
  },
];

export type CaseStudy = {
  id: string;
  group: "AI systems in production" | "Backend correctness";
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
    id: "handoff",
    group: "AI systems in production",
    short: "AI agent handoff",
    title: "Knowing when an AI agent should hand off to a person",
    company: "Smartlead.ai",
    plain: "Smartlead's in-app AI agent answers users' questions and acts for them. I built the part that decides when it should stop and hand the user to a human, and makes sure that handoff really happens.",
    problem: "Escalation was left to the model's prose. It could say it had contacted support when it hadn't, offer follow-ups it couldn't perform, or fire the same ticket event twice, and nobody could see how often it gave up.",
    approach: [
      "Took the decision out of free text: a four-path routing rule (a cold request gets asked first, a user already stuck goes straight to a handoff) and a dedicated handoff card the model is forced to call through tool_choice when the intent matches, instead of writing a handoff in prose.",
      "Created support tickets server-side, routed by form type, with an atomic dedup on ticket-created events so retries and re-renders can't file duplicates.",
      "Added guards for the failure modes testing turned up: the model claiming it had escalated when it hadn't, internal context leaking into the handoff text, and follow-up suggestions for actions it couldn't take.",
      "Logged every handoff and every click on its options, so support and product can see how often, and why, the agent hands off.",
      "Earlier, moved run suspension (a run waiting for the user to confirm an action) from process memory into Redis, so any server in the cluster can resume it.",
    ],
    outcome: "A handoff is now a tool call the system can see and count, not a sentence the model may or may not mean.",
    tags: ["Agents", "Tool use", "Human in the loop", "Observability"],
  },
  {
    id: "selfheal",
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
    outcome: "Every generated workflow is executed once before it is saved, so a broken transformation is caught and repaired at build time instead of on a customer's first run.",
    tags: ["Agents", "LLM code generation", "Testing", "Workflows"],
  },
  {
    id: "batch",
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
      "Gave each pipeline its own Postgres advisory lock, so the two run side by side and neither ever overlaps with itself.",
    ],
    outcome: "Campaign labels and lead profiles rebuild on schedule, at the batch price, paying only for campaigns that changed.",
    tags: ["Anthropic Batch API", "Claude Haiku", "PostgreSQL", "Pipelines"],
  },
  {
    id: "titles",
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
    group: "Backend correctness",
    short: "Cluster-wide rate limiting",
    title: "Capping a vendor API across every pod",
    company: "Smartlead.ai",
    plain: "Our servers were calling a data vendor's API far faster than our agreement allowed. I put one shared cap in front of every call.",
    problem: "Phone enrichment fanned out batches of requests in parallel with no throttle, and the only limiter covered one code path inside one process. Across all pods, traffic reached about 2,000 requests a second against an agreed cap of 10,000 a minute, and it was destabilising the vendor's service.",
    approach: [
      "Wrapped every call site (mobile finder, email finder, email verifier) in one Redis-backed limiter shared by the whole cluster, with a per-second burst ceiling and a per-minute hard cap set below the agreed limit.",
      "Added a shaping queue and a drainer worker, so background jobs wait their turn for capacity instead of failing and retrying.",
      "Made the Redis-down behaviour an explicit setting (fail open by default) and every limit tunable without a redeploy.",
      "When a burst at a window boundary later reached 13,897 requests in a rolling minute, a teammate replaced my fixed windows with a token bucket that bounds any rolling minute by construction. The lesson I took: a fixed window caps each clock minute, not every 60 seconds.",
    ],
    outcome: "Every call to the vendor goes through one cluster-wide cap, and background enrichment waits for capacity instead of overrunning it.",
    tags: ["Redis", "Rate limiting", "Queues", "TypeScript"],
  },
  {
    id: "pooling",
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
    group: "Backend correctness",
    short: "Exactly-once billing",
    title: "Exactly-once billing under concurrent retries",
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
      "Double charges and charge-without-delivery are both structurally impossible. Production volume is still small, so this is a correctness guarantee, not a scale claim.",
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
    group: "Backend correctness",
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
      "Streaming latency down 45% and learner participation up 25%; job failures down 48%; 100+ integrations with zero downtime and 40% less support dependency; 31.7% better content library performance.",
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
    note: "AI agent features (human handoff, self-healing workflow builds, Smart Prospect tools), an LLM classification pipeline on the Batch API, semantic title search, and billing correctness in Smart Prospect, plus the Vue frontend for my features.",
  },
  {
    company: "GoHighLevel",
    role: "Software Development Engineer 3",
    period: "Apr 2025 - Nov 2025",
    note: "Owned the payments data layer in a small team. Wrote the query standards the team used, set the review bar on payments queries, wrote design documents the team debated and adopted, mentored engineers, and cut response times on critical endpoints by up to 40%.",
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
  { group: "AI / LLM", items: ["Anthropic API", "Batch API", "Agents", "Tool use", "Embeddings", "Human in the loop"] },
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Ruby", "SQL"] },
  { group: "Data", items: ["PostgreSQL", "pgvector", "Redis", "MongoDB", "Elasticsearch", "Neo4j"] },
  { group: "Infrastructure", items: ["Node.js", "NestJS", "Rails", "FastAPI", "PgBouncer", "BullMQ", "Docker", "AWS", "GCP"] },
];
