import type { DesignSheet } from '../types';

export const toolDesignForAgents: DesignSheet = {
  slug: 'tool-design-for-agents',
  title: 'Tool Design for Agents',
  kind: 'design',
  group: 'agents',
  source: 'Anthropic Engineering — Writing effective tools for agents, with agents (Sep 2025)',
  sourceUrl: 'https://www.anthropic.com/engineering/writing-tools-for-agents',
  tags: ['agents', 'anthropic', 'tools', 'mcp', 'evals', 'fde'],
  updated: '2026-12-30',

  gist: [
    'The thesis in one line: stop writing tools the way you write functions and APIs for other developers. Tools are a contract between a deterministic system and a NON-DETERMINISTIC consumer, and that changes what good looks like.',
    'The method is evaluation-driven, not taste-driven. Prototype, generate realistic tasks with verifiable outcomes, run them in an agent loop, READ THE TRANSCRIPTS, and let the failures tell you which description or pagination default is wrong.',
    'The five principles: choose the right tools, namespace them, return meaningful context, optimise for token efficiency, and prompt-engineer the descriptions. On the SWE-bench work the team spent more effort on tools than on the prompt, which is the summary of the whole post.',
  ],

  numbers: [
    { label: 'Principles', value: '5' },
    { label: 'Claude Code response cap', value: '25,000 tokens' },
    { label: 'Slack concise format', value: '~1/3 the tokens' },
    { label: 'Effort split, SWE-bench', value: 'tools > prompt' },
  ],

  sections: [
    {
      heading: 'Build and test a prototype first',
      points: [
        'STAND ONE UP AND USE IT YOURSELF before evaluating anything. It is hard to anticipate which tools an agent will find ergonomic without hands-on testing.',
        'GIVE CLAUDE CODE THE DOCS for any library or SDK the tools wrap, such as llms.txt files, and let it write the first version.',
        'WRAP THE TOOLS IN A LOCAL MCP SERVER or a desktop extension so you can exercise them in Claude Code, Claude Desktop, or straight through API calls.',
      ],
    },
    {
      heading: 'Evaluation-driven improvement — the actual method',
      tone: 'good',
      points: [
        'GENERATE MANY REALISTIC TASKS, including some needing dozens of tool calls, and pair each with a VERIFIABLE OUTCOME.',
        'DO NOT MAKE VERIFIERS SO STRICT they reject correct answers over formatting. That is the most common way a tool eval lies to you.',
        'RUN EACH TASK IN A SIMPLE AGENT LOOP, asking the agent to write its reasoning and feedback BEFORE its tool calls. Doing so can raise effective intelligence by triggering chain-of-thought, and it gives you a readable record of intent.',
        'TRACK: accuracy, runtime, call counts, token use, errors.',
        'READ THE TRANSCRIPTS. What agents leave out matters as much as what they do.',
        'DIAGNOSE FROM THE SIGNATURE OF THE FAILURE. Redundant repeated calls suggest pagination defaults need tuning. Invalid-parameter errors suggest the descriptions need work.',
        'USE HELD-OUT TEST SETS so you are not overfitting your tools to the tasks you wrote, then have Claude Code refactor the tools from the transcripts.',
      ],
    },
    {
      heading: 'Principle 1 — Choose the right tools, and the right NOT-tools',
      points: [
        'DO NOT JUST WRAP API ENDPOINTS. A one-to-one mapping of your REST surface is the default mistake, because it makes the agent do orchestration you could have done for it.',
        'CONSOLIDATE MULTI-STEP WORKFLOWS INTO SINGLE TOOLS. A schedule_event tool beats separate list_availability and create_event calls, because the agent spends a turn and a context budget stitching them together otherwise.',
        'AVOID OVERLAPPING TOOLS. Tools with ambiguous boundaries distract the agent and make selection unreliable. If you cannot tell which tool should be used for a request, the agent cannot either.',
        'THE GOAL STATED IN THE POST: increase the surface area over which agents can be effective, by supporting a variety of successful strategies. More tools is not more surface area if they collide.',
      ],
    },
    {
      heading: 'Principle 2 — Namespace them',
      points: [
        'GROUP BY SERVICE AND RESOURCE using prefixes, such as asana_search and jira_search, or by resource as in asana_projects_search.',
        'WHY: with potentially hundreds of MCP tools loaded, clear boundaries are what let the agent pick correctly.',
        'TEST PREFIX VERSUS SUFFIX schemes, because results vary by model. This is an empirical choice, not a style one.',
      ],
    },
    {
      heading: 'Principle 3 — Return meaningful context',
      tone: 'good',
      points: [
        'RETURN NATURAL-LANGUAGE NAMES, not low-level identifiers. UUIDs, MIME types, 256-bit keys and numeric codes are noise to a model.',
        'THE EVIDENCE: resolving opaque IDs to readable names measurably REDUCED HALLUCINATIONS in retrieval tasks.',
        'OFFER A response_format ENUM, typically concise versus detailed, so the agent can choose its own verbosity. In the Slack example concise responses used about a THIRD of the tokens.',
        'RESPONSE STRUCTURE ITSELF AFFECTS PERFORMANCE. JSON, XML and Markdown are not equivalent. Test which one your agent handles best rather than defaulting to JSON because it is what an API would return.',
      ],
    },
    {
      heading: 'Principle 4 — Optimise for token efficiency',
      points: [
        'PAGINATION, RANGE SELECTION, FILTERING AND TRUNCATION, with SENSIBLE DEFAULTS. Context is the scarce resource; a tool that can dump 200k tokens into it is a design flaw.',
        'CLAUDE CODE CAPS TOOL RESPONSES AT 25,000 TOKENS as a concrete reference point.',
        'WHEN YOU TRUNCATE, TELL THE AGENT HOW TO NARROW THE SEARCH. A silent cut leaves the agent believing it saw everything, which is worse than an error.',
        'ERROR MESSAGES SHOULD BE SPECIFIC AND ACTIONABLE, with examples of correct input. "Error: Invalid input format" is useless. "Error: Invalid date format. Please use YYYY-MM-DD. Example: 2024-01-15" steers the retry. Never return opaque codes or raw tracebacks.',
        'THE FRAME TO CARRY: an error message is a PROMPT. It is your only channel for correcting the agent mid-task.',
      ],
    },
    {
      heading: 'Principle 5 — Prompt-engineer the descriptions',
      points: [
        'DESCRIBE EACH TOOL AS YOU WOULD TO A NEW HIRE on your team: the niche terms, the internal vocabulary, how the resources relate to each other. Everything obvious to you and invisible to the model.',
        'USE UNAMBIGUOUS PARAMETER NAMES. user_id, not user. The model cannot ask you what you meant.',
        'ENFORCE STRICT INPUT AND OUTPUT SCHEMAS.',
        'SMALL CHANGES YIELD LARGE GAINS. Description edits alone produced significant SWE-bench Verified improvements.',
        'MCP TOOL ANNOTATIONS can flag destructive or open-world tools, which is worth using as a safety signal.',
        'THE RELATED NOTE FROM BUILDING EFFECTIVE AGENTS: poka-yoke your tools so mistakes are hard to make. Requiring ABSOLUTE FILE PATHS eliminated a whole class of errors that relative paths caused once the agent changed directories.',
      ],
    },
    {
      heading: 'Why this is the FDE sheet to know cold',
      tone: 'good',
      points: [
        'THE LOOP IS COMMODITY. Everyone can write a while loop on stop_reason. What separates a working deployment from a demo is tool ergonomics and the eval harness that proves it.',
        'IT IS A STORY YOU ALREADY HAVE. Any tool you have exposed to a model is material: what the first version got wrong, what the transcripts showed, what you changed, what the number did afterwards.',
        'THE CUSTOMER-FACING VERSION OF THIS SKILL is telling someone their API cannot be wrapped one-to-one and explaining why without it sounding like a rejection. That is the roleplay round.',
        'PAIR IT WITH THE EVALS SHEET. "I would build a held-out task set, read the transcripts, and change the descriptions before touching the model" is the sentence that sounds like someone who has done it.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Few consolidated tools vs many granular ones',
      a: 'Consolidated: fewer turns, less context, less orchestration left to the model.',
      b: 'Granular: composable, and supports strategies you did not anticipate.',
      pick: 'Consolidate where the workflow is genuinely fixed (schedule_event). Keep granularity where the agent needs to improvise. Never ship two tools whose boundary you cannot state.',
    },
    {
      axis: 'Concise vs detailed responses',
      a: 'Concise: roughly a third of the tokens in the Slack case, so more room for actual work.',
      b: 'Detailed: fewer follow-up calls when the agent genuinely needs the extra fields.',
      pick: 'Expose a response_format enum and let the agent decide. Default to concise.',
    },
    {
      axis: 'Technical identifiers vs human-readable names',
      a: 'IDs are precise, stable and what your API already returns.',
      b: 'Names are what the model can reason about, and they measurably reduce hallucination.',
      pick: 'Return names. Keep IDs available where a later call needs them, but never make the model reason over a UUID.',
    },
  ],

  quickfire: [
    { q: 'The core reframe in one sentence?', a: 'Design tools for a non-deterministic consumer, not for another developer. Tools are a contract between a deterministic system and an agent.' },
    { q: 'Name the five principles.', a: 'Choose the right tools, namespace them, return meaningful context, optimise for token efficiency, prompt-engineer the descriptions.' },
    { q: 'Agent makes redundant repeated calls. What is wrong?', a: 'Likely pagination defaults. Tune them.' },
    { q: 'Agent sends invalid parameters. What is wrong?', a: 'Likely the tool descriptions. Rewrite them.' },
    { q: 'Why not wrap every API endpoint as a tool?', a: 'It pushes orchestration onto the model and burns turns and context on stitching calls that your code could have combined.' },
    { q: 'How should a tool fail?', a: 'With a specific, actionable message including an example of correct input. The error message is a prompt.' },
    { q: 'What must a truncated response include?', a: 'Instructions on how to narrow the search. A silent cut makes the agent believe it saw everything.' },
    { q: 'Why resolve UUIDs to names?', a: 'It measurably reduced hallucinations. Models reason over natural language, not opaque identifiers.' },
    { q: 'What should an agent do before each tool call in an eval run?', a: 'Write its reasoning and feedback, which triggers chain-of-thought and gives you a readable record of intent.' },
    { q: 'What is poka-yoke in this context?', a: 'Shaping the tool so mistakes are hard to make. Requiring absolute file paths removed a whole class of relative-path errors.' },
    { q: 'Where did the SWE-bench effort go?', a: 'More into the tools than into the prompt.' },
  ],
};
