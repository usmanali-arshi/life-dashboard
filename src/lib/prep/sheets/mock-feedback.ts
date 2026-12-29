import type { DesignSheet } from '../types';

/**
 * Running log of system design mock-interview feedback. Unlike the lesson
 * sheets, this one is about ME — what I keep getting wrong. Read the gist,
 * "Recurring weaknesses" and the checklist before every interview.
 * (R) = came up in more than one mock.
 */
export const mockFeedback: DesignSheet = {
  slug: 'mock-feedback',
  title: 'Mock Interview Feedback',
  kind: 'design',
  group: 'mock-feedback',
  source: 'My system design mocks — Instagram, Facebook News Feed',
  tags: ['system-design', 'feedback', 'feed', 'fan-out', 'api-design'],
  updated: '2026-11-28',

  gist: [
    'Mocks logged: Instagram (Nov 2026), Facebook News Feed (Nov 2026). (R) = flagged in more than one mock — highest priority.',
    'Strong already: requirements, entity identification, HLD fundamentals (top marks on FB HLD).',
    'Losing points on: cursor pagination, articulating the hybrid feed read path, API hygiene, and thinking one layer past "add a cache".',
  ],

  numbers: [
    { label: 'Feed load target', value: '< 500 ms' },
    { label: 'Celebrity threshold', value: '~100k followers' },
    { label: 'Multipart chunk size', value: '5–10 MB' },
    { label: 'Max video upload (IG)', value: '4 GB' },
    { label: 'FB scale', value: '2B users' },
  ],

  sections: [
    {
      heading: 'Recurring weaknesses — read first',
      tone: 'warn',
      points: [
        '(R) CURSOR PAGINATION — missed in both mocks. Every list endpoint: GET /feed?cursor=<last_post_ts>&limit=20. Never page + page_size.',
        '(R) HYBRID FEED READ PATH — weak articulation in both. Memorise the 5-step script below.',
        '(R) API HYGIENE — idempotent PUT for follow, plural nouns, identity from the auth token, presigned URL is not an endpoint.',
        'ONE LAYER PAST "ADD A CACHE" — hot keys, replication, what bottlenecks next.',
        'NOT NAMING THINGS — name patterns (fan-out-on-read/write), indexes and tradeoffs explicitly.',
        'OVER-ASKING FOR STRONG CONSISTENCY — improved in FB mock (picked AP correctly). Keep it that way.',
        'DEFERRING THE SCALABLE ANSWER — if I know the pattern (presigned URLs), put it in the HLD, not "later".',
        'CDN MECHANICS — edge cache for static assets, origin = blob store. It does NOT replicate the database.',
      ],
    },
    {
      heading: 'Requirements',
      points: [
        '(R) Latency is a first-class NFR for consumer apps — with a number. "Feed loads < 500 ms" beats "low latency".',
        'Media latency is SEPARATE from API latency. Say it as its own requirement — it later justifies CDN + variants.',
        '(R) Social / feed systems are AP. A post 1–2 s late is fine; an error page is not. Strong consistency only with a business reason (money, inventory, bookings).',
        'Let scale drive architecture out loud: "2B users → pull-on-read for everyone is too slow → push or hybrid fan-out."',
      ],
    },
    {
      heading: 'Core entities',
      points: [
        'Split metadata from bytes: Post (caption, user_id, created_at) in the DB; Media (the file) in S3.',
        'Follow (follower_id, following_id) — ONE directional row per relationship. A follows B and B follows A = two rows.',
        'Feed entity depends on the design — say which: fan-out-on-read → computed view, not stored. Fan-out-on-write / hybrid → precomputed per-user Redis list, so list it.',
        'For feed problems at scale (almost always hybrid): User, Post, Follow, Feed.',
      ],
    },
    {
      heading: 'API',
      points: [
        'Resource-oriented, plural nouns, no verbs: POST /posts, GET /feed — not POST /user/post.',
        'Follow is idempotent: PUT /users/{id}/followers, unfollow DELETE /users/{id}/followers. Back it with a unique constraint on (follower_id, following_id).',
        '(R) Caller identity comes from the auth token, never the body. Otherwise anyone can forge follows for another account.',
        'Presigned URLs are an S3 detail, not my API. POST /posts returns an upload_url; don\'t list it as its own endpoint.',
        'Never put the file in the create request body.',
      ],
    },
    {
      heading: 'High-level design',
      points: [
        'Big files never touch app servers. 1) POST /posts creates post (status=pending) + returns presigned URL. 2) Client uploads directly to S3 (multipart). 3) S3 event → worker marks ready, stores the permanent S3 key.',
        'Never store the presigned URL in the DB — it expires. Store storage_key + media_type.',
        '(R) Name indexes for every critical-path query: Follow(follower_id), Post(user_id, created_at) composite.',
        'Name the pattern + its cost: "this is fan-out-on-read — simple, but expensive when a user follows thousands."',
        'Call out the latency cost of each hop as I go, and keep the diagram consistent with what I\'m saying.',
      ],
    },
    {
      heading: 'Hybrid feed — say it in this exact order',
      tone: 'good',
      points: [
        '1. Normal users: post → queue → fan-out workers push post_id into each follower\'s Redis feed.',
        '2. Celebrities (> ~100k followers): SKIP the fan-out write entirely.',
        '3. Read time: fetch Redis feed + celebrity posts from the DB via Post(user_id, created_at), using a CACHED celebrity-ID set — never a follows-table query on the hot path.',
        '4. Merge = standard sorted-list merge by timestamp (K-way if several celebs). Both sources are already time-ordered.',
        '5. Cursor applies to EACH source: same created_at < cursor cutoff to Redis AND the celeb query, merge, take limit, new cursor = last item\'s timestamp.',
      ],
    },
    {
      heading: 'Deep-dive gotchas',
      tone: 'warn',
      points: [
        'Nothing extra on the hot read path — count DB round trips; cache anything looked up per request.',
        'HOT KEYS: a viral post on one Redis node just moves the bottleneck from DB to cache. Replicate across nodes (post:123#1..N, read a random replica) and/or add an in-process cache. Raise it unprompted whenever something can go viral.',
        'CDN caches static media at the edge; origin = S3. It does not replicate the DB.',
        'CDN alone isn\'t enough: transcode to variants (thumbnails, 480p/720p/1080p, HLS/DASH) and serve the right one per device/network.',
      ],
    },
    {
      heading: 'Facebook News Feed — where I lost points',
      points: [
        'POST /follow → PUT /users/{id}/followers (idempotent).',
        'page + page_size → cursor = last post\'s timestamp.',
        'Listed presigned URL as an API endpoint → mention it in the upload flow only.',
        'Struggled to explain celebrity read-time merge → rehearse the 5-step script.',
        'Didn\'t apply cursor to both sources → same cutoff to Redis + celeb query, then merge.',
        'Missed hot key at the cache layer → replicate hot keys.',
        'Minor: diagram inconsistencies, naming, perf callouts.',
      ],
    },
    {
      heading: 'Instagram — where I lost points',
      points: [
        'Strong consistency for own posts + follows → eventual is fine.',
        'Media load time folded into latency → separate media delivery NFR.',
        'GET user/feed?page=&page_size= → GET /feed?cursor=&limit=.',
        'POST user/post, POST user/follow → POST /posts, PUT /users/{id}/followers.',
        'File in POST body, presigned URL "later" → presigned URL in the base HLD.',
        'No indexes → Follow(follower_id), Post(user_id, created_at).',
        'Described fan-out-on-read without naming it → name it + its cost.',
        'Queried follows table per request to find celebs → cached celebrity-ID set.',
        '"CDN replicates the DB and S3" → CDN caches static media from S3 at the edge.',
        'No media variants → transcode to multiple resolutions/bitrates.',
      ],
    },
    {
      heading: '60-second pre-interview checklist',
      tone: 'good',
      points: [
        'Latency number + separate media latency NFR? AP stated for social?',
        'Scale number → architecture consequence?',
        'Bytes separated from metadata? Feed entity justified by the fan-out choice?',
        'Cursor pagination on every list? Idempotent follow? Identity from token?',
        'Large files via presigned URL in the base design (not as an endpoint)?',
        'Indexes named for every critical query?',
        'Every pattern named with its tradeoff?',
        'Hybrid read path: cached celeb set → per-source cursor → sorted merge?',
        'Hot key: what happens when one item goes viral?',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Fan-out-on-write vs on-read',
      a: 'Fast reads from a precomputed feed; write amplification for accounts with huge followings',
      b: 'Cheap writes, simple; slow and expensive reads when a user follows thousands',
      pick: 'Hybrid: write for normal users, read for celebrities (> ~100k followers)',
    },
    {
      axis: 'Consistency for a social feed',
      a: 'Strong: own posts visible instantly, but more cost and complexity',
      b: 'Eventual (AP): posts show up 1–2 s late, system stays up',
      pick: 'Eventual unless there is a business reason',
    },
    {
      axis: 'Feed: stored entity vs computed view',
      a: 'Stored (Redis per user): fast reads, needs fan-out workers',
      b: 'Computed at read time: no extra storage, slow at scale',
      pick: 'Stored when using hybrid fan-out — say which out loud',
    },
  ],

  quickfire: [
    { q: 'Why not page + page_size for a feed?', a: 'New posts shift items between pages → duplicates or gaps. Cursor = last post\'s timestamp gives a stable scroll.' },
    { q: 'Which HTTP method for follow, and why?', a: 'PUT /users/{id}/followers — idempotent, so retries can\'t create duplicate follows.' },
    { q: 'Where does follower_id come from?', a: 'The authenticated session/token on the server, never the request body.' },
    { q: 'How do you know which followees are celebrities on read?', a: 'A cached / pre-tagged set of celebrity IDs — not a query on the follows table.' },
    { q: 'How do you paginate a hybrid feed?', a: 'Apply the same cursor cutoff to the Redis feed and the celebrity query, merge by timestamp, take limit.' },
    { q: 'A post goes viral and its Redis key melts one node. Fix?', a: 'Replicate the hot key across cache nodes and spread reads; optionally an in-process cache on app servers.' },
    { q: 'Do you store the presigned URL?', a: 'No — it expires. Store the permanent S3 key + media_type.' },
    { q: 'What does the CDN actually do?', a: 'Caches static media from the S3 origin at edge locations; pair it with per-device media variants.' },
  ],
};
