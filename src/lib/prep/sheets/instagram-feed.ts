import type { DesignSheet } from '../types';

export const instagramFeed: DesignSheet = {
  slug: 'instagram-feed',
  title: 'Instagram — Feed & Media (mock review)',
  kind: 'design',
  group: 'question-breakdowns',
  source: 'Hello Interview — Practice: Design Instagram (my mock, Nov 2026)',
  sourceUrl: 'https://www.hellointerview.com/practice/system-design',
  tags: ['system-design', 'feed', 'fan-out', 'redis', 'cdn', 's3', 'mock-review'],
  updated: '2026-12-28',

  gist: [
    'Per-VIEWER Redis sorted set feed:{userId} (score = createdAt, member = postId), filled by async fan-out workers off a queue for normal authors.',
    'Celebrities (> ~100k followers) skip the fan-out; their posts are pulled at read time using a CACHED celebrity-ID set and merged like two sorted lists, cursor applied to both sources.',
    'Media never touches app servers: presigned multipart upload to S3 → S3 event marks post ready + transcodes variants → CDN serves the right variant.',
  ],

  numbers: [
    { label: 'Feed API target', value: '< 500 ms' },
    { label: 'Celebrity threshold', value: '~100k followers' },
    { label: 'Feed ZSET cap', value: '~500–1000 ids' },
    { label: 'Max upload', value: '4 GB' },
    { label: 'Multipart chunk', value: '5–10 MB' },
    { label: 'Page size', value: '~20' },
  ],

  sections: [
    {
      heading: 'Ideal skeleton — say it in this order',
      tone: 'good',
      points: [
        'FR: create post (photo/video + caption), follow users, chronological feed of followees (infinite scroll).',
        'NFR: availability > consistency (eventual, even for own posts), feed < 500 ms, media renders fast globally (SEPARATE requirement), read-heavy, uploads up to 4 GB.',
        'Entities: User, Post (metadata), Media (bytes in S3), Follow (follower_id, followee_id). Feed only if you go hybrid/push — then say it is a precomputed Redis ZSET.',
        'API: POST /posts → {postId, uploadUrl} · PUT /users/{id}/followers (idempotent) · GET /feed?cursor=&limit=. Caller identity from the auth token, never the body.',
        'HLD: API GW → Post svc / Follow svc / Feed svc; Postgres (users, posts, follows); S3 for media; Redis feed cache; queue + fan-out workers.',
        'Deep dives: hybrid fan-out · per-source cursor merge · presigned multipart upload · CDN + media variants.',
      ],
    },
    {
      heading: 'Fan-out on write vs read — which arrows are which',
      points: [
        'FAN-OUT ON WRITE (push): work happens when a post is created. Post svc → queue → fan-out worker → ZADD into every follower\'s feed. Reads become one Redis call.',
        'FAN-OUT ON READ (pull): work happens when the feed is requested. Feed svc queries posts of everyone you follow and merges. Simple, but a user following 2,000 accounts = a 2,000-way merge per load.',
        'HYBRID: push for normal authors, pull only for celebrities. Name the pattern AND its cost every time you use it.',
      ],
    },
    {
      heading: 'The correct arrows (caller → callee, one arrowhead, labelled)',
      tone: 'good',
      points: [
        'WRITE: Client → GW → Post svc (POST /posts) → S3 (presigned) · Post svc → DB (insert post) · Post svc → Queue (publish {postId, authorId, createdAt}).',
        'FAN-OUT: Queue → Fan-out Worker (consume) → Follow svc/DB (followers of author + count; stop if celebrity) → Redis ZADD feed:{followerId}.',
        'READ: Client → GW → Feed svc → Redis ZREVRANGEBYSCORE feed:{userId} · Feed svc → cached celeb set → DB/author cache for celeb posts · merge → hydrate post:{id} via MGET.',
        'FOLLOW: Client → GW → Follow svc → DB (insert/delete Follow row, unique on (follower_id, followee_id)).',
        'Every queue needs a producer arrow in AND a consumer arrow out. Every cache write comes from a named service. If you can\'t name who does an arrow\'s action, it\'s ambiguous.',
      ],
    },
    {
      heading: 'Arrows I drew wrong — do not repeat',
      tone: 'warn',
      points: [
        'Feed svc → Queue labelled "fan out on write". Feed svc is READ-only; Post svc is the producer.',
        'Queue → Database "fan out to all users". A queue does nothing on its own — add a Fan-out Worker box that consumes it.',
        'Redis ↔ Database. Caches don\'t talk to databases; services talk to both.',
        'Double-headed arrows everywhere. They hide direction, which is the whole point of a data-flow diagram.',
      ],
    },
    {
      heading: 'Redis feed layout',
      points: [
        'Key feed:{userId} — keyed by the READER, not the author. (Author-keyed buckets = fan-out-on-read in disguise.)',
        'ZSET: score = createdAt (or Snowflake id), member = postId. Store ids only; post details live in post:{postId} so an edit touches one key.',
        'Write: ZADD feed:42 <ts> <postId>. Trim: ZREMRANGEBYRANK feed:42 0 -1001 to keep the newest ~1000.',
        'Page: ZREVRANGEBYSCORE feed:42 (<cursor> -inf LIMIT 0 20. New cursor = score of last item returned.',
        'Celebrities: user_posts:{celebId} ZSET of their recent posts so the read-time pull is a cache hit, not a DB scan.',
      ],
    },
    {
      heading: 'Hybrid read path — the 5-step script',
      tone: 'good',
      points: [
        '1. Read feed:{userId} from Redis with created_at < cursor, limit N.',
        '2. Get the celebs this user follows from a CACHED / pre-tagged celebrity-ID set — never a follows-table query on the hot path.',
        '3. For each celeb, top N posts with the SAME created_at < cursor cutoff (user_posts:{celebId} or Post(user_id, created_at) index).',
        '4. K-way merge by timestamp (both sources already sorted), take limit.',
        '5. Return new cursor = last item\'s timestamp. Count the round trips out loud.',
      ],
    },
    {
      heading: 'Why the message queue',
      points: [
        'Fast writes: a 50k-follower author = 50k Redis writes; the user shouldn\'t wait. Ack after DB insert + enqueue.',
        'Absorbs spikes (big events) instead of hammering Redis.',
        'Reliability: unacked message is retried if a worker dies; ZADD is idempotent so retries are safe.',
        'Scale workers independently; Kafka partitioned by authorId.',
        'Cost: eventual consistency — followers see the post a few seconds late. Fine for social.',
      ],
    },
    {
      heading: 'Media upload & delivery',
      points: [
        'Presigned flow, all 3 steps: POST /posts creates post (status=pending) + returns presigned URL → client uploads DIRECTLY to S3 (multipart) → S3 event → worker marks ready, stores the permanent storage_key.',
        'Never store the presigned URL — it expires. Store storage_key + media_type.',
        'Put this in the BASE design, not "later". Deferring the known scalable answer cost points.',
        'CDN = edge cache for static media with S3 as origin. It does NOT replicate the database.',
        'Transcode variants (thumbnail, 480/720/1080p, HLS/DASH) so the CDN serves the right one per device/network.',
      ],
    },
    {
      heading: 'Indexes to name out loud',
      points: [
        'Follow(follower_id) → who do I follow.',
        'Follow(followee_id) → who follows this author (fan-out worker).',
        'Post(user_id, created_at) composite → latest posts per author, already sorted.',
      ],
    },
    {
      heading: 'Dissection — the implicit decisions in this design',
      tone: 'good',
      points: [
        'DRILL THE WHY, NOT THE WHAT. Per component: the decision it silently encodes, the alternative and what specifically breaks under it, the requirement that forced it, its cost, and what breaks first at 10×. A component no requirement forces is unjustified complexity.',
        'HYBRID FAN-OUT encodes: follower counts are power-law distributed, so one strategy cannot serve both a 200-follower user and a 50M-follower celebrity. Pure push means a celebrity post triggers 50M Redis writes and the tail of that fan-out lands minutes later; pure pull means a user following 2,000 accounts pays a 2,000-way merge per feed load. Forced by: 2B users AND a < 500 ms feed. Costs: two code paths, a celebrity threshold to tune, and a merge at read time. At 10×: the fan-out worker fleet and Redis write throughput, not read latency.',
        'MESSAGE QUEUE BETWEEN POST AND FAN-OUT encodes: the author must not wait for other people\u2019s feeds to be written. Alternative synchronous fan-out puts 50k Redis writes inside the POST request. Forced by: write latency being the author\u2019s experience, plus absorbing event spikes. Costs: eventual consistency — followers see the post seconds late, which the AP choice already licensed. Retry safety comes free because ZADD is idempotent.',
        'REDIS ZSET KEYED BY READER encodes: the feed is precomputed per consumer, which is the whole point of push. Author-keyed buckets would be fan-out-on-read wearing a cache costume. Forced by: reads having to be one lookup. Costs: storage is O(total follow edges), which is why you trim to ~1000 entries per feed.',
        'STORING POST IDs, NOT POST BODIES encodes: a post is mutable and shared across millions of feeds. Alternative denormalizing the body into every feed means one edit touches millions of keys. Forced by: edits and deletes existing at all. Costs: a hydration step (MGET post:{id}) on every read — a second round trip you should count out loud.',
        'CACHED CELEBRITY-ID SET encodes: nothing extra may touch the DB on the hot read path. Alternative querying the follows table per request to find which followees are celebrities adds a join to every feed load. Forced by: the latency budget. Costs: staleness when someone crosses the threshold, which is fine because the threshold is arbitrary anyway.',
        'CURSOR APPLIED PER SOURCE encodes: both sources must be cut at the same point in time or the merge produces duplicates and gaps. Alternative paginating each independently means a post can appear on two pages. Forced by: stable infinite scroll. Costs: the cursor is a timestamp, not an offset, so it must be passed to Redis and the celebrity query identically.',
        'PRESIGNED MULTIPART UPLOAD encodes: 4 GB of bytes must never transit an application server. Alternative file-in-request-body saturates app server bandwidth and memory. Forced by: the stated 4 GB upload size. Costs: a three-step flow with a pending state and an S3 event to finalize — which is why the permanent storage_key, never the expiring URL, is what gets stored.',
        'CDN PLUS TRANSCODED VARIANTS encodes: media delivery is a separate requirement from API latency. Alternative serving originals from S3 means a 4 GB source to a phone on cellular. Forced by: "media renders fast globally," which is why it was listed as its own NFR. Costs: transcode pipeline, storage multiplied per variant, invalidation strategy.',
        'STORAGE MODEL, SAID OUT LOUD: posts and follows are relational with real constraints (a unique index on (follower_id, followee_id) enforces idempotent follows at the DB), the access patterns are point lookups and time-ordered range scans by a known key, and the volume is well inside one primary with replicas — so Postgres, not Cassandra. The feed is the opposite shape: ephemeral, per-reader, sorted-by-score, tolerates loss and gets rebuilt — so Redis. Media is immutable blobs — so S3 with only the key in the DB. Three stores, three access patterns, each named.',
        'UNJUSTIFIED-COMPLEXITY CHECK: hot-key replication, in-process caching of the top keys, and a separate celebrity post cache are escalations. They belong in the design only once something can go viral or the Redis hop is measurably the bottleneck. Name them as escalations.',
      ],
    },
    {
      heading: 'My weaknesses in this mock',
      tone: 'warn',
      points: [
        'Asked for strong consistency on own posts + follows → eventual is fine without a business reason.',
        'Folded media load time into API latency → make it its own NFR.',
        'API: GET user/feed?page=&page_size=, POST user/post, POST user/follow → cursor pagination, plural nouns, idempotent PUT follow.',
        'Put the file in the POST body and deferred presigned URLs to "later".',
        'Never named the indexes or named "fan-out-on-read" when I described it.',
        'Looked up celebrities by querying the follows table per request → cached celeb-ID set.',
        'Said "CDN replicates the DB and S3" and had no media variants.',
        'Diagram arrows ambiguous: unclear who consumes the queue and writes Redis.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Feed generation',
      a: 'Fan-out on write: O(1) reads, huge write amplification for big accounts',
      b: 'Fan-out on read: no write cost, expensive reads for heavy followers',
      pick: 'Hybrid with ~100k follower threshold',
    },
    {
      axis: 'Consistency',
      a: 'Strong: own post visible instantly, more cost/complexity',
      b: 'Eventual: a few seconds of lag',
      pick: 'Eventual — social feeds are AP',
    },
    {
      axis: 'Pagination',
      a: 'Offset (page, page_size): simple, but new posts shift pages → dupes/gaps',
      b: 'Cursor (last timestamp): stable under inserts',
      pick: 'Cursor, always, for feeds',
    },
    {
      axis: 'Upload path',
      a: 'Through app servers: simple, but bandwidth on the app tier',
      b: 'Presigned direct-to-S3: servers only handle metadata',
      pick: 'Presigned multipart, in the base design',
    },
  ],

  quickfire: [
    { q: 'What is the cache key for the precomputed feed?', a: 'feed:{userId} — a Redis sorted set per reader; score = createdAt, member = postId.' },
    { q: 'Who consumes the message queue?', a: 'The Fan-out Worker. Post svc produces; the worker reads followers and ZADDs into each follower\'s feed.' },
    { q: 'Why not query the follows table to find celebrities at read time?', a: 'Extra DB round trip on the hot path. Keep a cached / pre-tagged celebrity-ID set.' },
    { q: 'How do you keep the merged feed strictly chronological with pagination?', a: 'Apply the same created_at < cursor to Redis and each celeb source, K-way merge by timestamp, take limit, new cursor = last item.' },
    { q: 'Why is a retried fan-out message safe?', a: 'ZADD of the same postId is idempotent — no duplicates.' },
    { q: 'What does a CDN actually do here?', a: 'Caches static media at the edge from S3 origin. It does not replicate the DB.' },
    { q: 'What do you store for media in the DB?', a: 'storage_key + media_type. Never the presigned URL — it expires.' },
  ],
};
