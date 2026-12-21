import type { PatternSheet } from '../types';

export const twoPointers: PatternSheet = {
  slug: 'two-pointers',
  title: 'Two Pointers',
  kind: 'pattern',
  source: 'Coding Patterns: Two Pointers',
  tags: ['two-pointers', 'arrays', 'sorting', 'greedy', 'in-place'],
  updated: '2026-12-18',

  triggers: [
    'Sorted array (or one you are allowed to sort) plus a target sum: the O(n^2) double loop collapses to one converging pass',
    '"Find a pair / triplet / quadruplet that sums to X" — k-sum is always sort, fix k-2 of them, two-pointer the rest',
    '"How many pairs satisfy a threshold" — counting, not finding, which means batching whole blocks per comparison',
    'Maximize something over a pair of endpoints where moving inward trades width for height (container, area, span)',
    'Per-index answer that depends on a prefix max and a suffix max (trapped water, stock span shapes)',
    'In-place rewrite: remove, dedupe, partition, move zeroes — a read pointer scanning and a write pointer placing',
    'Merge two sorted arrays with spare room at the end of the first one: fill from the back',
    'Palindrome check, reverse, "compare the ends and walk inward"',
    'Brute force has an inner loop that scans from one end looking for a partner. That inner loop is what a second pointer deletes.',
  ],

  routing: [
    { signal: 'Sorted array, find the pair summing to an exact target', use: 'A', why: 'Each comparison rules out an entire row or column of the pair matrix, so one pass suffices. Nothing is counted, only found.' },
    { signal: '3Sum, 4Sum, "triplets that sum to zero", duplicates must be collapsed', use: 'B', why: 'Fix the outermost index, two-pointer the suffix. Dedup lives in exactly two places: the fixed index and the left pointer after a hit.' },
    { signal: 'Maximize area / span over two endpoints, value capped by the smaller end', use: 'C', why: 'Any move loses width, so only a taller minimum can help. Moving the taller side can never raise the min, which makes discarding the shorter side provably safe.' },
    { signal: '"How MANY pairs / triplets satisfy an inequality"', use: 'D', why: 'Counting, not finding. One comparison settles every index between the pointers at once, which is what keeps it O(n^2) instead of O(n^3).' },
    { signal: 'Per-index answer needing both a prefix max and a suffix max (trapped water)', use: 'E', why: 'Not a search. Each iteration FINALIZES one index using the side whose max is provably the binding constraint.' },
    { signal: 'Remove / dedupe / partition in place, return the new length', use: 'F', why: 'Same direction, not converging. Read scans every element, write marks the boundary of the kept prefix.' },
    { signal: 'Merge sorted arrays into the first one, which has trailing space', use: 'G', why: 'Filling forward overwrites unread input. Filling from the back writes only into space already vacated.' },
    { signal: 'Three-way partition by value (Sort Colors, Dutch national flag)', use: 'H', why: 'Three regions need three pointers. The swap source differs per branch, which is why one branch must not advance mid.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Converge on a target sum',
      when: 'Two Sum II, Valid Palindrome (same shape, comparison instead of sum).',
      say: [
        'The array is sorted, so I put one pointer at each end and let the current sum tell me which one to move.',
        'If the sum is too small I move left rightward, because on an ascending array that is the only move that raises it. Too big and I move right leftward.',
        'Each move permanently discards a candidate, and that is safe: if the largest value cannot carry left to the target, nothing can, so left is finished.',
        'The pointers meet once every pair has been eliminated, so this is a single pass, O(n) after the sort.',
      ],
      code: `def two_sum(nums, target):          # nums is SORTED
    left, right = 0, len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1               # need bigger -> abandon the smallest
        else:
            right -= 1              # need smaller -> abandon the largest`,
      note: 'Derive the direction, never memorise it: on an ascending array moving left rightward RAISES the sum, moving right leftward LOWERS it. Say "sum is too small, I need it bigger, bigger means moving left" before writing the branch. Inverting these two lines is the single most common two-pointer bug and it still returns plausible output.',
    },
    {
      id: 'B',
      label: 'k-sum: fix one index, two-pointer the rest',
      when: '3Sum, 3Sum Closest, 4Sum (nest one more loop).',
      say: [
        'I sort first, then fix the smallest element and reduce what is left to the two-sum I just wrote. That is n outer steps times a linear scan, so O(n squared).',
        'Two early exits worth saying: once the fixed value is positive no triplet can reach zero, and a fixed value equal to the previous one would regenerate the same triplets.',
        'Left and right get reset inside the outer loop, for every i. Hoisting them out is the bug that makes iteration two search a stale window.',
        'On a hit I record it, move both pointers, then skip duplicates on the left. Two dedup checks is all I need: fixing i and left pins the third value, so right cannot produce a new triplet on its own.',
      ],
      code: `def three_sum(nums):
    nums.sort()                                   # precondition for everything below
    result = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break                                 # sorted: all remaining triplets are positive
        if i > 0 and nums[i] == nums[i - 1]:
            continue                              # dedup the FIXED index
        left, right = i + 1, len(nums) - 1        # fresh window every i
        while left < right:
            total = nums[i] + nums[left] + nums[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                result.append([nums[i], nums[left], nums[right]])
                left += 1
                right -= 1
                while left < right and nums[left] == nums[left - 1]:
                    left += 1                     # dedup the LEFT pointer
    return result`,
      note: 'Two dedups, no more. Fixing i and left pins the third value, so a duplicate right cannot generate a new triplet and needs no skip of its own. The left skip compares against nums[left - 1], the value just consumed, which is why the increment comes before the while. Initialising left and right outside the for loop is the other classic failure: pointers carry over from the previous i and the window is wrong from iteration two onward.',
    },
    {
      id: 'C',
      label: 'Maximize over endpoints (width vs height)',
      when: 'Container With Most Water.',
      say: [
        'Area is the shorter of the two lines times the distance between them, so I start at the widest pair and work inward.',
        'Every move costs width, so the only route to a bigger area is a taller minimum.',
        'The shorter line caps the area no matter what it is paired with, so the container I am looking at is already its best one and I can discard it. That makes the move deterministic: always advance the shorter side.',
        'One pass, O(n), and deliberately no sorting, because sorting destroys the positions the width depends on.',
      ],
      code: `def max_area(heights):
    left, right = 0, len(heights) - 1
    best = 0
    while left < right:
        h = min(heights[left], heights[right])
        best = max(best, h * (right - left))      # parenthesise: * binds tighter than -
        if heights[left] < heights[right]:
            left += 1                             # always discard the SHORTER side
        else:
            right -= 1
    return best`,
      note: 'The proof, worth saying out loud: area is min(h[l], h[r]) * (r - l). Every move shrinks the width, so the only route to a better answer is a taller minimum. Moving the taller pointer leaves the min capped by the shorter line and loses width, so every container using the shorter line is already at its best. Discarding it is safe. Ties are free: either side may move. No sorting here, and sorting would destroy the widths.',
    },
    {
      id: 'D',
      label: 'Batch counting under a threshold',
      when: 'Valid Triangle Number, 3Sum Smaller.',
      say: [
        'On a sorted triple only one inequality can fail, the two smallest against the largest, so I check that one and nothing else.',
        'I fix the largest side in the outer loop, running downward, and two-pointer the prefix underneath it.',
        'When left and right clear the bar, every index between them clears it too, because the array is sorted. So I add right minus left in one go and pull right in.',
        'That batching is the whole reason this is O(n squared) and not O(n cubed). Counting one pair at a time also skips most of the valid pairs entirely.',
        'If the pair fails, the left value is too small for every partner it has left, so left moves up.',
      ],
      code: `def triangle_number(nums):
    nums.sort()
    count = 0
    for k in range(len(nums) - 1, 1, -1):         # k = index of the LARGEST side
        left, right = 0, k - 1
        while left < right:
            if nums[left] + nums[right] > nums[k]:
                count += right - left             # every index in [left, right) also works
                right -= 1
            else:
                left += 1
    return count`,
      note: 'Two insights. First: on a sorted triple only "sum of the two smallest > the largest" needs checking, because a + b > c implies a + c >= a + b > c >= b and b + c >= a + b > c >= a. Second: fix the LARGEST element, not the smallest, because that is what makes the batch count legal — if nums[left] + nums[right] clears the bar, so does every index from left up to right - 1, since those values are at least nums[left]. That turns O(n^3) into O(n^2). Counting one at a time while moving both pointers does not merely run slow, it skips most valid pairs entirely. 3Sum Smaller is the same body with count += right - left on sum < target and left += 1 on the else.',
    },
    {
      id: 'E',
      label: 'Settle-one-index sweep with running maxes',
      when: 'Trapping Rain Water.',
      say: [
        'Water over a bar is the smaller of the tallest bar to its left and the tallest to its right, minus its own height. Smaller, because water spills over the lower wall.',
        'Rather than precompute both prefix arrays I carry a running max from each end and always advance the side whose running max is smaller.',
        'That is the key argument: if left_max is at most right_max, then the true maximum to the right of left is at least right_max, so left_max is the binding constraint and I can finalise this index now without seeing the rest.',
        'Every index either raises a wall or collects water, once. O(n) time and O(1) space, which is the improvement over the prefix-array version.',
      ],
      code: `def trap(height):
    left, right = 0, len(height) - 1
    left_max, right_max = 0, 0
    water = 0
    while left <= right:                          # <= pairs with this branch condition
        if left_max <= right_max:
            if height[left] >= left_max:
                left_max = height[left]           # new wall, holds nothing itself
            else:
                water += left_max - height[left]  # basin floor below the wall
            left += 1
        else:
            if height[right] >= right_max:
                right_max = height[right]
            else:
                water += right_max - height[right]
            right -= 1
    return water`,
      note: 'Governing fact: water above index i is min(maxLeftOf(i), maxRightOf(i)) - height[i]. Min, because water spills over the shorter wall. Each index either RAISES a wall or COLLECTS water, never both and never twice — an accumulator outside that either/or double-counts. The commit is legal because everything past right lies right of left, so maxRightOf(left) >= right_max >= left_max, making left_max the binding constraint. Store heights, not indexes: you never need to know where the tall bar was.',
    },
    {
      id: 'F',
      label: 'Same-direction read / write (in-place filter)',
      when: 'Remove Element, Remove Duplicates from Sorted Array, Move Zeroes.',
      say: [
        'Both pointers move the same direction here, so nothing converges. Read scans every element, write marks where the next keeper goes.',
        'The invariant is that everything before write is final, and read is never behind write, so I can never overwrite something I have not read yet.',
        'For the dedup variant I compare against the value at write minus one, the last value I kept, not the last value I looked at.',
        'I return write, which is the length of the valid prefix. O(n) time, in place.',
      ],
      code: `def remove_element(nums, val):
    write = 0
    for read in range(len(nums)):
        if nums[read] != val:
            nums[write] = nums[read]
            write += 1
    return write                                  # nums[:write] is the answer

def remove_duplicates(nums):                      # nums is SORTED
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:         # compare to the last KEPT value
            nums[write] = nums[read]
            write += 1
    return write`,
      note: 'Not converging — both pointers move the same way and never meet. Invariant: nums[:write] is finished and correct, write is where the next keeper lands. The dedupe variant compares against nums[write - 1], not nums[read - 1]: the last value you KEPT, not the last you looked at. Move Zeroes is remove_element with val = 0 plus a tail fill of zeros from write to the end.',
    },
    {
      id: 'G',
      label: 'Merge sorted arrays, filling from the back',
      when: 'Merge Sorted Array (nums1 has m real values then n empty slots).',
      say: [
        'The spare room in nums1 is at the end, so I fill from the back. Merging forward would overwrite values in nums1 that I have not read yet.',
        'Three pointers: the last real value in nums1, the last value in nums2, and the last slot overall.',
        'I loop on j alone, because if nums2 runs out first the remaining nums1 values are already sorted and already in place. That is why there is no cleanup loop.',
        'The i is at least zero check has to come first in that condition, or a negative index silently wraps to the end of the array.',
      ],
      code: `def merge(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:                                 # only nums2 can be left over
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]
            i -= 1
        else:
            nums1[k] = nums2[j]
            j -= 1
        k -= 1`,
      note: 'Forward merging overwrites nums1 values you have not read yet. Backward only ever writes into slots already vacated, so no temp array. Loop on j alone: if nums2 is exhausted the rest of nums1 is already in place, which is why there is no cleanup loop. The i >= 0 guard must come first in the and, or a negative index silently wraps to the end of the array.',
    },
    {
      id: 'H',
      label: 'Three-way partition (Dutch national flag)',
      when: 'Sort Colors, partition around a pivot.',
      say: [
        'Three regions and one unknown gap: zeros below low, ones from low up to mid, twos above high, and everything from mid to high still unexamined.',
        'I classify the value at mid in one pass. A zero swaps down to low and both pointers advance. A one is already in the right region, so only mid advances.',
        'A two swaps up to high and mid does not move, because the value that came back from the high end has never been looked at. That asymmetry is the problem.',
        'Loop while mid is at most high. One pass, O(n), constant space, and no counting pass.',
      ],
      code: `def sort_colors(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:                                     # == 2
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1                             # do NOT advance mid
    return nums`,
      note: 'Invariants: everything below low is 0, everything from low to mid-1 is 1, everything above high is 2, and [mid, high] is unexamined. The asymmetry is the whole problem: swapping with low brings back a value already examined (a 1), so mid may advance; swapping with high brings back an unexamined value, so mid must stay and re-test it. Advancing mid in the 2-branch is the standard bug and it leaves stray 2s mid-array.',
    },
  ],

  walkthrough: {
    title: 'Deriving Trapping Rain Water cold',
    steps: [
      {
        label: 'Write the per-index formula first',
        body: 'Water above index i is min(tallest to its left, tallest to its right) - height[i]. Min, because water spills over the shorter wall. Everything else follows from this line, so get it on the board before touching pointers.',
        code: 'water[i] = min(maxLeftOf(i), maxRightOf(i)) - height[i]',
      },
      {
        label: 'Name the obstacle',
        body: 'The formula needs both maxes. Standing at left you know the prefix max exactly, but you have scanned nothing past right, so the suffix max is unknown. The naive fix is two precomputed arrays, O(n) space. The two-pointer version removes them.',
      },
      {
        label: 'Find the side you are allowed to commit to',
        body: 'Every index past right lies to the right of left, so maxRightOf(left) >= right_max. If right_max >= left_max, then maxRightOf(left) >= left_max too, so the min resolves to left_max — a value you already have. Commit that index and advance left. Mirror when right_max is smaller.',
        code: 'if left_max <= right_max:  # left side is safe to finalize',
      },
      {
        label: 'Enforce settle-once',
        body: 'At each index either the bar is a new wall (raise the max, collect nothing) or it is a basin floor (collect, leave the max). Exactly one, exactly once. An accumulator that runs every iteration regardless, or that adds both sides per pass, double-counts and can go negative.',
      },
      {
        label: 'Pair the loop bound to the branch condition',
        body: 'With left_max <= right_max as the branch, the pointers can meet with the middle index still unsettled, so the bound must be left <= right. With height[left] < height[right] as the branch, the middle is consumed before they meet and the bound must be left < right. Both pairings are correct; mixing them is not.',
      },
    ],
  },

  complexity: {
    time: 'O(n) for a single converging or same-direction pass. O(n log n) when a sort is the precondition. O(n^2) for k-sum and batch counting (sort is then free)',
    space: 'O(1) extra beyond the output, O(log n) if the sort stack counts',
    note: 'Two pointers is the standard answer to "can you do better than O(n^2) on a sorted array" and to "can you do it in O(1) space" when the alternative is prefix/suffix arrays or a hash map.',
  },

  sections: [
    {
      heading: 'The question that routes every problem',
      tone: 'good',
      points: [
        'Two pointers is not one algorithm. Before writing anything, answer: what is ONE iteration responsible for?',
        'ELIMINATE a candidate — converging search for a target (A, B). Each comparison rules out a whole row of possibilities.',
        'PROVE a candidate optimal, then discard it — maximize over endpoints (C). Needs a short argument that the discarded side cannot do better.',
        'COUNT a block — threshold counting (D). One comparison settles many pairs; count += right - left is the payoff.',
        'FINALIZE one index — sweep with running state (E). Not a search at all; each index gets its answer and is never revisited.',
        'PLACE an element — same-direction read/write (F, G, H). The pointers never meet; one scans, the other marks a boundary.',
        'Getting this wrong is what makes a template transplant fail. The 3Sum skeleton on a counting problem cannot work no matter how carefully it is typed.',
      ],
    },
    {
      heading: 'What goes in the outer loop',
      points: [
        'k-sum: fix the SMALLEST (ascending i), two-pointer the suffix. The fixed element is one term of the sum.',
        'Triangle counting: fix the LARGEST (descending k), two-pointer the prefix. The fixed element is the threshold being compared against.',
        'Picking the wrong end is not a style choice — it is what makes the batch count legal or illegal. Fix the smallest in a counting problem and there is no block to count.',
        'Ask: is the fixed element a TERM of the thing being computed, or the BOUND it is tested against?',
      ],
    },
    {
      heading: 'Loop bound and branch condition are coupled',
      tone: 'warn',
      points: [
        'Trapping Rain Water has two standard forms and the pairing is not interchangeable.',
        'Branch on height[left] < height[right] -> bound is left < right. The middle index is consumed before the pointers meet.',
        'Branch on left_max <= right_max -> bound is left <= right. The pointers can meet with the middle still unsettled.',
        'Mismatched: [2, 0, 2] with left_max <= right_max and left < right exits before index 1 is settled and returns 0 instead of 2.',
        'Generally: with a converging loop, ask whether the index where the pointers meet still needs an answer. If it does, the bound is <=.',
      ],
    },
    {
      heading: 'Preconditions, and reading code backwards',
      tone: 'good',
      points: [
        'nums.sort() is the precondition for every comparison below it in templates A, B, D. Drop it and the code is syntactically fine and semantically meaningless.',
        'Container With Most Water and Trapping Rain Water must NOT be sorted — position carries meaning there.',
        'Reading top-down shows intent. Reading bottom-up shows what is missing: for each line, ask what must already be true for it to be correct.',
        'Applied to a two-pointer solve that reads: does the comparison assume sorted order, are the pointers initialised inside the right scope, does every index get settled exactly once.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'min_height * right - left. Multiplication binds tighter than subtraction. Parenthesise the width.',
        'Inverted branch direction. On an ascending array, left += 1 raises the sum and right -= 1 lowers it. Trace one iteration in words.',
        'Pointers initialised outside the outer loop, so iteration two starts with whatever the previous one left behind.',
        'On a match, appending without moving both pointers — the condition still holds and the loop appends forever.',
        'right += 1 for right -= 1. Walks off the end: IndexError or a loop that never terminates.',
        'Returning indexes where the problem wants values, or an unsorted triplet where sorted was expected.',
        'Missing the left-pointer dedup in 3Sum: [-2, 0, 0, 2, 2] emits the same triplet twice.',
        'Checking all three triangle inequalities. On sorted input only one is needed, and the other branches become unreachable dead code.',
        'In Dutch flag, advancing mid after swapping with high. The value swapped in has never been examined.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'Algorithm selection was right on every problem once reasoned through. Every single failure was mechanical: precedence, pointer direction, loop bounds, a missing dedup, a dropped sort. That is the half an interviewer actually sees.',
        'Template transplanting. 3Sum machinery was carried onto Valid Triangle Number and the 3Sum skeleton onto Trapping Rain Water, both times before asking whether the problems had the same shape. Ask the one-iteration question before the first line.',
        'Direction inversion specifically: the correct rule was stated and then written backwards. Fix is five seconds of narration, not more practice.',
        'Dropped preconditions. nums.sort() was lost in a rewrite, and a working solution became meaningless with no error to flag it. Read bottom-up before submitting.',
        'Both bugs that survived to submission would have surfaced from one hand-trace. Pick two adversarial inputs every time: one with duplicates, one where the answer sits at index 0.',
        'Coupled choices (branch condition plus loop bound) landed correct but possibly by luck. When two individually-reasonable choices interact, verify the pair, not each half.',
      ],
    },
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        '"One iteration here eliminates a candidate / finalizes an index / counts a block / places an element." Pick one, out loud, first.',
        'Target sum: "Sum is too small, I need it bigger, bigger means moving left rightward."',
        'Container: "Any move loses width, so only a taller minimum helps. The shorter side is already maximised, so I discard it."',
        'Triangle: "Sorted, so only the two smallest versus the largest matters. I fix the largest, and one comparison counts right - left pairs at once."',
        'Trapped water: "Water at i is min of the two maxes minus the height. If right_max is the larger, left_max is the binding constraint and I can commit the left index now."',
        'Dutch flag: "Swapping with high brings back an unexamined value, so mid stays put."',
      ],
    },
  ],

  problems: [
    { name: 'Valid Palindrome', difficulty: 'Easy', twist: 'Template A with a comparison instead of a sum. Skip non-alphanumerics inside the while, not with a prefilter.' },
    { name: 'Two Sum II (sorted input)', difficulty: 'Easy', twist: 'The base case. Derive the branch direction out loud rather than recalling it.' },
    { name: 'Remove Duplicates from Sorted Array', difficulty: 'Easy', twist: 'Same-direction read/write. Compare to the last KEPT value, nums[write - 1].' },
    { name: 'Merge Sorted Array', difficulty: 'Easy', twist: 'Fill from the back so nothing unread is overwritten. Loop on j; leftover nums1 is already placed.' },
    { name: 'Move Zeroes', difficulty: 'Easy', twist: 'Remove Element with val = 0, then fill the tail. Relative order of non-zeros must survive.' },
    { name: 'Container With Most Water', difficulty: 'Medium', twist: 'Greedy discard of the shorter side. Be ready to prove it. Do not sort.' },
    { name: 'Sort Colors', difficulty: 'Medium', twist: 'Three pointers, asymmetric branches. mid must not advance after a swap with high.' },
    { name: '3Sum', difficulty: 'Medium', twist: 'Sort, fix i, two-pointer the suffix. Dedup in exactly two places.' },
    { name: '3Sum Closest', difficulty: 'Medium', twist: 'Same skeleton, but track the best absolute difference instead of exact hits.' },
    { name: '3Sum Smaller', difficulty: 'Medium', twist: 'Counting, not finding. count += right - left when the sum clears the threshold.' },
    { name: 'Valid Triangle Number', difficulty: 'Medium', twist: 'Fix the LARGEST side and iterate downward. One inequality, batch counting.' },
    { name: '4Sum', difficulty: 'Medium', twist: 'One more nested fixed index plus a third dedup. Overflow-free early pruning helps.' },
    { name: 'Trapping Rain Water', difficulty: 'Hard', twist: 'Settle-one-index sweep, not a search. Pair the loop bound to the branch condition.' },
  ],
};
