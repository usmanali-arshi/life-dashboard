import type { DesignSheet } from '../types';

export const contention: DesignSheet = {
  slug: 'contention',
  title: 'Dealing with Contention',
  kind: 'design',
  group: 'core-concepts',
  source: 'Hello Interview — Patterns',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/patterns/dealing-with-contention',
  tags: ['system-design', 'contention', 'locking', 'concurrency', 'transactions'],
  updated: '2026-12-28',

  gist: [
    'Every problem on this page is one bug: a lost update. Read, decide, write, with a gap in the middle where someone else reads the value you are about to invalidate. Both requests think they won the same seat.',
    'Every fix is one move: compare-and-set. Make the write conditional on nothing having changed since you read. Conditional writes, locks, version columns and SERIALIZABLE are the same idea with more coordination bolted on as the gap you must protect gets wider.',
    'The guard has to cover the thing people are actually fighting over. A seat COUNTER can answer "is a ticket left". Only the seat ROW can answer "is THIS ticket left". Your job is to make the contended resource a single addressable cell the store can check as it writes.',
  ],

  sections: [
    {
      heading: 'The race, concretely',
      points: [
        'One seat left. Alice and Bob both SELECT the count, both see 1, both pass the check in application code, both UPDATE. The count goes to minus one, two cards are charged, two people have Row 5 Seat 12.',
        'The bug is not the UPDATE. It is that the read and the write are two steps, and the world can change between them. Microseconds in memory, milliseconds over a network, and that is enough.',
        'It gets worse with scale, not better: 10k concurrent users on one resource turn a tiny window into constant collisions, and eventually the coordination has to span nodes.',
        'Say the words "lost update" and "read-modify-write" out loud. Naming the failure precisely is most of what the interviewer is listening for.',
      ],
    },
    {
      heading: '1. Conditional writes: the default, reach here first',
      tone: 'good',
      points: [
        'Push the check into the write: UPDATE concerts SET available_seats = available_seats - 1 WHERE concert_id = ? AND available_seats > 0. One statement, no lock, already safe.',
        'Why it is safe: the database will not let two updates touch the same row at once. The loser waits, then re-evaluates the WHERE against the row the winner left behind, and matches zero rows.',
        'THE TRAP: zero rows matched is not an error. The statement succeeded and did nothing, so it will not roll back a transaction. Run the follow-up INSERT unconditionally and you create a ticket for a seat nobody got. Gate it on the affected row count, or feed the INSERT from the UPDATE with a CTE and RETURNING.',
        'Guard the right thing. With 20 seats left, two buyers both decrement past the > 0 check and both write a ticket for A15. The count is perfectly accurate and the seat is sold twice. Give each seat its own row and aim the same conditional write at it: SET status = sold WHERE seat = A15 AND status = available. The counter becomes derived data.',
        'The WHERE clause is just how SQL spells compare-and-set. Same move: DynamoDB ConditionExpression, Redis SET NX, Cassandra lightweight transaction, HTTP If-Match.',
        'The limit: the database can only enforce a rule it can read in a WHERE clause.',
      ],
    },
    {
      heading: '2. Pessimistic locking: when the decision lives in your code',
      points: [
        'A group of four wants adjacent seats. Finding a contiguous block is not a predicate, it is application logic between the read and the write, so the two cannot collapse into one statement.',
        'SELECT ... FOR UPDATE locks every row the select returns. You decide while they are held still, write, and commit. A second group running the same query waits, then picks from what is left.',
        'Same shape for any read-decide-write where the decision is not a predicate: checking a balance against a daily limit, reading stock across several items before claiming a bundle.',
        'FAILURE ONE, locking too much for too long. You locked every open seat in the section to claim four. Lock a whole table and every writer serializes. Worst offender is slow I/O: a payment call inside the transaction makes every other buyer wait on a third party. Do that work before you take the lock or after you release it.',
        'FAILURE TWO, deadlock from inconsistent ordering. Two transfers grabbing the same two accounts in opposite orders wait on each other forever. Fix is ordered locking: sort the resources by a deterministic key and always acquire in that order, globally, not "lock the initiator first". The database detects the cycle and kills one, so treat the error as retryable.',
        'The real cost: every transaction pays the locking overhead, including the overwhelming majority that were never going to collide.',
        'If the logic ever simplifies back to something one WHERE clause can express, drop the lock. Do not pay for a lock you do not need.',
      ],
    },
    {
      heading: '3. Optimistic concurrency: same gap, opposite bet',
      points: [
        'Assume conflicts are rare. Let everyone proceed and catch the collision at write time instead of blocking to prevent it. Under low contention you skip the locking overhead entirely.',
        'Mechanism: the row carries a value that changes on every write. Read it, do the work, then write WHERE version = what_you_read, and bump it. Someone beat you, the version moved, your update matches zero rows, and that is your retry signal.',
        'Same trap as conditional writes: zero rows is not an error. Check the affected count and roll back, or the follow-up insert runs anyway.',
        'On conflict you can re-read and retry with the fresh version, or tell the user it sold out. Bound the retries so a hot row cannot spin forever.',
        'ABA PROBLEM: reusing a business value as the version. review_count is 100 when you read it, a review is deleted and another arrives, it is 100 again at write time, and your equality check silently clobbers the update in between. Only reuse a business value that moves one way, such as an ever-increasing auction bid. A dedicated always-incrementing counter is the safe default.',
        'Without a version column, the fallback is putting every field you read into the WHERE clause. Clunkier, but it catches the round trip. Some databases expose a built-in row version, such as Postgres xmin.',
        'Same idea elsewhere: HTTP ETags with If-Match and a 412, etcd revisions, a DynamoDB version attribute.',
      ],
    },
    {
      heading: '4. Isolation levels: the conflict with no shared row',
      tone: 'warn',
      points: [
        'WRITE SKEW. Two engineers are on call and the rule is that at least one must be. Both feel ill, both read the schedule, each sees the other still on, each removes only themselves. Both commits are individually valid. Nobody is on call.',
        'Notice why the first three tools miss it: Alice and Bob write to DIFFERENT rows. There is no shared row to lock, version, or guard. The conflict is in what they read to decide.',
        'The four levels: READ UNCOMMITTED (sees uncommitted work, rarely used), READ COMMITTED (Postgres default), REPEATABLE READ (MySQL default), SERIALIZABLE. These are options, not a ladder you climb.',
        'Only SERIALIZABLE catches write skew, REPEATABLE READ included. It guarantees a result equal to some one-at-a-time order, and the double-resignation matches none, so one transaction aborts with a serialization error and your app retries.',
        'It is the most expensive option: the database tracks read-write dependencies, and every abort throws away work. It can cover the earlier gaps too, but locking or OCC gets you there cheaper, so save it for conflicts that genuinely span rows.',
        'Relational only in practice. Most NoSQL and distributed stores have no true SERIALIZABLE, so there the move is the cheaper one anyway: materialize the invariant onto a single cell, such as a count on the team row or a FOR UPDATE on that row, and you are back to same-row contention the earlier tools handle well.',
      ],
    },
    {
      heading: '5. Distributed locks: when the hold outlives the transaction',
      points: [
        'Everything above lives inside one database transaction, and a database lock dies with it. Ticketmaster holding your seat for ten minutes while you type card details cannot work that way: FOR UPDATE would pin a connection for ten minutes and is invisible to your other stateless servers.',
        'So stop holding the lock as a transaction and start holding it as DATA: a record of who holds it and when the hold expires, readable by any server, outliving any single transaction. That is a lease.',
        'REDIS WITH TTL. SET with NX plus an expiry, atomic, self-cleaning, no cleanup job. NX is the critical flag or a second process overwrites an existing lock. Caveat worth volunteering: a TTL lock is not airtight exclusivity. A long GC pause or slow network past the TTL means Redis hands the lock on while the original holder still thinks it has it. Fine for a soft seat hold, not for anything where a double grant corrupts data. Also a single point of failure to plan around.',
        'DATABASE COLUMNS. Two columns on the row, holder and expiry, claimed with the same conditional write: UPDATE seats SET reserved_by = ?, reserved_until = now() + 10 min WHERE seat_id = ? AND (reserved_until IS NULL OR reserved_until < now()). One row means you got it, zero means someone else has it. Expiry in the WHERE means a lapsed hold reads as free with no cleanup job. No new infrastructure, but slower than a cache and the lock row itself gets hot.',
        'ZOOKEEPER OR ETCD. Purpose-built coordination, consensus-backed (ZAB and Raft), strong guarantees through partitions and leader failure, ephemeral nodes that vanish when a client session dies. The cost is running a separate cluster.',
        'The reservation is as much a UX win as a correctness one: it shrinks the window where two people fight over a seat from the whole checkout down to the instant of selection.',
      ],
    },
    {
      heading: 'The ladder: walk down, take the first that fits',
      tone: 'good',
      points: [
        'Your check is a predicate on the row you are writing (counter, status flip, claiming a row) → CONDITIONAL WRITE, gated on the affected row count. Simplest thing that works.',
        'You must read, decide in application code, then write, and contention is high → PESSIMISTIC LOCKING with FOR UPDATE. Predictable and easy to reason about.',
        'Same read-decide-write but collisions are rare → OPTIMISTIC CONCURRENCY with a version that changes on every write. No blocking, pay only on conflict.',
        'The invariant spans rows that never collide → SERIALIZABLE, or materialize the invariant onto a single row you can lock.',
        'The hold must outlive a transaction, span a wait or an external call → DISTRIBUTED LOCK. Also the move for user-facing competitive flows where a reservation is about UX.',
        'When in doubt: keep it in a single database and take the simplest tool that fits. You can always tighten it later.',
      ],
    },
    {
      heading: 'Interview scenarios, and the answer each one wants',
      points: [
        'ONLINE AUCTION → optimistic concurrency, using the current high bid as the version. Bids only go up, so there is no ABA risk.',
        'TICKETMASTER → looks like pessimistic locking on seat selection, but the reservation is the bigger win: hold the seat with a 10-minute TTL at selection so nobody fills out payment and then loses it.',
        'RIDE SHARING DISPATCH → a temporary status reservation. Set the driver to pending_request with a short TTL so simultaneous requests cannot hit the same driver, and let a stale request read as free.',
        'FLASH SALE / INVENTORY → a mix. OCC with a dedicated version column on inventory, plus TTL cart holds to cut contention at checkout.',
        'YELP / REVIEWS → OCC with a version column when concurrent reviews update a business average rating.',
        'BANKING / PAYMENTS → pessimistic locking or OCC while the money stays in one database. Once a transfer spans services or shards it stops being contention and becomes a distributed transaction (Multi-step Processes).',
        'Lines that land, said before you are asked: "multiple bidders compete for the same item, so I will use OCC with the current high bid as my version", or "I will reserve the seat for ten minutes so users do not lose it after entering payment".',
      ],
    },
    {
      heading: 'Which requirement forces this choice',
      tone: 'good',
      points: [
        'DO NOT PICK BY STRENGTH. Pick the weakest technique the requirement allows, and be able to say which requirement escalated it. The escalation question to ask yourself: what specifically breaks if I use the cheaper one? If the answer is "nothing," you have over-engineered — the most common failure here.',
        'INVARIANT FITS ONE ROW\u2019S WHERE CLAUSE ("seats > 0", "stock > 0") → CONDITIONAL WRITE. Nothing weaker works because SELECT-then-UPDATE leaves a gap between read and write, unsafe at any speed. Nothing stronger is justified because a lock serializes buyers who would never have conflicted — you pay queueing for nothing.',
        'SEVERAL ROWS OR TABLES MUST MOVE TOGETHER ON GENUINELY HOT DATA → PESSIMISTIC LOCK. A conditional write cannot span rows, and optimistic concurrency would thrash on a guaranteed-hot row. A distributed lock is not justified: one database already gives you the guarantee without a network dependency.',
        'READ-HEAVY, CONFLICTS RARE, SILENT CORRUPTION UNACCEPTABLE → OPTIMISTIC CONCURRENCY with a bounded retry. Nothing weaker detects a concurrent writer at all. Pessimistic is not justified because it blocks the 99% of readers who would never have collided.',
        'CRITICAL SECTION SPANS SERVICES OR DATA STORES → DISTRIBUTED LOCK, with a mandatory TTL. Nothing weaker works because no single database sees the whole invariant. This is already the heaviest option, so keep the section as small as possible.',
        '"NEVER OVERSELL" AS A HARD BUSINESS CONTRACT → strong consistency on that path plus one of the above. Eventual consistency means the oversell happens and you reconcile afterwards. Scope CP to the contended resource only — do not let it leak into unrelated paths.',
        'PROMPT WORDS THAT FORCE THE CONVERSATION: "last," "flash sale," "auction," "limited inventory," "one seat left," "first come first served." That is the interviewer handing you the requirement. Name the race before they ask, then name the fix.',
      ],
    },
    {
      heading: 'When NOT to overcomplicate',
      tone: 'warn',
      points: [
        'The common mistake is reaching for a distributed lock, usually Redis, when a database transaction with row locking or OCC already covers it. New components mean new failure modes.',
        'Low-contention writes, such as an admin editing a product description, need basic OCC with retry logic and nothing more.',
        'Single-user operations (personal todo lists, private documents, user preferences) have no contention at all. Do not coordinate anything.',
        'Read-heavy workloads with occasional writes: simple OCC handles the rare conflict without touching read performance.',
        'The signal to raise contention yourself is in the non-functional requirements, when you establish that the system needs strong consistency.',
      ],
    },
    {
      heading: 'The hot resource (celebrity problem)',
      points: [
        'Everyone wants the SAME row: a surprise concert on sale, a rare collectible, a celebrity everyone follows at once.',
        'Normal scaling does nothing here. Sharding splits load across rows and they all want one row. Load balancing spreads requests across servers that queue on that same row. Read replicas offload reads and the fight is over writes.',
        'First move is to change the problem rather than add infrastructure. Ten identical items can be ten auctions. Likes and follows can be eventually consistent, and nobody notices a follower count settling a few seconds late.',
        'If you truly need strong consistency on a hot resource: QUEUE-BASED SERIALIZATION. Route every request for that resource into one queue drained by a single worker, which removes concurrency entirely and absorbs spikes.',
        'The tradeoff is throughput, not just latency. One worker has a ceiling and is a single point of failure you back with a standby. You have converted a contention problem into a serial one, which is usually the better deal, but you have capped how fast that resource can ever go.',
      ],
    },
    {
      heading: 'Where this pattern ends',
      points: [
        'Every technique here assumes the contended resource has ONE authoritative home. If you need strong consistency under contention, do everything you can to keep that data in a single database first. Nine times out of ten it is possible.',
        'Two things break that assumption. One operation that must atomically span services or shards, such as a transfer between two sharded accounts, is a distributed transaction (Multi-step Processes).',
        'The same record writable in several places at once (multi-leader or leaderless replication) has no single home to defend, so it becomes conflict resolution: last-write-wins, vector clocks, CRDTs.',
        'Knowing where the boundary sits is itself a senior signal. Say which side of it you are on.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Pessimistic vs optimistic',
      a: 'Lock upfront: predictable, no wasted work, easy to reason about, but every transaction pays and writers queue.',
      b: 'Version and retry: no blocking and better throughput, but wasted work on every conflict.',
      pick: 'Decide on collision frequency, not taste. Frequent collisions mean constant retries cost more than the lock, so lock. Rare collisions, which covers most e-commerce, mean take the optimistic path and eat the occasional retry.',
    },
    {
      axis: 'Conditional write vs lock',
      a: 'One atomic statement: lowest latency, no lock held, scales best, limited to what a WHERE clause can express.',
      b: 'FOR UPDATE: handles decisions made in application code and across several rows.',
      pick: 'Conditional write whenever the check is a predicate on the row you are writing. Escalate only when the decision genuinely cannot be expressed as one.',
    },
    {
      axis: 'Distributed lock vs database row lock',
      a: 'Lease in Redis or etcd: survives across transactions, services and waits, visible to every stateless server.',
      b: 'Row lock or a reservation column in the database you already run: no new infrastructure, same consistency as the rest of your data.',
      pick: 'Database unless the hold must outlive the transaction. If you do take a Redis lease, say out loud that a TTL lock is not airtight exclusivity and why that is acceptable here.',
    },
    {
      axis: 'SERIALIZABLE vs materializing the invariant',
      a: 'Let the database track read-write dependencies and abort the loser. Correct for write skew with no modelling work.',
      b: 'Fold the invariant onto one row, such as an active count you guard or lock directly.',
      pick: 'Materialize it when you can, especially on a hot path or a non-relational store where SERIALIZABLE does not exist. Reach for the isolation level when the invariant genuinely has no single cell to live on.',
    },
  ],

  quickfire: [
    {
      q: 'Root cause of the double-booking?',
      a: 'A lost update. Both requests read the same value before either commits, so each decides a seat is left. The gap between read and write is the bug, not the speed of the check.',
    },
    {
      q: 'Why is a single conditional UPDATE safe without a lock?',
      a: 'The database will not let two updates change one row concurrently. The loser waits and re-evaluates its WHERE against the winner row, so it matches zero rows. Check and write are one atomic step.',
    },
    {
      q: 'The counter is right but the seat sold twice. What went wrong?',
      a: 'The guard protected the wrong resource. available_seats > 0 says a seat exists, not that A15 is free. Give each seat a row and aim the conditional write at it.',
    },
    {
      q: 'How do you prevent deadlocks under pessimistic locking?',
      a: 'Ordered locking: sort every resource by a deterministic key and always acquire in that order globally, never "initiator first". Then still catch the database deadlock error and retry the loser.',
    },
    {
      q: 'How do you handle ABA with optimistic concurrency?',
      a: 'Use a dedicated version column that increments on every write regardless of what changed. Reuse a business value only when it moves one way, like a rising bid. Fallback is putting every field you read in the WHERE clause.',
    },
    {
      q: 'What is write skew and which tools miss it?',
      a: 'Two transactions read overlapping rows, each makes an individually valid decision, and together they break an invariant. Conditional writes, row locks and version checks all miss it because the writes touch different rows. Only SERIALIZABLE catches it.',
    },
    {
      q: 'Why not hold a seat for ten minutes with FOR UPDATE?',
      a: 'It pins a connection for the whole wait, blocks every other transaction needing that row, and is invisible outside the transaction that took it. Hold the lock as data with an expiry instead.',
    },
    {
      q: 'What breaks when everyone wants the same row?',
      a: 'Sharding, load balancing and read replicas all stop helping, because the contention is on one row and on writes. Change the problem if you can, or serialize through a single-worker queue and accept the throughput ceiling.',
    },
    {
      q: 'When does this stop being a contention problem?',
      a: 'When the operation must span multiple sources of truth. Across services or shards it is a distributed transaction. With the same record writable in several places it is replication conflict resolution.',
    },
  ],
};
