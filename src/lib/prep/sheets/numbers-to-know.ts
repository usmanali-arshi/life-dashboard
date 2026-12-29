import type { DesignSheet } from '../types';

export const numbersToKnow: DesignSheet = {
  slug: 'numbers-to-know',
  title: 'Numbers to Know',
  kind: 'design',
  group: 'core-concepts',
  source: 'Hello Interview — Core Concepts',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know',
  tags: ['system-design', 'estimation', 'capacity', 'latency', 'hardware'],
  updated: '2026-12-28',

  gist: [
    'The failure this lesson exists to prevent is OVER-engineering from stale numbers. Quoting 2015 or 2020 capacity is the clearest tell that a candidate has read books but not run systems, and it leads to premature sharding, queues nobody needed, and latency budgets inflated by an order of magnitude.',
    'Latency is a ladder, not a constant: under 1 ms inside an AZ, 1 to 2 ms across AZs in one region, 50 to 150 ms cross-region. Quote the rung that matches the hop you actually drew.',
    'A number with no consequence attached is trivia. State the figure, do the one-line arithmetic, then name the decision it settles: "that is 100 GB, so one Postgres instance, and I am not sharding."',
  ],

  numbers: [
    { label: 'High-memory instance (m6i.32xlarge)', value: '512 GiB' },
    { label: 'Memory-optimized (x1e.32xlarge)', value: '4 TB' },
    { label: 'Largest instance (u-24tb1.metal)', value: '24 TB' },
    { label: 'Local SSD (i3en.24xlarge)', value: '60 TB' },
    { label: 'Local HDD (d3en.12xlarge)', value: '336 TB' },
    { label: 'Datacenter network', value: '25 Gbps' },
    { label: 'Same AZ', value: '< 1 ms' },
    { label: 'Cross-AZ, same region', value: '1–2 ms' },
    { label: 'Cross-region', value: '50–150 ms' },
    { label: 'Cache throughput, per instance', value: '100–200k ops/s' },
    { label: 'DB writes, single node', value: '10–20k TPS' },
    { label: 'DB reads, single node', value: 'up to 50k TPS' },
    { label: 'Kafka, per broker', value: '~1M msgs/s' },
    { label: 'Connections per app server', value: '100k+' },
    { label: '1M requests/day', value: '≈ 12 rps' },
  ],

  sections: [
    {
      heading: 'Hardware ceilings, and what each one rules out',
      tone: 'good',
      points: [
        'RAM: 512 GiB with 128 vCPUs on a standard high-memory instance, 4 TB memory-optimized, 24 TB at the top. Consequence: a working set in the tens or low hundreds of GB is a single-machine problem, and plenty of workloads that once needed a distributed system no longer do.',
        'Local disk: around 60 TB of SSD, around 336 TB of HDD on one machine. Object storage is effectively unlimited, petabyte deployments are routine. Consequence: storage is rarely the binding constraint any more, so never spend interview minutes sizing blob storage. Size the metadata store instead.',
        'Network: 25 Gbps is common inside a datacenter, 50 to 100 Gbps on high-performance instances. Bandwidth across AZs in a region is capped only by the instance itself. Consequence: 25 Gbps is roughly 3 GB/s, which almost nothing you draw in an interview comes close to saturating.',
        'The lesson names the textbook rule it is arguing against: splitting a database at 100 GB, or avoiding large in-memory objects. Both came from hardware that no longer exists.',
      ],
    },
    {
      heading: 'The latency ladder',
      points: [
        'Under 1 ms within an availability zone. 1 to 2 ms across AZs in the same region. 50 to 150 ms cross-region. These are predictable enough to design against.',
        'The common tell is a flat "network call costs 100 ms" applied to a hop between two services inside one region. That is off by two orders of magnitude and it inflates every budget downstream.',
        'Cross-AZ at 1 to 2 ms is cheap enough that synchronous replication across AZs is a reasonable default. That is the sentence to have ready when durability comes up.',
        'Cross-region is the rung that changes designs. Once a write must cross it, synchronous replication stops being free and the consistency choice becomes real rather than recited.',
      ],
    },
    {
      heading: 'Caching: 1 TB of memory, ~1 ms, 100k+ ops/sec',
      points: [
        'Memory: up to about 1 TB on memory-optimized instances. Latency: reads under 1 ms in-region, writes under 1 ms same-AZ and 1 to 2 ms cross-AZ. Throughput: 100k to 200k+ ops/sec per instance on modern ElastiCache Redis nodes, reads and writes roughly equal for simple operations.',
        'Scale triggers: dataset approaching 1 TB, sustained 100k+ ops/sec, or a read requirement consistently under 0.5 ms. Hit rate falling under 80%, or visible cache churn, is the other signal.',
        'The strategic consequence: you can usually cache the entire dataset rather than engineer a selective caching scheme. Brute force here costs less than the engineering time that partial caching burns.',
        'The counterintuitive part worth saying: when a cache does need scaling, the bottleneck is operations per second or network bandwidth, not memory size.',
        'Why cap around 1 TB when instances go to 24 TB? Two reasons the authors give in the comments: huge instances get hard to back up, replicate and recover, and Redis is single-threaded, so you hit CPU before memory and shard to buy cores. Either one is a strong answer if an interviewer pushes.',
      ],
    },
    {
      heading: 'Databases: 64 TiB, 10–20k writes/sec, 50k reads/sec',
      points: [
        'Storage: up to 64 TiB on most engines, 256 TiB on Aurora. Latency: 1 to 5 ms reads from cache, 5 to 30 ms from disk, 5 to 15 ms commit latency on writes. Throughput: up to 50k read TPS and 10 to 20k write TPS single-node, with 5 to 20k concurrent connections.',
        'Shard triggers, in the order they actually bite: sustained writes past 10k TPS, dataset approaching 50 TiB, uncached reads needing under 5 ms, geographic distribution, or backup windows stretching into hours.',
        'That last one matters more than candidates expect. Operational concerns, not raw performance, are often what forces the split, and naming that reads as experience.',
        'A single instance is not a single point of failure. You still run a primary with read replicas and multi-AZ failover. Replication for availability and partitioning for scale are separate decisions, and conflating them is a common slip.',
        'Systems serving millions or even tens of millions of users frequently run on one well-tuned database. Do the arithmetic before you explain your shard key.',
      ],
    },
    {
      heading: 'Application servers: CPU binds first, not memory',
      points: [
        '100k+ concurrent connections per instance when tuned, 8 to 64 cores, 64 to 512 GB of RAM as standard with multi-TB available, 25 Gbps of network, and tens of seconds to minutes of startup time for a containerised app.',
        'Scale horizontally when CPU sits above 70 to 80%, memory trends above 70 to 80%, latency breaches the SLA, or connections approach 100k per instance.',
        'CPU is almost always the first bottleneck, not memory or connection count. So local caching, in-memory computation and session handling on the box are worth reaching for rather than avoiding, even though stateless services are the default.',
        'Startup in tens of seconds makes autoscaling a real alternative to over-provisioning. Say which one you are choosing and why.',
      ],
    },
    {
      heading: 'Message queues: ~1M msgs/sec per broker, 1–5 ms',
      points: [
        'Throughput up to 1 million messages/sec per broker, 1 to 5 ms end-to-end in-region, messages from 1 KB to 10 MB handled efficiently, up to 50 TB per broker, retention measured in weeks or months.',
        'Scale triggers: approaching 800k messages/sec per broker, partition count nearing 200k per cluster, consumer lag that keeps growing, or a cross-region redundancy requirement.',
        'The design consequence is the interesting part: at sub-5 ms, a queue can sit inside a synchronous request flow. You get guaranteed delivery and decoupling without forcing the API to be async, as long as there is no backlog.',
        'But a queue still has to earn its place. Guaranteed delivery through downstream failure, event sourcing, write spikes past what the database can absorb, or producer/consumer decoupling. Buffering a write rate the database handles comfortably is not a reason.',
      ],
    },
    {
      heading: 'The three mistakes this lesson is built around',
      tone: 'warn',
      points: [
        'PREMATURE SHARDING, the big one. Their worked example: Yelp with 10M businesses at about 1 KB each is 10 GB, and 100 GB even after 10x for reviews. Why shard that? A LeetCode leaderboard at 100k competitions times 100k users times roughly 40 bytes is 400 GB, which still fits in one cache.',
        'OVERESTIMATING SSD LATENCY. An indexed row lookup is sub-millisecond to a few milliseconds. Candidates add a cache layer to fix latency that was never slow. Caching an expensive query is still right; caching a simple indexed lookup is infrastructure for nothing.',
        'OVER-ENGINEERING FOR WRITE THROUGHPUT. 5k writes/sec gets a message queue bolted on when a well-tuned Postgres handles 20k+ simple writes/sec. What actually limits write capacity is complex multi-table transactions, write amplification from too many indexes, cascading updates, and reads competing with writes. Name those instead of the raw number.',
        'Before adding a queue, the cheaper moves are batching writes, fixing the schema and indexes, connection pooling, and async commits for anything non-critical.',
      ],
    },
    {
      heading: 'Which requirement forces this choice',
      tone: 'good',
      points: [
        'THIS SHEET EXISTS TO STOP YOU ADDING INFRASTRUCTURE NOTHING ASKED FOR. Every escalation below is justified by a number you computed, not a pattern you remember. The question before every box you draw: which number I just computed forces this? If the answer is "none, this is what these systems usually have," cut it.',
        'SHARD THE DATABASE only at > 10k write TPS, ~50 TiB, uncached reads needing < 5 ms, geo distribution, or backups becoming impractical. Until then: one primary plus read replicas with multi-AZ failover. Reaching early is the classic mistake — Yelp-sized data is 10–100 GB, and sharding at 100 GB buys operational pain and cross-shard queries for nothing.',
        'ADD READ REPLICAS when read TPS approaches ~50k or reads start competing with writes. Until then a single instance with the right index is fine. Replication is for HA and read scale; partitioning is for write scale — separate decisions, do not conflate them.',
        'ADD A CACHE when the query is genuinely expensive or hit-rate/latency targets demand it. Until then, an indexed row lookup is sub-ms to a few ms. Caching a simple indexed lookup is infrastructure for nothing.',
        'SHARD THE CACHE on ops/sec or bandwidth (~100–200k ops/sec per instance) or Redis CPU — NOT memory. Sharding buys cores, not space. Brute-forcing the whole dataset into cache costs less than engineering selective-caching logic.',
        'ADD A QUEUE for delivery guarantees through downstream failure, event sourcing, spikes past ~20k WPS, or genuine decoupling. Not to buffer 5k WPS — tuned Postgres does 20k+ simple writes/sec. Cheaper first moves: batch writes, fix schema and indexes, connection pooling, async commits for non-critical writes.',
        'AUTOSCALE APP SERVERS on CPU > 70–80%, because CPU binds first — not memory, not connection count. Startup in tens of seconds makes autoscaling a real alternative to over-provisioning, but scale on the metric that actually binds.',
        'GO MULTI-REGION only for a stated latency number one region cannot hit, data residency, or regional failover as an explicit requirement. Until then: one region plus a CDN for static assets. Cross-region is 50–150 ms and forces async replication and eventual consistency on every global feature.',
        'SAY IT AS A SENTENCE: "100M events/day is about 1,200 rps average, call it 3,600 at peak — that is comfortably one primary with replicas, so I am not sharding. At 10× I would revisit, and the trigger would be write TPS, not data size."',
        'THE REAL FAILURE MODE IS OVER-ENGINEERING, NOT UNDER-ENGINEERING. That is the whole point of the lesson.',
      ],
    },
    {
      heading: 'Estimation arithmetic to do without pausing',
      points: [
        'A day is 86,400 seconds. Round to 100,000 and the division is mental: 1M/day is about 12 rps, 100M/day about 1,200 rps, 1B/day about 12,000 rps.',
        'Peak is not average. Multiply by 2 to 3 for a normal daily curve, and say which multiplier you used.',
        '1 KB times 1M is 1 GB. 1 KB times 1B is 1 TB. Most storage estimates are one row size times one count, so get the row size honest and the rest is free.',
        'Hot set, not total set. 10 TB stored with 40 GB read in an hour is a 40 GB cache decision. State both numbers so the interviewer sees you separated them.',
        'Pin the read:write ratio early, even as an assumption. It decides whether this is a caching conversation or a sharding one.',
      ],
    },
    {
      heading: 'How to deploy a number, and what not to bother with',
      tone: 'good',
      points: [
        'Three beats every time: state the figure, do the arithmetic out loud, name the decision it settles. A figure that settles nothing is recitation and it sounds like it.',
        'Worked example to have ready: "200M daily reads is about 2,300 rps, times 3 at peak is 7,000. A single node does 50k read TPS, so one primary with replicas, and I am not sharding until writes approach 10k TPS."',
        'When you do not know a figure, give a range and the bound that matters: "10 to 20k writes a second, so fine at 2k and a real problem at 50k." Stronger than a confident wrong number.',
        'These are well-tuned typical values, not hard limits, and cloud offerings move. Say "order of magnitude" and nobody will argue the second digit.',
        'Skip cost arithmetic. Interviewers are not testing pricing tables, and accurate costs need precision the rest of the estimate does not have. Gross waste still gets flagged, so stay sane about it without memorising anything.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Shard now, or scale the single box first',
      a: 'Shard early: unbounded headroom, and the migration is never cheaper than it is today.',
      b: 'Vertical first: 64 TiB on one engine, no cross-shard joins, no rebalancing, no hot shard.',
      pick: 'Vertical until the arithmetic breaks. The thresholds to quote are 10k write TPS or roughly 50 TiB, and operational pain such as backup windows often arrives before either.',
    },
    {
      axis: 'Cache tier, or let the database serve it',
      a: 'Redis in front: sub-millisecond reads at 100k+ ops/sec, and it takes load off the primary.',
      b: 'No cache: an indexed row lookup is already a few milliseconds, with no invalidation and no second system.',
      pick: 'Cache expensive queries, not simple indexed lookups. If you add one, cache the whole dataset rather than building selective logic, since 1 TB of memory is available.',
    },
    {
      axis: 'Queue the writes, or write straight through',
      a: 'Queue: absorbs spikes, survives downstream failure, decouples producers from consumers, and at 1 to 5 ms it can still sit in a synchronous path.',
      b: 'Direct writes: one fewer system, no consumer lag to monitor, no backlog to reason about.',
      pick: 'Direct until writes approach what the database can take, around 20k WPS for Postgres on simple writes. Add a queue for delivery guarantees or event sourcing, not to buffer 5k WPS.',
    },
  ],

  quickfire: [
    {
      q: 'How much data fits on one machine?',
      a: '512 GiB of RAM standard, 4 TB memory-optimized, 24 TB at the extreme. 60 TB of local SSD, 336 TB of HDD. A database instance holds 64 TiB, Aurora 256 TiB.',
    },
    {
      q: 'What latency for a service call in the same region?',
      a: 'Under 1 ms in the same AZ, 1 to 2 ms across AZs. 50 to 150 ms is cross-region only.',
    },
    {
      q: 'When do you actually shard?',
      a: 'Sustained writes past 10k TPS, data approaching 50 TiB, uncached reads needing under 5 ms, geographic distribution, or backup windows turning impractical. Not at 100 GB.',
    },
    {
      q: 'How fast is a single database node?',
      a: 'Up to 50k read TPS and 10 to 20k write TPS, 1 to 5 ms cached reads, 5 to 15 ms commit latency, 5 to 20k connections. A tuned Postgres takes 20k+ simple writes/sec.',
    },
    {
      q: 'Why cap a Redis instance near 1 TB when boxes go to 24 TB?',
      a: 'Backup, replication and recovery get impractical at that size, and Redis is single-threaded, so you hit CPU before memory. Sharding there buys cores, not space.',
    },
    {
      q: 'When does a message queue earn its place?',
      a: 'Guaranteed delivery through downstream failure, event sourcing, spikes past database capacity (above roughly 20k WPS for one Postgres), or decoupling. Not for 5k WPS.',
    },
    {
      q: 'What actually limits write throughput, if not the raw number?',
      a: 'Complex transactions across tables, write amplification from excessive indexes, cascading updates, and heavy concurrent reads. Fix those before adding infrastructure.',
    },
    {
      q: 'What is the real failure mode this page warns about?',
      a: 'Over-engineering, not under-engineering. Stale capacity numbers produce premature sharding, inflated latency budgets, and queues nobody needed, and interviewers read that as a judgment gap.',
    },
  ],
};
