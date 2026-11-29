import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPreviewClient } from '../../api/previewClient';
import type { FlowConfig } from '../../lib/config';
import { SOURCE, type StoryInfo } from '../../lib/protocol';
import type { FlowGraph, FlowViewModel } from './FlowViewModel';
import {
  buildGraph,
  clampGraphWidth,
  classifyOf,
  counterpartStoryId,
  firstStoryId,
  listFacets,
  previewSrc,
  resolveTarget,
  toGraphView,
  toSelection,
} from './flow.logic';

type Options = {
  config: FlowConfig;
  /** Storybook URL, ending with `/` */
  storybookUrl: string;
  /** Story to select first. null selects the first story of the entry screen */
  initialStoryId: string | null;
  /** Values of the Storybook globals chosen with the switches in the config */
  initialGlobals: Record<string, string>;
  initialGraphWidth: number;
  /** Called when a story is selected. The Page reflects it in the URL */
  onSelect: (storyId: string) => void;
  /** Called when a global is switched. The Page reflects it in the URL */
  onGlobalsChange: (globals: Record<string, string>) => void;
};

export function useFlow({
  config,
  storybookUrl,
  initialStoryId,
  initialGlobals,
  initialGraphWidth,
  onSelect,
  onGlobalsChange,
}: Options): FlowViewModel {
  const classify = useMemo(() => classifyOf(config), [config]);
  const client = useMemo(() => createPreviewClient(new URL(storybookUrl).origin), [storybookUrl]);

  const [stories, setStories] = useState<StoryInfo[] | null>(null);
  const [selectedId, setSelectedId] = useState(initialStoryId);
  const [facet, setFacet] = useState<string>();
  const [globals, setGlobals] = useState(initialGlobals);
  const [graphWidth, setGraphWidth] = useState(initialGraphWidth);

  // Read the latest values when handling messages from the preview
  const storiesRef = useRef<StoryInfo[]>([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const select = useCallback(
    (storyId: string) => {
      setSelectedId(storyId);
      const story = storiesRef.current.find((s) => s.id === storyId);
      const nextFacet = story && classify(story).facet;
      if (nextFacet !== undefined) setFacet(nextFacet);
      client.send({ source: SOURCE, type: 'select', storyId });
      onSelectRef.current(storyId);
    },
    [classify, client],
  );

  useEffect(
    () =>
      client.subscribe((message) => {
        if (message.type === 'ready') {
          client.send({ source: SOURCE, type: 'requestGraph' });
        } else if (message.type === 'graph') {
          storiesRef.current = message.stories;
          setStories(message.stories);
        } else {
          // When an interaction inside the preview changes the story, the viewer tells the preview to switch
          const storyId = resolveTarget(storiesRef.current, message.target);
          if (storyId !== undefined) select(storyId);
        }
      }),
    [client, select],
  );

  const selected = stories?.find((story) => story.id === selectedId);
  const facets = useMemo(() => (stories ? listFacets(stories, classify) : []), [stories, classify]);
  const activeFacet = facet ?? (selected && classify(selected).facet) ?? facets[0];
  const graph = useMemo(
    () => buildGraph(stories ?? [], classify, activeFacet, config.entry),
    [stories, classify, activeFacet, config.entry],
  );

  // When no story is given, or the given story is not in the graph, select the first story
  useEffect(() => {
    if (!stories || (selectedId !== null && graph.screenOf.has(selectedId))) return;
    const first = firstStoryId(graph);
    if (first !== undefined) select(first);
  }, [stories, graph, selectedId, select]);

  // The iframe is loaded only once. Later story switches are done by messaging the preview
  const [src] = useState(() => previewSrc(storybookUrl, initialStoryId, initialGlobals));

  const flowGraph = ((): FlowGraph => {
    if (!stories) return { type: 'loading', storybookUrl };
    if (graph.screens.length === 0) return { type: 'empty' };
    return {
      type: 'ready',
      facets:
        facets.length > 1 && activeFacet !== undefined
          ? {
              options: facets,
              active: activeFacet,
              onChange: (next) => {
                if (next === activeFacet) return;
                setFacet(next);
                const storyId = counterpartStoryId(stories, classify, selectedId, next);
                if (storyId !== undefined) select(storyId);
              },
            }
          : null,
      ...toGraphView(graph, selectedId),
      onSelect: select,
    };
  })();

  return {
    graph: flowGraph,
    preview: {
      src,
      selection: toSelection(selected, classify, storybookUrl, globals),
      switches: (config.globals ?? []).flatMap(({ key, label, options }) => {
        const active = globals[key];
        if (active === undefined) return [];
        const onChange = (value: string) => {
          if (value === active) return;
          const next = { ...globals, [key]: value };
          setGlobals(next);
          client.send({ source: SOURCE, type: 'setGlobals', globals: next });
          onGlobalsChange(next);
        };
        return [{ key, label, options, active, onChange }];
      }),
      onMount: client.attach,
    },
    pane: {
      graphWidth,
      onResize: (width) => setGraphWidth(clampGraphWidth(width, window.innerWidth)),
    },
  };
}
