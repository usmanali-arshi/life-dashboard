import type { DesignSheet } from '../types';

export const rateLimiter: DesignSheet = {
  slug: 'rate-limiter',
  title: 'Distributed Rate Limiter',
  kind: 'design',
  group: 'question-breakdowns',
  source: 'Hello Interview — Practice problem',
  sourceUrl:
    'https://www.hellointerview.com/practice/system-design/cmy0yopf31onk01adk1znpfd7?q=handle-dynamic-rule-configuration',
  tags: ['system-design', 'rate-limiting', 'redis', 'api-gateway', 'consistency'],
  updated: '2026-12-28',

  gist: [
    'A rate limiter is a counter problem wearing a distributed-systems costume. The interesting part is never "which algorithm" — it is where the counter lives, whether the check is atomic, and what happens when the counter store is unreachable.',
    'Default answer, stated in one breath: sliding window counter in Redis, incremented by a Lua script so check-and-increment is one atomic operation, evaluated at the API gateway before the request touches a service.',
    'The latency budget is the constraint that drives every choice. You are adding work to EVERY request, so a limiter that costs 20 ms has made the system worse no matter how exact its counting is. Single-digit milliseconds or it does not ship.',
  ],

  numbers: [
    { label: 'Limiter budget', value: '< 5 ms p99' },
    { label: 'Redis round trip', value: '~1 ms same-AZ' },
    { label: 'Redis ops/sec', value: '100–200k per node' },
    { label: 'Counter key size', value: '~50–100 B' },
    { label: 'Rule config reload', value: '< 30 s' },
    { label: 'Reject status', value: '429 + Retry-After' },
  ],

  sections: [
    {
      heading: 'Scope it in the first two minutes — ask these, do not assume',
      tone: 'good',
      points: [
        'WHAT IS THE LIMIT KEYED ON? User id, API key, IP, endpoint, tenant, or a tuple of several. This single answer determines cardinality, and cardinality determines whether the counters fit in memory. "100 req/min per user per endpoint" with 10M users and 50 endpoints is 500M potential keys — say that number out loud.',
        'HOW EXACT MUST IT BE? "Approximately 100" and "never more than 100" are different systems. Approximate buys you local counters and async sync; exact forces a single source of truth on the hot path. Most real limiters are protective, not billing-grade — push for approximate and say why.',
        'WHAT HAPPENS ON BREACH — reject, queue, or throttle? Rejecting with 429 is the default. Queuing turns a limiter into a scheduler and changes the whole design.',
        'FAIL OPEN OR FAIL CLOSED when the counter store is down? Ask it explicitly. Public API protecting a fragile backend → fail closed. Internal service where availability beats fairness → fail open. There is no universal answer and the interviewer wants to hear you pick one with a reason.',
        'Non-functional targets worth writing on the board: < 5 ms added p99 latency, limiter available at higher uptime than the service it protects, rule changes live within seconds without a deploy.',
      ],
    },
    {
      heading: 'The five algorithms — and when each is actually right',
      points: [
        'FIXED WINDOW COUNTER — one counter per key per window, INCR and compare. Cheapest possible, O(1) memory per key. Fatal flaw: burst at the boundary. A 100/min limit allows 200 requests across the 59th and 61st second. Fine for coarse abuse protection, wrong whenever the stated limit is a promise.',
        'SLIDING WINDOW LOG — store a timestamp per request in a sorted set, drop entries older than the window, count what remains. Perfectly exact, no boundary artifact. Cost: memory proportional to the LIMIT (100 req/min = 100 timestamps per key) and a ZREMRANGEBYSCORE on every call. Reach for it only when exactness is a hard requirement and limits are small.',
        'SLIDING WINDOW COUNTER — the interview default. Keep the current and previous fixed-window counts, weight the previous one by the fraction of it still inside the window: count = current + previous × overlap. Two integers per key, no boundary burst, bounded error of a few percent under uneven traffic. Say this phrase: "approximate sliding window, two counters, weighted overlap."',
        'TOKEN BUCKET — a bucket of capacity B refilled at rate R; each request takes a token. Stores just (tokens, last_refill_ts) and refills lazily on read, so there is no background timer. Allows controlled bursts up to B while holding the long-run average at R. The right answer when the requirement mentions bursts at all, and what most API gateways ship by default.',
        'LEAKY BUCKET — a FIFO queue drained at a constant rate. Smooths output completely, which is what you want in front of a downstream that cannot absorb spikes (a payment provider, a legacy mainframe). Cost: it adds queueing delay, so a request can be slow rather than rejected.',
        'PICKING OUT LOUD: "burst" in the prompt → token bucket. "No more than N" as a contract → sliding window log. Anything else → sliding window counter. Make the mapping explicit; interviewers score the reasoning, not the name.',
      ],
    },
    {
      heading: 'Where the limiter runs — this is the real design decision',
      points: [
        'API GATEWAY / EDGE (default) — the check happens before the request reaches any service. One place to configure, protects everything behind it, and rejected traffic never costs you a service hop. This is where you draw it unless there is a reason not to.',
        'MIDDLEWARE IN EACH SERVICE — per-service limits with knowledge the gateway lacks (which tenant owns the object, which plan tier this is). Costs duplicated logic and lets abusive traffic reach your fleet before dying.',
        'SIDECAR — library-free enforcement with per-service policy, standard in a service mesh. Same locality benefits as middleware, operationally heavier.',
        'LAYERED IS THE HONEST ANSWER: a crude IP-level limit at the CDN/edge to absorb volumetric abuse, the real per-user policy at the gateway, and a cheap in-process guard inside a service that must protect a scarce resource. Say each layer exists for a different threat.',
      ],
    },
    {
      heading: 'Making the counter correct under concurrency',
      tone: 'warn',
      points: [
        'GET-then-SET IS A RACE. Two gateway nodes read 99, both pass the check, both write 100 — the limit is breached and no log shows it. This is the same contention bug as the last-ticket problem and you should name it in those words.',
        'THE FIX: one atomic operation. Redis INCR returns the post-increment value, so a fixed window is INCR plus EXPIRE on first write. Anything with more logic (refill math, weighted overlap, reading the rule) goes in a LUA SCRIPT so the read, the decision, and the write happen in one shot on one shard.',
        'KEY DESIGN carries the sharding: rl:{user_id}:{endpoint}:{window_ts}. Hash-tag the part you want co-located so the key and anything the script touches land on the same Redis shard — a Lua script cannot span shards in cluster mode.',
        'ALWAYS SET A TTL, about two windows long. Without expiry the keyspace grows forever and the limiter eventually dies of memory, not of load. This is the single most common omission.',
        'HOT KEYS are the scaling limit, not total throughput. One enormous tenant hammering one key pins one shard regardless of how many you run. Mitigations worth naming: shard the counter into N sub-keys and sum them, or give the largest tenants dedicated capacity.',
        'CLOCK SKEW across gateway nodes shifts window boundaries. Derive window ids from the Redis server time inside the script, or accept a bounded error and say which you chose.',
      ],
    },
    {
      heading: 'Local counters vs central store — the throughput escape hatch',
      points: [
        'CENTRAL REDIS on every request is exact-ish and simple, and costs one ~1 ms round trip per request. Correct default, and fine to hundreds of thousands of req/sec.',
        'LOCAL-ONLY counters with the limit divided by node count need no network hop at all, but break the moment traffic is uneven across nodes or the fleet autoscales. Mention it, then reject it for a sticky-less load balancer.',
        'THE REAL ANSWER AT EXTREME SCALE is a hybrid: each node enforces locally against a leased slice of the budget and reconciles with the central store asynchronously every few hundred milliseconds. You trade a few percent of overshoot for removing Redis from the hot path. Frame it exactly that way — bounded inaccuracy purchased deliberately.',
        'A node holding a lease must behave when it cannot renew: drop to its last known slice and fail according to the policy you declared. Unrenewed leases that keep spending are how "approximate" becomes "unlimited."',
      ],
    },
    {
      heading: 'Dynamic rule configuration — the deep dive you were asked',
      tone: 'good',
      points: [
        'THE REQUIREMENT: limits change per tenant, per endpoint, and per plan tier, and they must take effect within seconds without redeploying the gateway. Hardcoded limits are an immediate fail on this question.',
        'STORE RULES AS DATA, NOT CODE: a rules table keyed by (scope, subject, endpoint, tier) with the algorithm, limit, window, and burst as columns, plus a version number on every row. A rule is a small, read-heavy record that changes rarely — the exact shape that wants a cache, not a database read per request.',
        'DISTRIBUTION: a control-plane service owns writes and publishes the rule set; every limiter node keeps the whole rule set IN PROCESS and refreshes it. Rules are tiny (thousands of rows, a few MB), so each node holding all of them is correct and makes the hot path a map lookup with zero network cost.',
        'PUSH FOR LATENCY, POLL FOR SAFETY: push changes over pub/sub (Redis pub/sub, a Kafka topic, or a watch on etcd/Consul) so propagation is sub-second, AND have every node poll the full snapshot on a 15–30 s timer as a backstop. Pub/sub drops messages silently; a node that missed one must not enforce last week\'s policy forever. Saying "push plus periodic full reconcile" is the senior answer here.',
        'VERSIONING AND ATOMIC SWAP: nodes fetch an immutable, versioned snapshot and swap the active pointer in one assignment. Never mutate the live rule map entry by entry — a half-applied rule set enforces a policy nobody ever authored. Log the active version on every node so you can prove what was enforced at a given moment.',
        'MATCHING PRECEDENCE must be defined, not emergent: most specific wins (tenant+endpoint > tenant > tier default > global default), with exactly one global default so there is never an unmatched request. Write the precedence order on the board.',
        'CHANGING A RULE MID-WINDOW: if a limit drops from 1000 to 100 and a key already counted 400, do you reject until the window rolls? State the choice. The defensible default is to apply new limits to new windows and let the current one drain, because retroactive tightening causes a surprise outage for a customer who did nothing wrong.',
        'SAFETY RAILS, because this is a config path with blast radius: validate on write (reject limit=0 unless explicitly a block), require a dry-run or shadow mode that logs what WOULD be rejected, roll out by percentage of traffic, and keep the previous version loaded so rollback is a pointer swap rather than a deploy.',
        'CACHE WHAT IS HOT, FALL BACK WHEN COLD: if a node has no snapshot at all (cold start, control plane down), serve the last snapshot from local disk, and only if that is missing fall back to the baked-in conservative default. Never fall back to "no limit."',
      ],
    },
    {
      heading: 'Dissection — the implicit decisions in this design',
      tone: 'good',
      points: [
        'DRILL THE WHY, NOT THE WHAT. For every component: what decision does it silently encode, what was the alternative and what specifically breaks under it, which requirement forced it, what does it cost, and what breaks first at 10×. A component no requirement forces is unjustified complexity — cut it.',
        'REDIS AS COUNTER STORE encodes: counters are tiny, hot, ephemeral, and tolerate loss, so sub-ms reads matter more than durability. Alternative Postgres makes every request a disk write plus a row lock and blows the 5 ms budget; in-memory-only breaks the moment there is a second node. Forced by: a limiter on every request with a < 5 ms budget. Costs: a hard dependency on Redis availability, which is exactly why fail-open/closed has to be decided in scoping. At 10×: a hot key pins one shard long before total throughput is a problem.',
        'LUA SCRIPT INSTEAD OF INCR encodes: the operation is read-then-write (refill math, weighted overlap, a rule read), not a bare increment. Alternative GET-then-SET is the last-ticket race — two nodes read 99, both pass, both write 100. Forced by: any algorithm past fixed-window being non-atomic by construction. Costs: keys must hash-tag onto one shard because Lua cannot span shards in cluster mode.',
        'SLIDING WINDOW COUNTER, NOT LOG encodes: a few percent error is acceptable because this is protective, not billing-grade. Alternative sliding window log is exact but its memory scales with the LIMIT rather than the key count. Forced by: "approximately 100" being accepted during scoping. Costs: a measurable overshoot you should state out loud rather than let them find.',
        'ENFORCED AT THE GATEWAY encodes: one config point, and rejected traffic must never cost a service hop. Alternatives: per-service middleware lets abuse reach the fleet and duplicates logic; a sidecar buys per-service policy at higher operational cost. Forced by: rejections having to be cheaper than acceptances — under attack the rejection path IS the system. Costs: the gateway lacks per-service context, which is what makes layered limits the honest answer.',
        'RULES CACHED IN PROCESS encodes: the rule set is a few MB, read-heavy and rarely written, so the hot path should be a map lookup with zero network cost. Alternative per-request rule read doubles the hops on every request. Forced by: limits changing within seconds with no redeploy. Costs: every node holds the whole set, so staleness becomes a real failure mode. At 10×: snapshot size, if rules ever go per-user instead of per-tier.',
        'PUSH PLUS PERIODIC POLL encodes: pub/sub is lossy and silent, so it cannot be the only path. Push-only means a node that missed a message enforces last week\u2019s policy forever; poll-only means 15–30 s lag on every change. Forced by: wanting sub-second propagation AND self-healing. Costs: two mechanisms to operate.',
        'VERSIONED IMMUTABLE SNAPSHOTS WITH AN ATOMIC POINTER SWAP encodes: a rule set must apply all-or-nothing. Alternative entry-by-entry mutation leaves a half-applied set enforcing a policy nobody authored. Forced by: correctness during propagation, plus being able to prove what was enforced when. Costs: memory for two snapshots — which also buys pointer-swap rollback.',
        '429 + RETRY-AFTER encodes: the client is over quota and the server is healthy. Alternative 503 tells clients and their retry logic the server is broken. Costs: it needs jitter guidance or you get a thundering herd exactly one window later.',
        'STORAGE MODEL, SAID OUT LOUD: the access pattern is a point read-modify-write on a tiny key at full request rate, with TTL-based expiry and no joins or ad-hoc queries — so Redis over Postgres. I give up durability and query flexibility; durability does not matter because the window expires in seconds, and anything I would want to query (allowed/rejected per rule version) goes to a separate metrics sink.',
        'UNJUSTIFIED-COMPLEXITY CHECK: leased local budgets, sub-key sharding and shadow mode are all conditional. None belongs in the base design unless a requirement forces it — the Redis hop being the bottleneck, a known whale tenant, rules changing on live traffic. Name them as escalations, not defaults.',
      ],
    },
    {
      heading: 'The response contract — cheap points, usually skipped',
      points: [
        'Reject with HTTP 429 Too Many Requests and a Retry-After header. 503 is wrong: it says the server is broken, not that the client is over quota.',
        'Return X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset on SUCCESSFUL responses too, so well-behaved clients can self-throttle instead of discovering the limit by being punished.',
        'Rejections must be cheaper than acceptances — no service call, no logging a full payload, no per-rejection database write. Under a volumetric attack the rejection path IS the system.',
        'Tell clients to back off with jitter. Synchronized retry after a uniform Retry-After produces a thundering herd exactly one window later.',
        'Emit metrics per rule version and per key prefix: allowed, rejected, and near-limit. "We tightened a limit and nobody noticed for a day" is a monitoring failure, not a limiter failure.',
      ],
    },
    {
      heading: 'Failure modes to volunteer before they ask',
      tone: 'warn',
      points: [
        'Redis unavailable → the fail-open/fail-closed decision you declared in scoping, implemented with a short timeout (single-digit ms) and a circuit breaker. A limiter that blocks on a dead dependency converts a degraded cache into a total outage.',
        'Keyspace growth without TTLs → memory exhaustion. Already named above; it is worth repeating because it kills real systems.',
        'Hot key pinning one shard → sub-key sharding or dedicated capacity for whales.',
        'Rule-set staleness after a dropped pub/sub message → the periodic full reconcile.',
        'NAT and shared IPs → an IP-keyed limit punishes an entire office or carrier. Key on identity wherever the caller is authenticated, and reserve IP limits for unauthenticated traffic only.',
        'Retry storms from clients that ignore Retry-After → defend with jittered backoff guidance plus a harsher second-tier limit for repeat offenders.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Exactness vs latency',
      a: 'Central store checked on every request: tight counting, ~1 ms per request, Redis on the hot path',
      b: 'Local counters with async reconcile: no hop, bounded overshoot of a few percent',
      pick: 'Central Redis by default; move to leased local budgets only once the request rate makes the hop the bottleneck, and name the overshoot you accepted',
    },
    {
      axis: 'Fail open vs fail closed',
      a: 'Fail open: service stays reachable when the limiter is blind, abuse gets through',
      b: 'Fail closed: protection holds, a limiter outage becomes a service outage',
      pick: 'Fail open for internal services where availability wins; fail closed in front of a fragile or expensive downstream. Decide in scoping, not when they poke at it',
    },
    {
      axis: 'Token bucket vs sliding window counter',
      a: 'Token bucket: allows bursts to capacity, two fields per key, lazy refill',
      b: 'Sliding window counter: smooth enforcement, no boundary burst, two counters per key',
      pick: 'Token bucket when the prompt mentions bursts or an API that should tolerate spikes; sliding window counter when the limit reads as a flat contract',
    },
    {
      axis: 'Rule distribution: push vs poll',
      a: 'Pub/sub push: sub-second propagation, silently loses messages',
      b: 'Periodic poll of a full snapshot: self-healing, 15–30 s of lag',
      pick: 'Both. Push for speed, poll for convergence. Versioned immutable snapshots with an atomic pointer swap on each node',
    },
  ],

  quickfire: [
    {
      q: 'One-line default design?',
      a: 'Sliding window counter in Redis, check-and-increment in a Lua script, enforced at the API gateway, rules cached in process and refreshed by push plus periodic reconcile.',
    },
    {
      q: 'Why is a fixed window not good enough?',
      a: 'Boundary bursts — a client can send the full limit at the end of one window and again at the start of the next, doubling the effective rate.',
    },
    {
      q: 'Why Lua instead of INCR?',
      a: 'Anything beyond a bare increment (refill math, weighted overlap, reading the rule) is read-then-write, which races across gateway nodes. The script makes it one atomic operation on one shard.',
    },
    {
      q: 'How do limits change without a deploy?',
      a: 'Rules are versioned rows owned by a control plane, cached in process on every node, pushed over pub/sub and reconciled on a 15–30 s poll, applied by swapping an immutable snapshot pointer.',
    },
    {
      q: 'A limit is lowered while a window is in flight — now what?',
      a: 'Apply new limits to new windows and let the current one drain. Retroactive tightening rejects a customer who was compliant a second ago.',
    },
    {
      q: 'What breaks first at scale?',
      a: 'A hot key, not total throughput. One large tenant pins a single shard; split the counter into sub-keys or give whales dedicated capacity.',
    },
    {
      q: 'Redis is down. What does the limiter do?',
      a: 'Whatever you declared in scoping, behind a few-millisecond timeout and a circuit breaker — never block on it.',
    },
    {
      q: 'Which status code and headers?',
      a: '429 with Retry-After, plus X-RateLimit-Limit / Remaining / Reset on successes so clients can self-throttle.',
    },
    {
      q: 'Why not key everything on IP?',
      a: 'NAT and carrier-grade NAT mean one IP is many users. Key on identity when authenticated; IP limits are for unauthenticated traffic only.',
    },
  ],
};
