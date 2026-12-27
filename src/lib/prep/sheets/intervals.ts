import type { PatternSheet } from '../types';

export const intervals: PatternSheet = {
  slug: 'intervals',
  title: 'Intervals',
  kind: 'pattern',
  source: 'Coding Patterns: Intervals',
  tags: ['intervals', 'sorting', 'greedy', 'heap', 'sweep-line'],
  updated: '2026-12-27',

  triggers: [
    'Input is a list of [start, end] pairs and the answer is another list of [start, end] pairs',
    '"Merge all overlapping intervals" or "combine the ranges" — sweep with an accumulator',
    '"Insert this interval into a sorted non-overlapping list" — three phases, no sort needed',
    '"Minimum number to remove so none overlap" / "maximum you can keep" / "fewest arrows" — greedy, sorted by END',
    '"How many meeting rooms / servers / resources are needed at once" — one accumulator cannot express concurrency, so heap or event sweep',
    '"What times are free for everyone" — merge first, then read the gaps between blocks',
    'Two already-sorted interval lists, asking for what they have in common — two pointers with max of starts and min of ends',
    'Anything where a brute force compares every interval against every other. That O(n^2) pairwise scan is what sorting deletes.',
  ],

  routing: [
    { signal: 'Merge / combine / union overlapping ranges', use: 'A', why: 'Sorting by start makes overlapping intervals contiguous, so one accumulator and one pass is enough. Nothing before the cursor can ever be touched again.' },
    { signal: 'Input already sorted and non-overlapping, insert exactly one interval', use: 'B', why: 'The accumulator is pinned to a fixed [start, end] from the beginning, so the three regions are contiguous and the order can be hard-coded. O(n), no sort.' },
    { signal: 'Minimum removals, maximum non-overlapping kept, fewest arrows', use: 'C', why: 'Sort by end. Among conflicting intervals, the one that finishes earliest leaves a superset of the room any other choice leaves, so it is never worse.' },
    { signal: 'How many are live at the same time, rooms, resources, capacity', use: 'D', why: 'A single growing block cannot represent a count. The state becomes a heap of end times or a sorted list of +1 / -1 events.' },
    { signal: 'Common to two already-sorted lists', use: 'E', why: 'Intersection is max of the starts and min of the ends. Advance whichever interval ends first, because it can have no further intersections.' },
    { signal: 'Free time, gaps, uncovered ranges', use: 'F', why: 'Not a new algorithm. Flatten, merge with A, then read the space between consecutive blocks. The merge is what guarantees every gap is real.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Sweep with an accumulator (merge)',
      when: 'Merge Intervals, Summary Ranges. The base template every other one is a variation of.',
      say: [
        'I sort by start time, which makes every group of overlapping intervals contiguous, so I only ever need to compare against the block I am currently building.',
        'I carry that block in two local variables, start and end. The output list only ever receives finished blocks, and once something is in it I never touch it again.',
        'For each interval I ask one question: does its start fall at or before my current end? If so it overlaps, so I extend the block by taking the max of the two ends.',
        'If it does not, nothing later can reach my block either, because the input is sorted by start. So the block is final: I commit it and reseed from the current interval.',
        'After the loop the last block has never hit the else branch, so I flush it explicitly. That is the line people forget and it costs a wrong answer with no error.',
      ],
      code: `def merge(intervals):
    if not intervals:
        return []
    intervals.sort(key=lambda x: x[0])

    start, end = intervals[0]
    res = []
    for cs, ce in intervals[1:]:
        if cs <= end:                 # current START vs accumulator END
            end = max(end, ce)
        else:
            res.append([start, end])  # block is final
            start, end = cs, ce       # reseed
    res.append([start, end])          # FLUSH. most-missed line in the family
    return res`,
      note: 'Invariant to state before writing a line: res holds finalized blocks, (start, end) is the block still growing, everything before the cursor is classified. Unpacking in the for header (for cs, ce in intervals[1:]) kills every intervals[i][0] in the body and removes a whole class of index bugs. Note that .sort() mutates the caller\u2019s list; say so out loud, sorted() costs the same asymptotically.',
    },
    {
      id: 'B',
      label: 'Three phases (insert into a pre-sorted list)',
      when: 'Insert Interval. Input is already sorted and non-overlapping, and exactly one interval is new.',
      say: [
        'The obvious correct answer is to append the new interval, sort, and run the merge template unchanged. That is O(n log n) and I would state it first.',
        'But the input is already sorted and non-overlapping, so I can do it in O(n). The key difference is that my accumulator is seeded from the argument instead of from the data, which pins it.',
        'Because it is pinned, the list splits into three contiguous regions: intervals that end before my start, intervals that touch me, and intervals that start after my end.',
        'Anything ending before my start can never be touched by me, and nothing later can touch it either, so it is final on sight and I commit it immediately.',
        'Anything starting at or before my end folds into the accumulator with a min on the start and a max on the end, and emits nothing.',
        'Then I commit the accumulator exactly once and pass the rest through untouched. No else branch, no reseed, one flush.',
      ],
      code: `def insert(intervals, newInterval):
    res = []
    i, n = 0, len(intervals)
    start, end = newInterval          # seed from the ARGUMENT, not the data

    while i < n and intervals[i][1] < start:        # strictly left
        res.append(intervals[i]); i += 1

    while i < n and intervals[i][0] <= end:         # overlapping: fold
        start = min(start, intervals[i][0])
        end   = max(end,   intervals[i][1])
        i += 1
    res.append([start, end])                        # commit ONCE

    while i < n:                                    # strictly right
        res.append(intervals[i]); i += 1
    return res`,
      note: 'newInterval is NOT a test operand you compare each interval against. It is state you mutate. Treating it as a constant is what leaves nowhere for the growing block to live, which is why case-by-case attempts emit one output interval per overlap instead of collapsing them into one.',
    },
    {
      id: 'C',
      label: 'Greedy, sorted by END',
      when: 'Non-overlapping Intervals, Minimum Arrows, Maximum Length of Pair Chain.',
      say: [
        'This is a maximize-how-many-I-keep problem, so I sort by end time rather than start time.',
        'The exchange argument: among a set of conflicting intervals, keeping the one that finishes earliest leaves at least as much room for everything after it as any other choice, so swapping any optimal solution toward the earliest-ending one never makes it worse.',
        'I track only the end of the last interval I kept. That is the whole state: there is no block to emit, so there is no reason to carry a start.',
        'If the next interval starts at or after that end, I keep it and advance. If it conflicts, I discard it and crucially leave end unchanged, because the one I kept finishes earlier.',
        'Minimum removals is just total minus kept, so I would confirm which number the problem actually wants before returning.',
      ],
      code: `def max_non_overlapping(intervals):
    if not intervals:
        return 0
    intervals.sort(key=lambda x: x[1])      # END, not start

    end = intervals[0][1]
    kept = 1
    for cs, ce in intervals[1:]:
        if cs >= end:                       # '>=' : touching is not a conflict
            kept += 1
            end = ce                        # advance ONLY on a keep
    return kept                             # removals = len(intervals) - kept`,
      note: 'Sorting by end is the tell for every greedy interval problem. Minimum Arrows is this exact code with the counter read as arrows fired instead of intervals kept, and with <= instead of >= because a balloon touching at the boundary is still burst. Advancing end on a removal silently destroys the greedy property and still returns plausible numbers.',
    },
    {
      id: 'D',
      label: 'Concurrency: heap or event sweep',
      when: 'Meeting Rooms II, Car Pooling, My Calendar II, Corporate Flight Bookings.',
      say: [
        'The question is how many intervals are live simultaneously, and a single growing block cannot represent a count, so the shape of the state has to change.',
        'With a heap: I sort by start, and the heap holds the end times of everything currently running. Before adding a new interval I pop any end that is at or before its start, because those resources have freed up.',
        'The heap size after processing everything is the peak concurrency, and the heap root is always the next resource to free, which is the only one worth checking.',
        'With an event sweep: I turn each interval into a +1 at its start and a -1 at its end, sort all events by time, and track a running counter.',
        'The tie-break at equal timestamps is the trap. Minus one sorts before plus one, so ends process before starts, which treats touching intervals as non-overlapping. That is usually what a rooms problem wants, but I would confirm it against the statement.',
      ],
      code: `import heapq

def min_rooms(intervals):                   # heap form
    if not intervals:
        return 0
    intervals.sort(key=lambda x: x[0])
    heap = []                               # end times of live intervals
    for s, e in intervals:
        if heap and heap[0] <= s:           # earliest-finishing room is free
            heapq.heappop(heap)
        heapq.heappush(heap, e)
    return len(heap)

def max_concurrent(intervals):              # event sweep form
    events = sorted([(s, 1) for s, e in intervals]
                  + [(e, -1) for s, e in intervals])
    live = best = 0
    for _, delta in events:                 # -1 sorts first: ends before starts
        live += delta
        best = max(best, live)
    return best`,
      note: 'Only one pop per interval is correct, not a while loop: each new interval occupies one resource, so at most one can be freed for it without changing the peak. The sweep form generalises better when the problem asks for the time at which the peak occurs, or for a running count rather than a maximum.',
    },
    {
      id: 'E',
      label: 'Two sorted lists, intersection',
      when: 'Interval List Intersections.',
      say: [
        'Both lists are already sorted and internally non-overlapping, so I walk them with one pointer each rather than merging and re-sorting.',
        'The intersection of two intervals is the max of their starts and the min of their ends, and it is real only if that lo is at most that hi.',
        'Then I advance whichever interval ends first, because it cannot possibly intersect anything further along in the other list.',
        'That is O(m + n) with no sort, and it is the cleanest demonstration that I actually own the endpoint algebra rather than a memorised skeleton.',
      ],
      code: `def interval_intersection(A, B):
    i = j = 0
    res = []
    while i < len(A) and j < len(B):
        lo = max(A[i][0], B[j][0])          # MAX of the starts
        hi = min(A[i][1], B[j][1])          # MIN of the ends
        if lo <= hi:
            res.append([lo, hi])
        if A[i][1] < B[j][1]:               # advance whoever ends first
            i += 1
        else:
            j += 1
    return res`,
      note: 'Union takes min of starts and max of ends; intersection takes max of starts and min of ends. Writing one where the other belongs produces output that looks like intervals and is silently wrong.',
    },
    {
      id: 'F',
      label: 'Gaps between merged blocks',
      when: 'Employee Free Time, and any "what is uncovered" question.',
      say: [
        'Free time is not a new algorithm. It is the merge template plus one extra pass.',
        'I flatten every employee schedule into one list, strictly one level, because flattening two levels turns intervals into loose integers and the merge then does nonsense without raising anything.',
        'I merge with the standard template, keeping the test at less-than-or-equal so that touching blocks collapse. That is what guarantees every gap I emit afterwards is a real one and saves me filtering zero-width results.',
        'Then each gap runs from the end of the previous block to the start of the next one, so I carry a cursor holding the previous end and advance it every iteration.',
        'The follow-up is that each employee list is already sorted, so a k-way heap merge gives O(N log K) instead of O(N log N).',
      ],
      code: `def employee_free_time(schedule):
    flat = [iv for emp in schedule for iv in emp]   # ONE level only
    # ... template A on flat, producing merged ...

    res = []
    prev_end = merged[0][1]
    for cs, ce in merged[1:]:
        res.append([prev_end, cs])      # end of previous -> start of current
        prev_end = ce                   # the cursor MUST advance
    return res`,
      note: 'prev_end assigned once outside the loop and never updated is the classic failure here: it passes on two blocks and breaks on three, emitting gaps that all start at the first block\u2019s end. Any per-iteration cursor that does not advance is the same bug wearing a different name.',
    },
  ],

  walkthrough: {
    title: 'Insert Interval, derived rather than recalled',
    steps: [
      {
        label: '1. Refuse to enumerate the geometry',
        body: 'The instinct is to case-match how the new interval overlaps each existing one: it contains the start, it sits inside, it contains the end, it is disjoint left, disjoint right, it swallows. There are six relative positions of two intervals plus the interaction between consecutive cases, so this approach never terminates. Every branch added reveals another missing one.',
      },
      {
        label: '2. Write the one overlap fact down',
        body: '[a,b] and [c,d] overlap if and only if a <= d and c <= b. A single comparison can never decide overlap. With input sorted by start, a <= d is free, so the only live half is c <= b: the current interval\u2019s start against the accumulator\u2019s end.',
        code: `# overlap        : a <= d and c <= b
# strictly left  : b < c
# strictly right : d < a`,
      },
      {
        label: '3. Partition instead, using the negations',
        body: 'Those two negations are the phase boundaries. Because the input is sorted and non-overlapping and the accumulator is pinned to the argument, the three regions are contiguous: everything strictly left, then everything overlapping, then everything strictly right. Contiguous regions mean three sequential while loops, not branches inside one loop.',
      },
      {
        label: '4. Decide the commit rule',
        body: 'The real question is never "do these overlap", it is "when is an interval safe to write out". An interval in the left region is final on sight, because nothing later can reach back to it. The accumulator is final the moment an interval starts after its end. Every premature append traces back to not having answered this.',
      },
      {
        label: '5. Write it, then trace it before running',
        body: 'Five intervals, one that swallows two others, one disjoint tail. Write the expected output first, then compare. Every bug in this family surfaces in under a minute this way, and an interviewer watching you submit untraced code sees someone who cannot tell whether their own solution works.',
        code: `insert([[1,2],[3,5],[6,7],[8,10],[12,16]], [4,8])
# phase 1 takes [1,2]
# phase 2 absorbs [3,5], [6,7], [8,10] into [3,10]
# phase 3 takes [12,16]
# -> [[1,2],[3,10],[12,16]]`,
      },
    ],
  },

  complexity: {
    time: 'O(n log n) dominated by the sort for merge and greedy. O(n) when the input is already sorted (Insert Interval, Interval List Intersections). O(n log n) for the heap form of concurrency, O(N log K) for a k-way merge of K pre-sorted lists',
    space: 'O(n) for the output, O(1) auxiliary beyond it. O(k) for the heap in concurrency problems, where k is the peak number of live intervals',
    note: 'Sorting is the entire difference between O(n^2) pairwise comparison and O(n log n). Say out loud that .sort() mutates the caller\u2019s list and that sorted() is the same asymptotically, because interviewers notice when that is flagged unprompted.',
  },

  sections: [
    {
      heading: 'The routing question: which of six shapes is this',
      tone: 'good',
      points: [
        'Decide the family before writing a single comparison. Every failure in this section came from skipping this step and reaching for a remembered skeleton.',
        'MERGE / combine / union -> sweep with an accumulator, sorted by start.',
        'INSERT one into a pre-sorted list -> three phases, no sort, accumulator seeded from the argument.',
        'MIN removals / MAX kept / fewest arrows -> greedy, sorted by END, state is a single number.',
        'HOW MANY at once -> heap of end times or a +1/-1 event sweep. One accumulator cannot express a count.',
        'COMMON to two sorted lists -> two pointers, max of starts and min of ends.',
        'GAPS / free time -> merge first, then one pass over consecutive blocks.',
      ],
    },
    {
      heading: 'The one fact everything derives from',
      tone: 'good',
      points: [
        '[a,b] and [c,d] overlap if and only if a <= d AND c <= b. Two comparisons, always.',
        'Sorted by start, a <= d is free. The live half is c <= b: CURRENT start versus ACCUMULATOR end.',
        'Any single-comparison overlap test is wrong. If the test reads new[1] >= cur[0] on its own, it is also true for every interval to the right.',
        'The negations give the phase boundaries: b < c is strictly left, d < a is strictly right.',
        'Pre-submit check worth making automatic: is one operand from the accumulator, one from the current interval, and is it start-versus-end rather than start-versus-start?',
      ],
    },
    {
      heading: 'The four knobs',
      points: [
        'Every problem here is template A with one or more knobs turned. Naming the knob is faster than recalling a new skeleton.',
        'SORT KEY: start for union, end for greedy, events for concurrency, none if already sorted.',
        'OVERLAP TEST: <= merges touching intervals ([1,2] and [2,3] become [1,3]), < keeps them separate. Read it off the problem statement, never guess.',
        'EXTEND RULE: max for union, min for intersection, keep-the-smaller-end for greedy.',
        'COMMIT RULE: append a block, increment a counter, record a gap. This is the only part that genuinely changes between problems.',
      ],
    },
    {
      heading: 'The accumulator discipline',
      tone: 'warn',
      points: [
        'Once something is in the output list it is FINAL. The block still growing lives in local variables, never in res[-1].',
        'Mutating res[-1] also mutates the caller\u2019s input, because the appended reference is the original list object.',
        'No accumulator means no way to collapse three overlapping intervals into one block, which is why case-matching approaches emit one output per overlap.',
        'Ask what the minimum carried state is. Merge needs an interval because it emits one. Greedy needs a single number because it emits nothing.',
        'Unpacking a value and never reading it (start in a greedy solve, ls in a gap solve) is a reliable signal that the template\u2019s shape was copied rather than derived.',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Missing the post-loop flush. The final block never hits the else branch, so it is silently dropped. No error, just a wrong answer.',
        'One-sided overlap test. new[1] >= cur[0] alone swallows every interval to the right of the new one.',
        'Operand flip: start <= ce compares the accumulator start against the current end. Sorted by start that is ALWAYS true, so the else branch is dead code and everything collapses into one block.',
        'Wrong axis: cur[1] < new[1] for left-disjointness instead of cur[1] < new[0]. Passes some tests, double-appends on others.',
        'Two ifs where an elif belongs, so both branches fire on the same interval and emit it twice.',
        'Gap cursor assigned once outside the loop. Two blocks pass, three blocks break.',
        'Advancing end on a REMOVAL in the greedy, which destroys the greedy property while still returning plausible numbers.',
        'Flattening two levels instead of one, turning intervals into loose integers that the merge happily processes into nonsense.',
        'Event sweep tie-break encoded backwards, so touching intervals are counted as a conflict (or not) against what the problem wants.',
        'Forgetting the empty-input guard before intervals[0], which is an IndexError rather than a wrong answer, so at least it is loud.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'The overlap operand flip hit THREE times in one session: new[1] >= cur[0] alone, then cur[1] < new[1], then start <= ce. The rule was stated correctly each time and then typed wrong. This is the single highest-value pre-submit check.',
        'Enumerating geometry instead of partitioning. Both Insert Interval attempts tried to case-match overlap shapes, which cannot terminate. The fix is to ask which of three regions an interval is in, using the negations of the overlap rule.',
        'The output list used as scratch space: res[-1] mutated in place, partial tuples appended per overlap. No accumulator, so no collapsing.',
        'No commit rule. The unanswered question was never "do these overlap", it was "when is an interval safe to write out". Every premature append traced back to that.',
        'Not hand-tracing before submitting. A trace comment was started and trailed off mid-sentence, and coding proceeded anyway. Every bug this session would have surfaced in under a minute on a five-interval example.',
        'Algorithm selection was correct every single time: greedy by end, merge then gap, three phases. The gap is entirely mechanical execution, which is exactly the half an interviewer watches happen.',
      ],
    },
    {
      heading: 'Pre-submit checklist',
      tone: 'good',
      points: [
        'Did I state the invariant in one sentence before writing code? If I cannot, I do not have an algorithm yet.',
        'Overlap test: one operand from the accumulator, one from the current interval, start-versus-end?',
        '<= or < on touching intervals, decided from the problem statement rather than guessed?',
        'Does the growing block live in locals rather than in the output list?',
        'Is the post-loop flush present?',
        'Does every per-iteration cursor actually advance inside the loop body?',
        'Traced by hand: empty, single interval, all disjoint, one interval swallowing several, exact-touch at both ends?',
      ],
    },
    {
      heading: 'Say this out loud',
      tone: 'good',
      points: [
        '"Which of six shapes is this: union, insert, greedy, concurrency, intersection, gaps?"',
        'Overlap: "Current start against the accumulator end, because sorting by start makes the other half free."',
        'Insert: "The new interval is the initial accumulator, not a test operand."',
        'Greedy: "Keeping the earliest end leaves a superset of the room any other choice leaves, so it is never worse."',
        'Concurrency: "A single block cannot express how many are live, so this becomes a heap or an event sweep."',
        'Before returning, every time: "Is my accumulator empty? If not, flush it."',
      ],
    },
  ],

  problems: [
    { name: 'Meeting Rooms', difficulty: 'Easy', twist: 'Sort by start, return False on the first conflict. The whole family in four lines.', url: 'https://leetcode.com/problems/meeting-rooms/' },
    { name: 'Summary Ranges', difficulty: 'Easy', twist: 'Template A on consecutive integers rather than explicit intervals. Same flush bug available.', url: 'https://leetcode.com/problems/summary-ranges/' },
    { name: 'Merge Intervals', difficulty: 'Medium', twist: 'The base template. Get the flush and the <= right and everything else inherits it.', url: 'https://leetcode.com/problems/merge-intervals/' },
    { name: 'Insert Interval', difficulty: 'Medium', twist: 'Accumulator seeded from the argument, committed once. Three phases instead of a branch.', url: 'https://leetcode.com/problems/insert-interval/' },
    { name: 'Non-overlapping Intervals', difficulty: 'Medium', twist: 'Sort by END. Confirm whether the answer wanted is removals or kept before returning.', url: 'https://leetcode.com/problems/non-overlapping-intervals/' },
    { name: 'Minimum Number of Arrows to Burst Balloons', difficulty: 'Medium', twist: 'Identical to 435 with the counter inverted and touching counted as a hit.', url: 'https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/' },
    { name: 'Maximum Length of Pair Chain', difficulty: 'Medium', twist: 'The same greedy again, phrased as chaining. Recognising it is the whole exercise.', url: 'https://leetcode.com/problems/maximum-length-of-pair-chain/' },
    { name: 'Interval List Intersections', difficulty: 'Medium', twist: 'Two pointers. Max of starts, min of ends, advance whoever ends first. Tests the endpoint algebra directly.', url: 'https://leetcode.com/problems/interval-list-intersections/' },
    { name: 'Remove Covered Intervals', difficulty: 'Medium', twist: 'Sort by start ascending, end DESCENDING, so a covered interval always follows its coverer.', url: 'https://leetcode.com/problems/remove-covered-intervals/' },
    { name: 'Meeting Rooms II', difficulty: 'Medium', twist: 'Breaks the single-accumulator shape deliberately. Heap of end times or an event sweep.', url: 'https://leetcode.com/problems/meeting-rooms-ii/' },
    { name: 'Car Pooling', difficulty: 'Medium', twist: 'Event sweep with weights rather than +1/-1. Capacity check instead of a peak.', url: 'https://leetcode.com/problems/car-pooling/' },
    { name: 'Corporate Flight Bookings', difficulty: 'Medium', twist: 'Difference array, which is the event sweep with the sort already done for you by the index.', url: 'https://leetcode.com/problems/corporate-flight-bookings/' },
    { name: 'My Calendar II', difficulty: 'Medium', twist: 'Online version: no full sort available, so maintain overlap state incrementally.', url: 'https://leetcode.com/problems/my-calendar-ii/' },
    { name: 'Employee Free Time', difficulty: 'Hard', twist: 'Flatten one level, merge, read gaps. Follow-up is the k-way heap merge for O(N log K).', url: 'https://leetcode.com/problems/employee-free-time/' },
  ],
};
