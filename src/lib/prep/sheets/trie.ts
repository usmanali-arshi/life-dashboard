import type { PatternSheet } from '../types';

export const trie: PatternSheet = {
  slug: 'trie',
  title: 'Trie (Prefix Tree)',
  kind: 'pattern',
  source: 'Coding Patterns — Trees',
  tags: ['trees', 'trie', 'strings', 'dfs'],
  updated: '2026-11-28',

  triggers: [
    '"Starts with" / "prefix" / "autocomplete" / "all words beginning with…"',
    'Many lookups against one fixed dictionary of words — build once, query in O(L) each',
    '"Search a grid for any of these words" (Word Search II) — one trie beats running DFS per word',
    'Wildcard matching like "b.d" — branch on every child at the "." instead of one',
    'Longest common prefix / shortest unique prefix / replace words with their root',
  ],

  routing: [
    { signal: 'Does this exact word exist?', use: 'A', why: 'Walk the characters, then the answer is the end node\'s isEndOfWord flag.' },
    { signal: 'Does any word start with this prefix?', use: 'A', why: 'Same walk. Reaching the end at all is the answer — the flag is irrelevant.' },
    { signal: 'Add a word', use: 'B', why: 'Same walk, but create a missing child instead of returning False.' },
    { signal: 'Remove a word (and its unused nodes)', use: 'C', why: 'Nodes have no parent pointer, so record (parent, char) on the way down and prune bottom-up.' },
    { signal: 'List every word with this prefix', use: 'D', why: 'Walk to the prefix node, then DFS its subtree. Every word below already starts with the prefix.' },
  ],

  template: [
    {
      id: 'A',
      label: 'Node + walk (search and starts_with)',
      when: 'The loop every other method copies. Memorise this one first.',
      say: [
        'A node is just a map from character to child, plus a flag for whether a word ends here. No character stored on the node itself, because the character is the key in the parent.',
        'Both lookups are the same walk: follow the edge for each character and fail the moment an edge is missing.',
        'The only difference is the last line. Search returns the end-of-word flag, starts_with returns true because the path existed at all.',
        'I check the flag after the loop, not with an index test inside it.',
        'Cost is the length of the key, independent of how many words are stored, which is the reason to use a trie over a hash set.',
      ],
      code: `class TrieNode:
    def __init__(self):
        self.children = {}          # char -> TrieNode
        self.isEndOfWord = False

def search(self, word):
    node = self.root
    for char in word:
        if char not in node.children:   # missing edge -> stop NOW
            return False
        node = node.children[char]
    return node.isEndOfWord             # whole word, not just a prefix

def starts_with(self, prefix):
    node = self.root
    for char in prefix:
        if char not in node.children:
            return False
        node = node.children[char]
    return True                         # path exists -> done`,
      note: 'The only difference between the two is the last line. Check the end flag AFTER the loop, never with an `i == len(word) - 1` test inside it.',
    },
    {
      id: 'B',
      label: 'Insert',
      say: [
        'Same walk as search with one change: a missing edge gets created instead of failing.',
        'At the end I set the end-of-word flag on the final node, which is what separates a stored word from a path that merely exists as a prefix.',
        'O(length of the word), and the nodes are shared with every word that has the same prefix.',
      ],
      code: `def insert(self, word):
    node = self.root
    for char in word:
        if char not in node.children:
            node.children[char] = TrieNode()   # create instead of fail
        node = node.children[char]
    node.isEndOfWord = True`,
    },
    {
      id: 'C',
      label: 'Delete with pruning',
      when: 'Use when starts_with must be False after the last word on a branch is deleted.',
      say: [
        'Clearing the flag is enough to make search return false, but starts_with would still be true, so if that matters I prune the dead nodes.',
        'A node knows neither its parent nor its own character, so on the way down I record the parent and the character at each step.',
        'Then I walk back up and delete a child only while it has no children of its own and is not the end of another word. The first node that fails that test stops the pruning.',
        'Two early exits on the way down: the word is not there at all, or the path exists but is only a prefix.',
      ],
      code: `def delete(self, word):
    node = self.root
    path = []                            # (parent, char) for every step
    for char in word:
        if char not in node.children:
            return                       # word not in trie
        path.append((node, char))
        node = node.children[char]

    if not node.isEndOfWord:
        return                           # only a prefix, not a word
    node.isEndOfWord = False

    for parent, char in reversed(path):  # bottom-up
        child = parent.children[char]
        if child.children or child.isEndOfWord:
            break                        # still used by another word
        del parent.children[char]`,
      note: 'A node does not know its own char or its parent. The char is a key in the parent\'s dict, so the only way to remove a node is `del parent.children[char]` — that is why path stores both.',
    },
    {
      id: 'D',
      label: 'All words with a prefix (stack, no helper)',
      say: [
        'Two phases, and I name them before writing. Phase one is the same walk as search, down to the prefix node, returning empty if the path breaks.',
        'Phase two is a DFS over that subtree, carrying the string spelled out so far.',
        'I record on every end-of-word flag and keep going down, because one stored word can be a prefix of another.',
        "I use an explicit stack rather than recursion to stay inside Python's depth limit and keep it in a single function.",
        'Cost is the prefix length plus the size of the subtree, which is the best possible since every answer has to be produced.',
      ],
      code: `def prefix(self, word):
    node = self.root
    for char in word:                    # phase 1: same walk as A
        if char not in node.children:
            return []
        node = node.children[char]

    result = []
    stack = [(node, word)]               # (node, string spelled so far)
    while stack:                         # phase 2: DFS the subtree
        node, path = stack.pop()
        if node.isEndOfWord:
            result.append(path)          # record, but keep going down
        for char, child in node.children.items():
            stack.append((child, path + char))
    return sorted(result)`,
      note: 'Recursive version: a helper `_collect(node, path, result)` that appends on isEndOfWord, then recurses into each child with `path + char`. The stack version avoids the helper and Python\'s ~1000-deep recursion limit.',
    },
  ],

  walkthrough: {
    title: 'delete("apple") when "app" is also stored',
    steps: [
      { label: 'Walk down', body: 'path = [(root,a), (n1,p), (n2,p), (n3,l), (n4,e)]. node = n5, which is a word end, so clear its flag.' },
      { label: 'Pop (n4, e)', body: 'n5 has no children and is no longer a word end → del n4.children["e"].' },
      { label: 'Pop (n3, l)', body: 'n4 just lost its only child, so it is now empty and not a word end → del n3.children["l"]. This is why the loop runs bottom-up.' },
      { label: 'Pop (n2, p)', body: 'n3 is a word end ("app") → break. Everything above it is needed too.' },
    ],
  },

  complexity: {
    time: 'O(L) for insert / search / starts_with / delete. Prefix listing: O(P) walk + size of the subtree + cost of building each output string',
    space: 'O(total characters inserted) for the trie. Delete uses O(L) extra for path',
    note: 'L = length of the word, P = length of the prefix. Compare to a hash set: same O(L) exact lookup, but a set cannot answer prefix queries without scanning every word.',
  },

  sections: [
    {
      heading: 'Mental model',
      points: [
        'The root is the empty string. Each edge is one character; the char is a KEY in the parent\'s `children` dict.',
        '`isEndOfWord` marks "a word ends here". A node can be a word end AND have children ("app" inside "apple").',
        'A node does not know its own string. Anything that needs the word (prefix listing) must carry `path` along.',
        'Every word in the subtree below a node starts with that node\'s string. That is the whole reason prefix queries are fast.',
      ],
    },
    {
      heading: 'Python mechanics that decide these problems',
      points: [
        '`char in node.children` tests membership (a bool). `node.children[char]` LOOKS UP the child and raises KeyError if missing.',
        '`not` alone is not a membership test: `if char not node.children[...]` is a syntax error. Write `char not in node.children`.',
        '`d.items()` gives (key, value) pairs — you need both: the char to extend the path, the child to keep walking.',
        '`path + char` builds a NEW string per branch, so siblings never share or corrupt each other\'s path.',
        '`stack.pop()` takes the LAST item, so output order is not alphabetical. Return `sorted(result)` if the tests compare lists.',
      ],
    },
    {
      heading: 'Say this before you write code',
      tone: 'good',
      points: [
        '"Every method is the same walk down the characters. I return as soon as an edge is missing."',
        '"search checks isEndOfWord at the end; starts_with only needs the path to exist."',
        '"For delete, I keep the parent and the char at each step, because nodes have no parent pointer. Then I prune bottom-up until I reach a node another word still uses."',
        '"For listing, I walk to the prefix node, then DFS with a stack of (node, path) pairs."',
      ],
    },
    {
      heading: 'Bugs that cost the interview',
      tone: 'warn',
      points: [
        'Missing edge does not stop the loop → the walk silently skips the char. With "a" stored, search("ac") returns True and delete("ac") removes "a".',
        'starts_with returning `not node.isEndOfWord` → "app" fails when "app" is also a word. The flag is irrelevant for prefixes.',
        'Clearing the flag without pruning → orphan nodes, so starts_with still returns True after the word is gone.',
        'Prefix listing that checks isEndOfWord on the nodes ALONG the prefix → finds shorter words, not words that start with it. The answers live BELOW the prefix node.',
        'Stopping the DFS at the first word end → misses "apple" below "app".',
      ],
    },
    {
      heading: 'Weaknesses spotted this section',
      tone: 'warn',
      points: [
        'The missing-char check: wrote the walk without `return` on a missing edge in search, delete AND prefix. Same bug three times — make the guard-then-step pair a reflex: `if char not in node.children: return …` then `node = node.children[char]`.',
        'Copy-paste drift: starts_with still looped over `word` instead of `prefix` (NameError). After copying a loop, re-read every variable name.',
        'Membership vs lookup: wrote `char not node.children[char]`. `in` asks "is the key there?"; `[ ]` fetches the value and crashes if it is not.',
        'Return value of the final line: negated the flag in starts_with, appended the prefix instead of the word in prefix listing. Before submitting, say aloud what the last line returns for one example.',
        'Same family as heap and matrix: the logic is right, the container operation is wrong. Keep reading every line that touches a dict/list/deque and naming its type.',
      ],
    },
  ],

  problems: [
    { name: 'Implement Trie (Prefix Tree)', difficulty: 'Medium', twist: 'Templates A + B cold, in under 10 minutes.' },
    { name: 'Longest Common Prefix', difficulty: 'Easy', twist: 'Insert all words, walk down while the node has exactly one child and is not a word end.' },
    { name: 'Replace Words', difficulty: 'Medium', twist: 'Walk each word and stop at the FIRST word end — that is the shortest root.' },
    { name: 'Design Add and Search Words Data Structure', difficulty: 'Medium', twist: '"." means try every child — the walk becomes a DFS. Recursion is cleanest here.' },
    { name: 'Search Suggestions System', difficulty: 'Medium', twist: 'Template D per typed prefix, sorted, top 3. Optimisation: store the 3 suggestions on each node at insert time.' },
    { name: 'Map Sum Pairs', difficulty: 'Medium', twist: 'Store a running sum on every node; handle re-inserting a key by adding the delta.' },
    { name: 'Word Search II', difficulty: 'Hard', twist: 'Grid DFS guided by the trie. Prune a trie node once its word is found so you never re-explore dead branches.' },
  ],
};
