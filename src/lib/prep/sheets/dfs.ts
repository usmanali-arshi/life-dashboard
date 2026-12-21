import type { PatternSheet } from '../types';

export const dfs: PatternSheet = {
  slug: 'dfs',
  title: 'DFS (Tree, Graph, Grid)',
  kind: 'pattern',
  source: 'Coding Patterns: DFS',
  tags: ['dfs', 'trees', 'graphs', 'grids', 'backtracking'],
  updated: '2026-11-28',

  triggers: [
    '"Value at each node depends on its subtrees" (tilt, diameter, max path sum): postorder, return the aggregate, accumulate the metric on the way up',
    '"All root-to-leaf paths" / subsets / combinations: backtracking with a snapshot on save',
    'Grid with up / down / left / right neighbours and a "connected region" (flood fill, islands): mark visited on entry',
    '"Is this region connected to the border" / "which cells reach both oceans" / "enclosed": start the search from the border, not from each region',
    '"Is this graph a valid tree": n-1 edges plus connectivity',
    'Copy or clone a graph that has cycles: mark on entry, keyed by node.value',
  ],

  routing: [
    { signal: 'Per-node value computed from children aggregates, total tracked across the tree', use: 'A', why: 'Postorder hands the aggregate up while a closure variable collects the side metric. Simplest version.' },
    { signal: 'Same, but you want no nonlocal state', use: 'B', why: 'Return (aggregate, metric) and combine the children metrics explicitly at each level.' },
    { signal: 'Return every root-to-leaf path, or every subset / combination', use: 'C', why: 'One live path list mutated with append / pop. Saving a result must copy it at that instant.' },
    { signal: 'Connected region on a grid, flood, count components, copy a cyclic graph', use: 'D', why: 'Cycles are everywhere, so the visited mark is what stops the recursion. It goes first, right after the base case.' },
    { signal: 'Does this region touch the border / which cells are enclosed', use: 'E', why: 'Inverting the search makes it one pass: whatever the border can reach is safe, the rest is not.' },
    { signal: 'Two sources to reach (two oceans), answer is the overlap', use: 'F', why: 'Same inversion, one reachable set per source, then intersect.' },
    { signal: 'Is this graph a tree', use: 'G', why: 'n-1 edges rules out cycles. One DFS from any node then proves connectivity. No cycle tracking needed.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Postorder aggregate with a nonlocal side metric',
      when: 'Binary Tree Tilt, and the family: diameter, max path sum.',
      say: [
        'The metric at a node needs results from both children, so it cannot be computed on the way down. That forces postorder: recurse left, recurse right, then combine.',
        'Two different things are flowing here, and I separate them out loud: the aggregate I return to my parent, and the running total I accumulate on the side.',
        'The total is nonlocal rather than a parameter, because an int parameter is copied into each frame and the caller never sees the update.',
        'The null case returns the identity for the aggregate, which is zero here. O(n) time, O(h) stack.',
      ],
      code: `def calculate_tilt(root):
    total = 0

    def dfs(node):
        nonlocal total
        if node is None:
            return 0
        left = dfs(node.left)
        right = dfs(node.right)
        total += abs(left - right)        # metric at THIS node, after both children
        return node.val + left + right    # aggregate handed to the parent

    dfs(root)
    return total`,
      note: 'The metric needs both children results, so it cannot be computed on the way down. Do not thread an int down as a parameter: ints are immutable, so each frame changes its own copy and the caller never sees it.',
    },
    {
      id: 'B',
      label: 'Postorder returning a tuple (no nonlocal)',
      when: 'Same problems as A when you would rather not mutate closure state.',
      say: [
        'Same shape without mutating closure state: every call returns a pair, the aggregate for the parent and the running metric.',
        'I unpack both children, combine, and hand a new pair upward.',
        'I subtract what the recursive calls returned, never the child nodes themselves, which would be a type error.',
        'I would reach for this version if they push back on the nonlocal. Same O(n).',
      ],
      code: `def calculate_tilt(root):
    def dfs(node):
        if node is None:
            return 0, 0                   # (subtree sum, tilt total)
        l_sum, l_tilt = dfs(node.left)
        r_sum, r_tilt = dfs(node.right)
        tilt = l_tilt + r_tilt + abs(l_sum - r_sum)
        return node.val + l_sum + r_sum, tilt

    return dfs(root)[1]`,
      note: 'Never subtract the child nodes (root.left - root.right is a TypeError). Subtract what the recursive calls returned.',
    },
    {
      id: 'C',
      label: 'Backtracking path, snapshot on save',
      when: 'Path Sum II, subsets, permutations, combination sum, word search.',
      say: [
        'One mutable path, appended on the way in and popped on the way out, so it always holds the current root-to-node path.',
        'When the saving condition fires I append a copy of the path, not the path itself. Appending the reference means every saved entry ends up pointing at the same list, which is empty by the time the traversal finishes.',
        'The pop is the backtrack, and it goes after both recursive calls so siblings start from the correct state.',
        'O(n) nodes times the cost of copying a path.',
      ],
      code: `def path_sum(root, target):
    result = []

    def dfs(node, remaining, path):
        if node is None:
            return
        path.append(node.val)                         # the VALUE, not the node
        if not node.left and not node.right and node.val == remaining:
            result.append(path[:])                    # snapshot, never the live list
        dfs(node.left, remaining - node.val, path)
        dfs(node.right, remaining - node.val, path)
        path.pop()                                    # undo on the way out

    dfs(root, target, [])
    return result`,
      note: 'Rule: mutate the original for traversal, snapshot on save. result.append(path) stores a reference, and by the end every saved entry is the same emptied list. path[:], list(path) and path.copy() all work. Shallow copy is enough for ints.',
    },
    {
      id: 'D',
      label: 'Grid / graph DFS, mark on entry (flood fill)',
      when: 'Flood Fill, islands, any connected-region problem. Also graph copy.',
      say: [
        'I capture the original colour before writing anything, because that value is what defines the region.',
        'I mark on entry, before exploring, so a cell cannot be re-entered through a neighbour.',
        'The guard is already visited or not the start colour, return. Comparing against the target colour instead lets the fill leak past the boundary.',
        'The visited set also makes the case where the new colour equals the old one terminate instead of looping forever.',
        'Bounds check before recursing. O(rows times columns).',
      ],
      code: `def flood_fill(image, sr, sc, color):
    rows, cols = len(image), len(image[0])
    start = image[sr][sc]                             # record the ORIGINAL colour first
    DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]
    visited = set()

    def dfs(r, c):
        if (r, c) in visited or image[r][c] != start:
            return
        visited.add((r, c))                           # mark on entry, before exploring
        image[r][c] = color
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                dfs(nr, nc)                           # two args, not dfs((nr, nc))

    dfs(sr, sc)
    return image`,
      note: 'Compare against the start colour (!= start), not the target colour, or the fill leaks across boundaries. The visited set also makes the start == color case terminate on its own. For graph copy: the guard is node.value in adj_list, and the write adj_list[node.value] = [...] happens before the neighbour loop.',
    },
    {
      id: 'E',
      label: 'Border-outward search with a sentinel (Surrounded Regions)',
      when: 'Anything asking whether a region touches the edge.',
      say: [
        'The question is really which regions touch the border, so I search inward from the border instead of outward from every region. Starting a DFS at each region tells me nothing, because no cell knows whether its component reached an edge.',
        'I write a sentinel character on everything reachable from the edge. That one write does two jobs: it blocks re-entry the way a visited set would, and it tags the cell as safe for the final pass.',
        'Then one sweep flips the leftover open cells, which were never reached and are therefore enclosed, and restores the sentinels.',
        'O(rows times columns), with no extra set.',
      ],
      code: `def solve(grid):
    if not grid or not grid[0]:
        return grid
    rows, cols = len(grid), len(grid[0])
    DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]

    def dfs(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or grid[r][c] != "O":
            return
        grid[r][c] = "#"                              # sentinel: visited AND safe
        for dr, dc in DIRS:
            dfs(r + dr, c + dc)

    for r in range(rows):
        dfs(r, 0)
        dfs(r, cols - 1)
    for c in range(cols):
        dfs(0, c)
        dfs(rows - 1, c)

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "O":
                grid[r][c] = "X"                      # never reached from the border: enclosed
            elif grid[r][c] == "#":
                grid[r][c] = "O"                      # restore the safe ones
    return grid`,
      note: 'The sentinel does two jobs in one write: it blocks re-entry like a visited set and it tags the cell as safe for the final pass, so no separate set is needed. Running DFS from every cell cannot work because nothing tells the code which components touch the edge.',
    },
    {
      id: 'F',
      label: 'Two-source reachability, then intersect (Pacific Atlantic)',
      when: 'Two targets, answer is cells that reach both.',
      say: [
        'Two reachability sets, one per ocean, and the answer is their intersection.',
        'Water flows downhill, so I invert it and search upward from each coast: I move to a neighbour only when it is at least as high as where I am.',
        'Pacific is the left and top edges, Atlantic is the right and bottom. I say that before writing the loops, because the copy-paste slip is passing the wrong set into one of them.',
        'Marking on entry makes each cell visited at most once per ocean, so O(rows times columns).',
      ],
      code: `def pacific_atlantic(grid):
    if not grid or not grid[0]:
        return []
    rows, cols = len(grid), len(grid[0])
    DIRS = [(0, 1), (1, 0), (-1, 0), (0, -1)]
    pacific, atlantic = set(), set()

    def dfs(r, c, reach):
        if (r, c) in reach:
            return
        reach.add((r, c))                             # mark on entry, nowhere else
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] >= grid[r][c]:
                dfs(nr, nc, reach)                    # climbing: water flows the other way

    for r in range(rows):
        dfs(r, 0, pacific)                            # left edge   -> Pacific
        dfs(r, cols - 1, atlantic)                    # right edge  -> Atlantic
    for c in range(cols):
        dfs(0, c, pacific)                            # top edge    -> Pacific
        dfs(rows - 1, c, atlantic)                    # bottom edge -> Atlantic

    return [list(cell) for cell in pacific & atlantic]`,
      note: 'Pacific = left + top, Atlantic = right + bottom. Say that out loud before writing the loops, because the copy-paste slip is passing the wrong set into one of them. Output is List[List[int]], so convert the tuples.',
    },
    {
      id: 'G',
      label: 'Valid tree: edge count, then one DFS',
      when: 'Graph Valid Tree.',
      say: [
        'A tree on n nodes has exactly n minus one edges, so I check the edge count first and can reject immediately without touching the graph.',
        'With the count fixed, connectivity is the only thing left: n minus one edges plus connected forces acyclic, because any cycle would leave some node unreachable.',
        'So I build the adjacency list, run one DFS from node zero, and compare the visited count to n.',
        'O(n plus e). The alternative, counting components and checking for one, works but adds bookkeeping for the same answer.',
      ],
      code: `def valid_tree(n, edges):
    if len(edges) != n - 1:
        return False                                  # a tree on n nodes has exactly n-1 edges
    adj = {i: [] for i in range(n)}
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    seen = set()

    def dfs(node):
        if node in seen:
            return
        seen.add(node)
        for nxt in adj[node]:                         # this node's neighbours, not the whole dict
            dfs(nxt)

    dfs(0)
    return len(seen) == n                             # connected + n-1 edges => no cycle`,
      note: 'Connected with n-1 edges forces acyclic, since any cycle needs an extra edge beyond a spanning tree. The longer route (loop over all nodes, count components, require count == 1) works but adds bookkeeping for the same answer.',
    },
  ],

  walkthrough: {
    title: 'Deriving Pacific Atlantic cold',
    steps: [
      {
        label: 'Invert the question',
        body: 'Asking "can this cell reach the ocean" means a DFS from every cell. Ask instead which cells the ocean can reach, and start from the ocean edge.',
      },
      {
        label: 'Flip the flow condition',
        body: 'Walking inland from the ocean you climb, so a neighbour is allowed only if it is at least as high as the current cell.',
        code: 'grid[nr][nc] >= grid[r][c]',
      },
      {
        label: 'One function, two sets',
        body: 'Pass the reachable set as a parameter so the same dfs serves both oceans. Left and top edges seed Pacific, right and bottom edges seed Atlantic.',
      },
      {
        label: 'Intersect',
        body: 'A cell in both sets drains to both oceans. Convert each tuple to a list to match the return type.',
        code: 'return [list(cell) for cell in pacific & atlantic]',
      },
    ],
  },

  complexity: {
    time: 'O(n) for trees, O(V + E) for graphs, O(m·n) for grids',
    space: 'O(V) visited plus O(depth) recursion stack. For a tree the stack is O(h)',
    note: 'Python recursion depth is about 1000. A skewed tree or a long snaking grid path can hit RecursionError. Say you would switch to an explicit stack or BFS if depth is unbounded.',
  },

  sections: [
    {
      heading: 'Mark on entry, the invariant',
      tone: 'good',
      points: [
        'Literal order, every time: base case, visited check, mark, explore.',
        'Mark after the neighbour loop and a cell is revisited before it is marked. Unbounded recursion on any cycle. Trees are safe, grids and graphs are not.',
        'Mark in the caller right before recursing while the callee also checks on entry, and the callee returns instantly. No crash, traversal silently stops one hop in.',
        'Key type must match the check. Visited keyed by node.value means test node.value. An object against a dict of ints is always False, with no error.',
        'A sentinel written into the grid is visited and classification in a single write.',
      ],
    },
    {
      heading: 'Python mechanics that decide these problems',
      points: [
        '`nonlocal` binds to the nearest enclosing function scope and the name must already be assigned there. `global` always targets module scope and can create the name.',
        'A method body is an ordinary function scope, so `total = 0` before a nested def plus `nonlocal total` works without self.',
        'Ints are immutable: `abs_ += x` inside a recursive call changes that frame only. Accumulate on the way back up, by return value or nonlocal.',
        '`path[:]` copies the list. `result.append(path)` stores a reference to the one live list.',
        '`dfs((r, c))` into `def dfs(r, c)` is a TypeError at the first recursive call. Read every call site when the helper takes more than one parameter.',
        'Negative indices wrap silently in Python, so bounds-check before indexing.',
      ],
    },
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        '"Postorder: I need both children results before this node can compute anything, so I return the aggregate and accumulate the metric on the way up."',
        '"The grid has cycles, so I mark a cell visited on entry, before exploring its neighbours."',
        '"The question is whether a region touches the border, so I start from the border and mark what it reaches instead of testing each region."',
        '"A tree on n nodes has exactly n-1 edges and is connected, so checking both rules out a cycle."',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Flood fill with no start colour recorded: the fill leaks across colour boundaries. Compare != start.',
        'Marking or colouring inside the neighbour loop, gated on a valid neighbour: a 1x1 grid or a local peak never gets marked.',
        'Surrounded Regions run from every cell: no way to tell border-connected from enclosed. Start at the border.',
        'Pacific Atlantic: wrong set passed into the bottom-row loop, and a set of tuples returned where List[List[int]] is declared.',
        'Valid tree: no edge-count check, an undefined count variable, and iterating adj_list (the dict) instead of adj_list[node], which also shadows node.',
        'Tree tilt: subtracting TreeNode objects instead of the returned sums, and never returning the tilt at all.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'Visited placement is the most recurring bug, in three forms across four problems: marked too late (Surrounded Regions), wrong key type (Copy Graph regression), marked early by the caller (Pacific Atlantic). Fix: mark first thing inside dfs and nowhere else.',
        'Silent wrong answers outnumber crashes. Before calling a DFS done, hand-trace one case that has a cycle, a boundary cell and an already-visited revisit.',
        'Packed tuple into a multi-parameter call, twice in a row on Flood Fill. Check every recursive call site for it.',
        'Reference versus snapshot when saving mutable state (Path Sum II).',
        'Syntax slips carried over from the heap section: stray characters (<.cols), undefined names, empty loop bodies. Reread for typos before checking logic.',
      ],
    },
  ],

  problems: [
    { name: 'Binary Tree Tilt', difficulty: 'Easy', twist: 'Postorder returns the subtree sum while the tilt accumulates as a side effect. Do it with nonlocal and again with a tuple.' },
    { name: 'Flood Fill', difficulty: 'Easy', twist: 'Record the start colour first. Mark on entry. Handles start == color for free via visited.' },
    { name: 'Path Sum II', difficulty: 'Medium', twist: 'Backtracking on a tree. Append node.val, snapshot path[:] at the leaf, pop on the way out.' },
    { name: 'Copy Graph (adjacency dict)', difficulty: 'Medium', twist: 'Mark on entry keyed by node.value. Write the entry before recursing into neighbours.' },
    { name: 'Graph Valid Tree', difficulty: 'Medium', twist: 'n-1 edges plus one DFS for connectivity. No cycle detection needed.' },
    { name: 'Surrounded Regions', difficulty: 'Medium', twist: 'Invert: DFS from border Os with a sentinel, then one flip pass.' },
    { name: 'Pacific Atlantic Water Flow', difficulty: 'Medium', twist: 'Two reachable sets seeded from opposite edges, climbing with >=, then intersect.' },
  ],
};
