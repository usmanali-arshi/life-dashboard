import { networkingEssentials } from './sheets/networking-essentials';
import { apiDesign } from './sheets/api-design';
import { dbIndexing } from './sheets/db-indexing';
import { numbersToKnow } from './sheets/numbers-to-know';
import { contention } from './sheets/contention';
import { caching } from './sheets/caching';
import { dataModeling } from './sheets/data-modeling';
import { deliveryFramework } from './sheets/delivery-framework';
import { stack } from './sheets/stack';
import { sharding } from './sheets/sharding';
import { consistentHashing } from './sheets/consistent-hashing';
import { capTheorem } from './sheets/cap-theorem';
import { systemDesignFeedback } from './sheets/system-design-feedback';
import { slidingWindow } from './sheets/sliding-window';
import { dynamicProgramming } from './sheets/dynamic-programming';
import { matrix } from './sheets/matrix';
import { instagramFeed } from './sheets/instagram-feed';
import { powerGrid } from './sheets/power-grid';
import { rateLimiter } from './sheets/rate-limiter';
import { bfs } from './sheets/bfs';
import { trie } from './sheets/trie';
import { graphs } from './sheets/graphs';
import { mockFeedback } from './sheets/mock-feedback';
import { dfs } from './sheets/dfs';
import { twoPointers } from './sheets/two-pointers';
import { binarySearch } from './sheets/binary-search';
import { heap } from './sheets/heap';
import { linkedList } from './sheets/linked-list';
import { intervals } from './sheets/intervals';
import { backtracking } from './sheets/backtracking';
import { lowLevelDesign } from './sheets/low-level-design';
import { agentFoundations } from './sheets/agent-foundations';
import { claudeApiToolLoop } from './sheets/claude-api-tool-loop';
import { toolDesignForAgents } from './sheets/tool-design-for-agents';
import { contextEngineering } from './sheets/context-engineering';
import { agentEvals } from './sheets/agent-evals';
import type { DesignGroup, DesignSheet, Sheet, SheetKind } from './types';

/**
 * The registry. Adding a cheat sheet is two lines: a file under `sheets/` and
 * an entry here. Deliberately a hand-maintained array rather than a filesystem
 * glob — the order below is the reading order, and an alphabetical directory
 * listing is not a curriculum.
 */
export const SHEETS: Sheet[] = [
  mockFeedback,
  deliveryFramework,
  networkingEssentials,
  apiDesign,
  dataModeling,
  dbIndexing,
  caching,
  sharding,
  consistentHashing,
  capTheorem,
  numbersToKnow,
  contention,
  lowLevelDesign,
  agentFoundations,
  claudeApiToolLoop,
  toolDesignForAgents,
  contextEngineering,
  agentEvals,
  systemDesignFeedback,
  instagramFeed,
  powerGrid,
  rateLimiter,
  slidingWindow,
  dynamicProgramming,
  stack,
  backtracking,
  matrix,
  bfs,
  trie,
  graphs,
  dfs,
  twoPointers,
  binarySearch,
  heap,
  linkedList,
  intervals,
];

export const KIND_LABEL: Record<SheetKind, string> = {
  design: 'System design',
  pattern: 'Coding pattern',
};

/** Reading order within system design, and the labels the index renders. */
export const DESIGN_GROUPS: DesignGroup[] = [
  'core-concepts',
  'low-level-design',
  'agents',
  'question-breakdowns',
  'mock-feedback',
];

export const DESIGN_GROUP_LABEL: Record<DesignGroup, string> = {
  'core-concepts': 'Core concepts',
  'low-level-design': 'Low level design',
  agents: 'Agents and applied AI',
  'question-breakdowns': 'Question breakdowns',
  'mock-feedback': 'Mock feedback',
};

/** Design sheets in one band, in registry order. */
export function designSheetsByGroup(group: DesignGroup): DesignSheet[] {
  return SHEETS.filter((s): s is DesignSheet => s.kind === 'design' && s.group === group);
}

export function getSheet(slug: string): Sheet | undefined {
  return SHEETS.find((s) => s.slug === slug);
}

export function sheetsByKind(kind: SheetKind): Sheet[] {
  return SHEETS.filter((s) => s.kind === kind);
}

/** Every tag in use, deduped, for the index filter row. */
export function allTags(): string[] {
  return [...new Set(SHEETS.flatMap((s) => s.tags))].sort();
}

/** "3 days ago" / "today". Sheets go stale; the index should admit it. */
export function agoLabel(iso: string): string {
  const days = Math.floor((Date.now() - new Date(`${iso}T00:00:00Z`).getTime()) / 864e5);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'a month ago' : `${months} months ago`;
}

export type { Sheet, SheetKind, DesignGroup, DesignSheet, PatternSheet } from './types';
