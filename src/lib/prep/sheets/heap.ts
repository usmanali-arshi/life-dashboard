import type { PatternSheet } from '../types';

export const heap: PatternSheet = {
  slug: 'heap',
  title: 'Heap / Priority Queue',
  kind: 'pattern',
  source: 'NeetCode 150',
  tags: ['heap', 'priority-queue', 'top-k', 'linked-lists'],
  updated: '2026-09-08',

  triggers: [
    '"kth largest / smallest", "top k" — anything asking for an ordered subset, not the full order',
    'The set changes over time (a stream, repeated queries) and you only ever need the current min or max',
    '"K closest", "K most frequent" — priority is some derived key, not the raw value',
    'Merging k already-sorted things (lists, arrays, streams) into one sorted output',
    'A running statistic that needs the middle or an extreme as data keeps arriving (running median)',
    'Greedy-by-priority scheduling — always do the most/least urgent available thing next',
  ],

  template: [
    {
      id: 'A',
      label: 'Kth largest — heap of size k',
      when: 'The input is a stream, or you truly only need the answer once and want to avoid holding the whole thing sorted',
      code: `import heapq

def kth_largest(nums, k):
    heap = []
    for n in nums:
        heapq.heappush(heap, n)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]          # smallest of the k largest = the kth largest`,
      note: 'O(n log k). For a one-shot fixed array, heapify + pop len(nums)-k times is simpler and just as fast — this template earns its keep specifically when the heap has to persist across repeated calls (Kth Largest Element in a Stream).',
    },
    {
      id: 'B',
      label: 'heapq is min-heap only — negate for a max-heap',
      code: `max_heap = []
heapq.heappush(max_heap, -val)      # store negated
largest = -max_heap[0]              # read back negated
popped_original_value = -heapq.heappop(max_heap)   # negate again on the way out`,
      note: "Every push and every read needs the sign flip. Comment it every time — an unflipped sign is the single most common heap bug, and it doesn't crash, it just quietly gives the wrong answer.",
    },
    {
      id: 'C',
      label: 'K-way merge (Merge k Sorted Lists / arrays)',
      code: `import heapq, itertools

def merge_k(lists):
    heap = []
    counter = itertools.count()          # tiebreaker — see note
    for node in lists:
        if node:
            heapq.heappush(heap, (node.val, next(counter), node))

    dummy = ListNode()
    tail = dummy
    while heap:
        val, _, node = heapq.heappop(heap)
        tail.next = node
        tail = tail.next
        if node.next:
            heapq.heappush(heap, (node.next.val, next(counter), node.next))
    return dummy.next`,
      note: 'The counter exists purely so heapq never has to compare two ListNode objects when values tie — arbitrary objects have no __lt__, so a bare (val, node) tuple crashes with TypeError on the first tie. id(node) also works as a tiebreaker since the objects stay alive for the heap\'s lifetime, but a counter is safer because it doesn\'t depend on reasoning about object lifetimes.',
    },
    {
      id: 'D',
      label: 'Two-heap running median',
      code: `lower = []   # max-heap (negated) — the smaller half
upper = []   # min-heap — the larger half

def add_num(val):
    if not lower or val <= -lower[0]:
        heapq.heappush(lower, -val)
    else:
        heapq.heappush(upper, val)

    # exactly one of these three happens — never collapse this to if/else
    if len(lower) > len(upper) + 1:
        heapq.heappush(upper, -heapq.heappop(lower))
    elif len(upper) > len(lower):
        heapq.heappush(lower, -heapq.heappop(upper))
    # else: already balanced, do nothing

def median():
    if len(lower) == len(upper):
        return (-lower[0] + upper[0]) / 2
    return -lower[0]`,
      note: "The rebalance is a genuine three-way branch: shift lower→upper, shift upper→lower, or do nothing. Writing it as a two-branch if/else makes the 'do nothing' case fall into one of the other two instead — that silently corrupts the heap sizes and can pop from an empty heap on the very first insert.",
    },
  ],

  complexity: {
    time: 'O(log n) per push/pop; O(n log k) to track a kth-largest over a stream with a size-k heap; O(n + k log n) for a one-shot heapify-then-pop',
    space: 'O(n) for a heap holding everything, O(k) when capped at size k',
    note: 'heapq.heapify(arr) builds a heap from an existing list in O(n) — pushing n elements one at a time with n calls to heappush is O(n log n). Know which one you\'re doing.',
  },

  sections: [
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        "Reach for a heap when you only ever need the current min or max and don't care about full sorted order — sorting the whole thing is doing strictly more work than the problem asked for.",
        'If the input is a fixed, one-shot array, prefer heapify (O(n)) or quickselect over maintaining a size-k heap, unless k is much smaller than n.',
        '"I need repeated access to the smallest/largest as the set changes, so a heap gives me O(log n) per update instead of O(n) per re-scan" — say the trade-off out loud.',
      ],
    },
    {
      heading: 'The one trap behind most heap bugs',
      tone: 'warn',
      points: [
        "Python's heapq is min-heap only. Every max-heap use is the negation trick, and every single push and every single read needs the sign flip — forgetting one doesn't crash, it just silently returns the wrong answer.",
        "Pushing tuples with a non-comparable payload (a linked-list node, a custom object) crashes with TypeError the instant two priorities tie, because heapq falls through to comparing the payload directly. Always give the tuple a guaranteed-unique middle element as a tiebreaker.",
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Invariant-maintenance code (like two-heap rebalancing) written as a two-branch if/else when the correct logic has three outcomes — "do nothing" is a real branch, not something you can skip and fall through to a default.',
        "heap.heappush(...) instead of heapq.heappush(heap, ...) — heap is a plain list, heappush lives in the heapq module, not on the list. Throws AttributeError, usually under time pressure.",
        "Returning the wrong thing after the heap logic is already correct — e.g. `return heapq` (the module) instead of `return nums[0]` (the answer). Sanity-check the return statement against the function's declared return type before moving on.",
        'Reaching for heapify + k pops when the problem is actually a stream (Kth Largest Element in a Stream) — that needs a heap that persists across calls, not a fresh heapify every time.',
      ],
    },
    {
      heading: "Neighbouring patterns — don't confuse them",
      points: [
        'Need the full sorted order, not just the current min/max → just sort, O(n log n), simpler than a heap.',
        "k is fixed and small, input is a one-shot unsorted array, and you don't need incremental updates → quickselect, O(n) average.",
        "Need the min/max *inside a sliding window* → monotonic deque, not a heap — a heap can't cheaply evict from the middle.",
        'Scheduling by frequency or recency across many equal-priority items (Task Scheduler, Design Twitter) → still a heap, but paired with a hashmap/counter for the actual frequencies.',
      ],
    },
  ],

  problems: [
    { name: 'Kth Largest Element in an Array', difficulty: 'Medium', twist: 'The one to have automatic: heapify + pop len(nums)-k times, O(n + k log n).' },
    { name: 'Last Stone Weight', difficulty: 'Easy', twist: 'Max-heap via negation — repeatedly pop the two biggest, push the difference back.' },
    { name: 'K Closest Points to Origin', difficulty: 'Medium', twist: 'Priority is squared distance, not distance — skip the sqrt entirely.' },
    { name: 'Kth Largest Element in a Stream', difficulty: 'Easy', twist: 'This is the one where the persistent size-k-heap pattern actually earns its keep, unlike the one-shot array version.' },
    { name: 'Top K Frequent Elements', difficulty: 'Medium', twist: "Count first (hashmap), then heap of size k on the counts — don't heap the raw array." },
    { name: 'Task Scheduler', difficulty: 'Medium', twist: "Max-heap on frequency plus a cooldown queue; the greedy 'run the most frequent available task' falls out of the heap for free." },
    { name: 'Merge k Sorted Lists', difficulty: 'Hard', twist: 'The k-way merge template (C). Needs a tiebreaker in the tuple the moment two lists share a value.' },
    { name: 'Find Median from Data Stream', difficulty: 'Hard', twist: "The two-heap template (D). The three-way rebalance branch is the whole problem — get it wrong and it's an IndexError on the very first insert, not a wrong answer." },
  ],
};
