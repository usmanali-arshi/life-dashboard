import type { DesignSheet } from '../types';

export const claudeApiToolLoop: DesignSheet = {
  slug: 'claude-api-tool-loop',
  title: 'Claude API and the Tool-Calling Loop',
  kind: 'design',
  group: 'agents',
  source: 'Claude platform docs — Messages API, tool use, streaming',
  sourceUrl: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
  tags: ['agents', 'anthropic', 'api', 'tool-use', 'streaming', 'fde'],
  updated: '2026-12-30',

  gist: [
    'The whole agent loop is a while loop keyed on stop_reason. While it is "tool_use", run the tools and continue the conversation. Any other value means Claude has either finished or stopped for a reason your application has to handle. Being able to write that loop from memory is the bar.',
    'The Messages API is stateless. There is no server-side conversation. Every request carries the full messages array, which is why context engineering is an engineering problem rather than a configuration setting.',
    'Two mechanical details cause most first-attempt bugs: append the assistant\'s ENTIRE content back into messages so the tool_use blocks survive, and give every tool_result the matching tool_use_id.',
  ],

  numbers: [
    { label: 'Loop condition', value: 'stop_reason == "tool_use"' },
    { label: 'Roles', value: 'user, assistant' },
    { label: 'Tool results go in', value: 'a user message' },
    { label: 'max_tokens', value: 'required on every request' },
  ],

  sections: [
    {
      heading: 'Messages API shape',
      points: [
        'A REQUEST IS: model, max_tokens (required), messages, and optionally system, tools, tool_choice, temperature, stop_sequences.',
        'MESSAGES ALTERNATE user and assistant. The system prompt is a TOP-LEVEL PARAMETER, not a message with role "system". This trips up anyone coming from the OpenAI shape.',
        'CONTENT IS EITHER A STRING OR A LIST OF CONTENT BLOCKS. Block types you will meet: text, image, document, tool_use, tool_result, thinking.',
        'STATELESS. Every call resends the whole conversation. Cost and latency therefore grow with history, which is what makes compaction and note-taking real techniques rather than optimisations.',
        'A RESPONSE CARRIES: id, model, role, content (the block list), stop_reason, stop_sequence, and usage with input_tokens and output_tokens.',
      ],
    },
    {
      heading: 'stop_reason — the control flow of your whole application',
      tone: 'good',
      points: [
        'end_turn — Claude finished naturally. Use the response.',
        'tool_use — Claude wants a tool run. Execute and continue the loop. THIS IS THE ONE THAT DRIVES THE AGENT.',
        'max_tokens — the response was truncated by your limit. Treat it as incomplete; raise the limit or continue.',
        'stop_sequence — one of your stop_sequences was emitted.',
        'refusal — Claude declined. Handle it; do not retry blindly.',
        'pause_turn — a long-running server-side tool loop hit its iteration cap. The work is NOT done: resend the conversation INCLUDING the paused response so the model resumes. Do not add a "Continue." user message; the API detects the trailing server_tool_use block itself.',
        'model_context_window_exceeded — the response filled the context window. Treat it as truncated.',
        'CHECK stop_reason EXPLICITLY RATHER THAN ASSUMING end_turn. That single habit is most of what makes a loop robust.',
      ],
    },
    {
      heading: 'The canonical loop, in five steps',
      points: [
        '1. Send a request with your tools array and the user message.',
        '2. Claude responds with stop_reason "tool_use" and one or more tool_use blocks, each carrying id, name and input.',
        '3. Run each tool. Format each output as a tool_result block.',
        '4. Send a NEW request containing the original messages, the assistant\'s response, and a user message holding the tool_result blocks.',
        '5. Repeat from 2 while stop_reason is "tool_use".',
        'PARALLEL TOOL CALLS: one assistant message can contain SEVERAL tool_use blocks. Run them, and return ALL their results in ONE user message. Returning them one at a time breaks the pairing.',
      ],
      diagram: `messages = [{"role": "user", "content": prompt}]

while True:
    resp = client.messages.create(
        model=MODEL, max_tokens=4096,
        tools=TOOLS, messages=messages,
    )
    messages.append({"role": "assistant", "content": resp.content})

    if resp.stop_reason != "tool_use":
        break                                  # end_turn / refusal / max_tokens

    results = []
    for block in resp.content:
        if block.type == "tool_use":
            try:
                out = run_tool(block.name, block.input)
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,     # MUST match
                    "content": out,
                })
            except Exception as e:
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": f"Error: {e}",
                    "is_error": True,            # tell the model, do not crash
                })
    messages.append({"role": "user", "content": results})`,
    },
    {
      heading: 'Tool definition and tool_choice',
      points: [
        'A TOOL IS: name, description, and input_schema as JSON Schema with type, properties and required.',
        'THE DESCRIPTION IS THE PROMPT. It is the single highest-leverage field in the definition, and it is covered properly on the tool design sheet.',
        'tool_choice CONTROLS SELECTION: auto (default, the model decides and may answer in plain text), any (it must use SOME tool), tool with a name (it must use that one), none (no tools this turn).',
        'CLIENT VS SERVER TOOLS. Client tools run in YOUR application: you write the schema, you execute, you return tool_result. Server tools run on Anthropic\'s side and return their own result blocks. Most traffic is user-defined client tools.',
        'ERRORS GO BACK AS tool_result WITH is_error TRUE, not as an exception that kills the loop. The model can read the error and recover, which is most of what makes an agent feel robust.',
      ],
    },
    {
      heading: 'Streaming',
      points: [
        'SET stream true AND YOU GET SERVER-SENT EVENTS instead of one response object.',
        'THE EVENT SEQUENCE: message_start, then per block content_block_start, a run of content_block_delta, content_block_stop, then message_delta carrying stop_reason and usage, then message_stop. ping events can appear anywhere.',
        'DELTA TYPES: text_delta for prose, input_json_delta for tool arguments (which arrive as a PARTIAL JSON STRING to be accumulated and parsed at content_block_stop), thinking_delta for extended thinking.',
        'THE KEY CONSEQUENCE FOR AGENTS: stop_reason arrives on message_delta, near the END. You cannot branch on it until the stream completes, so the loop logic sits after accumulation, not inside the event handler.',
        'WHY IT MATTERS IN PRODUCT TERMS: it is the difference between a user watching a spinner for 30 seconds and seeing tokens immediately. For long agent runs, streaming the intermediate steps is also what makes the agent transparent rather than a black box.',
      ],
    },
    {
      heading: 'Things worth knowing that come up in follow-ups',
      points: [
        'PROMPT CACHING. Mark stable prefixes (system prompt, tool definitions, long documents) with cache_control. Cache hits are substantially cheaper and faster. Order matters: stable content first, volatile content last, or you invalidate the cache every turn.',
        'EXTENDED THINKING. Returns thinking blocks before the answer. When used with tools, thinking blocks must be passed back unmodified in the conversation.',
        'BATCH API. Asynchronous bulk processing at reduced cost. The natural fit for running an eval suite over hundreds of tasks.',
        'TOKEN COUNTING. There is an endpoint to count tokens before sending, which is how you make compaction decisions deterministically rather than by guesswork.',
      ],
    },
    {
      heading: 'Bugs that bite on the first build',
      tone: 'warn',
      points: [
        'APPENDING ONLY THE TEXT of the assistant response instead of the full content list. The tool_use blocks vanish and the next request is malformed.',
        'MISSING OR MISMATCHED tool_use_id. Every tool_result must name the tool_use it answers.',
        'SPLITTING PARALLEL TOOL RESULTS across several user messages instead of one.',
        'LETTING A TOOL EXCEPTION PROPAGATE and kill the loop, rather than returning it as a tool_result with is_error.',
        'ASSUMING end_turn and never reading stop_reason, which silently truncates at max_tokens.',
        'NO ITERATION CAP. An agent loop with no maximum will happily run until it exhausts your budget.',
        'FORGETTING max_tokens IS REQUIRED on every request.',
        'TREATING pause_turn AS COMPLETION. The work is unfinished; resend including the paused response.',
      ],
    },
  ],

  tradeoffs: [
    {
      axis: 'Streaming vs single response',
      a: 'Streaming: tokens appear immediately, long runs stay transparent, and users can interrupt.',
      b: 'Single response: far simpler to parse, and stop_reason is available straight away.',
      pick: 'Stream anything a human waits on. Keep the single-response form for background and eval runs where nobody is watching.',
    },
    {
      axis: 'tool_choice auto vs any',
      a: 'auto: the model can answer directly when no tool is needed, which is usually what you want.',
      b: 'any: forces a tool call, useful for structured extraction where plain prose is never a valid answer.',
      pick: 'auto by default. Reach for any or a named tool only when a non-tool answer would be a bug.',
    },
    {
      axis: 'Hand-rolled loop vs SDK tool runner',
      a: 'Hand-rolled: you see every message, control error handling, and can insert compaction or budget checks.',
      b: 'Tool runner: executes tools and sends results for you, far less code.',
      pick: 'Write it by hand once so you understand it, then use the runner where you do not need custom control.',
    },
  ],

  quickfire: [
    { q: 'What is the loop condition?', a: 'while stop_reason == "tool_use". Any other value exits the loop.' },
    { q: 'Where does the system prompt go?', a: 'A top-level system parameter, not a message with role "system".' },
    { q: 'Which role carries tool results?', a: 'user. Tool results are a user message containing tool_result blocks.' },
    { q: 'What links a result to its call?', a: 'tool_use_id on the tool_result, matching the id on the tool_use block.' },
    { q: 'Three parallel tool calls arrive. How many user messages do you send back?', a: 'One, containing all three tool_result blocks.' },
    { q: 'A tool throws. What do you send?', a: 'A tool_result with is_error true and the message as content. Let the model recover rather than crashing the loop.' },
    { q: 'What does pause_turn mean?', a: 'A server-side tool loop hit its iteration cap and the work is unfinished. Resend the conversation including the paused response; add no extra user message.' },
    { q: 'Where does stop_reason appear when streaming?', a: 'On message_delta, near the end. You cannot branch on it mid-stream.' },
    { q: 'How do tool arguments arrive in a stream?', a: 'As input_json_delta events carrying partial JSON, accumulated and parsed at content_block_stop.' },
    { q: 'Why does prompt-cache ordering matter?', a: 'Caching works on a stable prefix. Put the system prompt and tool definitions first and volatile content last, or every turn invalidates the cache.' },
    { q: 'Is the Messages API stateful?', a: 'No. Every request resends the full conversation, which is why context is an engineering problem.' },
  ],
};
