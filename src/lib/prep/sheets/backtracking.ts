import type { PatternSheet } from '../types';

export const backtracking: PatternSheet = {
  slug: 'backtracking',
  title: 'Backtracking',
  kind: 'pattern',
  source: 'Hello Interview — Code, plus your own tutoring session',
  sourceUrl: 'https://www.hellointerview.com/learn/code',
  tags: ['recursion', 'backtracking', 'combinatorics', 'dfs', 'pruning'],
  updated: '2026-12-30',

  triggers: [
    '"Return all" / "find every" / "generate all" plus subsets, combinations, permutations, partitions',
    '"All valid X" where validity can be checked as you build, not only at the end',
    'Place N items subject to mutual conflicts (N-Queens, Sudoku)',
    'Find a path through a grid that spells, sums, or matches something',
    'Count-only variants: same recursion, return an int instead of collecting',
    'NOT backtracking: "how many ways" with overlapping subproblems and no need for the actual answers is DP. "Shortest path" is BFS. "Any one solution will do" is often greedy or DP.',
  ],

  routing: [
    { signal: 'All subsets of an array', use: 'B', why: 'Every prefix is itself an answer, so collect at every node.' },
    { signal: 'Combinations of fixed size k', use: 'B', why: 'Depth-defined leaf: collect when len(path) == k, drop the unconditional append.' },
    { signal: 'Unlimited reuse of elements', use: 'B', why: 'Recurse with i rather than i + 1. Holding start still re-offers the same element.' },
    { signal: 'Input has duplicate values', use: 'B', why: 'Sort, then add the dedupe line. Sibling iterations would otherwise build identical answers.' },
    { signal: 'Partition a string or array', use: 'B', why: 'Loop over end positions and recurse with end + 1. The loop variable is a cut point, not an element.' },
    { signal: 'Order matters (permutations)', use: 'B', why: 'Drop the start index and guard with a used-set. A start index forbids reorderings, which you now need.' },
    { signal: 'Build a valid string from an alphabet', use: 'C', why: 'The choice set is fixed and tiny, so validity guards do the pruning. No loop, no start index.' },
    { signal: 'Place items with mutual conflicts', use: 'C', why: 'Row or depth advances on its own; every column stays available. Conflict sets, not a start index.' },
    { signal: 'Path through a grid', use: 'C', why: '4-way recursion with a path-scoped visited set, undone on the way out.' },
    { signal: 'The decision is genuinely one yes/no per item', use: 'A', why: 'Two recursive calls, no loop. Clearest way to see why the answer is 2^n.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Include / exclude',
      when: 'The decision is genuinely one yes/no per item. Partition and target-sum shapes where the branching is visibly binary.',
      say: [
        'The decision here is binary per element, so there is no loop: one call takes the element, one skips it.',
        'Depth is n and there are exactly 2^n leaves, which is where the complexity comes from.',
        'I collect only at leaves, because the skip-branch child arrives holding the identical path its parent held.',
      ],
      code: `def backtrack(idx):
    if idx == len(nums):
        result.append(path[:])
        return
    path.append(nums[idx])      # take
    backtrack(idx + 1)
    path.pop()                  # un-take
    backtrack(idx + 1)          # skip`,
      note: 'Collecting at every node here double-counts, because the skip branch produces a child holding the same path as its parent. That is the exact difference from template B.',
    },
    {
      id: 'B',
      label: 'Start-index loop (the default)',
      when: 'Nearly every combination-family problem. One recursive call inside a loop.',
      say: [
        'The decision is which element to take next, drawn from the ones I have not passed yet, so a start index carries that.',
        'Every node is itself a valid subset, so I collect on entry rather than at a leaf.',
        'I recurse with i + 1, so every child extends its parent by one element drawn strictly later. No two nodes ever hold the same path.',
        'No explicit base case is needed: when start reaches the end the loop body never runs, so the call appends and returns on its own.',
      ],
      code: `def backtrack(start):
    result.append(path[:])              # every node is a subset
    for i in range(start, len(nums)):
        path.append(nums[i])
        backtrack(i + 1)
        path.pop()`,
      note: 'The one-line variants: Combinations 77 collects at len(path) == k and drops the unconditional append. Subsets II 90 sorts and adds the dedupe line. Combination Sum 39 recurses with i and remaining - candidates[i]. Palindrome Partitioning 131 loops over end positions and recurses with end + 1. Permutations 46 drops start entirely and guards with a used-set.',
    },
    {
      id: 'C',
      label: 'Constraint-driven',
      when: 'No collection to index into. The choice set is fixed and validity conditions do all the pruning.',
      say: [
        'There is no input array to walk, so there is no start index. The choices are fixed and the constraints prune.',
        'Both guards are independent ifs, not if/else: at most positions both choices are legal and both subtrees must be explored.',
        'Because both conditions prune before building, every leaf I reach is already a valid answer. Nothing is generated and then filtered.',
      ],
      code: `def backtrack(path, count_open, count_closed):
    if count_open == n and count_closed == n:
        result.append(path)
        return
    if count_open < n:
        backtrack(path + "(", count_open + 1, count_closed)
    if count_closed < count_open:
        backtrack(path + ")", count_open, count_closed + 1)`,
      note: 'An else here silently discards half the answers. This is the single most common structural bug in the family.',
    },
    {
      id: 'D',
      label: 'N-Queens: conflict sets',
      when: 'Place items under mutual conflicts. Same shape as Sudoku.',
      say: [
        'Two queens on a row always attack, so every solution has exactly one queen per row. The decision is which column for this row, not queen-or-not per cell.',
        'That changes the search space from 2^(n squared) to n choices across n levels.',
        'Cells on the same descending diagonal share row - col; cells on the same anti-diagonal share row + col. Three sets, three O(1) checks, no board scanning.',
        'There is no row set, because one-queen-per-row is enforced by the shape of the recursion rather than by a check.',
      ],
      code: `def backtrack(row):
    if row == n:
        result.append(build(placement))
        return
    for c in range(n):
        if c in cols or (row - c) in diags or (row + c) in anti:
            continue
        cols.add(c); diags.add(row - c); anti.add(row + c)
        placement.append(c)
        backtrack(row + 1)
        placement.pop()
        cols.remove(c); diags.remove(row - c); anti.remove(row + c)`,
      note: 'No start index either: row 3 may use a column row 0 skipped, and two different column assignments are different solutions rather than reorderings of one.',
    },
  ],

  walkthrough: {
    title: 'The dedupe line, and why i > start rather than i > 0',
    steps: [
      {
        label: 'The line itself',
        body: 'Sort first so equal values sit adjacent, then skip a value that a sibling already tried at this level.',
        code: `nums.sort()
...
if i > start and nums[i] == nums[i - 1]:
    continue`,
      },
      {
        label: 'Why the first iteration is always allowed',
        body: 'i == start is the loop\'s first iteration at this node. That pick must always be allowed, because any equal value at i - 1 was consumed by an ancestor, not by a sibling.',
      },
      {
        label: 'Trace it on nums = [1,2,2]',
        body: 'Building [1,2,2], the last frame has start = 2 and picks i = 2. i > start is false, so no skip, and the answer survives. The duplicate comes from the [1] frame: start = 1, second iteration i = 2, where i > start is true and nums[2] == nums[1], so it is skipped and the second [1,2] never gets built.',
      },
      {
        label: 'The distinction in one sentence',
        body: 'i > start means "a sibling already tried this value at this level". i > 0 means "this value appears earlier in the array", which is a different and wrong question.',
      },
    ],
  },

  complexity: {
    time: 'Subsets O(n · 2^n) · Permutations O(n · n!) · Combination Sum O(n^(T/min)) · Word Search O(m · n · 3^L) · Generate Parentheses O(4^n / n^1.5) · N-Queens O(n!)',
    space: 'O(depth) auxiliary, excluding output. O(n) for subsets, permutations and N-Queens; O(L) for word search.',
    note: 'The copy is not free: 2^n subsets each costing O(n) to copy is O(n · 2^n), not O(2^n). Word search is 3 directions, not 4, because the frame you are in came from one of its four neighbours, which is in visited and dies on entry. Generate Parentheses is Catalan rather than 2^(2n) because both guards prune before building. Always quote auxiliary space as "O(depth), excluding output" — the output itself is usually exponential and that is inherent, not a choice.',
  },

  sections: [
    {
      heading: 'The six-question plan, answered before any code',
      tone: 'good',
      points: [
        '1. WHAT IS THE DECISION AT EACH STEP? One sentence. "Which element next", "which symbol next", "where to cut", "which column for this row". Everything downstream follows from this, so getting it wrong wastes the whole attempt.',
        '2. COLLECTION-DRIVEN OR CONSTRAINT-DRIVEN? Selecting from a fixed input means a start index. Constructing from an alphabet under validity rules means guard conditions and no start index.',
        '3. WHAT STATE DOES ONE FRAME NEED? Anything you would otherwise recompute from scratch. The signature holds what varies per frame; the closure holds what is constant or shared-and-undone.',
        '4. WHERE DOES THE ANSWER GET RECORDED? Every node, or only at leaves?',
        '5. STOPPING VERSUS PRUNING. Two different things. Stopping means "this is an answer". Pruning means "this branch cannot lead to an answer, abandon it".',
        '6. CAN ELEMENTS REPEAT? CAN ANSWERS REPEAT? The first decides i versus i + 1. The second decides whether you need a start index at all, and whether you need a dedupe line on top.',
      ],
    },
    {
      heading: 'Path state versus global state — the root of most bugs',
      tone: 'warn',
      points: [
        'THE RULE: if what you are mutating describes the CURRENT PATH, it must be undone on the way out. If it describes the SEARCH AS A WHOLE, it must not be.',
        'PATH-SCOPED, undo it: word-search visited, N-Queens conflict sets, path itself. Add before the recursive call, remove after.',
        'GLOBAL, never un-mark: flood-fill and connected-components visited, memo tables.',
        'WORD SEARCH WITHOUT THE REMOVAL gives false negatives, because a cell burned by one dead end stays burned for every later path.',
        'WORD SEARCH WITHOUT THE ADD gives false positives, because the walk bounces between two cells. "ABA" on [["A","B"]] returns True when it should be False. That one is silent: no crash, just a plausible wrong answer.',
      ],
    },
    {
      heading: 'Mechanics that decide correctness',
      points: [
        'path[:] WHEN YOU MUTATE. Appending path itself puts the same list object into result every time, and it ends up empty. Only needed in the mutate-shared style; building new lists with path + [x] needs no copy and no pop.',
        'DO NOT MUTATE THE FRAME\'S OWN ACCUMULATOR. remaining -= candidates[i] corrupts the value for the next loop iteration. Pass remaining - candidates[i] as an argument expression instead.',
        'SIGNATURE VERSUS CLOSURE, AND THE REBINDING TRAP. Reading a closure variable works. Assigning to a bare name inside a nested function creates a new local that shadows the outer one, unless you declare nonlocal. This is why path.append(x) works but path = path + [x] silently does nothing to the outer path.',
        'THE LOOP VARIABLE IS WHAT ADVANCES. subsets passes i + 1, combinationSum passes i, partition passes end + 1. Always derived from the loop variable, never from start.',
        'COUNT THE RECURSIVE CALLS BEFORE RUNNING ANYTHING. One call inside a loop means B. Two calls with no loop means A or C. A loop and two calls, or a loop and no calls, means you have blended templates.',
      ],
    },
    {
      heading: 'Tracing by hand — mechanical, and how the other bugs get caught',
      points: [
        'RULES: one line per event, indent by depth, write every parameter as a literal value, mark collect / prune / pop explicitly, hold nothing in your head.',
        'EVERY pop LINE SHOWS path SHRINKING, which is where a missing un-choose shows up immediately. Reading the COLLECT lines top to bottom gives you the output ordering for free.',
        'DRILL ON THE SMALLEST INPUT THAT STILL BRANCHES: [1,2] for subsets, three characters for partitioning, n = 2 for parentheses.',
        'CHECK YOURSELF with print("  " * len(path), "enter", path, start) inside the function.',
        'OUTPUT ORDERING IS PREORDER DFS, because the collect sits at the top of the function. Not level-order, and not bitmask order ([], [1], [2], [1,2], ...), which is what the ITERATIVE subsets solution produces.',
      ],
      diagram: `backtrack(path=[], start=0)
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
    ...`,
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Driver returns on the first iteration (return backtrack(r, c, 0)) so only one starting cell is ever tried. Only the decisive value exits early; the other means "keep looking".',
        'Driver discards the return value entirely, so the function returns None for every input.',
        'Driver loops over starting positions in a problem where the recursion owns the walk. N-Queens is backtrack(0), not for r in range(n).',
        'Missing return after collecting at the leaf. Sometimes masked, which is worse than a crash.',
        'Base case placed BEFORE the append, so leaf answers are silently dropped.',
        'Loop variable declared and then never used (candidates[start_index] inside for i in ...).',
        'if/else where both branches are legal and both must be explored.',
        'Choose and un-choose split across different if blocks so they can never pair up.',
        'Conflict sets storing (row, col) tuples instead of the conflict key, so every check trivially passes.',
        'path.pop() on an empty path before anything was appended.',
        'Extending a piece "until it stops being a palindrome". Palindromicity is not monotonic: "a" yes, "ab" no, "aba" yes. Try every end position.',
        'continue where return belongs, or the reverse. A failed cut length kills one option; overshooting a positive-only target kills the branch.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'TEMPLATE A/B COLLISION, THREE SEPARATE TIMES. Node-collection stapled onto A\'s double recursion in subsets; B\'s index loop reached for on a constraint problem in generateParenthesis; a stray A-style skip call inside a B loop in combinationSum. Fix: count the recursive calls before running anything.',
        'DRIVER CONSTRUCTION. Three distinct driver bugs across two problems: discarding the return value, returning on the first iteration, and looping over starting rows where the recursion owns the walk. Say the driver out loud before writing it: "if any starting cell works, true; if I get through all of them, false."',
        'MUTATING THE FRAME\'S OWN ACCUMULATOR. remaining -= candidates[i] was flagged and then kept. Pass the new value as an argument expression; never -= inside a frame you will loop in again.',
        'CHOOSE / UN-CHOOSE DRIFTING APART. Split across if blocks in combinationSum, and path.pop() landed before any append. Write the pair as two adjacent blocks bracketing the recursive call, always.',
        'COMPLEXITY UNDER PRESSURE. Answered O(m*n) for word search (counted starting cells, ignored the recursion), then log(len(word)) for stack depth with no halving step anywhere in the code, then O(m*n) for a set whose peak size is the stack depth. Two reflexes to kill: reaching for a log when nothing halves, and confusing "cells ever touched" with "cells held at one instant".',
        'REVERTING TO A CORRECTED FRAMING. The cell-level "place a queen or not" came back after the one-queen-per-row insight was given. Once a framing is corrected, rewrite question 1 before continuing.',
        'TRACING. Self-identified and correct: cannot currently trace output by hand. This is the root cause of several items above, because it is how the others get caught. Drill the format on the four finished problems.',
        'CARRIED OVER FROM TRIE AND HEAP: the logic is right and the container operation is wrong. Same family of error, third section running.',
      ],
    },
  ],

  problems: [
    { name: 'Subsets', difficulty: 'Medium', twist: 'Template B cold, under 5 minutes. The baseline every other problem is a variation of.', url: 'https://leetcode.com/problems/subsets/' },
    { name: 'Combinations', difficulty: 'Medium', twist: 'Size-constrained leaf: collect at len(path) == k, drop the unconditional append.', url: 'https://leetcode.com/problems/combinations/' },
    { name: 'Combination Sum', difficulty: 'Medium', twist: 'Reuse via i rather than i + 1. Unfinished last session, close this out.', url: 'https://leetcode.com/problems/combination-sum/' },
    { name: 'Subsets II', difficulty: 'Medium', twist: 'The i > start dedupe line, never typed yet.', url: 'https://leetcode.com/problems/subsets-ii/' },
    { name: 'Permutations', difficulty: 'Medium', twist: 'Used-set. The start index stops working once order matters.', url: 'https://leetcode.com/problems/permutations/' },
    { name: 'Combination Sum II', difficulty: 'Medium', twist: 'Dedupe AND no reuse in one problem.', url: 'https://leetcode.com/problems/combination-sum-ii/' },
    { name: 'Palindrome Partitioning', difficulty: 'Medium', twist: 'Loop variable is a cut point. Done.', url: 'https://leetcode.com/problems/palindrome-partitioning/' },
    { name: 'Generate Parentheses', difficulty: 'Medium', twist: 'Two independent guards, no else. Done.', url: 'https://leetcode.com/problems/generate-parentheses/' },
    { name: 'Word Search', difficulty: 'Medium', twist: 'Path-scoped visited, undone on the way out. Done.', url: 'https://leetcode.com/problems/word-search/' },
    { name: 'N-Queens', difficulty: 'Hard', twist: 'One queen per row plus arithmetic diagonals. Done.', url: 'https://leetcode.com/problems/n-queens/' },
    { name: 'Word Search II', difficulty: 'Hard', twist: 'Trie-guided grid DFS, prune found words.', url: 'https://leetcode.com/problems/word-search-ii/' },
    { name: 'Sudoku Solver', difficulty: 'Hard', twist: 'Three constraint sets, same shape as N-Queens.', url: 'https://leetcode.com/problems/sudoku-solver/' },
  ],
};
