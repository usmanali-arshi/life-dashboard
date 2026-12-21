import type { PatternSheet } from '../types';

export const bfs: PatternSheet = {
  slug: 'bfs',
  title: 'BFS (Levels, Grids, Multi-source)',
  kind: 'pattern',
  source: 'Coding Patterns — breadth-first search',
  tags: ['graphs', 'bfs', 'queue', 'grid', 'trees'],
  updated: '2026-11-28',

  triggers: [
    '"Minimum number of moves / steps / minutes" on an unweighted graph or grid',
    '"Level by level", "by depth", "width of each level" on a tree',
    '"Distance from every cell to the nearest X" — multi-source BFS, seed with every X at once',
    '"Spreads", "infects", "rots" every minute — one BFS level equals one tick of the clock',
    'Board with moves that can wander forever (knight) — BFS with a visited set and a bound',
  ],

  routing: [
    { signal: 'Shortest path from one start to one target, equal-cost steps', use: 'A', why: 'First time BFS reaches the target is the shortest, because levels grow one step at a time.' },
    { signal: 'Need extra info per node (position, column, moves so far)', use: 'B', why: 'Put a tuple in the queue. Width of a tree level comes from heap-style positions.' },
    { signal: 'Many starting points spreading at once (rotting oranges)', use: 'C', why: 'Seed the queue with ALL sources. The clock is the number of levels, and leftover fresh cells mean -1.' },
    { signal: 'Distance from each cell to nearest 0 (01 Matrix)', use: 'D', why: 'Sources are the 0 cells. The result grid doubles as the visited check, and a neighbor is one more than the cell you came from.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Level-order BFS skeleton (the one to memorise)',
      when: 'Shortest path with equal-cost steps. Knight moves shown.',
      say: [
        'Every step costs the same, so BFS explores in order of distance and the first time I reach the target that distance is optimal. Dijkstra would be the answer if the steps had weights.',
        'Each queue entry carries the position plus the move count, so the distance travels with the node and I do not need a separate level loop.',
        'I mark visited at enqueue time, not at dequeue. Marking on dequeue lets the same cell be queued many times before it is ever expanded, and the queue blows up.',
        'The visited check is on the neighbour, not on the cell I just popped.',
        'On an infinite board I bound the coordinates, because the shortest path never needs to wander outward past the target.',
      ],
      code: `from collections import deque

def knight_moves(x, y):
    x, y = abs(x), abs(y)                      # board is symmetric
    dirs = [(2,1),(2,-1),(-2,1),(-2,-1),(1,2),(1,-2),(-1,2),(-1,-2)]
    queue = deque([(0, 0, 0)])                 # (x, y, moves)
    seen = {(0, 0)}
    while queue:
        cx, cy, moves = queue.popleft()
        if (cx, cy) == (x, y):
            return moves
        for dx, dy in dirs:
            nx, ny = cx + dx, cy + dy
            if (nx, ny) not in seen and nx >= -1 and ny >= -1:
                seen.add((nx, ny))             # mark on ENQUEUE
                queue.append((nx, ny, moves + 1))`,
      note: 'Check visited on the NEIGHBOR (nx, ny), never on the cell you just popped. nx >= -1 and ny >= -1 stops the search wandering off an infinite board; the best path never needs to go further out.',
    },
    {
      id: 'B',
      label: 'Carry state in the queue: tree width',
      when: 'Each node needs a position, column or depth.',
      say: [
        'Each node needs a position, not just a value, so I give every slot the index it would have in a full binary tree: the children of p sit at two p plus one and two p plus two.',
        'That numbering is what counts the empty gaps, so I never have to store the nulls.',
        'I process exactly one level per outer iteration by snapshotting the queue length first and popping that many.',
        'Width of a level is the last position minus the first, plus one. One pass over the nodes, so O(n).',
      ],
      code: `from collections import deque

def width_of_binary_tree(root):
    if not root:
        return 0
    queue = deque([(root, 0)])                 # (node, position)
    best = 0
    while queue:
        left_pos = queue[0][1]
        for _ in range(len(queue)):            # exactly one level
            node, pos = queue.popleft()
            if node.left:
                queue.append((node.left, 2 * pos + 1))
            if node.right:
                queue.append((node.right, 2 * pos + 2))
        best = max(best, pos - left_pos + 1)   # pos is the last node of the level
    return best`,
      note: 'Every slot in the full tree has a fixed number: children of p sit at 2p+1 and 2p+2. Empty gaps between the leftmost and rightmost node are counted by the numbering and never stored. Append takes ONE argument, so a pair needs double parentheses: queue.append((node, pos)).',
    },
    {
      id: 'C',
      label: 'Multi-source BFS: rotting oranges',
      when: 'Several sources spread at the same time and a clock matters.',
      say: [
        'Every source goes into the queue before the loop starts. BFS then expands them all in lockstep, which is exactly what simultaneous spread means.',
        'One full level per minute, so the counter increments outside the inner loop, once per level, never per cell.',
        'I track the fresh count so the loop stops the moment nothing is left to rot. That is what keeps a final empty minute from being counted, and it makes the nothing-fresh case return zero with no special casing.',
        'If fresh is still positive at the end, those cells were walled off, so I return minus one.',
      ],
      code: `from collections import deque

def oranges_rotting(grid):                     # "R" rotten, "F" fresh, "." empty
    rows, cols = len(grid), len(grid[0])
    dirs = [(1,0),(0,1),(-1,0),(0,-1)]
    queue, fresh = deque(), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "R":
                queue.append((r, c))           # EVERY source starts in the queue
            elif grid[r][c] == "F":
                fresh += 1
    minutes = 0
    while queue and fresh > 0:                 # stop once nothing is left to rot
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "F":
                    grid[nr][nc] = "R"
                    fresh -= 1
                    queue.append((nr, nc))     # only the newly rotted cell
        minutes += 1                           # once per level, outside the inner loop
    return minutes if fresh == 0 else -1`,
      note: 'Loop condition includes fresh > 0 so a final empty minute is never counted, and the no-fresh-oranges case returns 0 without a special case. Test: R F F / F F . / . F F gives 4. Walled-off fresh orange gives -1.',
    },
    {
      id: 'D',
      label: 'Multi-source BFS: distance to nearest 0',
      when: 'Fill a grid with each cell distance to the closest source.',
      say: [
        'Same multi-source idea, but the sources are the zeros and the output is a distance for every cell.',
        'I initialise the distance grid to minus one, which doubles as the visited marker, so there is no separate set to keep in sync.',
        "No level counter is needed here, because each cell takes its parent's distance plus one at the moment it is discovered.",
        'BFS guarantees the first time a cell is reached it is reached from the nearest source. O(rows times columns).',
      ],
      code: `from collections import deque

def update_matrix(mat):
    rows, cols = len(mat), len(mat[0])
    dirs = [(1,0),(0,1),(-1,0),(0,-1)]
    dist = [[-1] * cols for _ in range(rows)]  # -1 = not reached yet
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if mat[r][c] == 0:                 # sources are the ZEROS
                dist[r][c] = 0
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for dr, dc in dirs:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return dist`,
      note: 'The output grid has the same shape as the input and starts as -1, which doubles as the visited check. No level counter is needed because each cell reads its distance from the cell that reached it. Test: 0 0 0 / 0 1 0 / 1 1 1 gives [[0,0,0],[0,1,0],[1,2,1]].',
    },
  ],

  complexity: {
    time: 'O(V + E). On an m x n grid that is O(m·n)',
    space: 'O(V) for the queue and visited. Grid versions that mutate the input skip the visited set',
    note: 'Each cell is enqueued at most once because it is marked when added. Marking on pop instead lets duplicates pile up in the queue.',
  },

  sections: [
    {
      heading: 'Checklist before submitting',
      tone: 'good',
      points: [
        'What goes into the queue, and does every append and popleft use that same shape?',
        'Is the visited check on the NEIGHBOR (nr, nc), not the cell just popped?',
        'Is the bounds check written with rows and cols as integers, with no len() on them?',
        'Is the counter outside the inner for loop and bumped once per level?',
        'For a distance problem say aloud: "distance to what, from what, so what starts the queue?"',
        'Trace the smallest example by hand, then the empty or no-op case.',
      ],
    },
    {
      heading: 'Python mechanics',
      points: [
        'deque(iterable, maxlen): the second argument is maxlen, NOT a start value. deque([root], 0) throws away everything you add.',
        'deque([(root, 0)]): tuple inside a list inside deque(...). Match the brackets from the inside out.',
        'queue.append takes exactly one argument. A pair is queue.append((a, b)).',
        'popleft() is O(1). list.pop(0) is O(n), so never use a plain list as the queue.',
        'Snapshot len(queue) at the top of the while to process one level: for _ in range(len(queue)).',
        'Negative indices wrap in Python. Check 0 <= nr < rows BEFORE indexing the grid.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Counter bumped per popped node instead of per level. Same bug showed up in oranges, 01 Matrix and knight attempts.',
        'Visited checked on the current cell, so no neighbor is ever enqueued and the answer is always -1.',
        'Queue seeded with (0, 0) instead of every source. Multi-source BFS needs all sources in before the loop starts.',
        'Resetting fresh = 0 right after counting it, so the -1 check can never fire.',
        'Return condition written backwards: leftover fresh oranges is the -1 case.',
        'Building a list per level when the output must be a grid shaped like the input.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'Queue entry shape: deque([root], 0), append(a, b) and a mismatched deque([(root,0]) all broke correct logic. Read each queue line aloud and say what goes in and what comes out.',
        'Fixes did not carry into the next draft: the (0,0) seed and the n_r typo survived two rounds. After a correction, reread the whole function top to bottom.',
        'Naming drift: neighbors defined, directions used. A variable called freshies held the rotten oranges.',
        'Picking the wrong sources in a distance problem (01 Matrix: seeded the 1s, sources are the 0s).',
        'Rotting Oranges and 01 Matrix were guided with hints and have not been resubmitted yet. Redo both cold before moving on.',
        'Same root cause as the heap and matrix sheets: losing track of what shape a container call takes or returns.',
      ],
    },
  ],

  problems: [
    { name: 'Binary Tree Level Order Traversal', difficulty: 'Medium', twist: 'The pure for _ in range(len(queue)) pattern with no extras. Warm-up for everything below.' },
    { name: 'Maximum Width of Binary Tree', difficulty: 'Medium', twist: 'Carry (node, pos) with 2p+1 and 2p+2. Gaps are counted by the numbering.' },
    { name: 'Minimum Knight Moves', difficulty: 'Medium', twist: 'Infinite board: abs() symmetry plus a -1 bound, mark visited on enqueue.' },
    { name: 'Rotting Oranges', difficulty: 'Medium', twist: 'Multi-source BFS. Count fresh, decrement as they rot, -1 if any remain. Redo cold.' },
    { name: '01 Matrix', difficulty: 'Medium', twist: 'Sources are the zeros. Result grid starts at -1 and doubles as visited. Redo cold.' },
    { name: 'Shortest Path in Binary Matrix', difficulty: 'Medium', twist: 'Eight directions and the start cell counts as step 1. Check blocked start and end first.' },
    { name: 'Open the Lock', difficulty: 'Medium', twist: 'Graph is implicit: neighbors are the 8 one-wheel turns. Dead ends go into the visited set up front.' },
    { name: 'Word Ladder', difficulty: 'Hard', twist: 'Build neighbors with wildcard patterns (h*t) so each word is not compared to every other.' },
  ],
};
