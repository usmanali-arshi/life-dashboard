import type { DesignSheet } from '../types';

export const numbersToKnow: DesignSheet = {
  slug: 'numbers-to-know',
  title: 'Numbers to Know',
  kind: 'design',
  source: 'Hello Interview — Core Concepts',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know',
  tags: ['system-design', 'estimation', 'capacity', 'latency', 'hardware'],
  updated: '2026-12-21',

  gist: [
    'The failure this lesson exists to prevent is OVER-engineering from 2015 numbers. One modern box holds 512 GB to 24 TB of RAM and tens to hundreds of TB of local disk, so "we need to shard" is a conclusion you earn with arithmetic, never an opening move.',
    'Latency is a ladder, not a constant: under 1 ms inside an AZ, 1 to 2 ms across AZs in one region, 50 to 150 ms cross-region. Quote the rung that matches the hop you actually drew on the board.',
    'A number with no consequence attached is trivia. State the figure, then say in the same breath what it rules in or out: "that is 40 GB of hot data, which fits in RAM on a single instance, so I am not adding a cache tier yet."',
  ],

  numbers: [
    { label: 'High-memory instance (m6i.32xlarge)', value: '512 GB' },
    { label: 'Memory-optimized (x1e.32xlarge)', value: '4 TB' },
    { label: 'Largest instance (u-24tb1.metal)', value: '24 TB' },
    { label: 'Local SSD (i3en.24xlarge)', value: '60 TB' },
    { label: 'Local HDD (d3en.12xlarge)', value: '336 TB' },
    { label: 'Datacenter network, standard', value: '25 Gbps' },
    { label: 'Same AZ', value: '< 1 ms' },
    { label: 'Cross-AZ, same region', value: '1–2 ms' },
    { label: 'Cross-region', value: '50–150 ms' },
    { label: '1M requests/day', value: '≈ 12 rps' },
  ],

  sections: [
    {
      heading: 'The ceilings, and what each one rules out',
      tone: 'good',
      points: [
        'RAM: 512 GB on a standard high-memory instance, 4 TB memory-optimized, 24 TB at the top of the range. Consequence: a working set in the tens or low hundreds of GB is a single-instance problem. Say that out loud before anyone reaches for a cache tier.',
        'Local disk: around 60 TB of SSD, around 336 TB of HDD on one machine. Consequence: "100 TB of logs" is not automatically a distributed storage problem.',
        'Object storage: effectively unlimited, petabyte deployments are routine. Consequence: never spend interview time sizing blob storage. Spend it on the metadata store, which is the part that actually has a ceiling.',
        'Network: 25 Gbps is ordinary inside a datacenter, 50 to 100 Gbps on high-performance instances. Consequence: 25 Gbps is roughly 3 GB/s, so a fan-out that moves a few hundred MB/s is nowhere near the NIC and the bottleneck you are looking for is elsewhere.',
        'The lesson names the textbook rule it is arguing against: splitting a database at 100 GB. That threshold came from hardware that no longer exists.',
      ],
    },
    {
      heading: 'The latency ladder',
      points: [
        'Under 1 ms within an availability zone. 1 to 2 ms across AZs in the same region. 50 to 150 ms cross-region.',
        'The common tell is a flat "network call costs 100 ms" applied to a hop between two services you just drew inside one region. That is off by roughly two orders of magnitude and it inflates every budget downstream of it.',
        'Multi-AZ replication costs 1 to 2 ms per hop. That is cheap enough that synchronous replication across AZs is a reasonable default, and that is the sentence worth saying when durability comes up.',
        'Cross-region is the rung that changes designs. Once a write has to cross it, synchronous replication stops being free and the choice between strong and eventual consistency becomes a real one rather than a recital.',
        'Pair this with the per-hop figures from the caching sheet: Postgres read around 50 ms, Redis read around 1 ms, CDN edge 20 to 40 ms against 250 to 300 ms cross-continent.',
      ],
    },
    {
      heading: 'Arithmetic to do without pausing',
      points: [
        'A day is 86,400 seconds. Round it to 100,000 and every division becomes mental: 1M/day is about 12 rps, 100M/day about 1,200 rps, 1B/day about 12,000 rps.',
        'Peak is not average. Multiply the daily average by 2 to 3 for a normal diurnal curve, and say which multiplier you used.',
        '1 KB times 1M is 1 GB. 1 KB times 1B is 1 TB. Most storage estimates are one row size times one count, so get the row size honest and the rest is free.',
        'Read:write ratio drives the whole shape of the design. Pin it early, even as an assumption, because it decides whether caching or sharding is the conversation.',
        'Hot set, not total set. 10 TB of data with 40 GB read in a given hour is a 40 GB problem for the cache decision. State both numbers so the interviewer sees you separated them.',
      ],
    },
    {
      heading: 'Throughput figures the free lesson does not give',
      tone: 'warn',
      points: [
        'The per-technology sections of the Hello Interview page (caching, databases, application servers, message queues, the cheat sheet) are behind the paywall. The figures below are the usual order-of-magnitude numbers from elsewhere, not theirs. Treat them as ranges, and say "order of magnitude" when you use one.',
        'Redis, single instance: roughly 100k ops/sec, into the high hundreds of thousands with pipelining. A cache is almost never the bottleneck you are hunting.',
        'Postgres or MySQL on one modern node: roughly 5k to 15k writes/sec, reads an order of magnitude higher when they are served from the buffer pool. This is the number that decides sharding, so it is the one to defend.',
        'Kafka: roughly 100k+ messages/sec per broker for small messages, millions per second per cluster. Queues are rarely the constraint either, which is why over-provisioning them reads as reflex.',
        'Application server: a few thousand rps per instance for an interpreted runtime, tens of thousands for a compiled one. Long-lived connections are a different budget, hundreds of thousands per tuned node.',
        'SSD random read is on the order of 100 microseconds, NVMe sequential throughput on the order of GB/s. Disk is rarely the villain it was in the older numbers.',
      ],
    },
    {
      heading: 'How to deploy a number in the interview',
      tone: 'good',
      points: [
        'The move is always the same three beats: state the figure, do the one-line arithmetic, name the decision it settles. Figures that settle nothing are recitation and interviewers hear it that way.',
        'Example worth having ready: "200M daily reads is about 2,300 rps, times 3 at peak is 7,000. A single Postgres node serves that from cache, so I am keeping one primary and adding read replicas only when the replica lag conversation forces it."',
        'When you do not know a figure, give a range and the reasoning for the bound rather than a confident invented number. "Somewhere between 5k and 15k writes a second, so this is fine at 2k and a real problem at 50k" is a stronger answer than a precise wrong one.',
        'Round aggressively and say you are rounding. Nobody is checking your long division, they are checking whether the order of magnitude drives the next decision.',
        'If an estimate would not change the design, skip it. Ask yourself which decision it informs before you spend three minutes on it.',
      ],
    },
    {
      heading: 'Mistakes these numbers prevent',
      tone: 'warn',
      points: [
        'Premature sharding. Proposing a sharded cluster for a dataset that fits on one instance reads as a judgment gap, not as thoroughness.',
        'The flat 100 ms network reflex applied to an in-region hop, which inflates the latency budget and triggers caching nobody needed.',
        'Over-provisioning queues and workers for a write rate a single database handles comfortably.',
        'Sizing blob storage. It is unlimited for interview purposes, and the time belongs to the metadata store.',
        'Quoting a number with no consequence. The figure is not the answer; the decision it forces is the answer.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Shard now, or scale the single box first',
      a: 'Shard early: unbounded headroom, and the migration is never cheaper than it is today.',
      b: 'Vertical first: one node up to 24 TB of RAM, no cross-shard joins, no rebalancing, no hot-shard problem.',
      pick: 'Vertical until the arithmetic breaks. Name the number that would change your mind, usually sustained writes past roughly 10k/sec or a working set past a few TB, and move on.',
    },
    {
      axis: 'Cache tier, or more RAM on the primary',
      a: 'Redis in front: sub-millisecond reads, takes load off the primary, and it is the expected answer.',
      b: 'Bigger primary: no invalidation, no stampede, no second system to operate, and the buffer pool is already a cache.',
      pick: 'If the hot set fits in the primary buffer pool, say so and skip the cache. Add Redis when you can name the query rate and latency target it fixes.',
    },
    {
      axis: 'Multi-region, or one region plus a CDN',
      a: 'Multi-region: survives a region failure, puts writes near users, and costs 50 to 150 ms of replication lag plus a consistency decision.',
      b: 'Single region with edge caching: 20 to 40 ms reads at the edge, one write path, no conflict resolution.',
      pick: 'Single region until a requirement forces otherwise, which is usually a residency rule or a hard availability target. Read latency alone is a CDN problem, not a multi-region one.',
    },
  ],

  quickfire: [
    {
      q: 'How much data fits on one machine?',
      a: '512 GB of RAM standard, 4 TB memory-optimized, 24 TB at the extreme. 60 TB of local SSD, 336 TB of HDD. Most "at scale" datasets in an interview fit on one of these.',
    },
    {
      q: 'What latency for a service call in the same region?',
      a: 'Under 1 ms in the same AZ, 1 to 2 ms across AZs. 50 to 150 ms is cross-region only.',
    },
    {
      q: '1M requests a day is how many per second?',
      a: 'About 12. 100M/day is about 1,200. 1B/day is about 12,000. Then multiply by 2 to 3 for peak.',
    },
    {
      q: 'When do you actually shard?',
      a: 'When the write rate or the working set exceeds one node, roughly past 10k sustained writes a second or a few TB of hot data. Not at 100 GB, which is the outdated rule this lesson is arguing against.',
    },
    {
      q: 'How fast is the network inside a datacenter?',
      a: '25 Gbps on a standard instance, 50 to 100 Gbps on high-performance ones. Roughly 3 GB/s, which almost nothing in an interview design comes close to saturating.',
    },
    {
      q: 'What is the real failure mode this page warns about?',
      a: 'Over-engineering, not under-engineering. Old capacity assumptions produce premature sharding, inflated latency budgets, and queues nobody needed, and interviewers read that as a judgment gap.',
    },
  ],
};
