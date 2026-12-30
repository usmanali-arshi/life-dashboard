import type { DesignSheet } from '../types';

export const powerGrid: DesignSheet = {
  slug: 'power-grid',
  title: 'Power Grid — Telemetry & Load Shedding (mock review)',
  kind: 'design',
  group: 'question-breakdowns',
  source: 'Mock, Dec 2026 (OpenAI-style problem) · feedback via aced.io',
  tags: ['system-design', 'iot', 'kafka', 'streaming', 'time-series', 'mock-review'],
  updated: '2026-12-29',

  gist: [
    '10M devices hold a persistent WSS connection to ~100 stateful gateway nodes; the gateway batches telemetry into Kafka and is also the path commands travel back down.',
    'The control loop never queries the time-series DB: a stream processor keeps a 1s tumbling sum per importance tier and writes one row per second to Redis, which the control service polls.',
    'Shedding walks tiers in reverse (AC, then EV chargers, never critical load) until cumulative sheddable kW covers the deficit; restoration is batched with per-device jitter and re-measured between batches.',
  ],

  numbers: [
    { label: 'Devices', value: '10M' },
    { label: 'Report interval', value: '~100 s' },
    { label: 'Write rate', value: '100K/sec' },
    { label: 'Payload', value: '~5 KB' },
    { label: 'Ingest', value: '500 MB/sec' },
    { label: 'Read QPS', value: 'tiny' },
    { label: 'Command latency', value: '1–10 s' },
    { label: 'Shed threshold', value: '90% capacity' },
    { label: 'WS conns / node', value: '~100K' },
    { label: 'Postgres ceiling', value: '~5–10K w/s' },
  ],

  sections: [
    {
      heading: 'The whiteboard',
      tone: 'good',
      diagramImage: '/prep/power-grid.svg',
      diagramSource: '/prep/power-grid.excalidraw',
      points: [
        'In small text on the board: device registry (Redis device_id -> gateway_id, written on connect), capacity config with a hot-reloadable 0.90 threshold, and the latency budget along the top.',
        'Latency budget: device->gateway 100 ms · gateway batch 200 ms · Kafka produce+consume 300 ms · aggregation window 1 s · decision 50 ms · command hop down 300 ms ~= 2 s p50, under 5 s p99.',
        'Name the dominant term out loud: the 1 s window. If the requirement were sub-second, that is the thing to cut, not the hops.',
        'Fix component names before drawing. I renamed the collector to Gateway mid-design, which was flagged in the FB News Feed mock too.',
      ],
    },
    {
      heading: 'Timebox: boxes on the board by minute 8-10',
      tone: 'warn',
      points: [
        'THE new lesson from this mock. Requirements, NFRs, math and entities took 18-20 minutes, leaving only ~10 for the whole architecture, which squeezed out both deep dives.',
        'Target: requirements + rough math wrapped in 5-7 minutes, first boxes drawn by minute 8-10, 15+ minutes left for both data paths and the probes.',
        'This does NOT contradict front-loading questions. Ask them as a block, but keep the block tight: 5-7 questions, answers restated as FR/NFR in two lines, then draw. The failure mode moved from "no questions" to "questions ran long".',
        'Cue to start drawing: once the write rate is on the board, stop analysing. Remaining numbers get filled in as the components appear.',
      ],
    },
    {
      heading: 'Clarifying questions to front-load (the Aleo rule, applied here)',
      tone: 'good',
      points: [
        'Device count and reporting interval -> 10M / 100 s = 100K writes/sec. Do this arithmetic before naming any component.',
        'Telemetry payload size, because bytes/sec and retention footprint drive storage, not QPS alone.',
        'Command latency target, and whether it is measured end to end from threshold breach to the device acting (1–10 s given).',
        'Is a stale aggregate acceptable? Yes, within that window -> AP, eventual consistency. State it explicitly.',
        'Retention and resolution, which decides downsampling and tiering.',
        'Is shedding advisory or enforced, and can a device fail to receive or refuse a command?',
        'Does the operator need manual override and an audit trail? Safety-critical, so yes.',
        'One city or many, which decides whether the control loop is one global aggregate or per-region.',
        'Out of scope: billing, device provisioning and firmware, the operator UI itself.',
      ],
    },
    {
      heading: 'Design choices and what forced each one',
      points: [
        'GATEWAY, not device-to-Kafka direct: IoT devices do not speak the Kafka protocol, cannot hold broker metadata or credentials, and 10M direct producers would destroy the cluster. Rejected alternative fails on auth boundary, batching and protocol versioning.',
        'WSS (or MQTT) for the device link: the requirement is bidirectional within seconds. HTTP polling sets command latency to the poll interval, and 10M devices polling every second is 10M RPS of mostly empty requests. Name MQTT as the real-world answer: built for constrained devices, QoS levels, topic hierarchy.',
        'BATCHING at the gateway: 100K msg/s of 200-byte payloads is dominated by per-message overhead. 100 devices per Kafka message drops broker message rate to ~1K/s at the same byte volume.',
        'KAFKA encodes three things: replay from an offset after a consumer crash, per-device ordering via key = device_id, and multiple independent consumer groups reading one stream at different speeds. SQS has none of the three; direct writes couple ingestion availability to the DB.',
        'STREAM AGGREGATOR with a 1s tumbling window is the correction I missed. The control loop must not aggregate 10M rows per second. The processor keeps running per-tier sums in memory and emits one row per second for the whole city.',
        'REDIS for hot control state: one key, single-digit-ms read, polled every second. Losing it is survivable because the next window rebuilds it.',
        'TSDB for history: append-only, time-ordered, read as range scans and aggregations with retention tiers. That is what columnar and time-series engines are built for, 10x+ compression and fast range aggregation.',
        'COMMANDS keyed by gateway_id so each gateway consumes its own partition and fans out to its local connections. A per-command registry lookup adds a hop to an event that touches hundreds of thousands of devices.',
      ],
    },
    {
      heading: 'Storage: do the arithmetic before naming anything',
      tone: 'warn',
      points: [
        'Postgres does not hold the TELEMETRY. A single node with indexes realistically sustains 5-10K writes/sec; 100K/s means 10-20 shards of operational burden and still no native downsampling or retention tiering. Say the per-node number out loud rather than asserting that Postgres will not scale.',
        'But do not throw Postgres out of the design. It is the right store for the low-QPS relational data: device metadata, priority_tier, per-device constraints, and curtailment command state. Two stores split by access pattern is the answer, not one store that does everything.',
        'Grafana is NOT a database. It is a visualization layer that queries a datasource. In this mock the INTERVIEWER said Grafana stores the telemetry and corrected himself afterwards, so this one is not my error. Know the distinction cold anyway, it is a cheap way to look shaky.',
        'The stack is: TSDB (storage: Timescale, ClickHouse, InfluxDB) -> Grafana (dashboards). Prometheus is pull-based scraping for metrics, not an ingest sink for 100K/s of device telemetry.',
        'Volume: 100K/s at ~5 KB = 500 MB/sec, about 43 TB/day raw. NOT 5 GB/s. I slipped a factor of ten here, so recompute slowly and say the units out loud.',
        'Tier it: raw 7 d, 1-minute rollups 90 d, 1-hour rollups 2 y. At 43 TB/day the retention policy is not a detail, it is the cost model.',
        'Separate who writes from who reads. 10M devices write telemetry; only a handful of operators and automated rules read the aggregated regional totals. Read QPS is negligible next to write QPS, and saying so early shows you understand the shape of the load.',
        'Keep the real-time aggregate and the historical store separate. Two different latency budgets, two different components. Folding them together is what makes the control loop slow.',
      ],
    },
    {
      heading: 'Kafka internals (the named gap)',
      points: [
        'Topic -> partitions. The partition is the unit of parallelism AND of ordering. Ordering holds within a partition only, never across a topic.',
        'Partition key device_id keeps one device ordered. Watch key skew: one very chatty device creates a hot partition.',
        'Partition count: a partition sustains roughly 10–20K msg/s, so 100K/s unbatched needs 8–16 minimum. Pick 32–64 for consumer parallelism and headroom. Partitions can be added but never removed, and adding them breaks key-to-partition stability.',
        'Consumer groups: one group splits partitions across its members and processes each message once; two groups each read everything independently. That is what lets the aggregator and the TSDB writer share a stream.',
        'You do NOT create one consumer per device. 10M consumers is not a thing. A BOUNDED consumer group, or a stream processor like Flink, reads the partitioned topic. Say this explicitly: the per-device mental model is a common and very visible mistake.',
        'Partition choice follows what you are computing. key = device_id gives per-device ordering; partitioning by REGION lets each consumer aggregate its own region independently, which fits when the output is regional demand. Name the tradeoff instead of defaulting.',
        'Offsets: commit after processing for at-least-once, before for at-most-once. Here, at-least-once plus idempotent writes.',
        'RF=3, acks=all, min.insync.replicas=2 survives one broker loss with no data loss. acks=1 is faster and loses the tail on leader failure.',
        'Consumer lag is the health metric. Rising lag on the aggregator group means the control loop is deciding on stale load.',
        'Retention here is hours, not archival: the TSDB is the system of record, and retention exists for replay after a consumer outage.',
      ],
    },
    {
      heading: 'Control loop: shedding and restoration',
      points: [
        'Deficit = current_load - 0.9 * capacity. Walk tiers from least disruptive upward until cumulative sheddable_kw covers the deficit.',
        'Tier 3 = thermostat and AC setpoint nudges, tier 2 = EV chargers (deferrable by design), tier 1 = medical and critical infrastructure, never shed. Per-device sheddable kW comes from recent telemetry.',
        'Commands carry a command_id for idempotency, because at-least-once delivery means a device may receive the same shed twice and must apply it once.',
        'The TTL matters more than the idempotency key: a shed command delivered 60 s late, after the emergency cleared, must expire rather than apply. Without it a reconnecting device sheds load during normal operation.',
        'Restoration is batched with jitter: restore N% of shed capacity, each device delays by hash(device_id) % window seconds, then wait 2–3 aggregation windows and re-measure before the next batch.',
        'Immediate full restore causes a thundering herd, an instant re-breach, and a control loop that flaps between shed and restore.',
        'Append-only audit log plus an operator kill switch. This system can physically turn off someone heat, so every decision has to be reconstructable.',
      ],
    },
    {
      heading: 'Failure modes: the Staff-level probes, get here early',
      tone: 'good',
      points: [
        'These are what the question is really testing, and I never reached them because the clock ran out. Close both loops fast so there is time to be asked these.',
        'OFFLINE DEVICE RECONNECTS after its shed command expired. It must not apply a stale command, and it must re-sync current state on connect. TTL plus a state fetch at handshake.',
        'TWO-LAYER PROTECTION so a bug never cuts power to a hospital. Server-side tier filtering is layer one; the device itself refuses commands that violate its own constraints is layer two. A single software path to physical shutoff is the thing that should scare you.',
        'LATE AND DUPLICATE READINGS. Telemetry arrives out of order. The window needs a watermark and a grace period, and the aggregate must be idempotent so a replayed reading does not double count.',
        'STAGGERED WAVE RECOVERY with a fail-safe TTL if the cloud goes down. If the control plane dies while devices are shed, they must restore themselves on a jittered timer rather than staying shed forever or all returning at once.',
        'That last one is the key inversion: the safe default when the cloud is unreachable is NOT to keep obeying the last command indefinitely.',
      ],
    },
    {
      heading: 'Dissection: what each box silently encodes',
      points: [
        'Gateway encodes a protocol translation boundary, an auth boundary for 10M untrusted endpoints, a batching point, and connection state ownership. Cost: one hop, and stateful nodes that need connection draining on deploy.',
        'Kafka encodes that telemetry loss is unacceptable and that more than one consumer wants this stream. If only the TSDB ever read it and loss were tolerable, Kafka would be unjustified complexity.',
        'Aggregator encodes that the hot read path is a single pre-computed number rather than a query. It is the component that makes the latency requirement achievable at all.',
        'Redis encodes that the control loop is a polling loop on one hot key.',
        'TSDB encodes that history serves humans and dashboards on a different latency budget from control.',
        'At 10x (100M devices, 1M writes/sec) the gateway connection layer breaks first, at roughly 1,000 nodes. That forces regional sharding of the whole pipeline, a per-region control loop, and a parent aggregator rolling regional totals up.',
      ],
    },
    {
      heading: 'What went well (keep doing this)',
      tone: 'good',
      points: [
        'Clarifying questions were strong and up front: global vs regional capacity, the cutoff threshold, 1-10 s command latency, and who controls device priority. The Aleo gap is closing.',
        'Notes organised cleanly into requirements, NFRs and core entities.',
        'Good instinct on accepting ~1 s eventual consistency for aggregation, and on staggering restoration so the grid does not re-spike.',
        'Adapted fast once nudged: added the collector with batching, a consumer worker before the DB, a control service for the downward path, and justified WebSockets on two-way persistence.',
        'Stayed calm and structured on an unfamiliar, hard problem. That is the thing that actually generalises.',
      ],
    },
    {
      heading: 'Where I lost points',
      tone: 'warn',
      points: [
        'Said devices -> Kafka before being corrected. A gateway layer is mandatory for IoT; name the protocol in the first pass.',
        'Spent 18-20 minutes before drawing a single box, so the architecture got ~10 minutes and the deep dives got none. The biggest single cost in this mock.',
        'Fumbled the bandwidth math: said 5 GB/s where 100K/s x 5 KB = 500 MB/s. A factor of ten, stated confidently.',
        'Did not separate read load from write load. Writes are 100K/s; reads are a few operators and some rules. Saying that early frames the whole design.',
        'Shaky on partitions, consumer groups and offsets.',
        'Exposed Kafka retry and consumer internals early. Clean diagram first, internals in the deep dive. Same note as the FB mock.',
        'Reached for Postgres before doing the math.',
        'Did not separate the real-time aggregate from the historical store.',
        'Renamed the collector to Gateway mid-design.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Device protocol',
      a: 'WSS: one TLS connection, works through browsers and proxies, easy to reason about',
      b: 'MQTT: built for constrained devices, QoS levels, topic hierarchy, smaller frames',
      pick: 'MQTT at this scale, WSS if the devices are richer clients. Either way, name why a persistent bidirectional connection beats polling.',
    },
    {
      axis: 'Where the aggregate lives',
      a: 'Query the TSDB for SUM(load) each second',
      b: 'Stream processor keeps running sums, writes one row/sec to Redis',
      pick: 'B. A fails because the query itself scans the last window across 10M series and pushes control latency into the tens of seconds.',
    },
    {
      axis: 'Command routing',
      a: 'Look up device_id -> gateway_id in Redis per command',
      b: 'Key the command topic by gateway_id, gateway fans out locally',
      pick: 'B. A shed event touches hundreds of thousands of devices, so a per-command lookup is a hop you pay hundreds of thousands of times.',
    },
    {
      axis: 'Restoration speed',
      a: 'Restore everything once load drops below threshold',
      b: 'Batched restore with per-device jitter, re-measure between batches',
      pick: 'B. A re-spikes past the threshold and oscillates. Closed loop with re-measurement is the only stable answer.',
    },
  ],

  quickfire: [
    {
      q: 'What is the write rate and the bandwidth?',
      a: '10M devices / 100 s = 100K writes/sec. At ~5 KB a reading that is 500 MB/sec, roughly 43 TB/day raw. Reads are negligible: a handful of operators and automated rules reading aggregated regional totals.',
    },
    {
      q: 'Do you need one Kafka consumer per device?',
      a: 'No. 10M consumers is not a thing. A bounded consumer group, or a stream processor like Flink, reads a partitioned topic. Partition by region when the output is regional demand, by device_id when you need per-device ordering.',
    },
    {
      q: 'The control plane goes down while 2M devices are shed. What happens?',
      a: 'They restore themselves. Every shed command carries a fail-safe TTL, and on expiry the device returns to normal on a jittered timer. Staying shed indefinitely because the cloud is unreachable is the worse failure.',
    },
    {
      q: 'How do you guarantee a bug never cuts power to a hospital?',
      a: 'Two layers. Server-side, tier 1 is excluded from shed selection. Device-side, the device refuses any command that violates its own constraints. Never leave one software path between a bug and a physical shutoff.',
    },
    {
      q: 'Why can the devices not write to Kafka directly?',
      a: 'They do not speak the protocol, cannot hold broker metadata or credentials, and 10M producers would overwhelm the cluster. The gateway is the auth, batching and protocol-translation boundary.',
    },
    {
      q: 'Why not Postgres?',
      a: '100K writes/sec against a realistic per-node ceiling of 5–10K. That means 10–20 shards, and the workload is append-only time-ordered range scans with retention tiers, which is what a TSDB is built for.',
    },
    {
      q: 'What is Grafana?',
      a: 'A dashboard and visualization layer that queries a datasource. It stores nothing. The TSDB underneath is Timescale, ClickHouse or InfluxDB.',
    },
    {
      q: 'How does the control service know current city load?',
      a: 'It polls one Redis key written once per second by the stream aggregator, which keeps per-tier running sums in a 1 s tumbling window. It never queries the TSDB on the hot path.',
    },
    {
      q: 'How many Kafka partitions, and why?',
      a: '32–64. A partition sustains ~10–20K msg/s so 100K/s needs 8–16 minimum, and the rest is headroom plus consumer parallelism. Partitions can be added but not removed, and adding them breaks key-to-partition stability.',
    },
    {
      q: 'A device reconnects and receives a shed command from two minutes ago. What happens?',
      a: 'Nothing. Commands carry a TTL and expire, so a stale shed cannot be applied after the emergency has cleared. The command_id also makes a duplicate delivery a no-op.',
    },
    {
      q: 'Why stagger restoration?',
      a: 'Restoring everything at once re-spikes demand past the threshold and makes the loop flap. Restore in batches, jitter each device by hash(device_id) % window, and re-measure across 2–3 windows before the next batch.',
    },
    {
      q: 'What breaks first at 10x?',
      a: 'The gateway connection layer, at roughly 1,000 nodes for 100M devices. That forces regional sharding, a per-region control loop, and a parent aggregator rolling regional totals into a national one.',
    },
  ],
};
