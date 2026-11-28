import type { DesignSheet } from '../types';

export const systemDesignFeedback: DesignSheet = {
  slug: 'system-design-feedback',
  title: 'System Design Mock Feedback',
  kind: 'design',
  source: 'My mocks — Instagram, Facebook News Feed (Nov 2026)',
  tags: ['system-design', 'mocks', 'feeds', 'weaknesses'],
  updated: '2026-11-28',

  gist: [
    'The same misses keep recurring across mocks: cursor pagination, the hybrid-feed read path, API hygiene, going one layer past "add a cache", and naming patterns, indexes and tradeoffs. Fix those and the score moves.',
    'Read the universal rules and the recurring-weaknesses section before every interview (~5 min). The per-problem sections are for detail.',
    'Social and feed systems default to AP with a latency number. At ~2B users let scale force hybrid fan-out, and say the scale number before the consequence.',
  ],

  numbers: [
    { label: 'Mocks logged', value: '2' },
    { label: 'Feed latency target', value: '< 500ms' },
    { label: 'Scale anchor', value: '~2B users' },
    { label: 'Celebrity threshold', value: '> ~100k followers' },
    { label: 'Multipart chunk', value: '5–10MB' },
    { label: 'Pre-interview read', value: '~5 min' },
  ],

  sections: [
    {
      heading: 'Requirements',
      tone: 'good',
      points: [
        'Latency is a first-class NFR for consumer apps, always with a number. "Feed loads < 500ms" beats "low latency". Came up in both mocks.',
        'Media latency is not API latency. Call it out as its own requirement ("metadata fast AND photos/videos render fast"). This is what later justifies CDN + variants.',
        'Social and feed systems are AP. Seeing a post 1–2s late is fine; an error page is not. Ask for strong consistency only with a business reason (money, inventory, bookings).',
        'Let scale drive architecture, and say so. At ~2B users pull-on-read for everyone is too slow, so push or hybrid fan-out. State the number, then the consequence.',
      ],
    },
    {
      heading: 'Core entities',
      points: [
        'Split the metadata from the bytes. `Post` (caption, user_id, created_at) lives in the DB; `Media` (the file) lives in blob storage (S3).',
        'The social graph is a `Follow` entity (`follower_id`, `following_id`), one directional row per relationship. A follows B and B follows A is two rows.',
        'The Feed entity depends on the design, so say it explicitly. Fan-out-on-read: feed is a computed view, not stored. Fan-out-on-write or hybrid: feed is precomputed and stored (Redis list/ZSET per user), so list it as an entity.',
        'For feed problems at scale (almost always hybrid), list User, Post, Follow, Feed. The Instagram feedback said "not stored" and the FB feedback said "list it"; the rule above reconciles both.',
      ],
    },
    {
      heading: 'API hygiene',
      tone: 'good',
      points: [
        'Feeds and lists use cursor pagination, never `page` + `page_size`. `GET /feed?cursor=<last_post_ts>&limit=20` returns posts older than the cursor. New posts cannot shift pages, so no dupes or gaps and stable infinite scroll.',
        'Resource-oriented paths, plural nouns, no verbs: `POST /posts`, `GET /feed`.',
        'Follow is idempotent: `PUT /users/{id}/followers`, unfollow is `DELETE /users/{id}/followers`. Calling twice gives the same result. Back it with a unique constraint on `(follower_id, following_id)`.',
        'Caller identity comes from the auth token, never the body. `follower_id` and `user_id` are derived server-side, otherwise anyone can forge actions for another account.',
        'Presigned URLs are not part of your API. Do not list them as an endpoint; mention them inside the upload flow: `POST /posts` returns an upload URL.',
        'Never put the file in the create request body.',
      ],
    },
    {
      heading: 'High-level design',
      points: [
        'Big files never touch app servers. Say all three steps of the presigned flow: (1) `POST /posts` creates the post record with status `pending` and returns a presigned S3 URL; (2) the client uploads directly to S3, multipart in 5–10MB chunks for large files; (3) an S3 event triggers a worker that marks the post `ready` and stores the permanent S3 key.',
        'Never store the presigned URL in the DB. It expires.',
        'Store enough to render later: `storage_key` (or media_url) plus `media_type` (image/video).',
        'Name an index for every critical-path query: `Follow(follower_id)` answers "who do I follow", and `Post(user_id, created_at)` as a composite gives the latest posts per user, already sorted.',
        'Name the pattern and its tradeoff. "This is fan-out-on-read: simple, but expensive when a user follows thousands of accounts."',
        'Call out performance implications as you go, and keep the diagram consistent with what you are saying: same service names, same arrows.',
      ],
    },
    {
      heading: 'Hybrid feed — say it in this exact order',
      tone: 'good',
      points: [
        '1. Normal users: post → queue → fan-out workers push the post_id into each follower\'s Redis feed.',
        '2. Celebrities (> ~100k followers): skip the fan-out write entirely.',
        '3. Read time: the feed service fetches the Redis feed plus celebrity posts from the DB (`Post(user_id, created_at)` index), using a cached celebrity-ID set. Never a follows-table query.',
        '4. The merge is a standard sorted-list merge by timestamp. Both sources are already time-ordered, so walk them together (K-way if there are several celebs).',
        '5. The cursor applies to each source independently: pass the same `created_at < cursor` cutoff to Redis and to the celebrity query, merge, take `limit`, and return the new cursor as the last item\'s timestamp.',
      ],
    },
    {
      heading: 'Deep-dive habits',
      tone: 'good',
      points: [
        'Nothing extra on the hot read path. Count the DB round trips, and cache anything looked up per request.',
        'Hot keys: caching is not solved. A viral post on one Redis node just moves the bottleneck from DB to cache. Fix by replicating the hot key across cache nodes (e.g. `post:123#1..N`, read from a random replica) and/or a small in-process cache on the app servers. Raise it unprompted whenever something can go viral.',
        'The CDN caches static media at the edge. It does NOT replicate the database. Origin is S3.',
        'A CDN alone is not enough, so add media variants. Transcode to multiple resolutions and bitrates (thumbnails, 480p/720p/1080p, HLS/DASH) and let the CDN serve the right one per device and network.',
      ],
    },
    {
      heading: 'Facebook News Feed — ideal skeleton',
      points: [
        'FR: create post, follow/unfollow, view a chronological feed of followed accounts (infinite scroll).',
        'NFR: AP / eventual, feed < 500ms, 2B users, read-heavy.',
        'Entities: User, Post, Follow, Feed.',
        'API: `POST /posts` · `PUT /users/{id}/followers` · `DELETE /users/{id}/followers` · `GET /feed?cursor=&limit=`.',
        'HLD: Post service, Follow service and Feed service; Posts + Follows DB with indexes; Redis feed cache.',
        'Deep dives: hybrid fan-out (order above), per-source cursor, hot-key replication.',
        'Overall result: strong on requirements, entities and HLD (top marks on HLD). Points lost on API details and deep-dive articulation.',
      ],
    },
    {
      heading: 'Facebook News Feed — where points were lost',
      tone: 'warn',
      points: [
        'Said `POST /follow`. Fix: `PUT /users/{id}/followers` (idempotent).',
        'Said `page` + `page_size`. Fix: cursor is the last post\'s timestamp.',
        'Listed the presigned URL as an API endpoint. Fix: mention it in the upload flow only.',
        'Struggled to explain the celebrity read-time merge. Fix: rehearse the 5-step hybrid script.',
        'Did not apply the cursor to both sources. Fix: same cutoff to Redis and the celeb query, then merge.',
        'Missed the hot key at the cache layer. Fix: replicate hot keys across cache nodes.',
        'Minor: diagram inconsistencies, naming, performance callouts. Fix: keep the diagram in sync and mention the latency cost of each hop.',
      ],
    },
    {
      heading: 'Instagram / photo-sharing feed — ideal skeleton',
      points: [
        'FR: create post (photo/video), follow, chronological feed of followees.',
        'NFR: availability over consistency (eventual), feed < 500ms, media renders fast globally, read-heavy, uploads up to 4GB.',
        'Entities: User, Post, Media, Follow (plus Feed if hybrid).',
        'API: `POST /posts` returns {post_id, upload_url} · `PUT /users/{id}/followers` · `GET /feed?cursor=&limit=`.',
        'HLD: API gateway → Post / Follow / Feed services; Postgres (Users, Posts, Follows); S3 for media; presigned upload.',
        'Deep dives: hybrid feed · multipart presigned upload with S3 event → mark ready + transcode · CDN in front of S3 plus variants.',
      ],
    },
    {
      heading: 'Instagram — where points were lost',
      tone: 'warn',
      points: [
        'Asked for strong consistency on own posts and follows. Fix: eventual is fine; justify strong only with a business need.',
        'Folded media load time into general latency. Fix: a separate "media delivery" NFR.',
        'Wrote `GET user/feed?page=&page_size=`. Fix: `GET /feed?cursor=&limit=`.',
        'Wrote `POST user/post` and `POST user/follow`. Fix: `POST /posts` and `PUT /users/{id}/followers`.',
        'Put the file in the POST body and deferred the presigned URL to "later". Fix: presigned URL in the basic HLD.',
        'Did not mention indexes. Fix: `Follow(follower_id)` and `Post(user_id, created_at)`.',
        'Described fan-out-on-read but did not name it. Fix: name it and its cost.',
        'Queried the follows table per request to find celebs. Fix: a cached celebrity-ID set.',
        'Said "CDN replicates the DB and S3". Fix: the CDN caches static media from S3 at the edge.',
        'No media variants. Fix: transcode to multiple resolutions and bitrates.',
      ],
    },
    {
      heading: 'My recurring weaknesses — update after each mock',
      tone: 'warn',
      points: [
        'Cursor pagination. Missed in both mocks. Default for every list endpoint, cursor is the last item\'s timestamp.',
        'Hybrid feed read path. Weak articulation in both. Memorise the 5-step script, especially "cached celeb set", "sorted merge", "cursor per source".',
        'API hygiene. Idempotent PUT for follow, plural nouns, identity from the token, presigned URL is not an endpoint.',
        'Thinking one layer past "add a cache". Hot keys, replication, what bottlenecks next.',
        'Not naming things. Patterns (fan-out-on-read/write), indexes, tradeoffs.',
        'Over-asking for strong consistency. Improved in the FB mock, where AP was chosen correctly.',
        'Deferring the scalable answer. Put known patterns in the HLD, not "later".',
        'Fuzzy on CDN mechanics. Edge cache for static assets, origin is the blob store, plus variants.',
      ],
    },
    {
      heading: 'Getting better',
      tone: 'good',
      points: [
        'Requirements: no gaps in the FB mock.',
        'Entity identification.',
        'High-level design fundamentals: top marks in the FB mock.',
        'Choosing AP for social systems.',
      ],
    },
    {
      heading: '60-second pre-interview checklist',
      tone: 'good',
      points: [
        'Latency number plus a separate media latency NFR? AP stated for social?',
        'Scale number → architecture consequence?',
        'Bytes separated from metadata? Feed entity justified by the fan-out choice?',
        'Cursor pagination on every list? Idempotent follow? Identity from the token?',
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
      axis: 'Fan-out on write vs on read',
      a: 'On write: precompute each user\'s feed in Redis. Fast reads, expensive writes.',
      b: 'On read: assemble at request time. Simple and cheap writes, expensive when a user follows thousands of accounts.',
      pick: 'Hybrid at ~2B users. Push for normal users, skip the write for accounts over ~100k followers, and merge their posts at read time using a cached celebrity-ID set.',
    },
    {
      axis: 'Strong vs eventual consistency',
      a: 'Strong: money, inventory, bookings. Needs a stated business reason.',
      b: 'Eventual: feeds, follows, likes. A post showing up 1–2s late is fine.',
      pick: 'AP for social systems. The Instagram mock lost points for asking for strong consistency on own posts and follows with no business reason.',
    },
    {
      axis: 'Offset vs cursor pagination',
      a: 'Offset (`page` + `page_size`): new posts shift the pages, causing dupes and gaps.',
      b: 'Cursor (last item\'s timestamp): stable under inserts, clean infinite scroll.',
      pick: 'Cursor on every feed or list endpoint. Missed in both mocks, so say it before being asked.',
    },
    {
      axis: 'Cache the hot key vs replicate it',
      a: 'One cache key: simple, but a viral post bottlenecks a single Redis node.',
      b: 'Replicated key (`post:123#1..N`, random replica read) plus an in-process cache on app servers.',
      pick: 'Replicate. Caching moves the bottleneck from DB to cache; replication spreads it. Bring it up unprompted for anything that can go viral.',
    },
  ],

  quickfire: [
    { q: 'How do you paginate the feed?', a: 'Cursor = last item\'s timestamp. `GET /feed?cursor=&limit=20` returns posts older than the cursor, so new posts cannot shift pages.' },
    { q: 'Walk me through reading a hybrid feed.', a: 'Redis feed (pushed from normal users) plus celebrity posts pulled from the DB via the cached celeb-ID set and the `Post(user_id, created_at)` index. Sorted merge by timestamp, take limit, new cursor is the last timestamp.' },
    { q: 'How do you know which followees are celebrities at read time?', a: 'A cached celebrity-ID set. Never a follows-table query per request.' },
    { q: 'How does the cursor work across two sources?', a: 'Same `created_at < cursor` cutoff to Redis and to the celeb query, merge, take limit, return the last item\'s timestamp as the new cursor.' },
    { q: 'How do you upload a 4GB video?', a: 'Presigned multipart. `POST /posts` creates a pending record and returns the URL, the client uploads in 5–10MB chunks straight to S3, an S3 event triggers a worker that marks it ready and stores the permanent key. Never store the presigned URL.' },
    { q: 'What does the CDN actually do?', a: 'Caches static media from S3 at the edge. It does not replicate the DB. Pair it with variants (multiple resolutions and bitrates) so each device gets the right one.' },
    { q: 'A post goes viral. What breaks?', a: 'The hot key. One Redis node takes all the reads, so replicate the key across nodes and add a small in-process cache on the app servers.' },
    { q: 'Which consistency model for a feed?', a: 'AP, eventual. A post appearing 1–2s late is fine and an error page is not. Strong only with a business reason.' },
    { q: 'How is follow modelled in the API?', a: '`PUT /users/{id}/followers` (idempotent), `DELETE` to unfollow, unique constraint on `(follower_id, following_id)`.' },
    { q: 'Where does user_id come from?', a: 'The auth token, derived server-side. Never the request body.' },
    { q: 'Which indexes does the feed need?', a: '`Follow(follower_id)` for who I follow, and `Post(user_id, created_at)` composite for latest posts per user, already sorted.' },
    { q: 'Is the Feed an entity?', a: 'Depends on the fan-out choice. On read it is a computed view; on write or hybrid it is precomputed and stored in Redis, so list it.' },
  ],
};
