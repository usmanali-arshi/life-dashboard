import type { PatternSheet } from '../types';

export const backtracking: PatternSheet = {
  slug: 'backtracking',
  title: 'Backtracking',
  kind: 'pattern',
  source: 'Coding Patterns — Recursion',
  tags: ['recursion', 'backtracking', 'dfs', 'combinatorics'],
  updated: '2026-12-26',

  triggers: [
    '"Return all" / "find every" / "generate all" + subsets, combinations, permutations, partitions',
    '"All valid X" where validity can be checked while building, not only at the end',
    'Place N items subject to mutual conflicts (N-Queens, Sudoku)',
    'Find a path through a grid that spells, sums, or matches something',
    'Count-only variants: the same recursion, returning an int instead of collecting',
    'NOT backtracking: "how many ways" with overlapping subproblems and no need for the answers themselves is DP. "Shortest path" is BFS.',
  ],

  routing: [
    { signal: 'All subsets of an array', use: 'B', why: 'Every prefix is itself an answer, so collect at every node and let the loop advance with i + 1.' },
    { signal: 'Combinations of a fixed size k', use: 'B', why: 'Same loop, but the leaf is depth-defined: collect when len(path) == k and return.' },
    { signal: 'Elements may be reused without limit', use: 'B', why: 'Recurse with i instead of i + 1. Holding start still re-offers the same element.' },
    { signal: 'Input contains duplicate values', use: 'B', why: 'Sort, then skip a value a sibling already tried at this level: if i > start and nums[i] == nums[i-1].' },
    { signal: 'Partition a string or array into pieces', use: 'B', why: 'The loop variable is a cut point, not an element. Recurse from end + 1.' },
    { signal: 'Order matters (permutations)', use: 'B', why: 'Start index has to go: it forbids reorderings, which are now distinct answers. Guard with a used-set over range(n).' },
    { signal: 'Build a valid string from a small alphabet', use: 'C', why: 'No collection to index into. One guarded recursive call per symbol, and validity does all the pruning.' },
    { signal: 'Place items with mutual conflicts', use: 'E', why: 'Depth advances through rows; every column stays available, so no start index. Conflicts live in sets.' },
    { signal: 'Path through a grid matching a target', use: 'D', why: 'The four neighbours are the choices. Mark the cell on the way in, unmark on the way out.' },
  ],

  template: [
    {
      id: 'B',
      label: 'Start-index loop (the default)',
      when: 'Selecting from a fixed collection. Learn this one first; most combination-family problems are this with one line changed.',
      say: [
        'This is collection-driven, so each frame picks one element and the start index stops me from generating the same combination in a different order.',
        'Every node here is itself a valid subset, so I append on entry rather than waiting for a leaf.',
        'That is safe because the loop only ever recurses with i + 1, so every child extends its parent with an element drawn from strictly later in the array. No two nodes in the tree hold the same path.',
        'There is no explicit base case: when start reaches the end of the array the loop body never runs, so the call appends and returns on its own.',
        'I copy with path[:] when I collect, because path is one shared list that I mutate. Appending path itself would put the same object in the result every time.',
        'Output comes out in preorder depth-first order, because the append sits at the top of the function.',
      ],
      code: `def backtrack(start):
    result.append(path[:])              # every node is a subset
    for i in range(start, len(nums)):
        path.append(nums[i])            # choose
        backtrack(i + 1)
        path.pop()                      # un-choose

backtrack(0)
return result`,
      note: 'One recursive call, inside a loop. If you ever see a loop AND two recursive calls, or a loop and none, you have blended two templates.',
    },
    {
      id: 'A',
      label: 'Include / exclude',
      when: 'The decision is genuinely one yes/no per item. Partition and target-sum shapes.',
      say: [
        'Here the decision is binary per element: take this one or skip it. Two recursive calls, no loop.',
        'Every leaf of this tree is one complete answer, so unlike the start-index template I collect only at depth n, never at an internal node.',
        'That difference matters: the skip-branch child arrives holding the identical path its parent held, so collecting at every node would record the same answer twice.',
        'Depth is n and there are exactly 2^n leaves, which is the clearest way to see why the answer count is 2^n.',
      ],
      code: `def backtrack(idx):
    if idx == len(nums):
        result.append(path[:])
        return
    path.append(nums[idx])      # take nums[idx]
    backtrack(idx + 1)
    path.pop()                  # un-take
    backtrack(idx + 1)          # skip nums[idx]`,
      note: 'Same answers as B, roughly double the frames (15 nodes vs 8 for n = 3), and you must remember that only leaves count. Default to B.',
    },
    {
      id: 'C',
      label: 'Constraint-driven (generate parentheses)',
      when: 'Constructing from a fixed alphabet under validity rules. No collection, so no start index.',
      say: [
        'There is no array to select from here, so the start index has nothing to do. The choice at each position is which symbol to write.',
        'Both options are usually legal at the same time, so these are two independent if blocks, not if/else. An else would silently throw away half the answers.',
        'I may open a bracket while I have used fewer than n, and I may close one only while there is an unmatched open bracket, which is what count_closed < count_open says.',
        'Because both guards prune before building, every leaf I reach is already valid. I never generate a malformed string and filter it out afterwards.',
        'That pruning is why the count is Catalan rather than 2^(2n).',
        'I build new strings with path + "(" instead of mutating, so there is no un-choose step to forget.',
      ],
      code: `def backtrack(path, count_open, count_closed):
    if count_open == n and count_closed == n:
        result.append(path)
        return
    if count_open < n:                              # may still open
        backtrack(path + "(", count_open + 1, count_closed)
    if count_closed < count_open:                   # unmatched open exists
        backtrack(path + ")", count_open, count_closed + 1)`,
      note: 'Three equivalent base cases: both counters == n (clearest), len(path) == 2*n (shortest), count_closed == n (works because closed can never outpace open). Use the first.',
    },
    {
      id: 'D',
      label: 'Grid path with path-scoped visited (word search)',
      when: 'Walking a grid looking for a sequence. The four neighbours are the branches.',
      say: [
        'At each cell I try all four neighbours and recurse. I am not walking in one direction until I fall off the board.',
        'The success check comes first, before the bounds and mismatch checks, because once the index equals the word length there is no cell left to validate.',
        'visited is path-scoped, not global: a cell cannot be reused within one word, but a different path may absolutely reuse it. So I add before the loop and remove after.',
        'Without the removal I get false negatives, because a cell burned by one dead end stays burned. Without the add I get false positives, because the walk bounces between two adjacent cells.',
        'The branching factor is three, not four: the neighbour I came from is in visited and dies on entry. Only the very first call has four live branches.',
        'The driver tries every starting cell and returns True on the first success, which also means visited is never left polluted for a later start.',
      ],
      code: `def backtrack(row, col, i):
    if i == len(word):
        return True
    if (row < 0 or row >= rows or col < 0 or col >= cols
            or (row, col) in visited
            or board[row][col] != word[i]):
        return False

    visited.add((row, col))                 # choose
    for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
        if backtrack(row + dr, col + dc, i + 1):
            return True
    visited.remove((row, col))              # un-choose
    return False

for r in range(rows):
    for c in range(cols):
        if backtrack(r, c, 0):
            return True
return False`,
      note: 'Driver rule: only the decisive value exits early. "If any starting cell works, true; if I get through all of them, false." Returning backtrack(...) directly tries exactly one cell.',
    },
    {
      id: 'E',
      label: 'Conflict sets (N-Queens)',
      when: 'Placing items that attack each other. Depth is the row; the loop covers every column.',
      say: [
        'The insight that makes this tractable is one queen per row. Two queens on a row always attack, so every solution has exactly one per row.',
        'That turns the decision from "queen on this square or not", which is 2^(n squared), into "which column for this row", which is n choices across n levels.',
        'There is no start index, because row 3 may legitimately use a column row 0 skipped, and two different column assignments are different solutions rather than reorderings of one. The loop runs the full range every time.',
        'Diagonals are arithmetic, not geometry. Every cell on a down-right diagonal shares row - col, and every cell on a down-left diagonal shares row + col. So three sets give me three O(1) checks and I never scan the board.',
        'I keep no row set: one-queen-per-row is enforced by the shape of the recursion, so tracking it would be dead code.',
        'Five adds on the way down and five removes on the way up, written as two blocks bracketing the recursive call so they cannot drift apart.',
        'Rendering the board happens at the leaf, not during the search, so the search logic stays free of formatting.',
      ],
      code: `cols, diags, anti = set(), set(), set()

def backtrack(row):
    if row == n:
        result.append(["." * c + "Q" + "." * (n - c - 1) for c in path])
        return
    for c in range(n):                          # full range, no start
        if c in cols or (row - c) in diags or (row + c) in anti:
            continue
        cols.add(c); diags.add(row - c); anti.add(row + c)
        path.append(c)
        backtrack(row + 1)
        path.pop()
        cols.remove(c); diags.remove(row - c); anti.remove(row + c)

backtrack(0)`,
      note: 'Sets hold the conflict KEY, not the position. Storing (row, col) tuples makes every check trivially pass, because a cell is only ever visited once anyway.',
    },
  ],

  walkthrough: {
    title: 'Tracing by hand: partition("aab")',
    steps: [
      { label: 'Why trace at all', body: 'This is mechanical, not intuitive. It is how you find WHERE a wrong answer goes wrong, instead of rewriting from scratch and reintroducing old bugs. Rules: one line per event, indent by depth, every parameter as a literal value, mark collect / prune / pop explicitly, hold nothing in your head.' },
      {
        label: 'The trace',
        body: 'Every pop line shows path shrinking, which is where a missing un-choose shows up immediately. Reading the COLLECT lines top to bottom gives the output ordering for free.',
        code: `backtrack(path=[], start=0)
  end=0  piece="a"   palindrome   path=["a"]
    backtrack(path=["a"], start=1)
      end=1  piece="a"   palindrome   path=["a","a"]
        backtrack(path=["a","a"], start=2)
          end=2  piece="b"   palindrome   path=["a","a","b"]
            backtrack(path=["a","a","b"], start=3)
              start == len(s)  ->  COLLECT ["a","a","b"]
          pop  ->  path=["a","a"]
        loop done, return
      pop  ->  path=["a"]
      end=2  piece="ab"  not palindrome  ->  PRUNE
    loop done, return
  pop  ->  path=[]
  end=1  piece="aa"  palindrome   path=["aa"]
    backtrack(path=["aa"], start=2)
      end=2  piece="b"   palindrome   path=["aa","b"]
        backtrack(path=["aa","b"], start=3)
          start == len(s)  ->  COLLECT ["aa","b"]
      pop  ->  path=["aa"]
    loop done, return
  pop  ->  path=[]
  end=2  piece="aab"  not palindrome  ->  PRUNE
loop done, return`,
      },
      { label: 'Drill it', body: 'Use the smallest input that still branches: [1,2] for subsets, three characters for partitioning, n = 2 for parentheses. Check yourself by adding print("  " * len(path), "enter", path, start) at the top of the function. You already know the answers, so you are only drilling the mechanics.' },
      { label: 'Output ordering', body: 'Preorder depth-first, because the collect sits at the TOP of the function. Not level-order, and not bitmask order ([], [1], [2], [1,2], ...) which is what the ITERATIVE subsets solution produces by counting a mask from 0 to 2^n - 1.' },
    ],
  },

  complexity: {
    time: 'Subsets O(n · 2^n) · Permutations O(n · n!) · Combination Sum O(n^(T/min)) · Word Search O(m · n · 3^L) · Generate Parentheses O(4^n / n^1.5) · N-Queens O(n!)',
    space: 'O(depth) auxiliary, excluding output. Depth is n, or the word length, or 2n',
    note: 'Three traps. The path[:] copy is not free, so 2^n subsets each costing O(n) to copy is O(n · 2^n). Word search branches 3 ways, not 4, because the neighbour you came from is in visited. Generate Parentheses is Catalan, not 2^(2n), because both guards prune before building.',
  },

  sections: [
    {
      heading: 'The six-question plan — answer before writing code',
      tone: 'good',
      points: [
        '1. What is the decision at each step? One sentence. "Which element next", "which symbol next", "where to cut", "which column for this row". Everything downstream follows, so getting this wrong wastes the whole attempt.',
        '2. Collection-driven or constraint-driven? Selecting from a fixed input means a start index. Constructing from an alphabet under validity rules means guard conditions and no start index.',
        '3. What state does one frame need? Anything you would otherwise recompute from scratch. Signature holds what varies per frame; closure holds what is constant or shared-and-undone.',
        '4. Where does the answer get recorded? Every node, or only at leaves?',
        '5. Stopping vs pruning — two different things. Stopping means "this is an answer". Pruning means "this branch cannot lead to an answer, abandon it".',
        '6. Can elements repeat? Can answers repeat? The first decides i vs i + 1. The second decides whether you need a start index at all, and whether you need a dedupe line on top.',
      ],
    },
    {
      heading: 'Path state vs global state — the rule behind most bugs',
      points: [
        'If what you are mutating describes the CURRENT PATH, it must be undone on the way out. If it describes the SEARCH AS A WHOLE, it must not be.',
        'Path-scoped, always undone: word-search visited, N-Queens conflict sets, path itself.',
        'Global, never undone: flood-fill or connected-components visited, memo tables. There you want each cell counted once overall.',
        'Consequence for space: path-scoped visited peaks at the stack depth, so O(L), not O(m·n). Confusing "cells ever touched" with "cells held at one instant" is the usual mis-answer.',
      ],
    },
    {
      heading: 'The dedupe line, and why i > start',
      points: [
        'nums.sort() first, then: if i > start and nums[i] == nums[i - 1]: continue',
        'i == start is the loop\'s first iteration at this node, and that pick must always be allowed, because an equal value at i - 1 was consumed by an ANCESTOR, not a sibling.',
        'On [1,2,2]: building [1,2,2] the last frame has start = 2 and picks i = 2, so i > start is false, no skip, the answer survives.',
        'The duplicate comes from the [1] frame at start = 1, second iteration i = 2: i > start is true and nums[2] == nums[1], so it is skipped and the second [1,2] is never built.',
        'i > start means "a sibling already tried this value at this level". i > 0 means "this value appears earlier in the array", which is a different and wrong question.',
      ],
    },
    {
      heading: 'Python mechanics that decide these problems',
      points: [
        'path[:] is required whenever you mutate a shared list. Appending path itself puts the same object into result every time, and it ends up empty.',
        'Building new lists with path + [x] needs no copy and no pop, at the cost of an allocation per branch. Pick one style; mixing a mutated list with a path parameter is the confusing middle.',
        'Never mutate the frame\'s own accumulator. remaining -= candidates[i] corrupts the value for the next loop iteration. Pass remaining - candidates[i] as an argument instead.',
        'Signature vs closure: reading a closure variable works, but ASSIGNING to a bare name inside a nested function creates a new local that shadows the outer one unless you declare nonlocal. This is why path.append(x) works and path = path + [x] silently does nothing to the outer path.',
        'The loop variable is what advances. subsets passes i + 1, combinationSum passes i, partition passes end + 1. Always derived from the loop variable, never from start.',
        'Slices are half-open, so an inclusive end index needs s[start:end + 1]. Decide up front whether end means "last index of the piece" or "one past it".',
        'Palindrome check: t == t[::-1] is O(k) space, two pointers is O(1). Use the slice, mention the tradeoff.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Driver returns on the first iteration (return backtrack(r, c, 0)), so only one starting cell is ever tried.',
        'Driver discards the return value entirely, so the function returns None for every input.',
        'Driver loops over starting positions in a problem where the recursion owns the walk. N-Queens is backtrack(0), not for r in range(n).',
        'Missing return after collecting at the leaf. Sometimes masked by a full conflict set, which is worse than a crash because the tests still pass.',
        'Base case placed BEFORE the append, so leaf answers are silently dropped.',
        'Loop variable declared and then never used: candidates[start_index] inside for i in range(...).',
        'if/else where both branches are legal and both must be explored.',
        'Choose and un-choose split across different if blocks, so they can never pair up. Or path.pop() reached before anything was appended.',
        'Conflict sets storing (row, col) tuples instead of the conflict key, so every check trivially passes.',
        'Extending a piece "until it stops being a palindrome". Palindromicity is not monotonic: "a" yes, "ab" no, "aba" yes. Try every end position.',
        'continue where return belongs, or the reverse. A failed cut length kills one option; overshooting a positive-only target kills the branch.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'Template A/B collision, three separate times: node-collection stapled onto A\'s double recursion in subsets; B\'s index loop reached for on a constraint problem in generateParenthesis; a stray A-style skip call inside a B loop in combinationSum. Fix: count the recursive calls before running anything. One call in a loop = B. Two calls, no loop = A or C.',
        'Driver construction: three distinct driver bugs across two problems — discarding the return value, returning on the first iteration, and looping over starting rows where the recursion owns the walk. Say the driver out loud before writing it.',
        'Mutating the frame\'s own accumulator: remaining -= candidates[i] was flagged and then kept in the next revision. Pass the new value as an argument expression.',
        'Choose / un-choose drifting apart: split across if blocks in combinationSum, and path.pop() landed before any append. Write the pair as two adjacent blocks bracketing the recursive call, always.',
        'Complexity under pressure: answered O(m*n) for word search (counted starting cells, ignored the recursion), then log(len(word)) for stack depth with no halving step anywhere in the code, then O(m*n) for a set whose peak size is the stack depth. Two reflexes to kill: reaching for a log when nothing halves, and confusing cells-ever-touched with cells-held-at-one-instant.',
        'Reverting to a corrected framing: the cell-level "place a queen or not" came back after the one-queen-per-row insight had been given. Once a framing is corrected, rewrite question 1 before continuing.',
        'Tracing: self-identified and accurate — cannot currently trace output by hand. This is the root cause of several items above, because tracing is how the others get caught. Drill the format on the four finished problems.',
        'Carried over from trie and heap: the logic is right and the container operation is wrong. Same family of error, third section running.',
      ],
    },
  ],

  problems: [
    { name: 'Subsets', difficulty: 'Medium', twist: 'Template B cold, under 5 minutes. Done.' },
    { name: 'Combinations', difficulty: 'Medium', twist: 'Size-constrained leaf: collect when len(path) == k and return, drop the unconditional append.' },
    { name: 'Combination Sum', difficulty: 'Medium', twist: 'Unlimited reuse via recursing with i. Plan was correct, implementation unfinished — close this out first.' },
    { name: 'Subsets II', difficulty: 'Medium', twist: 'The i > start dedupe line. Understood but never typed.' },
    { name: 'Permutations', difficulty: 'Medium', twist: 'Order matters, so the start index stops working entirely. Swap it for a used-set over range(n).' },
    { name: 'Combination Sum II', difficulty: 'Medium', twist: 'Dedupe AND no reuse in one problem: i + 1 plus the skip line.' },
    { name: 'Palindrome Partitioning', difficulty: 'Medium', twist: 'Loop variable is a cut point; recurse from end + 1. Done.' },
    { name: 'Generate Parentheses', difficulty: 'Medium', twist: 'Two guarded calls, no loop, no collection. Done.' },
    { name: 'Word Search', difficulty: 'Medium', twist: 'Path-scoped visited with an explicit undo. Done.' },
    { name: 'N-Queens', difficulty: 'Hard', twist: 'One queen per row, plus row-col and row+col conflict sets. Done.' },
    { name: 'Word Search II', difficulty: 'Hard', twist: 'Grid DFS guided by a trie instead of one word. Carry a trie node instead of an index; prune found words.' },
    { name: 'Sudoku Solver', difficulty: 'Hard', twist: 'Three constraint sets (row, column, box) — the same shape as N-Queens with one more set.' },
  ],
};
