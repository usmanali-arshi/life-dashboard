import type { DesignSheet } from '../types';

export const networkingEssentials: DesignSheet = {
  slug: 'networking-essentials',
  title: 'Networking Essentials',
  kind: 'design',
  group: 'core-concepts',
  source: 'Hello Interview — Core Concepts',
  sourceUrl: 'https://www.hellointerview.com/learn/system-design/core-concepts/networking-essentials',
  tags: ['system-design', 'networking', 'protocols', 'load-balancing', 'resilience'],
  updated: '2026-12-28',

  gist: [
    'Scope first: networking is a deep focus in infrastructure and distributed systems interviews, and a surface topic in product and full-stack ones. For a lab FDE or applied-AI loop, know the protocol choices and the failure patterns cold, and treat packet-level detail as optional.',
    'Three layers carry every interview conversation: L3 (IP, addressing and routing), L4 (TCP vs UDP, where L4 load balancers live), L7 (HTTP, gRPC, SSE, WebSockets, where L7 load balancers and API gateways live). Naming all seven OSI layers scores nothing.',
    'The grading is on justification, not naming. Nearly every protocol question has a defensible sensible default plus a tradeoff you must say out loud. Pick, give the one-line reason, then volunteer the cost.',
  ],

  numbers: [
    { label: 'TCP handshake', value: '1 RTT (+1 for TLS 1.3)' },
    { label: 'Same-AZ / cross-AZ', value: '< 1 ms / 1–2 ms' },
    { label: 'Cross-region', value: '50–150 ms' },
    { label: 'Browser conns per origin', value: '6 (HTTP/1.1)' },
    { label: 'WebSocket heartbeat', value: '~30 s, under idle timeouts' },
    { label: 'Ephemeral ports per IP', value: '~65k' },
  ],

  sections: [
    {
      heading: 'Networking 101: the layers that earn points',
      points: [
        'LAYERS ARE ABSTRACTIONS, not trivia. Each one lets you reason about communication without the one below it. Say which layer a decision lives at and move on.',
        'L3, NETWORK: IP handles addressing and routing, breaks data into packets, and gives best-effort delivery with no guarantee of order or arrival. Everything reliable above it is built on top of that unreliability.',
        'L4, TRANSPORT: TCP and UDP. This is where ports live, and where an L4 load balancer forwards without reading your payload.',
        'L7, APPLICATION: HTTP, gRPC, SSE, WebSockets, WebRTC. Where routing by path or header, auth, TLS termination and rate limiting happen.',
        'A SIMPLE WEB REQUEST, end to end, is worth being able to narrate in 20 seconds: DNS resolves the hostname to an IP (with caching at OS and resolver), TCP connects to that IP on port 443, TLS negotiates, the HTTP request goes out, the response comes back, the connection is reused via keep-alive. Interviewers use this as a warm-up and as a probe.',
      ],
    },
    {
      heading: 'Transport layer: TCP vs UDP',
      points: [
        'TCP IS CONNECTION-ORIENTED AND RELIABLE: handshake before data, ordered delivery, retransmission of lost segments, flow control and congestion control. Cost is the handshake round trip, per-connection state, and head-of-line blocking (one lost segment stalls everything behind it).',
        'UDP IS CONNECTIONLESS AND BEST-EFFORT: no handshake, no ordering, no retransmission, tiny header. Cost is that you rebuild whatever reliability you need yourself.',
        'CHOOSE TCP by default: anything where a missing or reordered byte is a correctness bug. APIs, databases, file transfer, almost all of your design.',
        'CHOOSE UDP when stale data is worse than lost data: live voice and video, game state, telemetry and metrics, DNS lookups. The phrasing that scores: "a retransmitted frame arrives too late to be useful, so dropping it is the correct behavior."',
        'QUIC is UDP with reliability rebuilt in userspace, which gets you per-stream (not per-connection) loss recovery and 0-RTT resumption. It is what HTTP/3 runs on, and the honest answer to "why not just use UDP": somebody already did the hard part.',
      ],
    },
    {
      heading: 'Application layer: the protocol menu',
      points: [
        'HTTP/HTTPS is the default for client to server. Stateless request/response, caching and intermediaries for free, TLS for confidentiality and integrity. Start here and justify any move away from it.',
        'REST: resources and verbs over HTTP, stateless, cache-friendly, trivially debuggable. The sensible default for a public or client-facing API. Weakness is over-fetching and under-fetching, and chatty clients needing several round trips.',
        'GRAPHQL: client specifies exactly the fields it wants in one query. Right when you have many client types with divergent data needs (mobile wanting less than web) or a deeply nested object graph. Costs: caching is harder because every query is a POST to one endpoint, and an unbounded query is a performance footgun. Do not reach for it just to look modern.',
        'GRPC: binary protobuf over HTTP/2, generated clients, strong typed contracts, bidirectional streaming. The default for internal service-to-service traffic, especially polyglot fleets. Not natively callable from a browser, so you put REST or a proxy at the edge.',
        'SSE: one long-lived HTTP response that the server writes to over time. Server to client only, auto-reconnect built into the browser API, and it is ordinary HTTP so your existing LBs, auth and proxies work. The right answer for notifications, feeds, job progress and LLM token streaming.',
        'WEBSOCKETS: full duplex over a persistent connection after an HTTP upgrade. Use when the client also pushes continuously and latency matters: chat, collaborative editing, live cursors, trading. Cost is stateful servers, your own heartbeats, and real work on deploys and reconnects.',
        'WEBRTC: peer-to-peer media, UDP underneath, STUN for NAT discovery and TURN to relay when direct connection fails. Video and voice calls, p2p file transfer. Past a few participants you add an SFU and it stops being truly peer to peer.',
        'DECISION LINE, say it this way: server does not push → HTTP. Server pushes one way → SSE. Both sides push continuously → WebSockets. Internal and high volume → gRPC. Real-time media between users → WebRTC.',
      ],
    },
    {
      heading: 'Load balancing',
      points: [
        'CLIENT-SIDE LOAD BALANCING: the client gets the list of healthy servers (from a registry or DNS) and picks one itself. No extra hop, no middle box to scale, which is why it dominates internal service meshes and systems like Cassandra. Costs: every client needs the registry and the logic, and propagating membership changes is now your problem. Mention it; most candidates only know the dedicated kind.',
        'DEDICATED LOAD BALANCERS sit in the path. L4 forwards by IP and port without reading the payload, so it is fast, protocol-agnostic and keeps one connection end to end. L7 terminates the connection and reads the request, which buys path and header routing, TLS termination, retries and sticky sessions, and costs CPU and latency.',
        'FOR WEBSOCKETS the balancing decision happens once, at the HTTP upgrade. After that it is a persistent TCP connection and no further per-message balancing happens. L4 is the common recommendation for long-lived connections because of connection capacity and no double TCP hop, but note that ALB and Envoy handle WebSockets at L7 fine and you give up path and header routing at L4. This exact tradeoff is a known argument point, so having both sides ready is cheap credibility.',
        'ALGORITHMS: round robin for uniform work, least connections when request duration varies or connections are long-lived, consistent hashing when you need cache affinity or sharded state, weighted variants for mixed instance sizes.',
        'HEALTH CHECKS decide what "available" means. Shallow checks miss a broken dependency; deep checks can mark the entire fleet unhealthy the moment one shared database slows down. Say which you picked and why.',
      ],
    },
    {
      heading: 'Regionalization and latency',
      points: [
        'THE LADDER DRIVES THE ARCHITECTURE: < 1 ms in an AZ, 1 to 2 ms across AZs, 50 to 150 ms across regions. A synchronous cross-region call inside a user request is a deliberate choice you must defend, not an accident.',
        'CDN: serve static assets and cacheable responses from the edge, close to users. Also terminate TLS there so the expensive handshake is local and the origin connection stays warm. Cache invalidation strategy (TTL vs versioned URLs vs purge) is the usual follow-up.',
        'REGIONAL PARTITIONING: keep users and their data in one home region, route them there, and avoid cross-region reads on the hot path. This is also how you answer data residency requirements (GDPR, India, China) without hand-waving.',
        'ROUTING USERS TO A REGION: GeoDNS resolves by approximate location but failover is bounded by TTL and resolver location is not user location. Anycast announces one IP from many sites and lets the network pick, giving faster failover, which is why CDNs and DNS providers use it.',
        'THE CONSEQUENCE TO VOLUNTEER: once you partition by region, cross-region features (a global leaderboard, a user in region A messaging one in region B) need an explicit answer, usually async replication plus accepting eventual consistency.',
      ],
    },
    {
      heading: 'Failure handling: where the real deep dive goes',
      tone: 'warn',
      points: [
        'TIMEOUTS on every network call, always. The default of "wait forever" turns one slow dependency into thread exhaustion and a full outage. Set them from the dependency p99, not from a round number you like.',
        'RETRIES WITH EXPONENTIAL BACKOFF AND JITTER. Backoff stops you hammering a struggling service; jitter stops every client retrying in the same instant. Saying "jitter" unprompted is a reliable senior signal.',
        'ONLY RETRY WHAT IS SAFE TO RETRY: idempotent reads freely, writes only with an idempotency key. A retried payment without one is a duplicate charge, and interviewers do ask.',
        'RETRY BUDGETS: uncapped retries amplify an outage, turning a 20% failure rate into 3x the load on the thing that is already failing. Cap retries per request and as a fraction of total traffic.',
        'CIRCUIT BREAKERS: after a threshold of failures, stop calling the dependency and fail fast, then probe periodically (half-open) and close when it recovers. The point is to stop spending your own threads and latency budget on something that is already down, and to give it room to recover.',
        'WHERE THEY APPLY: external third-party APIs, database calls, service-to-service calls in a mesh, anything expensive enough to time out. Essentially every arrow you drew on the board.',
        'GRACEFUL DEGRADATION is the pairing that completes the answer: when the breaker is open, serve a cached or default response rather than an error, if the product allows it.',
      ],
    },
    {
      heading: 'Which requirement forces this choice',
      tone: 'good',
      points: [
        'EVERY CHOICE ON THIS SHEET HAS A DEFAULT. Reach past it only when a stated requirement forces it, and name which one. The escalation question: which requirement makes the default unacceptable? If you cannot name one, you are adding a protocol or a tier for free.',
        'NOTHING SAID ABOUT PUSH, ORDERING OR MEDIA → HTTP/REST, the default. Costs: chatty clients, over- and under-fetching.',
        '"A LATE PACKET IS WORTHLESS" — live voice/video, game state, telemetry → UDP or QUIC. TCP retransmits a frame that arrives too late to render and head-of-line blocks everything behind it. Costs: you rebuild ordering and loss recovery yourself.',
        'SERVER PUSHES, CLIENT DOES NOT — notifications, job progress, LLM token streams → SSE. Polling wastes a request per interval; WebSockets make you pay for stateful servers to serve a one-way need. Costs: proxies buffer it, and it is one direction only.',
        'BOTH SIDES PUSH CONTINUOUSLY — chat, collab cursors, trading → WEBSOCKETS. SSE cannot carry client-to-server and polling cannot hit the latency. Costs: stateful servers, every deploy drops connections, your own heartbeats, cross-node fanout.',
        'INTERNAL, HIGH-VOLUME, POLYGLOT SERVICE-TO-SERVICE → gRPC. REST pays JSON plus per-call overhead at that volume. Costs: not browser-native, so the edge needs a proxy.',
        'REAL-TIME MEDIA BETWEEN PARTICIPANTS → WEBRTC. Relaying media through your servers adds a hop and the bandwidth bill. Costs: NAT traversal, and an SFU past a few participants.',
        '"USERS ARE GLOBAL" PLUS A LATENCY NUMBER → CDN, then regional partitioning. A cross-region hop is 50–150 ms, which eats most consumer latency budgets on its own. Costs: every global feature now needs async replication and eventual consistency.',
        'DATA RESIDENCY — "data must stay in region" → REGIONAL PARTITIONING with a home region per user. A global primary physically cannot satisfy it. Costs: no cross-region reads on the hot path.',
        'WEBSOCKET CONNECTION CAPACITY IS THE CONSTRAINT → L4 LOAD BALANCER. L7 terminates and inspects, which is CPU and latency you do not need per connection. Costs: you lose path and header routing. Flip it when routing, TLS termination or retries at the edge are what is actually required → L7.',
        'SERVICE MESH, OR A CLIENT LIBRARY THAT ALREADY KNOWS THE REGISTRY → CLIENT-SIDE LOAD BALANCING. A dedicated LB is a hop and a thing to scale. Costs: logic in every client plus membership propagation.',
        'WHERE CANDIDATES LOSE POINTS: reaching for WebSockets when the requirement was one-way push, and for cross-region when one region plus a CDN was enough.',
        'RETRIES ARE THE EXCEPTION — they are forced by a failure mode, not a requirement. Timeout, jittered retry, circuit breaker and graceful degradation belong on every arrow that can be slow or down. Only idempotent reads retry freely; a write retries only with an idempotency key, or you have designed a duplicate charge.',
      ],
    },
    {
      heading: 'Things that bite in follow-ups',
      tone: 'warn',
      points: [
        'ROLLING DEPLOYS KILL EVERY WEBSOCKET. Answer with connection draining, client reconnect with jittered backoff, and a cursor or sequence number so the client fetches the gap over HTTP instead of replaying from scratch.',
        'RECONNECT STORMS after a region or LB failover. Same fix: jitter, plus capacity headroom for the reconnect spike.',
        'CROSS-NODE FANOUT: clients in one chat room land on different servers, so pushes need pub/sub (Redis, Kafka) between the connection tier and the app tier. This is the most commonly missing box in chat and live-comment designs.',
        'SSE AND PROXY BUFFERING: nginx and corporate proxies buffer responses by default, so the stream arrives in one lump at the end. Disable buffering explicitly.',
        'IDLE TIMEOUTS on LBs, proxies and carrier NAT silently kill long-lived connections. Heartbeat below the shortest timeout in the path.',
        'BACKPRESSURE: a slow consumer fills server-side buffers. Drop, coalesce to latest state, or disconnect. Saying "coalesce" shows you have actually run one of these.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'SSE vs WebSockets',
      a: 'SSE: one-way, plain HTTP, works with existing LBs, auth and proxies, browser reconnects for you',
      b: 'WebSockets: full duplex, lower per-message overhead, stateful servers and manual heartbeats',
      pick: 'SSE unless the client needs to push continuously. Most "real-time" requirements are server push only, and picking SSE there is the stronger answer',
    },
    {
      axis: 'L4 vs L7 load balancing',
      a: 'L4: raw throughput, protocol-agnostic, one connection end to end, high connection counts',
      b: 'L7: path and header routing, TLS termination, retries, sticky sessions, more CPU and latency',
      pick: 'L7 at the edge for HTTP traffic, L4 in front of it or for long-lived connections. For WebSockets say the balancing happens once at upgrade and name both options',
    },
    {
      axis: 'REST vs GraphQL',
      a: 'REST: cacheable, debuggable, simple, over- and under-fetching',
      b: 'GraphQL: exactly the fields the client asks for, one round trip, harder caching and unbounded query risk',
      pick: 'REST by default. GraphQL when multiple client types need genuinely different shapes of the same graph',
    },
    {
      axis: 'Client-side vs dedicated load balancing',
      a: 'Client-side: no extra hop, nothing in the middle to scale, logic and registry in every client',
      b: 'Dedicated: one place for policy, TLS and routing, an extra hop and a component to scale',
      pick: 'Dedicated at the edge for untrusted clients, client-side internally where you control the fleet and the service registry',
    },
  ],

  quickfire: [
    {
      q: 'TCP or UDP, in one line?',
      a: 'TCP unless a late packet is worthless. Live media, game state and telemetry take UDP; everything else takes TCP.',
    },
    {
      q: 'Why pick SSE over WebSockets?',
      a: 'The requirement is usually server push only. SSE is plain HTTP, so existing load balancers, auth and proxies work, and the browser reconnects automatically.',
    },
    {
      q: 'What actually happens on a WebSocket deploy?',
      a: 'Every connection drops. You need draining, jittered reconnect, and a cursor so the client fetches what it missed over HTTP.',
    },
    {
      q: 'L4 or L7 for WebSockets?',
      a: 'Balancing happens once at the HTTP upgrade. L4 for connection capacity and no double hop, L7 if you need path or header routing. Both ship in production.',
    },
    {
      q: 'What is client-side load balancing?',
      a: 'The client holds the healthy server list from a registry and picks itself. No middle hop, at the cost of logic in every client and membership propagation.',
    },
    {
      q: 'Why gRPC internally but not at the edge?',
      a: 'Binary protobuf over HTTP/2 with generated typed clients is efficient for service-to-service, but browsers cannot call it natively, so the edge stays REST.',
    },
    {
      q: 'How do you route users to a region?',
      a: 'GeoDNS or anycast, with the caveat that DNS failover is bounded by TTL and resolver location is not user location.',
    },
    {
      q: 'What makes a retry dangerous?',
      a: 'Non-idempotent writes without an idempotency key, and uncapped retries amplifying load on a dependency that is already failing.',
    },
    {
      q: 'When does a circuit breaker earn its place?',
      a: 'Any dependency that can be slow or down. It stops you spending threads and latency on a failed call, and gives the dependency room to recover.',
    },
    {
      q: 'Why does jitter keep coming up?',
      a: 'Synchronized clients retrying or reconnecting at the same moment recreate the outage. Jitter spreads them out, and it is a one-line answer that always lands.',
    },
  ],
};
