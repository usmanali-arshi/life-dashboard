import type { DesignSheet } from '../types';

export const capTheorem: DesignSheet = {
  slug: 'cap-theorem',
  title: 'CAP Theorem',
  kind: 'design',
  group: 'core-concepts',
  source: 'Hello Interview — Core Concepts',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem',
  tags: ['system-design', 'consistency', 'availability', 'requirements', 'tradeoffs'],
  updated: '2026-12-28',

  gist: [
    'Partition tolerance is not a choice — networks fail, and a distributed system has to keep working through it. So CAP collapses to one real question: when a partition happens, do you refuse the request or serve possibly-stale data?',
    'The decision test is one sentence: would it be catastrophic if users briefly saw inconsistent data? Yes → consistency. No → availability. Most systems are the second, and saying so confidently is the signal.',
    'This belongs in non-functional requirements, right after the functional ones are agreed — it is a flag you plant early and cash in during every later design decision. It is also one of the standing clarifying questions to front-load, not something to discover in minute 25.',
  ],

  numbers: [
    { label: 'The real choice', value: 'C or A (P is mandatory)' },
    { label: 'Where it belongs', value: 'NFRs, ~minute 3–5' },
    { label: 'Most systems land', value: 'AP / eventual' },
    { label: 'Cross-region sync write', value: '50–150 ms, which is why AP' },
  ],

  sections: [
    {
      heading: 'Definitions — state them precisely, they get graded',
      points: [
        'CONSISTENCY — every node sees the same data at the same time; after a write to one node, a read from any node returns the updated value. This is NOT the C in ACID, and the lesson flags the overlap as genuinely confusing. ACID consistency means a transaction leaves the database satisfying its constraints; CAP consistency is about replicas agreeing. Different ideas, same word.',
        'AVAILABILITY — every request to a non-failing node gets a response. It says nothing about the response being current.',
        'PARTITION TOLERANCE — the system keeps operating despite dropped messages or a network split between nodes.',
        'WHY P IS NOT OPTIONAL: network failures happen in any distributed system, so the system must handle them. "CA" is not a configuration you can choose; it is a single-node system. That is why the theorem reduces to C versus A under partition.',
      ],
    },
    {
      heading: 'The decision — one question, asked early',
      tone: 'good',
      points: [
        'ASK IT IN NON-FUNCTIONAL REQUIREMENTS, immediately after agreeing the functional ones: does this system prioritise consistency or availability? Front-load it with your other scoping questions rather than discovering it mid-design.',
        'THE TEST: "would it be catastrophic if users briefly saw inconsistent data?" Catastrophic → CP. Merely untidy → AP.',
        'THE CLOSING FORM OF THE SAME TEST: must every read reflect the most recent write? If you cannot name something that breaks when it does not, you are AP.',
        'SAY THE CONSEQUENCE, NOT THE LABEL. "Availability over consistency — a follower seeing a post two seconds late is fine, an error page is not" is a justified choice. "AP" on its own is a label.',
        'AND SAY IT ONCE, EARLY, THEN SPEND IT. Every later decision — async replication, read replicas, a queue, eventual counters — cashes in this flag. A design whose consistency model is never stated reads as unanchored.',
      ],
    },
    {
      heading: 'Which side each product lands on',
      points: [
        'CP — TICKET BOOKING: two people assigned the same seat is the canonical catastrophe. E-COMMERCE INVENTORY: overselling the last item. FINANCIAL AND STOCK TRADING: an order book and prices have to be accurate.',
        'AP — SOCIAL MEDIA: a stale profile picture for a few minutes harms nobody. CONTENT PLATFORMS (Netflix): a stale movie description. REVIEW SITES (Yelp): outdated restaurant hours.',
        'MOST SYSTEMS FALL ON THE AP SIDE. The lesson says so plainly. Defaulting to strong consistency everywhere is the common error, not the safe choice.',
        'THE PATTERN BEHIND THE EXAMPLES: CP shows up where two users can contend for one finite thing — a seat, the last unit, a price. If nothing is finite and contended, you are almost certainly AP. That also tells you exactly where the contention sheet applies.',
      ],
    },
    {
      heading: 'It is per-feature, not per-system',
      tone: 'good',
      points: [
        'THE ADVANCED MOVE: one system can want both, and saying which parts want which is a stronger answer than picking a side for the whole design.',
        'TICKETMASTER — strong consistency for booking a seat, availability for browsing event details.',
        'TINDER — consistency for matching, availability for viewing profiles.',
        'THE GENERALISATION: the write path that touches a contended resource wants CP; the read paths around it want AP. Scope the strong guarantee to the narrowest path that needs it, and say that you are scoping it — unscoped strong consistency is the thing that ruins availability everywhere else.',
        'This is also how to answer "but you said AP earlier" — you did not contradict yourself if you named the boundary.',
      ],
    },
    {
      heading: 'The consistency spectrum — past the binary',
      points: [
        'STRONG — reads always reflect the latest write. Most expensive. Bank balances.',
        'CAUSAL — related events appear in the same order everywhere: a comment never shows up before the post it replies to.',
        'READ-YOUR-OWN-WRITES — a user immediately sees their own update while others may still see the old value. Extremely common in social products, and usually the right answer when someone objects "but I must see my own post immediately."',
        'EVENTUAL — converges over time, temporarily inconsistent. DNS is the example. This is the default for most distributed databases and what you have implicitly chosen the moment you pick availability.',
        'KNOWING THE MIDDLE OF THIS LIST IS THE SIGNAL. "Eventual, but read-your-own-writes for the author" answers the objection before it lands and shows the choice was deliberate rather than a default.',
      ],
    },
    {
      heading: 'What each choice forces in the design',
      points: [
        'CP IMPLIES one of: distributed transactions such as two-phase commit, which cost complexity and latency, or a single-node database, which is simpler but caps scalability. Technologies: PostgreSQL, MySQL, Google Spanner, DynamoDB in strong consistency mode.',
        'AP IMPLIES asynchronous replication — multiple read replicas, and change data capture to propagate changes. Technologies: Cassandra, DynamoDB multi-AZ, Redis clusters.',
        'MANY MODERN DATABASES ARE CONFIGURABLE, so "DynamoDB" is not itself an answer — DynamoDB in strong consistency mode and DynamoDB multi-AZ are opposite sides of this choice. Name the mode, not just the product.',
        'THE CONSEQUENCE CHAIN WORTH SAYING: AP means replicas lag, which means read-your-writes needs handling, which means either sticky routing to the primary for the author or a client-side cache of their own write. Naming the second-order effect is what separates a stated model from a designed one.',
      ],
    },
    {
      heading: 'Which requirement forces this choice',
      tone: 'good',
      points: [
        'PARTITION TOLERANCE IS FORCED BY BEING DISTRIBUTED AT ALL. Nothing to decide. If someone offers you "CA," they are describing one machine.',
        'CP IS FORCED BY A BUSINESS INVARIANT, never by preference: money, inventory, bookings, an order book — somewhere two users can claim one finite thing and the system must not let both win. If you cannot name the invariant, CP is not forced.',
        'AP IS THE DEFAULT, forced in practice by an availability target plus geography: a synchronous cross-region write is 50–150 ms, which most consumer latency budgets cannot absorb. The requirement that forces AP is usually a latency number, not a philosophical stance.',
        'READ-YOUR-OWN-WRITES IS FORCED BY the author seeing their own action — a post, a profile edit, a comment. It is a narrow exception to eventual consistency and costs sticky routing or a client-side cache, not a change of database.',
        'CAUSAL CONSISTENCY IS FORCED BY ordering that users can perceive: replies after posts, edits after creates. Eventual alone permits an order that looks like a bug.',
        'STRONG CONSISTENCY ACROSS THE WHOLE SYSTEM IS FORCED BY essentially nothing. Scope it to the contended write path. Unscoped, it buys you two-phase commit or a single node, and gives up the availability the rest of the product needed.',
        'THE ESCALATION QUESTION: what specifically breaks if a read is two seconds stale? A named breakage forces CP on that path. "It would feel wrong" does not.',
      ],
    },
    {
      heading: 'How candidates lose points here',
      tone: 'warn',
      points: [
        'Conflating CAP consistency with ACID consistency. Different ideas; the lesson names this as the confusing part.',
        'Treating partition tolerance as a third option, or claiming a "CA system."',
        'Picking one side for the entire design when the product plainly wants both — booking versus browsing.',
        'Defaulting to strong consistency everywhere. Most systems tolerate eventual, and over-asking for strong is the more common error by far.',
        'Stating the letters without the consequence. "AP" is a label; "a follower sees the post two seconds late, which is fine" is a design decision.',
        'Naming a configurable database as if it settled the question. DynamoDB sits on both sides depending on mode.',
        'Discovering the consistency model in minute 25. It is a non-functional requirement and a standing clarifying question — it belongs at the start, where it can anchor everything after it.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Consistency vs availability under partition',
      a: 'CP: refuse the request rather than serve stale data — correctness preserved, some users get errors',
      b: 'AP: always answer, possibly with stale data — no errors, temporary disagreement between replicas',
      pick: 'AP by default; CP only where a business invariant (money, inventory, bookings) makes brief inconsistency catastrophic — and scoped to that path alone',
    },
    {
      axis: 'Whole-system vs per-feature choice',
      a: 'One model everywhere: simpler to explain and to operate',
      b: 'Per-feature: strong on the contended write, eventual on the reads around it',
      pick: 'Per-feature, and say where the boundary is. It is the stronger answer and it pre-empts "but you said AP earlier"',
    },
    {
      axis: 'Eventual vs read-your-own-writes',
      a: 'Plain eventual: cheapest, but an author may not see their own post',
      b: 'Read-your-own-writes: sticky routing to the primary, or a client-side cache of the write',
      pick: 'Eventual with read-your-own-writes for the author. It answers the obvious objection at a cost far below strong consistency',
    },
    {
      axis: 'Distributed transaction vs single node (for CP)',
      a: 'Two-phase commit: scales across shards, costs latency, complexity and fragility',
      b: 'Single-node database: simple and genuinely correct, caps scalability',
      pick: 'Avoid the problem first — co-locate the contended data so one node owns the invariant. Reach for 2PC only when co-location is impossible',
    },
  ],

  quickfire: [
    {
      q: 'What is the actual choice CAP presents?',
      a: 'Consistency or availability when a partition occurs. Partition tolerance is mandatory in any distributed system, so it is not one of the three options.',
    },
    {
      q: 'Is CAP consistency the same as ACID consistency?',
      a: 'No. ACID consistency means a transaction leaves constraints satisfied; CAP consistency means all replicas return the same value. Same word, different ideas.',
    },
    {
      q: 'How do you decide in an interview?',
      a: 'Ask whether it would be catastrophic for users to briefly see inconsistent data. Equivalently: must every read reflect the most recent write? If nothing breaks when it does not, choose availability.',
    },
    {
      q: 'Where in the interview does this go?',
      a: 'Non-functional requirements, right after the functional ones — and front-loaded as one of your standing clarifying questions, not discovered mid-design.',
    },
    {
      q: 'Which systems want CP?',
      a: 'Ticket booking, e-commerce inventory, financial and trading systems — anywhere two users can claim one finite thing.',
    },
    {
      q: 'Can one system be both?',
      a: 'Yes, and saying so is the stronger answer. Ticketmaster: strong for booking, available for browsing. Tinder: consistent for matching, available for profiles.',
    },
    {
      q: 'Name the consistency models between strong and eventual.',
      a: 'Causal (related events ordered the same for everyone) and read-your-own-writes (you see your update immediately, others may not).',
    },
    {
      q: 'What does choosing AP commit you to?',
      a: 'Asynchronous replication — read replicas and CDC — and handling read-your-own-writes for the author. Cassandra, DynamoDB multi-AZ, Redis clusters.',
    },
    {
      q: 'Most common mistake?',
      a: 'Defaulting to strong consistency everywhere. Most systems tolerate eventual, and over-asking for strong costs availability the product needed.',
    },
  ],
};
