// Every claim on the site lives here. Each one traces to ~/job-agent/profile/bank/*.txt
// and respects its markers: [DESIGN-ONLY] work is framed as a guarantee, never as scale,
// and [NOT SHIPPED] work is not presented as shipped. Do not add numbers that aren't there.

export const person = {
  name: "Akhil Sharma",
  role: "Senior Backend Engineer",
  focus: "LLM systems",
  email: "sharmaakhil.work@gmail.com",
  linkedin: "https://www.linkedin.com/in/akhilsharma-work",
  github: "https://github.com/sharmaakhil-work",
  resume: "/Akhil-Sharma-Resume.pdf",
  notice: "Notice period: 30 days, can be shortened to 15",
};

export const impact = [
  {
    value: "17% → 0",
    label: "reviewer edit rate on AI-drafted customer emails, the evidence used to remove the human review gate",
  },
  {
    value: "313 / 313",
    label: "AI-drafted emails approved without a single edit in one day, before the review gate was removed",
  },
  {
    value: "$0.18",
    label: "median cost per agent run, from targets set on 200 production runs, with a hard $0.80 kill",
  },
  {
    value: "13.9k → 3k",
    label: "requests per minute: a 4.6× vendor-cap breach closed with a shared Redis token bucket",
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
    id: "platform",
    group: "AI systems in production",
    short: "AI engineering platform",
    title: "One AI engineering platform for six departments",
    company: "Smartlead.ai",
    plain:
      "Every team was using AI coding tools differently. I built one shared toolkit for six departments, with safety rails built in.",
    problem:
      "AI tooling across the company was unstandardised, agents had no grounding in our codebases, and hand-written tool definitions could quietly drift from the real API.",
    approach: [
      "Built an internal Claude Code plugin marketplace: six department bundles (base, engineering, operations, support, product, marketing), each with agents, skills and commands, plus per-repo context files so agents understand the code they touch.",
      "Generated the agents' tool definitions from the Swagger document instead of writing them by hand, so the API and what agents can call cannot drift apart.",
      "Added pre-tool-use hooks that block any agent query on ten large partitioned tables unless it filters on the partition key, plus blanket blocks on writes, SELECT * and credential leakage.",
      "Made three agents first-class CI steps (nightly failure triage, a flake fixer, a PR reviewer), each with narrowed credentials and hard limits: the fixer may push only after three consecutive passing runs, and only as a draft PR.",
    ],
    outcome:
      "Six department bundles shipped on one standard, with the dangerous cases (full-table scans, writes, drift, ambient repo access) blocked mechanically rather than by instructions.",
    tags: ["Claude Code", "Agents", "MCP", "Guardrails", "CI"],
  },
  {
    id: "autonomy",
    group: "AI systems in production",
    short: "Auto-sending AI emails",
    title: "Letting an AI send customer email, once the data said it was safe",
    company: "Smartlead.ai",
    plain:
      "An AI drafts emails to customers at risk of churning. I made the drafts good enough that reviewers stopped editing them, then proved it before letting it send.",
    problem:
      "A nightly pipeline turned churn predictions into personalised outreach, but every draft waited for a human. Removing that gate is a real risk decision, so it needed evidence, not optimism.",
    approach: [
      "Measured what reviewers actually changed: 274 of 289 edits across a release series were the same transformation, so it moved out of the prompt and into deterministic code.",
      "Kept moving corrections into code until the edit rate reached zero: 313 of 313 drafts approved without edits in a single day.",
      "Removed the gate but kept a one-hour scheduled-send floor, so a person can still cancel anything before it goes out.",
      "Caught the side effect: removing the review step also removed a tag write that suppressed a parallel campaign, causing a double send. Fixed by tagging at both draft and send time.",
    ],
    outcome: "Reviewer edit rate fell from 17% to zero, and the outreach now runs without a manual approval step.",
    tags: ["LLM pipelines", "Structured output", "Human in the loop"],
  },
  {
    id: "safety",
    group: "AI systems in production",
    short: "Agents on production data",
    title: "Agents that query production without being trusted to",
    company: "Smartlead.ai",
    plain:
      "Ops and finance staff ask an AI assistant questions about live company data. It can't see private data or change anything, no matter what it is told.",
    problem:
      "An internal copilot answers questions over two production Postgres warehouses that also hold PII, auth tables, audit trails and secrets. Prompt instructions are not a security boundary.",
    approach: [
      "Made the database enforce it: a SELECT-only role inside BEGIN READ ONLY with a 5-second statement timeout, a table allowlist by prefix, and an explicit denylist on top (covering the copilot's own chat history, so it can't read other users' conversations).",
      "Routed common questions to the dashboard's own API endpoints, carrying the user's session, so answers match the UI exactly and inherit that user's permissions.",
      "Resolved every tool call to an operation id checked against a code-owned risk registry with required validators. A CI script reconciles the rules against the registry, and tools a user isn't eligible for are removed before the model ever sees them.",
      "Built post-generation guards for two real failure modes (numbers that don't match job results, and claimed actions with no successful tool call) as staged rollouts: off, shadow, refuse, rewrite, with a written promotion bar of under 2% false positives over seven days in shadow.",
    ],
    outcome:
      "Safety comes from database roles, validators and staged guards, not from the prompt. The mutation guard's patterns each map to one of eight real production incidents.",
    tags: ["Agents", "Text-to-SQL", "Postgres", "Guardrails", "Evals"],
  },
  {
    id: "retrieval",
    group: "AI systems in production",
    short: "Retrieval and evals",
    title: "Hybrid retrieval tuned on measurements, gated in CI",
    company: "Smartlead.ai",
    plain:
      "The AI looks up the right reference material before answering. I measured how often it finds it, improved that, and made it impossible to ship a version that finds it less often.",
    problem:
      "Retrieval quality was being tuned by feel, and an eval that fails the same way for a quality drop and for its own crash quietly stops protecting anything.",
    approach: [
      "Fused a dense vector arm and a keyword arm with reciprocal rank fusion, then had an LLM re-rank the combined list. If the re-ranker fails, the original order is kept, so no result is ever silently dropped.",
      "Recorded every tuning change against a golden set: recall, in-prompt recall and mean reciprocal rank per coverage class.",
      "Gated CI on the harness with distinct exit codes: 1 for a quality regression, 2 for infrastructure failure, so a crashed run can never pass for a clean one.",
    ],
    outcome: "Every change to how the AI finds information is now measured before it ships, and a change that makes it worse cannot be merged.",
    tags: ["RAG", "pgvector", "Reranking", "Evals", "CI"],
    table: {
      caption: "Tuning receipts",
      head: ["Change", "Metric", "Before", "After"],
      rows: [
        ["Retrieve 5 candidates instead of 3", "Recall", "89.4%", "91.5%"],
        ["Align the prompt guard threshold", "In-prompt recall", "85.1%", "89.4%"],
      ],
    },
  },
  {
    id: "cost",
    group: "AI systems in production",
    short: "LLM cost and latency",
    title: "LLM cost and latency, run like an SLO",
    company: "Smartlead.ai",
    plain:
      "AI calls cost money and take time. I gave every run a budget with a hard stop, halved the cost of bulk jobs, and kept the cache warm to avoid slow cold starts.",
    problem:
      "Agent runs had no cost ceiling, cold runs took 39 to 45 seconds with zero cache hits, and backfills across 250,000 campaigns needed to be affordable.",
    approach: [
      "Batch pricing is half price by default; the engineering was sizing it. At about 9 KB per request the 256 MB batch size limit binds long before the 100,000-request cap, so batches are capped at 25,000 requests with headroom.",
      "Routed by freshness, not just price: backfills default to batch, and the recurring path is hard-blocked from it because its window can't absorb a 24-hour turnaround.",
      "Codified cost targets from 200 production runs, with a hard ceiling that terminates the run, and capped budget escalation per user per day so prompt injection can't drive cost up. That cap's counter is per process today and moves to shared state before the production flip.",
      "Rebuilt the system prompt as three cache-breakpointed blocks led by a ~6,200-token base identical for every user, and warmed the top three intents every four minutes, inside the five-minute cache TTL.",
    ],
    outcome:
      "Backfills run at half the cost, agent runs have explicit cost targets and a hard ceiling, and the cache is kept warm on purpose instead of paying the cold-start penalty on first requests.",
    tags: ["Anthropic API", "Batch API", "Prompt caching", "Cost SLOs"],
    table: {
      caption: "Cost per agent run, from 200 production runs",
      head: ["Median", "p90", "p95", "Max seen", "Hard kill"],
      rows: [["$0.18", "$0.44", "$0.54", "$0.71", "$0.80"]],
    },
  },
  {
    id: "ratelimit",
    group: "Backend correctness",
    short: "Cluster-wide rate limiting",
    title: "A shared token bucket for a vendor rate cap",
    company: "Smartlead.ai",
    plain: "We were sending a supplier four times more requests than our contract allowed. I made that impossible.",
    problem:
      "Two services shared one vendor quota of 3,000 requests per minute. A clock-aligned fixed window let two bursts straddle a window boundary, and traffic hit 13,897 RPM.",
    approach: [
      "Replaced it with a token bucket running as one atomic Lua script in Redis, shared by every pod of both services.",
      "No release step, so a crashed or OOM-killed pod can't leak capacity. Backwards clock jumps are clamped so the bucket never refills from the future, and denials are jittered so rejected callers don't retry in lockstep.",
      "Added an acquired-vs-completed gauge pair, so any code path that bypasses the limiter shows up as a diverging metric instead of a vendor ban.",
      "It fails open if Redis is down. That is a deliberate availability call, and the conditions for flipping it are written into the design notes.",
    ],
    outcome: "The 4.6× breach is closed, and the bound holds by construction rather than by traffic luck.",
    tags: ["Redis", "Lua", "Rate limiting", "Observability"],
  },
  {
    id: "pooling",
    group: "Backend correctness",
    short: "Double-charge bug",
    title: "Customers charged twice, caused by connection pooling",
    company: "Smartlead.ai",
    plain:
      "Some customers were billed again for contacts they already owned. I found the cause in how database connections were shared, and removed it for good.",
    problem:
      "The owned-contact exclusion staged IDs in a Postgres TEMP TABLE across 4 to 5 separate queries on a 20-connection pool with no transaction pinning. Temp tables are per-connection, so a later query could land elsewhere, throw, be swallowed, and leave the exclusion set empty.",
    approach: [
      "Proved the charges were real from production rows first: the same record re-written under three filter IDs minutes apart.",
      "Collapsed the whole flow into one statement that takes the batch as a single array parameter. One statement can't span connections, so there is no session state left to leak.",
    ],
    outcome: "The whole failure class is gone, not just the one incident.",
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
      "Reserve a wallet hold before delivery. The winner of an INSERT ... ON CONFLICT DO NOTHING captures its hold and the loser refunds its own; per-job transaction IDs act as fencing tokens, so a loser can never release the winner's hold.",
      "Made every ambiguous error on crash-resume fail in the direction that costs us money, never the customer.",
    ],
    outcome:
      "Double charges and charge-without-delivery are both structurally impossible. Production volume is still small, so this is a correctness guarantee, not a scale claim.",
    tags: ["PostgreSQL", "Sagas", "Idempotency", "Node.js"],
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
    short: "5.5 years at Engagedly",
    title: "Five and a half years of shipping at Engagedly",
    company: "Engagedly",
    plain:
      "Before my recent roles, I spent five and a half years building HR and learning software, from video streaming to payroll-system integrations.",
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
      "Measured so far: entity resolution at precision 1.00 and recall 0.905 on 64 labelled pairs. The graph vs vector benchmark by hop count is in progress.",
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
    note: "Agents, retrieval and evals in production; LLM cost engineering; the AI engineering platform for six departments; billing correctness on a platform sending about 50 million emails a day.",
  },
  {
    company: "GoHighLevel",
    role: "Software Development Engineer 3",
    period: "Apr 2025 - Nov 2025",
    note: "Held the payments data layer in a small team. Wrote the query standards the team used, set the review bar on payments queries, and cut response times on critical endpoints by up to 40%.",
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
  { group: "AI / LLM", items: ["Anthropic API", "Agents", "MCP", "RAG", "Hybrid retrieval", "Evals", "Prompt caching"] },
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Ruby", "SQL"] },
  { group: "Data", items: ["PostgreSQL", "pgvector", "Redis", "MongoDB", "Elasticsearch", "Neo4j"] },
  { group: "Infrastructure", items: ["Node.js", "NestJS", "Rails", "FastAPI", "PgBouncer", "BullMQ", "Docker", "AWS", "GCP"] },
];
