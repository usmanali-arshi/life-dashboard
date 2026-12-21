import type { PatternSheet } from '../types';

export const matrix: PatternSheet = {
  slug: 'matrix',
  title: 'Matrix Traversal (Spiral, Rotate, Search)',
  kind: 'pattern',
  source: 'Coding Patterns — 2D arrays',
  tags: ['arrays', 'matrix', 'simulation'],
  updated: '2026-11-28',

  triggers: [
    '"Return all elements in spiral order" / "layer by layer" / "clockwise"',
    '"Rotate the image in-place" — rotation is a transpose plus a reflection, never a copy',
    '"Each row is sorted and the first of each row > last of previous" — the grid is really one sorted array',
    'Grid neighbours (up / down / left / right) — reach for a DIRS list, not four copy-pasted ifs',
    'Anything "in-place" on a matrix — the interviewer wants O(1) extra space, not a second grid',
  ],

  routing: [
    { signal: 'Spiral order, peel the outside in', use: 'A', why: 'Four shrinking boundaries are O(1) space and leave the input untouched — the answer interviewers expect.' },
    { signal: 'Spiral order, and you want it short and readable', use: 'B', why: 'Deque peeling is elegant, but it destroys the input. Say so out loud and offer A.' },
    { signal: 'Rotate 90° clockwise in place', use: 'C', why: 'Transpose swaps across the diagonal; reversing each row finishes the turn.' },
    { signal: 'Fully sorted grid, find a target', use: 'D', why: 'Index k maps to (k // cols, k % cols), so the whole grid binary-searches as one array.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Spiral — four boundaries (the one to memorise)',
      when: 'Default answer. O(1) extra space, input unchanged.',
      say: [
        'Four boundaries, top bottom left right, and I peel one edge at a time, tightening that boundary straight after.',
        'The loop runs while top is at most bottom and left is at most right, which is exactly while an unvisited cell remains.',
        'The two inner checks are the whole trick: after the top row and right column are consumed, a single remaining row or column would otherwise be walked a second time, backwards.',
        'O(m times n) time, O(1) extra space, input untouched. I would trace it on a single row and a single column, since those are the cases the checks exist for.',
      ],
      code: `def spiral_order(matrix):
    res = []
    if not matrix:
        return res
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1

    while top <= bottom and left <= right:
        for c in range(left, right + 1):          # top row →
            res.append(matrix[top][c])
        top += 1
        for r in range(top, bottom + 1):          # right column ↓
            res.append(matrix[r][right])
        right -= 1
        if top <= bottom:                         # bottom row ←
            for c in range(right, left - 1, -1):
                res.append(matrix[bottom][c])
            bottom -= 1
        if left <= right:                         # left column ↑
            for r in range(bottom, top - 1, -1):
                res.append(matrix[r][left])
            left += 1
    return res`,
      note: 'The two inner ifs are the whole trick: once the top row and right column are used, a single remaining row or column must not be walked twice backwards. Test on [[1],[2],[3]] and [[1,2,3]].',
    },
    {
      id: 'B',
      label: 'Spiral — deque peeling',
      when: 'Short and readable, but it destroys the input.',
      say: [
        'Same traversal expressed as peeling. The outer deque is the rows, left end being the top, and each inner deque is the numbers in a row, left end being the left.',
        'Popping a whole row gives back a list, so that one extends the result. Popping one number from each row gives a scalar, so those append.',
        'It reads better, but it destroys the input, so I would only offer it if mutating the matrix is acceptable.',
      ],
      code: `from collections import deque

def spiral_order(matrix):
    matrix = deque(deque(row) for row in matrix)
    res = []
    while matrix:
        res.extend(matrix.popleft())              # top row: a whole ROW → extend
        if matrix and matrix[0]:
            for row in matrix:
                res.append(row.pop())             # right col: one NUMBER → append
        if matrix:
            res.extend(reversed(matrix.pop()))    # bottom row, reversed → extend
        if matrix and matrix[0]:
            for row in reversed(matrix):
                res.append(row.popleft())         # left col, bottom-up → append
    return res`,
      note: 'Outer deque = rows (left end = top, right end = bottom). Inner deque = numbers (left end = left, right end = right). A row comes back → extend. A number comes back → append.',
    },
    {
      id: 'C',
      label: 'Rotate 90° clockwise in place',
      say: [
        'A clockwise rotation is a transpose followed by reversing each row. I say the decomposition first, because that is the insight and the rest is mechanical.',
        'The transpose swaps across the diagonal, and the inner loop starts at i plus one so each pair is swapped exactly once. Starting at zero swaps every pair twice and leaves the matrix unchanged.',
        'Counter-clockwise is the same transpose, then reverse the order of the rows instead of each row.',
        'In place, O(n squared) time, O(1) space.',
      ],
      code: `def rotate(m):
    n = len(m)
    for i in range(n):                 # transpose: swap across the diagonal
        for j in range(i + 1, n):      # j starts at i+1 or you swap twice = no-op
            m[i][j], m[j][i] = m[j][i], m[i][j]
    for row in m:                      # reflect each row
        row.reverse()`,
      note: 'Counter-clockwise: transpose, then reverse the ORDER of the rows (m.reverse()) instead of each row.',
    },
    {
      id: 'D',
      label: 'Search a fully sorted matrix',
      say: [
        'Each row is sorted and every row starts after the previous one ends, so the whole matrix is one sorted sequence and I can binary search it directly.',
        'I treat the index as flat and convert at the point of use: row is index divided by the column count, column is index modulo the column count. Divide by columns, not rows.',
        'O(log of m times n).',
        'If instead the rows and columns are each sorted but the grid is not one run, that is a different problem: start at the top-right corner and step left or down, which is O(m plus n).',
      ],
      code: `def search(matrix, target):
    rows, cols = len(matrix), len(matrix[0])
    lo, hi = 0, rows * cols - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        val = matrix[mid // cols][mid % cols]     # flat index → (row, col)
        if val == target:
            return True
        if val < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False`,
      note: 'Divide by COLS, not rows. If rows and columns are each sorted but the grid is not one sorted run (Search a 2D Matrix II), start at the top-right corner and step left or down instead: O(m + n).',
    },
  ],

  complexity: {
    time: 'O(m·n) for traversal and rotation, O(log(m·n)) for search',
    space: 'O(1) extra for A, C and D. B builds a deque copy: O(m·n)',
    note: 'The output list does not count toward extra space. Say that explicitly, or the interviewer may think you are claiming O(1) for something O(m·n).',
  },

  sections: [
    {
      heading: 'Python mechanics that decide these problems',
      points: [
        '`extend(x)` adds each item of an iterable. `append(x)` adds x as ONE item. A row → extend, a number → append.',
        '`append(row)` nests the row: [deque([1,2,3])]. `extend(6)` crashes: an int is not iterable.',
        'deque: `pop()` takes from the right end, `popleft()` from the left end, both O(1).',
        'list: `pop()` is O(1), but `pop(0)` is O(n) because everything shifts left. That is why B uses a deque.',
        '`reversed(seq)` returns an iterator; `seq.reverse()` flips a list in place and returns None. Never write `x = row.reverse()`.',
      ],
    },
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        '"I will keep four boundaries — top, bottom, left, right — and shrink one after each side is walked."',
        '"After the top row and right column, I check the boundaries again, so a single leftover row or column is not walked twice."',
        'If you write B: "This mutates the input. If that matters, the boundary version is O(1) space and leaves it alone."',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'No re-check before the bottom row / left column → duplicates on non-square input.',
        'Rotate with j starting at 0 → every pair swaps twice and the matrix comes back unchanged.',
        'Flat index with `// rows` instead of `// cols` → wrong cell on any non-square grid.',
        'Empty input: `matrix[0]` on [] raises IndexError. Guard first.',
        'Grid neighbours: check `0 <= r < rows and 0 <= c < cols` BEFORE indexing. Negative indices silently wrap around in Python.',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'extend vs append: unsure which to use. Rule: ask "did I get back a whole row, or one value?"',
        'pop vs popleft on the outer deque: mixed up which end is the bottom row. Draw the deque with "left = top, right = bottom" labels before coding.',
        'Same family as the heap section: wrong object returned, function vs method (heapq.heappush vs heap.heappush). Before submitting, read every line that adds to or removes from a container and say aloud what TYPE it returns.',
      ],
    },
  ],

  problems: [
    { name: 'Transpose Matrix', difficulty: 'Easy', twist: 'Warm-up for rotation. Non-square, so it needs a new grid. Notice why in-place only works for n×n.' },
    { name: 'Spiral Matrix', difficulty: 'Medium', twist: 'Write template A cold, then B, and explain the space tradeoff between them.' },
    { name: 'Spiral Matrix II', difficulty: 'Medium', twist: 'Same boundaries, but you WRITE 1..n² instead of reading. Proves you own the loop, not the memorised problem.' },
    { name: 'Rotate Image', difficulty: 'Medium', twist: 'Transpose + reverse rows. Follow-up: counter-clockwise, and 180°.' },
    { name: 'Set Matrix Zeroes', difficulty: 'Medium', twist: 'O(1) space by using row 0 and col 0 as marker arrays. Track separately whether col 0 itself had a zero.' },
    { name: 'Search a 2D Matrix', difficulty: 'Medium', twist: 'Template D. The whole problem is the flat-index mapping.' },
    { name: 'Search a 2D Matrix II', difficulty: 'Medium', twist: 'Not fully sorted, so binary search does not apply. Top-right staircase, O(m + n).' },
    { name: 'Game of Life', difficulty: 'Medium', twist: 'In-place with two-bit state encoding (old state in bit 0, new state in bit 1). DIRS list for the 8 neighbours.' },
  ],
};
