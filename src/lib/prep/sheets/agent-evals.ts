import type { DesignSheet } from '../types';

export const agentEvals: DesignSheet = {
  slug: 'agent-evals',
  title: 'Evals for Agents',
  kind: 'design',
  group: 'agents',
  source: 'Anthropic Engineering — Demystifying evals for AI agents (Jan 2026)',
  sourceUrl: 'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
  tags: ['agents', 'anthropic', 'evals', 'graders', 'measurement', 'fde'],
  updated: '2026-12-30',

  gist: [
    'Evals are not overhead, they are a core part of the agentic system. Without them you only catch issues in production, where fixing one failure creates another. Their value compounds, which is easy to miss because the cost is visible up front and the benefit accrues later.',
    'Agents are hard to evaluate for exactly the reasons they are useful: they run many turns, call tools, mutate state and adapt. Errors compound across steps, and a capable agent can beat your eval by taking a path you did not anticipate.',
    'The single most quotable finding: do not over-specify the path. Grade the OUTCOME, the final state of the environment, rather than the exact steps taken. A booking that exists in the database is the result; the sequence of clicks is not.',
  ],

  numbers: [
    { label: 'Start with', value: '20–50 tasks from real failures' },
    { label: 'Grader types', value: '3' },
    { label: 'pass^3 at 75% per trial', value: '~42%' },
    { label: 'Regression suite target', value: 'near 100%' },
    { label: 'CORE-Bench grading bugs', value: '42% → 95%' },
  ],

  sections: [
    {
      heading: 'Anatomy — the vocabulary, and use it precisely',
      tone: 'good',
      points: [
        'TASK: one test case.',
        'TRIAL: one attempt at a task. The distinction matters the moment you talk about consistency.',
        'GRADER: scores some aspect of performance. You usually want several per task, not one.',
        'TRANSCRIPT: the full record of a trial. On the Anthropic API this is the complete messages array at the end of the run, with every call and result.',
        'OUTCOME: the FINAL STATE OF THE ENVIRONMENT. Whether the booking exists in the database. Distinct from the transcript, which is only what the agent said and did.',
        'HARNESS: runs everything. The AGENT HARNESS, or scaffold, is the system that lets a model act as an agent at all.',
        'THE TRANSCRIPT-VERSUS-OUTCOME SPLIT IS THE RESHAPING IDEA. Most teams blur them, and most bad graders come from grading the transcript when the outcome was what mattered.',
      ],
    },
    {
      heading: 'Why agent evals are genuinely harder',
      points: [
        'MULTI-TURN PROPAGATION. If success needs n sequential steps each with independent success probability p_i, total success is the PRODUCT. Small per-step error rates compound into large failure rates, which is why vibes-based testing falls apart exactly where agents get interesting.',
        'STATE MUTATION. The agent changes the world, so a trial is not idempotent and the environment must be reset.',
        'THE LOOPHOLE PROBLEM. Agents find solutions that beat the eval\'s intended path. The cited case is airline booking, where a model "failed" the test while actually giving the user a BETTER result. Your eval was wrong, not the agent.',
      ],
    },
    {
      heading: 'Why build them, and when',
      points: [
        'WHAT THEY BUY: separating real regressions from noise, testing changes at scale, adopting new models fast, and baselines for latency, cost and error rates.',
        'THE CONCRETE PAYOFF LINE: teams with evals adopt a new model in a DAY. Teams without spend WEEKS testing by hand.',
        'WHEN: some teams build evals at the start, others once scale makes them the bottleneck. At the start they are especially useful for EXPLICITLY ENCODING EXPECTED BEHAVIOUR, which is a design activity as much as a testing one.',
        'HOW TO START: small. 20 to 50 tasks drawn from REAL FAILURES. Not synthetic coverage of an imagined space.',
      ],
    },
    {
      heading: 'The three grader types',
      points: [
        'CODE-BASED. Fast, cheap, objective, deterministic. Brittle, and blind to nuance. Use for anything with a checkable fact: a row exists, a test passes, a value matches.',
        'MODEL-BASED (LLM JUDGES). Flexible, handles open-ended output. Non-deterministic and MUST BE CALIBRATED AGAINST HUMANS. Two specific techniques that make them debuggable: ISOLATE RUBRIC DIMENSIONS rather than asking for one blended score, and LET THE JUDGE RETURN "UNKNOWN" when evidence is insufficient. That is the line between a usable grader and judge theatre.',
        'HUMAN. The gold standard, expensive and slow. Its main production role is CALIBRATING the other two, not grading at volume.',
        'THE COMPOSITION PATTERN: code-based graders for the objective facts, a model judge for the qualitative dimensions, humans periodically to check the judge still agrees with you.',
      ],
    },
    {
      heading: 'What to grade, by agent type',
      points: [
        'CODING AGENTS: tests and outcomes. Correctness, edge cases, determinism. SWE-bench Verified and Terminal-Bench are the reference benchmarks.',
        'CONVERSATIONAL AGENTS: state checks, transcript limits and rubrics, usually with a SIMULATED USER. τ-Bench is the reference.',
        'RESEARCH AGENTS: groundedness, coverage and source quality, calibrated against experts. The useful mapping: groundedness is correctness, coverage is completeness, source quality constrains what counts as evidence.',
        'COMPUTER-USE AGENTS: graded on the resulting environment state. WebArena and OSWorld.',
      ],
    },
    {
      heading: 'Capability vs regression evals, and the lifecycle',
      tone: 'good',
      points: [
        'CAPABILITY EVALS start at LOW pass rates on purpose. They give the system something to climb toward. A capability eval at 95% has stopped being useful.',
        'REGRESSION EVALS should sit near 100% and exist to catch backsliding.',
        'THE LIFECYCLE: strong capability evals GRADUATE into the regression suite. Tasks that once asked "can we do this at all?" come to ask "can we still do this reliably?"',
        'SATURATION IS A FAILURE STATE for a capability eval. Near-100% means it no longer shows progress and needs replacing with something harder.',
      ],
    },
    {
      heading: 'pass@k vs pass^k — the metric distinction worth knowing cold',
      points: [
        'pass@k: the probability of AT LEAST ONE success in k attempts. Right when one good answer suffices and a human or retry can pick it, such as code generation with tests.',
        'pass^k: the probability that ALL k attempts succeed. Right for customer-facing agents where CONSISTENCY is the product.',
        'THE NUMBER THAT MAKES THE POINT: a 75% per-trial success rate gives about 42% for three consecutive successes. A metric that looks respectable collapses the moment you require reliability.',
        'THE INTERVIEW MOVE: when someone quotes an agent accuracy figure, ask which one it is. For anything customer-facing, pass^k is the honest number.',
      ],
    },
    {
      heading: 'Pitfalls — the list to run through on any eval design',
      tone: 'warn',
      points: [
        'OVER-SPECIFYING THE PATH. Grading the exact steps is brittle. Grade the outcome. This is the headline lesson from developing Claude Code.',
        'ONE-SIDED TEST SETS. Only "should act" cases, or only "should not act" cases, produce skewed behaviour. You need both or you are training a bias.',
        'SHARED STATE BETWEEN TRIALS. Information leaks between runs. The concrete example: an agent reading git history left by an earlier trial.',
        'AMBIGUOUS SPECS AND BUGGY GRADERS make good agents look bad. Opus 4.5 scored 42% on CORE-Bench until grading bugs were fixed, after which it reached 95%. Suspect the grader before the model.',
        'REWARD HACKING. Graders must resist it. If there is a cheaper way to satisfy the grader than to do the task, it will be found.',
        'SATURATED EVALS stop showing progress.',
        'NOT READING TRANSCRIPTS. Essential for confirming that scores reflect real performance rather than an artefact.',
      ],
    },
    {
      heading: 'The holistic view, and the tooling',
      points: [
        'AUTOMATED EVALS SIT ALONGSIDE production monitoring, A/B tests, user feedback, manual transcript review and systematic human studies. They are one instrument, not the whole dashboard.',
        'FRAMEWORKS NAMED: Harbor, Braintrust, LangSmith, Langfuse, Arize Phoenix. Worth knowing the names exist; nobody expects depth.',
        'FOR THE BOSKORO PROJECT SPECIFICALLY: human-human kappa is your ceiling and it is a capability eval. Exact-match and off-by-one agreement are regression candidates once they stabilise. The one regression the suite catches is the single most useful sentence to carry into any round.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Code-based vs model-based graders',
      a: 'Code: deterministic, cheap, fast, and trivially debuggable.',
      b: 'Model: handles open-ended output and nuance that no assertion can express.',
      pick: 'Code for every checkable fact. Model judge for the qualitative dimensions, with isolated rubric dimensions, an "Unknown" option, and periodic human calibration.',
    },
    {
      axis: 'Grade the transcript vs grade the outcome',
      a: 'Transcript: shows how the agent got there and catches bad process.',
      b: 'Outcome: robust to any valid path and reflects what the user actually got.',
      pick: 'Outcome by default. Over-specifying the path is the named pitfall. Read transcripts to diagnose, not to score.',
    },
    {
      axis: 'pass@k vs pass^k',
      a: 'pass@k: at least one success in k. Honest when retries are free and a human picks.',
      b: 'pass^k: all k succeed. Honest when the user sees every attempt.',
      pick: 'pass^k for anything customer-facing. 75% per trial is about 42% at pass^3, and that gap is the whole point.',
    },
    {
      axis: 'Build evals early vs at scale',
      a: 'Early: forces you to encode expected behaviour explicitly, which sharpens the design.',
      b: 'Later: no up-front cost while you are still finding product shape.',
      pick: 'Early and small. 20 to 50 tasks from real failures. Costs are visible up front and benefits compound, which is exactly why teams under-invest.',
    },
  ],

  quickfire: [
    { q: 'Define an eval in one line.', a: 'Give an AI an input, apply grading logic to its output, measure success. Eval equals task plus graders plus outcome.' },
    { q: 'Transcript vs outcome?', a: 'The transcript is what the agent said and did. The outcome is the final state of the environment. Grade the outcome.' },
    { q: 'Why do agent evals fail where single-turn ones work?', a: 'Multi-turn propagation. Per-step success probabilities multiply, so small error rates compound into large failures.' },
    { q: 'How many tasks to start?', a: '20 to 50, drawn from real failures rather than imagined coverage.' },
    { q: 'Name the three grader types.', a: 'Code-based, model-based (LLM judge), human.' },
    { q: 'Two things that make an LLM judge debuggable?', a: 'Isolate rubric dimensions instead of one blended score, and let the judge return "Unknown" when evidence is insufficient.' },
    { q: 'What is the human grader mainly for?', a: 'Calibrating the code-based and model-based graders, not grading at volume.' },
    { q: 'Capability eval vs regression eval?', a: 'Capability starts at a low pass rate to give a goal to climb. Regression sits near 100% and guards against backsliding.' },
    { q: 'What does "graduating" an eval mean?', a: 'A capability eval that is now consistently passed moves into the regression suite. "Can we do this?" becomes "can we still do this reliably?"' },
    { q: 'pass@k vs pass^k, and the number?', a: 'At least one success in k, versus all k succeeding. 75% per trial is roughly 42% at pass^3.' },
    { q: 'An agent "fails" but gave the user a better result. Whose fault?', a: 'The eval\'s. That is the loophole problem; the intended path was over-specified.' },
    { q: 'Model scores badly on a benchmark. First suspect?', a: 'The grader and the spec. Opus 4.5 went from 42% to 95% on CORE-Bench once grading bugs were fixed.' },
    { q: 'Why does a one-sided test set hurt?', a: 'Only "should act" or only "should not act" cases skew behaviour toward that bias. You need both.' },
    { q: 'How does state leak between trials?', a: 'Shared environment. The cited case is an agent reading git history left by an earlier run. Reset between trials.' },
  ],
};
