import type { DesignSheet } from '../types';

export const contextEngineering: DesignSheet = {
  slug: 'context-engineering',
  title: 'Context Engineering and Memory',
  kind: 'design',
  group: 'agents',
  source: 'Anthropic Engineering — Effective context engineering for AI agents (Sep 2025)',
  sourceUrl: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents',
  tags: ['agents', 'anthropic', 'context', 'memory', 'rag', 'sub-agents', 'fde'],
  updated: '2026-12-30',

  gist: [
    'Prompt engineering is about writing instructions. Context engineering is about curating EVERYTHING that lands in the window during inference: system prompt, tools, MCP surfaces, retrieved data, message history. Anthropic frames it as the natural progression of prompt engineering, not a replacement.',
    'The governing constraint is CONTEXT ROT. As the window fills, recall degrades. All models show it, some more gently than others. So context is a finite resource with diminishing marginal returns, and the model has an ATTENTION BUDGET it draws down.',
    'The objective, stated as a design target: find the SMALLEST SET OF HIGH-SIGNAL TOKENS that still produces the outcome you want. Not the most context you can fit.',
  ],

  numbers: [
    { label: 'Attention relationships', value: 'n² pairwise for n tokens' },
    { label: 'The target', value: 'smallest high-signal set' },
    { label: 'Long-horizon techniques', value: '3' },
    { label: 'Agent, defined', value: 'LLMs using tools in a loop' },
  ],

  sections: [
    {
      heading: 'Why context rot happens',
      points: [
        'TRANSFORMERS LET EVERY TOKEN ATTEND TO EVERY OTHER TOKEN, which is n² pairwise relationships for n tokens. As length grows, the ability to capture those relationships is stretched thin.',
        'THERE IS A NATURAL TENSION between context size and attention focus, and it is architectural rather than a bug to be patched.',
        'TRAINING DISTRIBUTION COMPOUNDS IT: models have seen fewer long-context examples, so they have less experience with and fewer specialised parameters for context-wide dependencies. Techniques like position encoding interpolation help but do not remove the effect.',
        'THE PRACTICAL CONSEQUENCE: treat context like working memory with a budget, not like a bucket. Needle-in-a-haystack benchmarking is where this was first measured.',
      ],
    },
    {
      heading: 'System prompts — find the right altitude',
      tone: 'good',
      points: [
        'TWO FAILURE MODES, AND THE PHRASE IS WORTH USING VERBATIM. Too low: brittle hardcoded if-X-then-Y logic that breaks on anything unanticipated. Too high: vague guidance like "be helpful" that assumes shared context the model does not have.',
        'THE RIGHT ALTITUDE gives clear guidance and heuristics without micromanaging.',
        'THE PROCESS: START MINIMAL, then add instructions BASED ON OBSERVED FAILURES. Not based on failures you imagine.',
        'WHY THIS LANDS IN INTERVIEWS: it is the same discipline as YAGNI, applied to prompts, and it gives you something concrete to say when asked how you would improve an underperforming agent.',
      ],
    },
    {
      heading: 'Tools, examples and history',
      points: [
        'TOOLS SHOULD BE SELF-CONTAINED, CLEARLY SCOPED AND TOKEN-EFFICIENT. Bloated tool sets with overlapping purposes are named as a common failure mode. If a human engineer cannot say which tool applies, the agent will not do better.',
        'EXAMPLES: use a few DIVERSE, CANONICAL ones rather than stuffing in a long list of edge-case rules. Curated examples are described as worth a thousand words of instruction.',
        'MESSAGE HISTORY should be kept informative but tight. It is the part that grows without anyone deciding it should.',
      ],
    },
    {
      heading: 'Just-in-time retrieval versus pre-loading',
      points: [
        'THE PRE-LOAD APPROACH: embed and index everything up front, retrieve before inference. Fast at runtime, but you are deciding relevance before you know the task.',
        'THE JUST-IN-TIME APPROACH: keep LIGHTWEIGHT REFERENCES, such as file paths, queries or links, and load content with tools at the moment it is needed. This is how humans work, and it mirrors how a file system carries meaning.',
        'METADATA IS SIGNAL. Folder structure, naming conventions and timestamps guide behaviour before anything is opened. A path like tests/integration/payments/retry_spec.py tells the agent what it is without reading it.',
        'THE TRADE-OFF IS REAL: runtime exploration is SLOWER and needs good guidance. Each resolution costs a turn.',
        'HYBRID OFTEN WINS. Pre-load some context, explore the rest. Claude Code is the worked example: CLAUDE.md files loaded up front, plus glob and grep to pull in what a specific task needs.',
      ],
    },
    {
      heading: 'Long-horizon technique 1 — Compaction',
      points: [
        'WHAT: when the context approaches full, summarise it and start a new window seeded with the summary.',
        'CLEARING OLD TOOL RESULTS is called out as a light form of the same thing, and it is usually the cheapest first move since raw tool output is the bulkiest, most redundant content in the window.',
        'THE TUNING RULE: TUNE FOR RECALL FIRST, THEN PRECISION. Make sure the summary keeps everything that matters before you start trimming it for economy. Losing a decision made 40 turns ago is unrecoverable; a slightly verbose summary is not.',
        'WHAT TO PRESERVE: architectural decisions, unresolved bugs, implementation details, constraints the user stated. What to drop: redundant tool output and superseded intermediate states.',
      ],
    },
    {
      heading: 'Long-horizon technique 2 — Structured note-taking',
      points: [
        'WHAT: the agent regularly writes notes to persistent memory OUTSIDE the context window and pulls them back in later turns.',
        'THE COST IS MINIMAL and the payoff is continuity across context resets. A NOTES.md or a to-do list is enough; this needs no infrastructure.',
        'CLAUDE CODE\'S TO-DO LIST IS THE CANONICAL EXAMPLE. It also doubles as transparency, since the user can see what the agent thinks it is doing.',
        'THIS IS THE DIRECT ANSWER to "how does your agent remember across sessions" in an interview, and it is more defensible than reaching for a vector database by reflex.',
      ],
    },
    {
      heading: 'Long-horizon technique 3 — Sub-agent architectures',
      points: [
        'WHAT: specialised sub-agents handle focused tasks in CLEAN CONTEXTS and return CONDENSED SUMMARIES to a lead agent.',
        'THE PROPERTY THAT MAKES IT WORK IS SEPARATION OF CONCERNS: detailed search context stays isolated inside the sub-agent while the lead agent focuses on synthesis. The lead never pays for the exploration.',
        'A sub-agent may use tens of thousands of tokens of exploration and return a few hundred tokens of distilled finding.',
        'WHEN IT IS WORTH THE COMPLEXITY: research and analysis where exploration is wide and the conclusion is narrow. For a linear task it is overhead.',
      ],
    },
    {
      heading: 'The closing position, and how to use it',
      points: [
        'THE POST ENDS BY SAYING smarter models will need LESS prescriptive engineering, but treating context as a finite resource will stay central.',
        'THAT IS A USEFUL THING TO ECHO: it signals you are not over-indexing on today\'s workarounds, while still committing to the underlying principle.',
        'THE SHORTHAND DEFINITION FROM THIS POST, worth quoting: agents are LLMs autonomously using tools in a loop. It is tighter than the original workflow-versus-agent framing.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Pre-load (RAG) vs just-in-time retrieval',
      a: 'Pre-load: fast at inference, predictable cost, no exploration turns.',
      b: 'Just-in-time: the agent sees what the actual task needs, and metadata guides it cheaply.',
      pick: 'Hybrid. Pre-load the stable high-value context, explore the rest with tools. Claude Code with CLAUDE.md plus glob and grep is the reference design.',
    },
    {
      axis: 'Compaction vs note-taking',
      a: 'Compaction: keeps one continuous thread, nothing to manage, but summarising is lossy.',
      b: 'Note-taking: durable, inspectable, survives any number of resets, but the agent has to maintain it.',
      pick: 'Both. Notes for decisions and state that must survive; compaction for the conversational bulk. Tune compaction for recall before precision.',
    },
    {
      axis: 'Single agent vs sub-agents',
      a: 'Single: simpler, one transcript to debug, no message-passing overhead.',
      b: 'Sub-agents: each works in a clean context and returns a condensed result, so the lead agent never pays for exploration.',
      pick: 'Single agent until context pressure is the actual bottleneck. Sub-agents for wide search with a narrow conclusion.',
    },
    {
      axis: 'More context vs less',
      a: 'More: nothing relevant is missing.',
      b: 'Less: better recall of what is there, lower cost and latency.',
      pick: 'Smallest high-signal set. Context rot means extra tokens actively degrade the tokens that mattered.',
    },
  ],

  quickfire: [
    { q: 'Context engineering vs prompt engineering?', a: 'Prompt engineering writes instructions. Context engineering curates everything in the window during inference: system prompt, tools, retrieved data, history.' },
    { q: 'What is context rot?', a: 'Recall degrades as the number of tokens in the window increases. It appears across all models, some more gently than others.' },
    { q: 'Why does it happen architecturally?', a: 'Every token attends to every other, so n tokens means n² pairwise relationships, and attention gets stretched thin. Models also see fewer long-context training examples.' },
    { q: 'What is the attention budget?', a: 'The finite capacity the model draws on to parse context. It makes context a resource with diminishing marginal returns.' },
    { q: 'What is the design target?', a: 'The smallest set of high-signal tokens that still produces the desired outcome.' },
    { q: 'What is the "right altitude"?', a: 'A system prompt between brittle hardcoded if-then logic and vague guidance. Clear heuristics without micromanaging.' },
    { q: 'How do you build a system prompt?', a: 'Start minimal, then add instructions based on observed failures rather than imagined ones.' },
    { q: 'Few-shot examples: many rules or a few examples?', a: 'A few diverse canonical examples, not a long list of edge-case rules.' },
    { q: 'Name the three long-horizon techniques.', a: 'Compaction, structured note-taking, sub-agent architectures.' },
    { q: 'Tune compaction for what first?', a: 'Recall, then precision. Losing a decision is unrecoverable; a verbose summary is not.' },
    { q: 'Cheapest first compaction move?', a: 'Clear old tool results. They are the bulkiest and most redundant content in the window.' },
    { q: 'What makes sub-agents work?', a: 'Separation of concerns: detailed exploration stays isolated in the sub-agent and only a condensed summary reaches the lead agent.' },
    { q: 'How does metadata help retrieval?', a: 'Folder structure, naming conventions and timestamps signal relevance before anything is opened, guiding which references to resolve.' },
  ],
};
