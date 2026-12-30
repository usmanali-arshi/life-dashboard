import type { DesignSheet } from '../types';

export const powerGrid: DesignSheet = {
  slug: 'power-grid',
  title: 'Power Grid — Telemetry & Load Shedding (mock review)',
  kind: 'design',
  group: 'question-breakdowns',
  source: 'Mock, Dec 2026 (w/ Tran Dat Le)',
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
    { label: 'Raw volume', value: '~1.7 TB/day' },
    { label: 'Command latency', value: '1–10 s' },
    { label: 'Shed threshold', value: '90% capacity' },
    { label: 'WS conns / node', value: '~100K' },
    { label: 'Postgres ceiling', value: '~5–10K w/s' },
  ],

  sections: [
    {
      heading: 'The whiteboard',
      tone: 'good',
      diagram: `  10M devices          ~100 gateway nodes         Kafka: telemetry
  EV / thermostat      ~100K WS conns each        64 partitions, RF=3
  ┌──────────┐  WSS   ┌────────────┐  batched   ┌───────────────────┐
  │  device  │◄──────►│  Gateway   │───────────►│  key = device_id  │
  └──────────┘        └────────────┘  produce   └─────┬───────┬─────┘
       ▲ commands            ▲                        │       │
       └─────────────────────┘                group A │       │ group B
                   ▲                                  ▼       ▼
    ┌──────────────┴──────┐        ┌──────────────────┐  ┌──────────────┐
    │ Kafka: commands     │        │ Aggregator       │  │ TSDB writer  │
    │ key = gateway_id    │        │ Flink / KStreams │  │ batch insert │
    └──────────────▲──────┘        │ 1s tumbling win  │  └───────┬──────┘
                   │               │ sum(load) / tier │          ▼
                   │               └────────┬─────────┘  ┌──────────────┐
                   │             1 row/sec  │            │ TSDB         │
                   │                        ▼            │ raw      7d  │
    ┌──────────────┴───────────┐  ┌──────────────────┐   │ 1-min   90d  │
    │ Control service          │  │ Redis hot state  │   │ 1-hour    2y │
    │ load > 0.9 * capacity ?  │◄─│ current_load     │   └───────┬──────┘
    │ deficit -> shed tier 3,2 │  │ sheddable_kw/tier│           ▼
    │ restore staggered + ack  │  └──────────────────┘    Grafana =
    └──────────┬───────────────┘      ▲ poll every 1s     dashboards ONLY
               │                      │                   (NOT a database)
               └──► audit log (append-only) + operator override / kill switch`,
      points: [
        'In small text on the board: device registry (Redis device_id -> gateway_id, written on connect), capacity config with a hot-reloadable 0.90 threshold, and the latency budget along the top.',
        'Latency budget: device->gateway 100 ms · gateway batch 200 ms · Kafka produce+consume 300 ms · aggregation window 1 s · decision 50 ms · command hop down 300 ms ~= 2 s p50, under 5 s p99.',
        'Name the dominant term out loud: the 1 s window. If the requirement were sub-second, that is the thing to cut, not the hops.',
        'Fix component names before drawing. I renamed the collector to Gateway mid-design, which was flagged in the FB News Feed mock too.',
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
        'Postgres does not hold at this rate. A single node with indexes realistically sustains 5–10K writes/sec; 100K/s means 10–20 shards of operational burden and still no native downsampling or retention tiering. Say the per-node number out loud rather than asserting "Postgres will not scale".',
        'Grafana is NOT a database. It is a visualization layer that queries a datasource. I named it as a TSDB in the mock and that is the single clearest knowledge gap from the session.',
        'The stack is: TSDB (storage: Timescale, ClickHouse, InfluxDB) -> Grafana (dashboards). Prometheus is pull-based scraping for metrics, not an ingest sink for 100K/s of device telemetry.',
        'Volume: 100K/s at ~200 B = 20 MB/s = ~1.7 TB/day raw, ~50 TB at 30 days before compression. Tier it: raw 7 d, 1-minute rollups 90 d, 1-hour rollups 2 y.',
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
      heading: 'Where I lost points',
      tone: 'warn',
      points: [
        'Said devices -> Kafka before being corrected. A gateway layer is mandatory for IoT; name the protocol in the first pass.',
        'Named Grafana as a time-series database.',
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
