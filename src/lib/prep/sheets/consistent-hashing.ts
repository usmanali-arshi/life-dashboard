import type { DesignSheet } from '../types';

export const consistentHashing: DesignSheet = {
  slug: 'consistent-hashing',
  title: 'Consistent Hashing',
  kind: 'design',
  group: 'core-concepts',
  source: 'Hello Interview — Core Concepts',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/core-concepts/consistent-hashing',
  tags: ['system-design', 'sharding', 'distributed-systems', 'scaling', 'cassandra', 'dynamodb'],
  updated: '2026-12-28',

  gist: [
    'Consistent hashing exists to solve exactly one problem: with hash(key) % N, changing N remaps almost every key at once. It is a rebalancing-cost optimization, not a distribution strategy — both schemes spread keys evenly, only one of them survives a membership change.',
    'The mechanism in one breath: hash nodes and keys into the same circular space, a key belongs to the first node clockwise from it, so adding or removing a node only moves the keys in that one arc. Virtual nodes give each physical node many positions so load spreads evenly and a failure does not dump everything on one neighbour.',
    'The interview judgment matters more than the mechanism. For almost every product question, one sentence — "DynamoDB uses consistent hashing under the hood" — is the correct depth. Go deep only when you are designing the infrastructure itself.',
  ],

  numbers: [
    { label: 'Real ring space', value: '0 to 2^32 − 1' },
    { label: 'Keys moved, add/remove', value: '~K/N (vs ~all under modulo)' },
    { label: 'Redis Cluster slots', value: '16,384 (CRC16 mod 16384)' },
    { label: 'Cassandra replication', value: 'N consecutive ring nodes' },
    { label: 'Original paper', value: 'Karger et al., 1997' },
  ],

  sections: [
    {
      heading: 'The problem it solves — lead with this, not the ring',
      tone: 'good',
      points: [
        'MODULO HASHING IS FINE UNTIL N CHANGES. hash(key) % N distributes evenly across a fixed cluster. The failure is not distribution — it is that going from 3 nodes to 4 recomputes the destination of nearly every key at once.',
        'WHAT THAT COSTS, CONCRETELY: every moved key is a read on the old node and a write on the new one, all at the same time. For a cache it is worse — a near-total miss storm lands on the database you were protecting, right at the moment you were adding capacity because you were already under load.',
        'SO THE FRAME TO SAY OUT LOUD: "Both schemes distribute evenly. Consistent hashing is about what happens when membership changes." Candidates who introduce it as a load-balancing technique have the purpose wrong and get caught on the hot-key follow-up.',
      ],
    },
    {
      heading: 'How the ring works — four steps',
      points: [
        '1. FIX A HASH SPACE and treat it as a circle, so the largest value wraps to the smallest. Illustrations use 0–99; real systems use 0 to 2^32 − 1.',
        '2. PLACE EACH NODE on the ring by hashing its identifier.',
        '3. PLACE EACH KEY on the same ring with the same hash function.',
        '4. WALK CLOCKWISE from the key to the first node you meet — that node owns it. Ownership is therefore an arc, not a formula over N, which is the entire trick.',
        'ADDING A NODE moves only the keys in the arc between the newcomer and its counter-clockwise neighbour. Everything else stays exactly where it was.',
        'REMOVING A NODE hands only that node\u2019s arc to the next node clockwise. Again, nothing else moves.',
        'Lookup is a binary search over sorted node positions, not a scan — worth one sentence if asked how a client finds the right node.',
      ],
    },
    {
      heading: 'Virtual nodes — the ring alone is not enough',
      tone: 'good',
      points: [
        'THE PROBLEM WITHOUT THEM: hashing a handful of nodes onto a circle does not produce equal arcs, so one node can own far more of the keyspace than another by pure chance. Worse, when a node dies, its entire arc lands on exactly one neighbour, which now carries double load — and may fall over, which is how a single failure becomes a cascade.',
        'THE FIX: hash each physical node to many positions — "DB1-vn1", "DB1-vn2", and so on — so each server owns many small arcs scattered around the ring.',
        'WHAT THAT BUYS: a failed node\u2019s keys spread across many survivors rather than one, a new node takes a small slice from many existing nodes rather than a large slice from one, and arc sizes even out. More virtual nodes per server means more even distribution.',
        'ALSO BUYS HETEROGENEITY: a machine with twice the capacity can be given twice the virtual nodes, so a mixed-instance fleet balances by weight rather than by count.',
        'SAY IT AS A CORRECTION TO YOURSELF: "the ring bounds how much data moves; virtual nodes are what make the load even." The lesson\u2019s own framing is that even load depends on virtual nodes, not on the ring alone.',
      ],
    },
    {
      heading: 'Replication — the part candidates skip',
      points: [
        'CONSISTENT HASHING DECIDES WHERE DATA LIVES. It says nothing about what happens when that location dies. Those are separate mechanisms and conflating them is a specific, named mistake.',
        'CASSANDRA replicates each key to N consecutive nodes clockwise on the ring, so a surviving replica already holds the data.',
        'DYNAMODB replicates across availability zones and promotes a replica when a node fails.',
        'THE CONSEQUENCE WORTH VOLUNTEERING: with replication in place, a node failure moves NO data — a replica is promoted and serves reads immediately. Data movement happens on planned membership changes, and when restoring the replication factor afterwards, and even then only a bounded fraction.',
        'So "what happens when a node fails?" is answered by replication, not by the ring. The ring answers "what happens when I add capacity?"',
      ],
    },
    {
      heading: 'Hot keys — what consistent hashing does NOT fix',
      tone: 'warn',
      points: [
        'IT DISTRIBUTES KEYS EVENLY, NOT TRAFFIC. One wildly popular key — the lesson\u2019s example is a Taylor Swift concert — hashes to one position and overloads one node no matter how perfect the ring is.',
        'THE DISTINCTION TO STATE: virtual nodes fix STRUCTURAL imbalance (uneven key placement). Replication and salting fix WORKLOAD imbalance (uneven traffic). Different problems, different tools.',
        'READ REPLICAS for the hot key — the most common answer, and usually the right one.',
        'KEY SALTING — store the hot key as taylor-swift-0 through taylor-swift-9 so it occupies ten ring positions, then scatter reads across them and aggregate. Cost: writes must fan out to every salted copy, and the aggregation is on you.',
        'ADAPTIVE REBALANCING — move key ranges off an overloaded node. Powerful and operationally complex; DynamoDB does it automatically, which is a good reason to let a managed system do it.',
        'Cheapest fix of all, and the one to say first: cache the hot key hard so most reads never reach the ring. Same move as the hot-key section of the caching sheet.',
      ],
    },
    {
      heading: 'Which requirement forces this choice',
      tone: 'good',
      points: [
        'CONSISTENT HASHING IS FORCED BY MEMBERSHIP CHANGING AT ALL — autoscaling, node failure, planned capacity growth — in a system where you own the partitioning. If the cluster is genuinely fixed, modulo is simpler and correct, which is why plain modulo still appears in production.',
        'IT IS NOT FORCED BY NEEDING EVEN DISTRIBUTION. Modulo already gives you that. Saying "I need even distribution, so consistent hashing" names the right technique for the wrong reason, and the follow-up will find it.',
        'VIRTUAL NODES ARE FORCED BY heterogeneous machines, or by needing a single failure not to double one neighbour\u2019s load. With few nodes and uniform hardware the ring\u2019s own imbalance is already material, which is why essentially every production implementation uses them — they are a default, not a flourish.',
        'FIXED HASH SLOTS (Redis Cluster\u2019s 16,384) are forced by wanting explicit, inspectable ownership you can move deliberately — a slot is a unit an operator can reason about and reassign. Cost: rebalancing needs more coordination than a ring.',
        'A DIRECTORY/LOOKUP SERVICE is forced by needing to relocate individual keys on demand. Costs a lookup per request and a new single point of failure. Rarely the interview answer, same verdict as on the sharding sheet.',
        'NOTHING FORCES YOU TO EXPLAIN IT AT ALL in a product design question. Naming it as something DynamoDB or Cassandra does under the hood IS the complete answer there. Explaining the ring unprompted for a feed or a booking system is a tangent that spends deep-dive minutes you needed elsewhere.',
        'IT IS FORCED INTO THE FOREGROUND when the thing being designed IS the infrastructure: a distributed database, a distributed cache, or a distributed message broker. Then be ready on all five — why it beats modulo, how virtual nodes improve balance, how additions and failures are handled, how hot spots arise and what you do, and how it relates to replication.',
        'EVEN THERE, YOU ARE NOT IMPLEMENTING IT. Choosing the scheme is the engineering; the mechanics belong to the database.',
      ],
    },
    {
      heading: 'Real systems — name-drop precisely',
      points: [
        'CASSANDRA — consistent hashing across the ring, with virtual nodes, plus replication to N consecutive nodes.',
        'DYNAMODB — consistent hashing for partition placement, replication across AZs, and automatic splitting of hot partitions.',
        'CDNs — choosing which edge server caches a given object, which is the original 1997 use case (Karger et al., distributed web caching).',
        'REDIS CLUSTER DOES NOT USE IT. 16,384 fixed hash slots, CRC16(key) mod 16384, slots assigned to nodes. Simpler to reason about, more coordination to rebalance. Knowing this one counter-example is worth more than the ring explanation, because it shows you know where the technique ends.',
        'THE TERM IS USED LOOSELY. Several systems that claim consistent hashing actually use variants such as fixed slot ranges. The lesson cites Kleppmann\u2019s Designing Data-Intensive Applications on this. The principle being claimed is "minimize data movement on rebalance," not any specific ring.',
      ],
    },
    {
      heading: 'How candidates lose points here',
      tone: 'warn',
      points: [
        'Introducing it as a load-balancing or even-distribution technique. It is a rebalancing-cost technique. Wrong purpose, and the hot-key question exposes it immediately.',
        'Crediting it with fixing hot keys. It balances keys, not traffic.',
        'Treating it as failure handling. Replication is what means a failure moves no data.',
        'Explaining the ring in a product design question where "DynamoDB does this under the hood" was the whole answer. Over-investment, same failure mode as perfecting endpoints in the API section.',
        'Describing the ring without virtual nodes and then claiming even load. The ring alone does not give you that.',
        'Offering to implement it. Nobody is asking.',
        'Saying "consistent hashing" when the real requirement was query alignment — which shard a query lands on is a shard-key decision, a different question entirely.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Consistent hashing vs modulo',
      a: 'Ring: ~K/N keys move on a membership change, autoscaling is safe',
      b: 'Modulo: trivial to implement and reason about, but changing N remaps nearly everything',
      pick: 'Ring whenever membership can change and you own the partitioning. Modulo is genuinely fine for a fixed cluster — say so rather than pretending it is never used',
    },
    {
      axis: 'Virtual nodes vs bare ring',
      a: 'Many positions per node: even arcs, failure load spread across survivors, weightable for mixed hardware',
      b: 'One position per node: simpler to draw, but uneven arcs and a failure doubles one neighbour',
      pick: 'Virtual nodes, always, in any real implementation. Draw the bare ring to explain the mechanism, then immediately say why nobody ships it',
    },
    {
      axis: 'Ring vs fixed hash slots',
      a: 'Ring: no coordination needed to compute ownership, scales to many nodes',
      b: 'Slots (Redis Cluster, 16,384): explicit ownership an operator can inspect and move, at the cost of rebalancing coordination',
      pick: 'Ring for a from-scratch distributed store; slots are the right answer when operators need to reassign ownership deliberately. Know that Redis Cluster chose slots',
    },
    {
      axis: 'Explain it vs name it',
      a: 'Explain the ring: necessary for infrastructure questions — distributed DB, cache, broker',
      b: 'Name it in one sentence: correct for product questions using managed stores',
      pick: 'Name it by default. Explaining it unprompted in a product design is a tangent that costs deep-dive time',
    },
  ],

  quickfire: [
    {
      q: 'What problem does consistent hashing actually solve?',
      a: 'Data movement when the number of nodes changes. Under hash(key) % N, changing N remaps nearly every key at once; the ring moves only the arc belonging to the node that changed.',
    },
    {
      q: 'How does a key find its node?',
      a: 'Hash the key into the same circular space as the nodes and walk clockwise to the first node. In practice a binary search over sorted node positions.',
    },
    {
      q: 'How many keys move when you add a node?',
      a: 'Roughly K/N — only the arc between the new node and its counter-clockwise neighbour. Under modulo it would be nearly all of them.',
    },
    {
      q: 'Why virtual nodes?',
      a: 'A few nodes on a circle produce unequal arcs, and a failure dumps one whole arc on a single neighbour. Many positions per physical node even out the arcs, spread a failure across many survivors, and let you weight bigger machines.',
    },
    {
      q: 'Does it solve hot keys?',
      a: 'No. It distributes keys evenly, not traffic. Virtual nodes fix structural imbalance; read replicas, salting, or caching the key fix workload imbalance.',
    },
    {
      q: 'What happens to the data on a failed node?',
      a: 'With replication, nothing moves — a replica is promoted. Data movement happens on planned membership changes and when restoring the replication factor. Consistent hashing is placement, not failure handling.',
    },
    {
      q: 'Does Redis Cluster use consistent hashing?',
      a: 'No — 16,384 fixed hash slots, CRC16(key) mod 16384, assigned to nodes. Simpler to reason about, more coordination to rebalance.',
    },
    {
      q: 'When do you actually need to explain this in an interview?',
      a: 'When the system being designed IS the infrastructure — a distributed database, cache, or message broker. For product questions, "Cassandra/DynamoDB uses it under the hood" is the complete answer.',
    },
    {
      q: 'Would you implement it?',
      a: 'No. Choosing the scheme is the engineering; the mechanics belong to the database.',
    },
  ],
};
