// Every claim on the site lives here, so it can be checked against the resume in one place.

export const person = {
  name: "Akhil Sharma",
  role: "Senior Backend Engineer",
  email: "sharmaakhil.work@gmail.com",
  linkedin: "https://www.linkedin.com/in/akhilsharma-work",
  github: "https://github.com/sharmaakhil-work",
  resume: "/Akhil-Sharma-Resume.pdf",
  notice: "Notice period: 30 days, can be shortened to 15",
};

export const impact = [
  { value: "246M", label: "row message registry split into partitioned tables with a restartable backfill" },
  { value: "4.6×", label: "vendor rate-cap breach (13,897 vs 3,000 RPM) brought back under the cap" },
  { value: "50%", label: "lower LLM cost on 250k-campaign backfills via Batch API routing" },
  { value: "100:1", label: "connection multiplexing across two tuned PgBouncer fleets" },
];

export type CaseStudy = {
  id: string;
  title: string;
  short: string;
  company: string;
  problem: string;
  approach: string[];
  outcome: string;
  tags: string[];
  code?: { caption: string; lang: string; body: string };
};

export const caseStudies: CaseStudy[] = [
  {
    id: "billing",
    title: "Exactly-once billing under concurrent retries",
    short: "Exactly-once billing",
    company: "Smartlead.ai",
    problem:
      "Phone-number enrichment charged customer wallets from many concurrent workers. Retries and crashes meant the same enrichment could be billed twice.",
    approach: [
      "Elect a single winner per charge with a Postgres unique constraint, so the database decides who bills, not the application.",
      "Place a wallet hold first and use it as a fencing token: only the holder of a live hold can capture.",
      "Define crash-recovery semantics for every state, so a worker that dies mid-charge leaves a hold that is either captured or released, never orphaned.",
    ],
    outcome: "Double-charges eliminated across concurrent workers and retries.",
    tags: ["PostgreSQL", "Sagas", "Idempotency", "Node.js"],
    code: {
      caption: "Shape of the winner election (simplified)",
      lang: "sql",
      body: `INSERT INTO charges (charge_key, wallet_id, hold_id, amount)
VALUES ($1, $2, $3, $4)
ON CONFLICT (charge_key) DO NOTHING
RETURNING id;
-- one row back: this worker won and may capture the hold
-- zero rows: someone else already billed, release and exit`,
    },
  },
  {
    id: "ratelimit",
    title: "A shared token bucket for a vendor rate cap",
    short: "Cluster-wide rate limiting",
    company: "Smartlead.ai",
    problem:
      "Two services shared one vendor quota of 3,000 requests per minute. A fixed-window limiter let traffic reach 13,897 RPM, a 4.6× breach.",
    approach: [
      "Replace the fixed window with a token bucket implemented as an atomic Lua script on Redis.",
      "Share one bucket cluster-wide across both services, so every instance draws from the same budget.",
      "Monitor an acquired-vs-completed invariant, so a leak in the limiter shows up as a metric instead of a vendor ban.",
    ],
    outcome: "Traffic held under the vendor cap. The hero widget on this page runs the same algorithm.",
    tags: ["Redis", "Lua", "Rate limiting", "Observability"],
  },
  {
    id: "pooling",
    title: "A fail-open caused by connection pooling",
    short: "Pooled-connection state leak",
    company: "Smartlead.ai",
    problem:
      "Contact exclusion occasionally let excluded contacts through, with direct revenue impact. The cause was not obvious from the application code.",
    approach: [
      "Root-caused it to Postgres TEMP TABLE state leaking between requests that shared a pooled connection.",
      "Removed the session state entirely by collapsing a five-statement flow into one array-bound SQL statement.",
    ],
    outcome: "The whole failure class is gone, not just the one incident: there is no session state left to leak.",
    tags: ["PostgreSQL", "PgBouncer", "Incident analysis"],
    code: {
      caption: "Shape of the fix (simplified)",
      lang: "sql",
      body: `-- before: CREATE TEMP TABLE, INSERT, JOIN, DELETE, DROP
-- after: one statement, no session state
SELECT c.id
FROM contacts c
WHERE c.campaign_id = $1
  AND c.email <> ALL ($2::text[]);`,
    },
  },
  {
    id: "partitioning",
    title: "Splitting a 246M-row table by access pattern",
    short: "246M-row table split",
    company: "Smartlead.ai",
    problem:
      "One message registry served two very different workloads: durable point lookups and high-volume disposable traffic. At 246M rows, neither was served well.",
    approach: [
      "Split it into two tables matched to their access patterns: 64-way hash partitioning for point lookups, pg_partman daily range partitions for disposable traffic.",
      "Wrote a restartable, chunked backfill and dual-read functions so the cutover could happen incrementally.",
      "Did the WAL volume and rollback cost analysis before touching production.",
    ],
    outcome: "An incremental, reversible migration path for the largest table in the system.",
    tags: ["PostgreSQL", "pg_partman", "Migrations"],
  },
  {
    id: "llm",
    title: "LLM cost and latency as an engineering problem",
    short: "LLM cost infrastructure",
    company: "Smartlead.ai",
    problem:
      "Backfills across 250k campaigns made LLM spend a real line item, and nobody could say what a run should cost.",
    approach: [
      "Routed bulk work through the Anthropic Batch API at 25k requests per batch.",
      "Warmed the prompt cache ahead of large runs.",
      "Set per-run cost SLOs calibrated from production data, so cost regressions are caught like latency regressions.",
    ],
    outcome: "50% cost reduction on backfills, with a budget each run is measured against.",
    tags: ["Anthropic API", "Batching", "Prompt caching", "Cost SLOs"],
  },
];

export const projects = [
  {
    name: "hopgraph",
    href: "https://github.com/sharmaakhil-work/hopgraph",
    summary:
      "Multi-hop question answering over SEC filings. A knowledge graph handles the hops, vector search supplies the text, and every claim carries a citation checked against what was retrieved.",
    stack: ["Python", "Neo4j", "pgvector", "Claude", "FastAPI"],
    visual: "NVIDIA ←SUPPLIES─ supplier ←DIRECTOR_OF─ person ─DIRECTOR_OF→ company",
  },
  {
    name: "risk-engine",
    href: "https://github.com/sharmaakhil-work/risk-engine",
    summary:
      "A real-time crypto portfolio risk engine for learning: idempotent settlement into an append-only ledger, tiered margin, historical VaR, auto-liquidation and reconciliation sweeps.",
    stack: ["TypeScript", "PostgreSQL", "Redis Streams", "Docker"],
    visual: "SERIALIZABLE tx  /  append-only ledger  /  reconcile every 15s",
  },
];

export const experience = [
  {
    company: "Smartlead.ai",
    role: "Senior Software Engineer",
    period: "Nov 2025 - Present",
    note: "Billing correctness, Postgres at scale, LLM cost engineering, and an org-wide AI engineering platform of agents, skills and per-repo context for six departments.",
  },
  {
    company: "GoHighLevel",
    role: "Software Development Engineer 3",
    period: "Apr 2025 - Nov 2025",
    note: "Core payments platform: orders, transactions, subscriptions. Cut response times on critical endpoints by up to 40%.",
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
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Ruby", "SQL"] },
  { group: "Frameworks", items: ["Node.js", "NestJS", "Express", "Rails", "FastAPI", "React"] },
  { group: "Data", items: ["PostgreSQL", "MongoDB", "Redis", "Elasticsearch", "Neo4j", "pgvector"] },
  { group: "Infrastructure", items: ["RabbitMQ", "BullMQ", "PgBouncer", "pg_partman", "Docker", "AWS", "GCP"] },
];
