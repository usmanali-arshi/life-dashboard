import type { PatternSheet } from '../types';

export const binarySearch: PatternSheet = {
  slug: 'binary-search',
  title: 'Binary Search',
  kind: 'pattern',
  source: 'Your own tutoring session (not Hello Interview)',
  tags: ['arrays', 'binary-search', 'monotonic-search'],
  updated: '2026-09-07',

  triggers: [
    '"Sorted array" plus looking for a specific value, or the index it would sit at',
    '"Minimum / maximum X such that <condition>" where X is a rate, capacity, speed, or max-sum — NOT an array index. This was the tell you kept missing at first.',
    'A monotonic predicate hiding in the problem: once some threshold is crossed, the condition stays true (or false) for every value past it',
    'Brute force is "try every possible value and check" — O(n · checkCost). Binary search cuts the "try every value" part to O(log(range)).',
    'A 2D matrix where every row AND every column is sorted ascending',
  ],

  routing: [
    {
      signal: 'Sorted array, exact value lookup or "insertion point"',
      use: 'A',
      why: 'Classic binary search. The search space is array indices, and an exact non-match can never be the answer.',
    },
    {
      signal: '"Smallest/largest X such that feasible(X)" — X is a rate, capacity, speed, or max-sum, never an index',
      use: 'B',
      why: 'Binary search on the ANSWER, not the array. Every single problem you did this session reduced to this template — only feasible() changed.',
    },
    {
      signal: 'Sorted matrix (rows AND columns ascending) — kth smallest value, or "count of elements <= target"',
      use: 'C',
      why: 'Binary search over the VALUE range (matrix[0][0] to matrix[-1][-1]), feeding a counting helper into template B as feasible().',
    },
  ],

  template: [
    {
      id: 'A',
      label: 'Classic binary search — exact index',
      when: 'Sorted array, find a target value (or where it belongs).',
      code: `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1  # not found`,
      note: 'Different shape from template B on purpose: right starts at len(nums)-1 (a valid index), the loop uses <=, and BOTH branches step past mid (mid+1 / mid-1) — an exact non-match can never itself be the answer, so there is nothing to "keep alive".',
    },
    {
      id: 'B',
      label: 'Binary search on the answer — the workhorse',
      when: 'The answer is a value (rate / capacity / max-sum), not an index. Reach for this the moment you see "minimum X such that...".',
      code: `def find_minimal_feasible(lo, hi, feasible):
    left, right = lo, hi
    while left < right:
        mid = (left + right) // 2
        if feasible(mid):
            right = mid       # feasible — keep mid alive, something smaller might also work
        else:
            left = mid + 1    # infeasible — discard mid entirely, must search higher
    return left`,
      note: 'This ONE shell is behind every problem this session: harvest rate, split array, shipping capacity, kth-smallest-matrix value. Only feasible() ever changes. The right=mid / left=mid+1 asymmetry is the single most common bug spot — get it backwards and you either lose the true answer or infinite-loop.',
    },
    {
      id: 'aux',
      label: 'Ceiling division without a library',
      when: 'Anywhere feasible() needs "how many groups of size X fit into N", rounded up.',
      code: `(n + chunk_size - 1) // chunk_size   # == ceil(n / chunk_size)`,
      note: 'Not its own pattern — a building block that shows up inside almost every feasible() you write for template B. Checking the OLD accumulated value instead of the PROSPECTIVE one (current + next > limit) after this step is the second most common bug.',
    },
    {
      id: 'C',
      label: 'Sorted matrix — count of elements <= target, O(n)',
      when: 'Rows AND columns both sorted ascending. Feed this straight into template B: left=matrix[0][0], right=matrix[-1][-1], feasible(mid) = count_less_equal(mid) >= k.',
      code: `def count_less_equal(matrix, target):
    n = len(matrix)
    count = 0
    row, col = n - 1, 0          # start bottom-left
    while row >= 0 and col < n:
        if matrix[row][col] <= target:
            count += row + 1     # whole column above (and incl.) this row qualifies
            col += 1
        else:
            row -= 1
    return count`,
      note: 'O(n) total, not O(n log n) — row only ever decreases and col only ever increases across the WHOLE run, never resetting. If this feels like too much at once, template D (bisect per row) solves the same problem at O(n log n) with less to hold in your head.',
    },
    {
      id: 'D',
      label: 'Reimplementing bisect_right by hand',
      when: 'You need "count of elements <= x" in one sorted list, without the bisect library — or an interviewer asks you to.',
      code: `def count_in_row(row, x):
    lo, hi = 0, len(row)     # hi = len(row), NOT len(row)-1 — see note
    while lo < hi:
        m = (lo + hi) // 2
        if row[m] <= x:
            lo = m + 1        # still "too small" — search further right
        else:
            hi = m            # row[m] > x — m could BE the boundary, keep it
    return lo                # count of elements <= x`,
      note: 'Same discard/keep asymmetry as template B, just searching over an index instead of a value. hi starts at len(row) because the count itself can legitimately equal the full row length.',
    },
  ],

  complexity: {
    time: 'O(log(range)) search steps, each costing one feasibility check',
    space: 'O(1) beyond whatever the feasibility check itself needs',
    note: 'For template B the total is O(log(range) · checkCost) — e.g. O(n log(range)) when feasible() is a single O(n) pass over the input. Template C brings checkCost down to O(n) for sorted matrices specifically.',
  },

  sections: [
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        'First decision, every time: am I searching the array\'s INDICES (template A), or a RANGE OF VALUES that could be the answer (template B)? Naming this out loud would have caught most of your early bugs.',
        'State the invariant explicitly: "mid is either definitely too small (discard it, left=mid+1) or possibly the answer (keep it, right=mid)." Say this before writing the if/else — it makes the branch directions unforgettable instead of guessable.',
        'If the brute force is "try every possible value and check if it works," that check is your feasible(). Write and hand-trace feasible() completely in isolation before touching the search loop at all — every bug you hit this session was caught by tracing a small example, never by staring at code.',
      ],
    },
    {
      heading: 'Your weak points from this session',
      tone: 'warn',
      points: [
        'Search bounds over the wrong thing, twice: kth-smallest-in-a-matrix started with left=0, right=len(matrix) (array indices) when the answer is a matrix VALUE; the shipping-capacity problem used right=max(weights) when capacity is an item count and needed right=max(quantities). Rule: right must be a plausible ANSWER, in the same units you are returning — never an unrelated array\'s length or max.',
        'The right=mid / left=mid+1 asymmetry got flipped or dropped more than once — one draft used right=mid-1 with left=mid (with a redundant nested while loop on top), which both loses the true answer and can infinite-loop when left and mid land on the same value.',
        'Checked the OLD accumulated value instead of the value AFTER the next addition — split-array\'s `if current <= maxSum` bug. You need `if current + num > maxSum` BEFORE adding, not a check on what\'s already committed.',
        'Summed the wrong intermediate quantity into a running total — twice in the shipping-capacity problem, "items that fit per box" (a rate) got added directly into "boxes needed" (a count), instead of first running it through ceiling division. Watch for this specific conflation: a per-unit rate is never itself a count.',
        'A few Python mechanics slips worth drilling separately: chaining two `for`s in one comprehension with a stray colon between them; `.sorted()` (does not exist on a list) vs. `.sort()` (in-place, returns None) vs. `sorted(x)` (returns a new list).',
        'Net read: the outer binary-search shell itself was fine once you slowed down — the recurring failure point is always inside feasible()/the helper: which quantity is a rate vs. a count, and whether a check happens before or after committing a value. Drill helper functions on paper, fully traced, before wiring them into the search.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Wrong search bound: right must be a legitimate value from the ANSWER\'s own domain, never the array length or a different array\'s max.',
        'right=mid (keep, feasible) vs. right=mid-1, and left=mid+1 (discard, infeasible) vs. left=mid: get this backwards and you either skip past the true answer or infinite-loop.',
        '(left+right)//2 is the midpoint. (right-left)//2 ALONE is not — it is missing the +left offset and is only ever coincidentally close when left is small.',
        'Ceiling division is (a + b - 1) // b, never a // b.',
        'When simulating "does the next item still fit," check the PROSPECTIVE total (current + next > limit) before committing — not the value already committed.',
      ],
    },
    {
      heading: 'Neighbouring patterns — do not confuse them',
      points: [
        'Two pointers converging from both array ends → a different pattern (sorted pair-sum, etc.), not this one.',
        'Rotated sorted array search → same classic-search family as template A, but you first have to work out which half is properly sorted before deciding which side to discard. Not covered this session — good next problem.',
        'Sliding window → monotonic window growth/shrink over a single O(n) pass. Do not reach for binary search just because "minimum/maximum" appears in the prompt — check whether one pass with two pointers already solves it before defaulting to O(n log range).',
      ],
    },
  ],

  walkthrough: {
    title: 'Deriving "minimum harvest rate" cold',
    steps: [
      {
        label: '1. Spot the tell',
        body: '"Minimum rate such that total time <= h" — the answer is a RATE, not an index into the array. That is template B (binary search on the answer), not template A.',
      },
      {
        label: '2. Pick the bounds',
        body: 'left = 1 (slowest rate that means anything). right = max(piles) (going any faster than the single biggest pile finishes that pile in exactly 1 hour — nothing above that ever helps further).',
      },
      {
        label: '3. Write feasible() first, completely on its own',
        body: 'Sum ceil(pile / rate) over every pile. Build and hand-trace this in isolation, with a concrete example, before touching the search loop.',
        code: `def time_taken(rate):
    return sum((p + rate - 1) // rate for p in piles)`,
      },
      {
        label: '4. Wire up the shell',
        body: 'infeasible (time_taken(mid) > h) discards mid entirely; feasible keeps mid alive in case something smaller also works.',
        code: `left, right = 1, max(piles)
while left < right:
    mid = (left + right) // 2
    if time_taken(mid) > h:
        left = mid + 1
    else:
        right = mid
return left`,
      },
      {
        label: '5. Sanity-check by hand before trusting it',
        body: 'Trace one small, concrete example all the way through. Every bug caught this session — in every problem — was caught this way, never by reading the code and reasoning abstractly.',
      },
    ],
  },

  problems: [
    { name: 'Binary Search (LC 704)', difficulty: 'Easy', twist: 'Plain template A. Write it cold in under 2 minutes — if you can\'t, the template is not automatic yet.' },
    { name: 'Koko Eating Bananas', difficulty: 'Medium', twist: 'The one derived step by step above — minimum rate such that total time <= h. Canonical template B.' },
    { name: 'Capacity To Ship Packages Within D Days', difficulty: 'Medium', twist: 'Template B again, with a fiddlier feasible() (per-product weight AND item-count caps). This is where the "rate vs. count" conflation bug showed up twice.' },
    { name: 'Split Array Largest Sum', difficulty: 'Hard', twist: 'Template B with a greedy group-packing feasible(). This is where the "check current vs. current+next" bug first showed up.' },
    { name: 'Kth Smallest Element in a Sorted Matrix', difficulty: 'Medium', twist: 'Template C — binary search on the VALUE range plus a counting helper (bisect per row, or the O(n) staircase).' },
    { name: 'Search in Rotated Sorted Array', difficulty: 'Medium', twist: 'Not covered this session. Classic template A\'s harder cousin — figure out which half is properly sorted before deciding which side to discard. Good next problem to try cold.' },
  ],
};
