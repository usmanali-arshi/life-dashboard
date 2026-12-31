import type { DesignSheet } from '../types';

export const agentFoundations: DesignSheet = {
  slug: 'agent-foundations',
  title: 'Agent Foundations and the Five Patterns',
  kind: 'design',
  group: 'agents',
  source: 'Anthropic Engineering — Building Effective Agents (Dec 2024)',
  sourceUrl: 'https://www.anthropic.com/engineering/building-effective-agents',
  tags: ['agents', 'anthropic', 'architecture', 'workflows', 'fde'],
  updated: '2026-12-30',

  gist: [
    'The load-bearing distinction: a WORKFLOW orchestrates LLMs and tools through predefined code paths. An AGENT lets the LLM direct its own process and tool use. Everything else in the post follows from knowing which one you are building and being able to say why.',
    'The headline finding is a negative one. Across dozens of teams, the successful implementations were not using frameworks or specialised libraries. They were simple, composable patterns. "You might not need an agent" is a legitimate and well-received answer.',
    'Anthropic\'s own later shorthand for an agent, from the context engineering post, is sharper than the original: LLMs autonomously using tools in a loop. If you can say that and then name which of the five patterns you would reach for instead, you are on the right side of this material.',
  ],

  numbers: [
    { label: 'Patterns to name cold', value: '5' },
    { label: 'Building block', value: 'the augmented LLM' },
    { label: 'Core principles', value: '3: simple, transparent, good ACI' },
    { label: 'Default recommendation', value: 'simplest thing that works' },
  ],

  sections: [
    {
      heading: 'The building block, before any pattern',
      points: [
        'THE AUGMENTED LLM: a model enhanced with retrieval, tools and memory. Every pattern below assumes each call has these.',
        'TWO PIECES OF ADVICE ATTACH TO IT: tailor the augmentations to your use case, and give the model a clear, well-documented interface. MCP is named as one way to add third-party tools.',
        'THE PROGRESSION THE POST USES: augmented LLM, then compositional workflows, then autonomous agents. Complexity increases only when it earns its place.',
      ],
    },
    {
      heading: 'Pattern 1 — Prompt chaining',
      points: [
        'WHAT: decompose into fixed sequential steps, each call processing the previous output, with optional programmatic GATES between steps to check the process is on track.',
        'WHEN: the task decomposes cleanly into fixed subtasks. It trades LATENCY FOR ACCURACY by making each call an easier task.',
        'EXAMPLES: write marketing copy then translate it. Write an outline, check the outline against criteria, then draft from it.',
        'THE TELL THAT IT IS WRONG: you cannot enumerate the steps in advance. That is orchestrator-workers, not chaining.',
      ],
    },
    {
      heading: 'Pattern 2 — Routing',
      points: [
        'WHAT: classify the input, then direct it to a specialised follow-up task, prompt or toolset.',
        'WHEN: distinct categories are genuinely better handled separately AND classification is reliable. Both halves matter; unreliable classification makes routing worse than one general prompt.',
        'EXAMPLES: customer service queries split into refunds, technical support and general questions. Easy or common questions to a smaller cheaper model and hard or unusual ones to a more capable model, which is a cost optimisation as much as a quality one.',
      ],
    },
    {
      heading: 'Pattern 3 — Parallelization, in two variations',
      points: [
        'SECTIONING: break into independent subtasks that run simultaneously. Examples: one model handles user queries while another screens them for unsafe content; separate calls each evaluate a different aspect of performance.',
        'VOTING: run the SAME task several times for diverse outputs. Examples: several prompts review code for vulnerabilities; several prompts check content against different thresholds.',
        'WHEN: subtasks parallelise for speed, OR multiple perspectives and attempts raise confidence.',
        'THE REASONING BEHIND SECTIONING: for complex tasks with multiple considerations, models generally do better when each consideration gets its own focused call.',
      ],
    },
    {
      heading: 'Pattern 4 — Orchestrator-workers',
      points: [
        'WHAT: a central LLM breaks the task down, delegates to worker LLMs, and synthesises their results.',
        'WHEN: you CANNOT PREDICT the subtasks in advance. The coding example is the canonical one: how many files need changing, and what each change is, depends on the task.',
        'THE DISTINCTION FROM PARALLELIZATION, AND THEY WILL PROBE IT: topographically similar, but in parallelization the subtasks are PRE-DEFINED, and here the ORCHESTRATOR determines them from the input. Flexibility is the whole difference.',
        'EXAMPLES: code changes across an unknown number of files; searches gathering information from multiple sources.',
      ],
    },
    {
      heading: 'Pattern 5 — Evaluator-optimizer',
      tone: 'good',
      points: [
        'WHAT: one LLM generates, another evaluates and gives feedback, in a loop.',
        'WHEN: evaluation criteria are CLEAR and iterative refinement provides MEASURABLE value. Both conditions, or the loop just burns tokens.',
        'EXAMPLES: literary translation refined through critiques; multi-round search where the evaluator decides whether more searching is needed.',
        'WHY THIS ONE MATTERS FOR AN FDE LOOP: it is the pattern closest to the eval-gate thinking that shows up in every LLM system design round. A generator scored against a rubric is a design you can defend and measure.',
      ],
    },
    {
      heading: 'Autonomous agents, and when to actually use one',
      points: [
        'THE SHAPE: start from a human command or discussion, then plan and act independently, CHECKING GROUND TRUTH FROM THE ENVIRONMENT at each step (tool results, code execution). Pause for human feedback at checkpoints or blockers. Include stopping conditions, typically a maximum iteration count.',
        'WHEN: open-ended problems where the number of steps cannot be predicted or hardcoded, in TRUSTED environments where the model\'s decisions can be trusted.',
        'THE COSTS, SAY THEM UNPROMPTED: agents cost more and they COMPOUND ERRORS. The recommendation is extensive sandbox testing with guardrails.',
        'THE LINE THAT MATTERS MOST: agents are typically just LLMs using tools in a loop, so TOOL DESIGN IS CRITICAL. That is the hand-off into the tool design sheet.',
        'THE EXAMPLES GIVEN: a SWE-bench coding agent, and the computer-use demo.',
      ],
    },
    {
      heading: 'The three closing principles',
      tone: 'good',
      points: [
        '1. KEEP THE DESIGN SIMPLE.',
        '2. BE TRANSPARENT: show the agent\'s planning steps.',
        '3. CRAFT THE AGENT-COMPUTER INTERFACE CAREFULLY, through thorough tool documentation and testing.',
        'PLUS THE PROCESS ADVICE: start with simple prompts, evaluate them thoroughly, and reduce framework abstraction when moving to production.',
      ],
    },
    {
      heading: 'Frameworks — the position to be able to state',
      tone: 'warn',
      points: [
        'FRAMEWORKS SIMPLIFY the low-level work: calling models, defining and parsing tools, chaining calls.',
        'THE COST: extra abstraction layers that OBSCURE the underlying prompts and responses, making debugging harder. They also make it tempting to add complexity when a simpler setup would do.',
        'THE RECOMMENDATION: understand the underlying code. Incorrect assumptions about what is under the hood are named as a common source of customer error.',
        'FOR MANY APPLICATIONS, optimising single LLM calls with retrieval and in-context examples is enough. Agentic systems trade latency and cost for better task performance, so consider when that trade is worth making.',
      ],
    },
    {
      heading: 'Where this shows up in an interview',
      tone: 'good',
      points: [
        'THE OPENING MOVE on any "design an agent for X" question: ask whether this needs an agent at all, name the simplest pattern that satisfies the requirement, and say what would push you up the complexity ladder.',
        'NAME THE PATTERN, THEN JUSTIFY FROM THE REQUIREMENT. "The subtasks are not knowable in advance, so this is orchestrator-workers rather than parallelization" is the shape of a good answer.',
        'STATE THE STOPPING CONDITION UNPROMPTED whenever you propose an autonomous loop. Max iterations, a budget, or a checkpoint for human review.',
        'PAIR EVERY AUTONOMY CLAIM WITH A GROUND-TRUTH CHECK. The thing that makes the loop work is reading real tool results each step, not the model\'s confidence in its plan.',
        'NOTE ON CURRENCY: the post now carries a banner saying much of the tooling landscape has changed since December 2024, pointing at Managed Agents. Worth acknowledging if asked, since it signals you read it recently rather than absorbed it second-hand.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Workflow vs agent',
      a: 'Workflow: predictable, cheaper, debuggable, testable per step.',
      b: 'Agent: handles open-ended problems where steps cannot be enumerated.',
      pick: 'Workflow unless the step count is genuinely unpredictable. Agents cost more and compound errors, and saying so is the senior read.',
    },
    {
      axis: 'Parallelization vs orchestrator-workers',
      a: 'Parallelization: subtasks pre-defined in code, so it is cheap and predictable.',
      b: 'Orchestrator-workers: the orchestrator derives subtasks from the input, so it adapts.',
      pick: 'Decide by one question: can I enumerate the subtasks before seeing the input? Yes means parallelization.',
    },
    {
      axis: 'Framework vs hand-rolled loop',
      a: 'Framework: fast to start, handles parsing and chaining.',
      b: 'Hand-rolled: you see every prompt and response, so you can debug and tune.',
      pick: 'Hand-roll the loop at least once so you know what the abstraction hides, then reduce abstraction when moving to production.',
    },
  ],

  quickfire: [
    { q: 'Workflow or agent, in one sentence each?', a: 'Workflow: LLMs and tools orchestrated through predefined code paths. Agent: the LLM dynamically directs its own process and tool use.' },
    { q: 'Name the five patterns.', a: 'Prompt chaining, routing, parallelization (sectioning and voting), orchestrator-workers, evaluator-optimizer.' },
    { q: 'Prompt chaining trades what for what?', a: 'Latency for accuracy, by making each individual call an easier task.' },
    { q: 'What is a "gate" in prompt chaining?', a: 'A programmatic check between steps confirming the process is still on track before the next call runs.' },
    { q: 'Two variants of parallelization?', a: 'Sectioning: independent subtasks in parallel. Voting: the same task run several times for diverse outputs.' },
    { q: 'Only real difference between parallelization and orchestrator-workers?', a: 'Whether the subtasks are pre-defined in code or determined by the orchestrator from the specific input.' },
    { q: 'Two conditions for evaluator-optimizer?', a: 'Clear evaluation criteria, and iterative refinement providing measurable value.' },
    { q: 'When is an autonomous agent justified?', a: 'Open-ended problems where the number of steps cannot be predicted or hardcoded, in a trusted environment, with sandbox testing and guardrails.' },
    { q: 'What checks an agent at each step?', a: 'Ground truth from the environment: tool results, code execution. Not the model\'s own assessment of its plan.' },
    { q: 'Biggest risk of autonomy?', a: 'Compounding errors across turns, and higher cost. Mitigate with stopping conditions, sandboxes and human checkpoints.' },
    { q: 'The three closing principles?', a: 'Keep the design simple, show the planning steps, and carefully craft the agent-computer interface.' },
  ],
};
