/**
 * Interview prep content.
 *
 * Content lives in the repo as typed data, not MDX or a CMS. Two reasons:
 * the app has five runtime dependencies and adding a markdown pipeline for a
 * handful of pages is a bad trade, and typed content means a half-written
 * cheat sheet fails `npm run typecheck` instead of rendering a blank section.
 *
 * Every sheet is keyed by `slug`, which is also its URL. Slugs are permanent —
 * they get bookmarked and read on a phone ten minutes before a call.
 */

export type SheetKind = 'design' | 'pattern';

/**
 * Sub-grouping within system design, mirroring how the source material is
 * organised: concepts you study once and reuse everywhere, versus worked
 * answers to a specific question. `mock-feedback` is neither — it is about me
 * rather than about a system, and it is the thing to read last before a call,
 * so it gets its own group rather than being filed under a question.
 *
 * `low-level-design` and `agents` are separate bands rather than core-concepts
 * because they are different interviews, not different topics within one.
 * LLD grades class structure and concurrency; the agents band is the Anthropic
 * curriculum and feeds the FDE loop. Filing either under distributed-systems
 * core concepts would make the index lie about what you are revising for.
 */
export type DesignGroup =
  | 'core-concepts'
  | 'low-level-design'
  | 'agents'
  | 'question-breakdowns'
  | 'mock-feedback';

export interface SheetMeta {
  slug: string;
  title: string;
  kind: SheetKind;
  /** Hello Interview section (or wherever this came from). Shown as a subtitle. */
  source?: string;
  /** Link back to the original lesson, for when the sheet isn't enough. */
  sourceUrl?: string;
  /** Free-form tags for filtering on the index: 'graphs', 'caching', 'faang'. */
  tags: string[];
  /** ISO date the sheet was last edited. Drives the "written N ago" line. */
  updated: string;
}

/** A labelled block of bullet points — the workhorse of both sheet kinds. */
export interface Section {
  heading: string;
  /** Rendered as a list. Keep each line short enough to scan, not read. */
  points: string[];
  /**
   * Pre-formatted monospace block, rendered above the points. For the one
   * thing a bullet list genuinely cannot carry: the whiteboard layout itself.
   * Keep it under ~80 columns so it survives a phone in landscape.
   */
  diagram?: string;
  /**
   * Path to a rendered whiteboard under /public. Preferred over `diagram` for
   * anything with more than a handful of boxes: ASCII cannot survive a phone
   * in portrait, and the board is the thing you are trying to recall.
   * `diagramSource` points at an editable original (.excalidraw) if there is one.
   */
  diagramImage?: string;
  diagramSource?: string;
  /**
   * 'default' reads as neutral, 'warn' as a gotcha, 'good' as a thing to
   * actively say out loud in the interview. Colour is a hint only — the
   * heading always carries the meaning in words.
   */
  tone?: 'default' | 'warn' | 'good';
}

/** Question → the answer you want to have ready. Rapid-fire drilling. */
export interface QA {
  q: string;
  a: string;
}

/** System design cheat sheet. */
export interface DesignSheet extends SheetMeta {
  kind: 'design';
  /** Which band of the system design section this sits in. Required, so a new
   *  sheet cannot be added without deciding where it belongs. */
  group: DesignGroup;
  /** Three lines max. The thing you'd say if given one breath to explain it. */
  gist: string[];
  /** Numbers worth memorising: latencies, throughputs, sizing rules. */
  numbers?: { label: string; value: string }[];
  sections: Section[];
  /** The tradeoffs an interviewer will probe. Both sides, then your default. */
  tradeoffs?: { axis: string; a: string; b: string; pick: string }[];
  quickfire?: QA[];
}

/**
 * A row of the routing table: what you SEE in the problem, which template it
 * maps to, and why. This is the part you read under pressure — picking the
 * right skeleton is most of the battle, and a wall of templates with no index
 * into it is not usable in an interview.
 */
export interface Route {
  /** The phrase or shape in the problem statement. */
  signal: string;
  /** Template id it routes to, e.g. 'C'. Matches the `id` on a Template. */
  use: string;
  /** One line on why that template fits — the reasoning, not just the mapping. */
  why: string;
}

/** One numbered step of a derivation, so a hard problem is reachable cold. */
export interface Step {
  label: string;
  body: string;
  code?: string;
}

/**
 * One skeleton, plus the words that go with it.
 *
 * `say` is the spoken walkthrough: what you narrate to an interviewer while
 * the code goes on the board. It is the thing to memorise. Code recalled
 * without the reasoning reads as a memorised solution and gets probed until
 * it breaks; the reasoning recalled without the code still lets you rebuild
 * the code live. Each line is a sentence you can say as-is, in order, and
 * together they should justify the structure rather than describe the syntax.
 */
export interface Template {
  id?: string;
  label: string;
  when?: string;
  /** Narration, in speaking order. Rendered above the code, deliberately. */
  say?: string[];
  code: string;
  note?: string;
}

/** LeetCode pattern template. */
export interface PatternSheet extends SheetMeta {
  kind: 'pattern';
  /** Phrases in a problem statement that mean "reach for this pattern". */
  triggers: string[];
  /** Signal → template routing table. Rendered before the templates. */
  routing?: Route[];
  /**
   * The skeletons, each with a short id ('A', 'B', …) that `routing` targets.
   * `when` is the one-line "use this if…" printed under the heading.
   */
  template: Template[];
  /** Derivation of a problem that is hard to reach without having seen it. */
  walkthrough?: { title: string; steps: Step[] };
  complexity: { time: string; space: string; note?: string };
  sections: Section[];
  /** Problems that fit, easy → hard, each with the twist it adds. */
  problems: {
    name: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    twist: string;
    url?: string;
  }[];
}

export type Sheet = DesignSheet | PatternSheet;
