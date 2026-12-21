import type { PatternSheet } from '../types';

export const graphs: PatternSheet = {
  slug: 'graphs',
  title: 'Graphs (Topo Sort, Dijkstra, Bellman-Ford, Floyd-Warshall)',
  kind: 'pattern',
  source: 'Coding Patterns — graphs & shortest paths',
  tags: ['graphs', 'bfs', 'heap', 'shortest-path', 'topological-sort'],
  updated: '2026-11-28',

  triggers: [
    '"Prerequisites" / "dependencies" / "can you finish" / "valid order" — a DAG question, so topological sort',
    '"Cheapest" / "shortest" / "minimum time" with non-negative weights — Dijkstra',
    '"At most k stops / k edges" — the edge count is part of the state; Bellman-Ford with k+1 rounds',
    '"Minimise the maximum step" / "effort" / "bottleneck" — Dijkstra with max() instead of +',
    '"Distance between every pair" / "for each city, how many within threshold" with n ≤ ~100 — Floyd-Warshall',
    'A grid where moving between cells has a cost — it is a graph; each cell is a node, DIRS gives the edges',
  ],

  routing: [
    { signal: 'Order of tasks with prerequisites, or detect a cycle in a directed graph', use: 'A', why: 'Kahn peels nodes with no remaining prereqs. If some never reach 0, they sit on a cycle.' },
    { signal: 'Single-source cheapest path, weights ≥ 0', use: 'B', why: 'The heap pops in cost order, so the first time you pop a node its cost is final.' },
    { signal: 'Cheapest path that uses at most k stops', use: 'C', why: 'Round i only extends paths by one edge, so k+1 rounds = at most k+1 flights. Plain Dijkstra prunes paths you still need.' },
    { signal: 'Path cost is the largest single step, not the sum', use: 'B', why: 'Same Dijkstra with new_cost = max(cost, step). Works because max, like sum, never decreases along a path.' },
    { signal: 'All-pairs distances on a small graph', use: 'D', why: 'Three loops, k outermost. O(n³) is fine for n ≤ 100 and much simpler than n Dijkstras.' },
  ],

  template: [
    {
      id: 'A',
      label: "Kahn's topological sort (BFS on indegree)",
      when: 'Course Schedule I/II, build order, cycle detection in a directed graph.',
      say: [
        'I count prerequisites per node and keep a queue of everything that currently has zero left.',
        'Popping a node means it can be safely ordered, so I decrement only the edges going out of it and enqueue anything that just hit zero.',
        'That restriction matters: looping over the whole edge list inside the loop decrements edges from nodes that are not ready yet, and cycles slip through undetected.',
        'If the output has fewer than n nodes, the rest are stuck in a cycle. Course Schedule I returns that boolean, Course Schedule II returns the order itself. O(n plus e).',
      ],
      code: `from collections import deque

def can_finish(n, prerequisites):
    unlocks = [[] for _ in range(n)]      # unlocks[p] = courses p is a prereq for
    prereqs_left = [0] * n                 # indegree
    for course, prereq in prerequisites:   # [a, b] means b -> a
        unlocks[prereq].append(course)
        prereqs_left[course] += 1

    ready = deque(c for c in range(n) if prereqs_left[c] == 0)
    order = []
    while ready:
        course = ready.popleft()
        order.append(course)
        for nxt in unlocks[course]:        # ONLY this node's outgoing edges
            prereqs_left[nxt] -= 1
            if prereqs_left[nxt] == 0:
                ready.append(nxt)

    return len(order) == n                 # Course Schedule II: return order if so, else []`,
      note: 'Build the adjacency list first. Looping over the whole edge list inside the while loop decrements edges that do not start at the popped node, and cycles slip through.',
    },
    {
      id: 'B',
      label: 'Dijkstra (sum or max)',
      when: 'Non-negative weights. Swap + for max() for minimum-effort / bottleneck problems.',
      say: [
        'Weights are non-negative, so a min-heap keyed on cost hands me nodes in order of final distance, and the first time I pop the destination that cost is optimal.',
        'I push the same tuple shape every time, cost first, so the heap orders by what I care about.',
        'I do not delete stale heap entries. I skip them by checking the popped cost against the best known distance, which is lazy deletion and keeps the code short.',
        'O(e log v). For a bottleneck or minimum-effort variant I swap the sum for a max and everything else stands.',
      ],
      code: `import heapq

def dijkstra(n, graph, src, dst):          # graph[u] = [(v, w), ...]
    dist = [float('inf')] * n
    dist[src] = 0
    heap = [(0, src)]                      # (cost, node) — SAME shape every push
    while heap:
        cost, u = heapq.heappop(heap)
        if u == dst:
            return cost                    # first pop of dst is optimal
        if cost > dist[u]:
            continue                       # stale entry
        for v, w in graph[u]:
            new_cost = cost + w            # min-effort: max(cost, w)
            if new_cost < dist[v]:
                dist[v] = new_cost
                heapq.heappush(heap, (new_cost, v))
    return -1`,
      note: 'Grid version: node = (r, c), neighbours = (r + dr, c + dc). Check every coordinate pairs row with dr and col with dc.',
    },
    {
      id: 'C',
      label: 'Bellman-Ford with k+1 rounds (k stops)',
      when: 'Cheapest Flights Within K Stops. The default interview answer.',
      say: [
        'k stops means at most k plus one edges, so I relax every edge k plus one times and the round count enforces the constraint directly. That is why I would choose this over Dijkstra here: the limit is on edge count, not on cost.',
        "Each round reads the previous round's distances and writes into a copy.",
        'Without the copy, one round can chain several flights together and silently break the stop limit, which is the failure that passes the sample and fails the tests.',
        'O(k times e).',
      ],
      code: `def cheapest(n, flights, src, dst, k):
    prices = [float('inf')] * n
    prices[src] = 0
    for _ in range(k + 1):                 # k stops = k + 1 edges
        tmp = prices.copy()                # read last round, write this round
        for frm, to, price in flights:
            if prices[frm] + price < tmp[to]:
                tmp[to] = prices[frm] + price
        prices = tmp
    return -1 if prices[dst] == float('inf') else prices[dst]`,
      note: 'Without .copy(), one round can chain several flights and break the stop limit. Dijkstra alternative: heap of (cost, city, flights_taken), revisit a city only if you arrive with FEWER flights than before.',
    },
    {
      id: 'D',
      label: 'Floyd-Warshall (all pairs)',
      when: 'Find the City With the Smallest Number of Neighbors, any all-pairs question with small n.',
      say: [
        'All-pairs with a small n, so I let every node take a turn as an intermediate.',
        'k is the outermost loop and that order is the correctness argument: by the time k is used as an intermediate, every path through earlier intermediates is already settled.',
        'Initialise the diagonal to zero, fill in the direct edges, and leave everything else infinite. For an undirected graph I set both directions.',
        'O(n cubed), which is fine up to a few hundred nodes and far simpler than running Dijkstra from every source.',
      ],
      code: `def all_pairs(n, edges):
    dist = [[float('inf')] * n for _ in range(n)]   # * n INSIDE the brackets
    for i in range(n):
        dist[i][i] = 0
    for u, v, w in edges:                  # undirected: set both directions
        dist[u][v] = min(dist[u][v], w)
        dist[v][u] = min(dist[v][u], w)
    for k in range(n):                     # k OUTERMOST
        for i in range(n):
            for j in range(n):
                if dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist`,
      note: 'Tie-break to the largest index: loop cities ascending and update on `count <= best`. Then return the CITY, not the count.',
    },
  ],

  complexity: {
    time: 'Kahn O(V + E). Dijkstra O(E log V). Bellman-Ford with k rounds O(k·E). Floyd-Warshall O(V³).',
    space: 'O(V + E) for the adjacency list and heap/queue. Floyd-Warshall O(V²) for the matrix.',
    note: 'Dijkstra needs non-negative weights. Negative weights → Bellman-Ford (V−1 rounds, one more round that still relaxes = negative cycle).',
  },

  sections: [
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        'Topo sort: "Indegree here means prerequisites left. A cycle means some courses never reach zero, so I compare how many I took to n."',
        'Dijkstra: "The heap pops in cost order, so the first time I pop the target, that cost is final."',
        'Min effort: "Cost is the max step, not the sum. Dijkstra still works because max never decreases along a path."',
        'K stops: "Round i gives the cheapest cost using at most i flights, so k + 1 rounds. I copy each round so a round extends paths by only one edge."',
        'Floyd-Warshall: "n ≤ 100, so O(n³) is fine. Dijkstra from every node is the alternative on sparse graphs."',
      ],
    },
    {
      heading: 'Edge direction and naming',
      points: [
        '[a, b] in Course Schedule means "b before a": edge b → a, and a gets the indegree.',
        'u = node you just popped, v = its neighbour. In an interview say course / next_course, city / next_city.',
        'Name containers by meaning: unlocks, prereqs_left, ready, fewest_flights. It makes the narration follow itself.',
        'Every heap push uses the same tuple shape. Mixing (cost, node) and (cost, (node, x)) breaks the pop line.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Looping over ALL edges inside the BFS loop instead of adj[u] → wrong answer on cycles and O(V·E).',
        'Plain Dijkstra on a stop-limited problem → a cheap path with too many stops prunes the valid one.',
        'Bellman-Ford without .copy() → paths longer than k+1 edges in one round.',
        '[[inf] for _ in range(n)] makes rows of length 1. Write [[inf] * n for _ in range(n)].',
        'Floyd-Warshall with k as an inner loop → wrong distances. k is always outermost.',
        'Returning dist[k] or the last count instead of dist[dst] / the best city. Re-read the return line against the question.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'Leftover variables after a rewrite: flights_used and start were read but never assigned. Before submitting, scan every name you READ and find where it was ASSIGNED.',
        'Typos that change meaning: height vs heights, nc = row + dc instead of col + dc. On grid problems, read each coordinate line aloud: "row with dr, col with dc".',
        'heapq.heappush((x, y)) with no heap argument. Same family as the heap section: heapq functions always take the heap first.',
        'Computing the answer but returning something else (count instead of the city index, distances[k] instead of dst). Write the return line first, then fill the body.',
        'Algorithm picked correctly every time. The misses are all in the last 10% — a 30-second read-through before running would have caught every one.',
        '`return True if x else False` → just `return x`.',
      ],
    },
  ],

  problems: [
    { name: 'Course Schedule', difficulty: 'Medium', twist: "Kahn's. Then redo it with DFS three-colour cycle detection (unvisited / visiting / done)." },
    { name: 'Course Schedule II', difficulty: 'Medium', twist: 'Same template, return the order list. Edge direction now matters.' },
    { name: 'Network Delay Time', difficulty: 'Medium', twist: 'Plain Dijkstra; answer is max(dist), or -1 if any node is unreachable.' },
    { name: 'Path With Minimum Effort', difficulty: 'Medium', twist: 'Dijkstra on a grid with max() instead of +.' },
    { name: 'Cheapest Flights Within K Stops', difficulty: 'Medium', twist: 'Bellman-Ford k+1 rounds with copy, or Dijkstra with (cost, city, flights) state.' },
    { name: 'Find the City With the Smallest Number of Neighbors at a Threshold Distance', difficulty: 'Medium', twist: 'Floyd-Warshall, then count with the <= tie-break to the largest index.' },
    { name: 'Swim in Rising Water', difficulty: 'Hard', twist: 'Minimum-effort again in disguise: cost = max(cost, grid[nr][nc]).' },
    { name: 'Alien Dictionary', difficulty: 'Hard', twist: 'Build the edges yourself from adjacent words, then topo sort. Prefix case ("abc" before "ab") is invalid.' },
  ],
};
