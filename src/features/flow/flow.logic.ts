import type { Classify, FlowConfig, Frame, GlobalSwitch } from '../../lib/config';
import type { LinkTarget, StoryInfo } from '../../lib/protocol';
import type { FlowScreen, FlowScreenEdge, FlowSelection, FlowStoryEdge } from './FlowViewModel';

export const defaultClassify: Classify = (story) => ({ screen: story.title, variant: story.name });

export const classifyOf = (config: FlowConfig): Classify => config.classify ?? defaultClassify;

type Variant = { storyId: string; name: string; frame: Frame | null };
type Screen = { id: string; variants: Variant[] };
type StoryEdge = { from: string; to: string; labels: string[] };

export type Graph = {
  screens: Screen[];
  /** Arrows between stories, including transitions within a screen */
  storyEdges: StoryEdge[];
  /** storyEdges grouped by screen. Transitions within a screen are excluded */
  screenEdges: FlowScreenEdge[];
  /** The screen each story belongs to */
  screenOf: Map<string, string>;
};

export function resolveTarget(stories: StoryInfo[], target: LinkTarget): string | undefined {
  if ('storyId' in target) {
    return stories.some((story) => story.id === target.storyId) ? target.storyId : undefined;
  }
  return stories.find(
    (story) =>
      story.title === target.title && (target.name === undefined || story.name === target.name),
  )?.id;
}

export function listFacets(stories: StoryInfo[], classify: Classify): string[] {
  const facets = new Set<string>();
  for (const story of stories) {
    const { hidden, facet } = classify(story);
    if (!hidden && facet !== undefined) facets.add(facet);
  }
  return [...facets];
}

export function buildGraph(
  stories: StoryInfo[],
  classify: Classify,
  facet?: string,
  entry?: string,
): Graph {
  const screens = new Map<string, Screen>();
  const screenOf = new Map<string, string>();
  const visible: StoryInfo[] = [];

  for (const story of stories) {
    const c = classify(story);
    if (c.hidden) continue;
    if (facet !== undefined && c.facet !== undefined && c.facet !== facet) continue;
    const screen = screens.get(c.screen) ?? { id: c.screen, variants: [] };
    screens.set(c.screen, screen);
    screen.variants.push({ storyId: story.id, name: c.variant, frame: c.frame ?? null });
    screenOf.set(story.id, c.screen);
    visible.push(story);
  }

  const storyEdges = new Map<string, StoryEdge>();
  const screenEdges = new Map<string, FlowScreenEdge>();
  for (const story of visible) {
    for (const link of story.links) {
      const to = resolveTarget(stories, link.target);
      // Links to hidden stories or to stories of another facet are not drawn
      if (to === undefined || !screenOf.has(to)) continue;
      // A link to the story itself does not change what is shown
      if (to === story.id) continue;
      const key = `${story.id}\n${to}`;
      const edge = storyEdges.get(key) ?? { from: story.id, to, labels: [] };
      storyEdges.set(key, edge);
      if (!edge.labels.includes(link.path)) edge.labels.push(link.path);

      const fromScreen = screenOf.get(story.id);
      const toScreen = screenOf.get(to);
      if (fromScreen !== undefined && toScreen !== undefined && fromScreen !== toScreen) {
        screenEdges.set(`${fromScreen}\n${toScreen}`, { from: fromScreen, to: toScreen });
      }
    }
  }

  // Layout and the initial selection start from the first screen, so move the entry screen to the front
  const ordered = [...screens.values()];
  const entryIndex = ordered.findIndex((screen) => screen.id === entry);
  if (entryIndex > 0) ordered.unshift(...ordered.splice(entryIndex, 1));

  return {
    screens: ordered,
    storyEdges: [...storyEdges.values()],
    screenEdges: [...screenEdges.values()],
    screenOf,
  };
}

export const firstStoryId = (graph: Graph): string | undefined =>
  graph.screens[0]?.variants[0]?.storyId;

/** The part of the graph the View renders. Story arrows are limited to those leaving the selected story */
export function toGraphView(
  graph: Graph,
  selectedId: string | null,
): { screens: FlowScreen[]; screenEdges: FlowScreenEdge[]; storyEdges: FlowStoryEdge[] } {
  const active = graph.storyEdges.filter((edge) => edge.from === selectedId);
  const targets = new Set(active.map((edge) => edge.to));
  const currentScreen = selectedId === null ? undefined : graph.screenOf.get(selectedId);
  return {
    screens: graph.screens.map((screen) => ({
      id: screen.id,
      current: screen.id === currentScreen,
      variants: screen.variants.map(({ storyId, name }) => ({
        storyId,
        name,
        state: storyId === selectedId ? 'selected' : targets.has(storyId) ? 'target' : 'default',
      })),
    })),
    screenEdges: graph.screenEdges,
    storyEdges: active.map(({ from, to, labels }) => ({ from, to, label: labels.join(', ') })),
  };
}

/** The story to select when the facet changes. Prefers the same variant of the same screen */
export function counterpartStoryId(
  stories: StoryInfo[],
  classify: Classify,
  currentId: string | null,
  nextFacet: string,
): string | undefined {
  const currentStory = stories.find((story) => story.id === currentId);
  const current = currentStory && classify(currentStory);
  const candidates = stories
    .map((story) => ({ story, c: classify(story) }))
    .filter(({ c }) => !c.hidden && (c.facet === undefined || c.facet === nextFacet));
  const match =
    candidates.find(({ c }) => c.screen === current?.screen && c.variant === current.variant) ??
    candidates.find(({ c }) => c.screen === current?.screen) ??
    candidates[0];
  return match?.story.id;
}

/** Formats globals the way Storybook's `globals` URL parameter expects: `key:value;key:value` */
export function formatGlobals(globals: Record<string, string>): string {
  return Object.entries(globals)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}

/**
 * Reads the chosen value of each switch from a `globals` URL parameter.
 * Unknown keys and values are dropped, and a switch without a valid value gets its first option.
 */
export function parseGlobals(
  param: string | null,
  switches: GlobalSwitch[],
): Record<string, string> {
  const given = new Map(
    (param ?? '').split(';').flatMap((pair): [string, string][] => {
      const index = pair.indexOf(':');
      return index < 0 ? [] : [[pair.slice(0, index), pair.slice(index + 1)]];
    }),
  );
  const globals: Record<string, string> = {};
  for (const { key, options } of switches) {
    const value = given.get(key);
    const chosen = options.find((option) => option.value === value) ?? options[0];
    if (chosen) globals[key] = chosen.value;
  }
  return globals;
}

/** URL the preview iframe loads first */
export function previewSrc(
  storybookUrl: string,
  storyId: string | null,
  globals: Record<string, string> = {},
): string {
  const url = new URL('iframe.html', storybookUrl);
  url.searchParams.set('viewMode', 'story');
  if (storyId !== null) url.searchParams.set('id', storyId);
  if (Object.keys(globals).length > 0) url.searchParams.set('globals', formatGlobals(globals));
  return url.href;
}

export function toSelection(
  story: StoryInfo | undefined,
  classify: Classify,
  storybookUrl: string,
  globals: Record<string, string> = {},
): FlowSelection | null {
  if (!story) return null;
  const { screen, variant, frame } = classify(story);
  const url = new URL(`?path=/story/${story.id}`, storybookUrl);
  if (Object.keys(globals).length > 0) url.searchParams.set('globals', formatGlobals(globals));
  return { screen, variant, storybookHref: url.href, frame: frame ?? null };
}

const MIN_GRAPH_WIDTH = 240;
const MIN_PREVIEW_WIDTH = 320;

export const clampGraphWidth = (width: number, viewportWidth: number): number =>
  Math.max(MIN_GRAPH_WIDTH, Math.min(width, viewportWidth - MIN_PREVIEW_WIDTH));
