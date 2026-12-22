import type { PatternSheet } from '../types';

export const linkedList: PatternSheet = {
  slug: 'linked-list',
  title: 'Linked Lists',
  kind: 'pattern',
  source: 'Hello Interview — Coding Patterns',
  sourceUrl: 'https://www.hellointerview.com/learn/code/linked-list/overview',
  tags: ['linked-lists', 'pointers', 'two-pointers'],
  updated: '2026-09-08',

  triggers: [
    'The structure is a singly or doubly linked list — no random access, only next (and prev) pointers',
    'Need the middle node, or the nth-from-end node, without knowing the length up front',
    'Need to detect a cycle, or find where one starts',
    'Reversing, reordering, or merging nodes in place, without an auxiliary array',
    'Removing or inserting nodes where the head itself might be affected — special-casing the head is the tell for a dummy node',
  ],

  template: [
    {
      id: 'A',
      label: 'Fast & slow pointers — middle node / cycle detection',
      code: `def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow          # the SECOND of the two middles when length is even

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False`,
      note: 'Check `fast and fast.next` in that order, every time — checking fast.next before confirming fast exists is a null-pointer crash. When a cycle exists, fast is guaranteed to lap slow and they meet; it cannot skip past it.',
    },
    {
      id: 'B',
      label: 'Reversal — three pointers',
      code: `def reverse(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next     # save BEFORE overwriting
        curr.next = prev
        prev = curr
        curr = nxt
    return prev              # new head`,
      note: 'Save `curr.next` before you overwrite it, or the rest of the list becomes unreachable the instant you reverse the link — this is the single most common reversal bug.',
    },
    {
      id: 'C',
      label: 'Merge two sorted lists — dummy node',
      code: `def merge(l1, l2):
    dummy = ListNode()
    tail = dummy
    while l1 and l2:
        if l1.val <= l2.val:
            tail.next, l1 = l1, l1.next
        else:
            tail.next, l2 = l2, l2.next
        tail = tail.next
    tail.next = l1 or l2     # splice on whatever is left
    return dummy.next`,
      note: 'Create the dummy whenever the logic for "the head" would otherwise need its own special case that duplicates the logic for every other node.',
    },
    {
      id: 'D',
      label: 'Composite pattern — reorder / palindrome (middle + reverse + merge/compare)',
      code: `def reorder(head):
    # 1. find middle
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next

    # 2. reverse the second half
    prev, curr = None, slow
    while curr:
        curr.next, prev, curr = prev, curr, curr.next

    # 3. merge the two halves alternately
    first, second = head, prev
    while second.next:                 # NOT "while second" — see note
        first.next, first = second, first.next
        second.next, second = first, second.next`,
      note: 'Reorder List, Palindrome Linked List, and a few others are all "find the middle (A) + reverse the second half (B) + walk both halves together" — three templates chained, not a new pattern. The merge loop condition is `while second.next`, because the second half is always the same length or one shorter than the first — checking `second` instead can walk one node too far.',
    },
  ],

  complexity: {
    time: 'O(n) — typically a small constant number of linear passes (find middle, reverse, merge/compare are each their own O(n) pass)',
    space: 'O(1) for all four templates above — only pointer variables. (A visited-node hash set also detects a cycle, but costs O(n) space; fast/slow is strictly better.)',
    note: 'Composite problems (template D) are still O(n) overall — three sequential O(n) passes is still O(n), not O(n²). Say that out loud if asked.',
  },

  sections: [
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        'No random access — draw the pointers as boxes and arrows before writing anything. Nearly every bug here is a pointer being reassigned in the wrong order.',
        'Middle-finding and cycle-detection are the same primitive (fast/slow) wearing different clothes — recognize that instead of re-deriving it each time.',
        'If any part of your logic needs a special case for "unless this is the head," stop and add a dummy node instead — the whole point is that it makes the head an ordinary node.',
      ],
    },
    {
      heading: 'Gotchas that cost the interview',
      tone: 'warn',
      points: [
        'Overwriting curr.next during a reversal before saving the original next pointer — instantly loses the rest of the list.',
        'Checking `fast.next` before confirming `fast` itself is truthy — null-pointer exception on the last node.',
        'Off-by-one at loop termination — know exactly which node `slow` (or any pointer) points to the instant the loop exits, for even AND odd length lists.',
        'Deleting the head node without a dummy — either a special case you forgot, or a dangling reference the caller still holds.',
        'Cycle-detection follow-up: finding the cycle\'s START (not just whether one exists) needs a second phase — after slow and fast meet, reset one pointer to head and advance both one step at a time; where they meet again is the start. Easy to blank on if you only memorized "do they meet."',
      ],
    },
    {
      heading: "Neighbouring patterns — don't confuse them",
      points: [
        'Need binary search or random access on sorted data → that requires an array, not a linked list — a linked list can\'t jump to the middle in O(1).',
        'Merging MORE than two sorted lists → k-way merge with a heap, not repeated pairwise merging (see the Heap sheet).',
        'Need O(1) get AND put with eviction (LRU Cache) → doubly linked list + hashmap combo — a different pattern from anything above, worth treating as its own template.',
      ],
    },
  ],

  problems: [
    { name: 'Reverse Linked List', difficulty: 'Easy', twist: 'The three-pointer template (B), cold. If you hesitate here, it is not automatic yet.' },
    { name: 'Merge Two Sorted Lists', difficulty: 'Easy', twist: 'Dummy node (C) plus a two-pointer merge — the building block for Merge k Sorted Lists later.' },
    { name: 'Linked List Cycle', difficulty: 'Easy', twist: 'Fast/slow (A). A visited-node set also works but costs O(n) space — know why fast/slow is preferred.', url: 'https://www.hellointerview.com/learn/code/linked-list/linked-list-cycle' },
    { name: 'Linked List Cycle II', difficulty: 'Medium', twist: "Same setup as above, but now find where the cycle starts — the two-phase Floyd's algorithm follow-up." },
    { name: 'Remove Nth Node From End of List', difficulty: 'Medium', twist: 'Dummy node + two pointers offset by n, so head-removal needs no special case.' },
    { name: 'Swap Nodes in Pairs', difficulty: 'Medium', twist: 'Work out the raw pointer swaps on paper first, then simplify with a dummy node.' },
    { name: 'Reorder List', difficulty: 'Medium', twist: 'Composite template (D): find middle, reverse second half, merge alternately.', url: 'https://www.hellointerview.com/learn/code/linked-list/reorder-list' },
    { name: 'Palindrome Linked List', difficulty: 'Easy', twist: 'Same composite idea as Reorder List, but compare the two halves instead of merging them.' },
    { name: 'Copy List with Random Pointer', difficulty: 'Medium', twist: 'Hashmap of old node → new node is the simple O(n) space answer; interleaving copies into the original list gets you to O(1) space.' },
    { name: 'LRU Cache', difficulty: 'Medium', twist: 'The neighbouring pattern: doubly linked list (for O(1) reorder-on-access) + hashmap (for O(1) lookup) working together.' },
  ],
};
