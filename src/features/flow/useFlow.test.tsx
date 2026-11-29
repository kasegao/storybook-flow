import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import type { FlowConfig } from '../../lib/config';
import { type PreviewMessage, SOURCE, type StoryInfo } from '../../lib/protocol';
import type { FlowGraph } from './FlowViewModel';
import { useFlow } from './useFlow';

const story = (
  id: string,
  title: string,
  name: string,
  patch: Partial<StoryInfo> = {},
): StoryInfo => ({
  id,
  title,
  name,
  tags: [],
  links: [],
  ...patch,
});

const stories: StoryInfo[] = [
  story('create--editing', 'Create', 'Editing', {
    links: [{ path: 'onCancel', target: { title: 'List/Desktop', name: 'List' } }],
  }),
  story('list-pc--list', 'List/Desktop', 'List', {
    links: [{ path: 'onCreate', target: { title: 'Create', name: 'Editing' } }],
  }),
  story('list-sp--list', 'List/Mobile', 'List', { tags: ['mobile'] }),
];

const config: FlowConfig = {
  globals: [
    {
      key: 'locale',
      label: 'Language',
      options: [
        { value: 'ja', label: '日本語' },
        { value: 'en', label: 'English' },
      ],
    },
  ],
  entry: 'List',
  classify: (s) => ({
    screen: s.title.replace(/\/(Desktop|Mobile)$/, ''),
    variant: s.name,
    facet: s.tags.includes('mobile') ? 'Mobile' : 'Desktop',
    frame: s.tags.includes('mobile') ? { width: 414, height: 896 } : undefined,
  }),
};

type Ready = Extract<FlowGraph, { type: 'ready' }>;
const ready = (graph: FlowGraph): Ready => {
  if (graph.type !== 'ready') throw new Error(`graph.type is ${graph.type}`);
  return graph;
};
const selectedIds = (graph: FlowGraph) =>
  ready(graph)
    .screens.flatMap((screen) => screen.variants)
    .filter((variant) => variant.state === 'selected')
    .map((variant) => variant.storyId);

describe('useFlow', () => {
  let frame: HTMLIFrameElement;
  let postMessage: MockInstance;
  const onSelect = vi.fn();
  const onGlobalsChange = vi.fn();

  /** Sends a message from the preview to the viewer */
  const receive = (message: PreviewMessage) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: message, source: frame.contentWindow }),
      );
    });

  const setup = (initialStoryId: string | null = null) => {
    const hook = renderHook(() =>
      useFlow({
        config,
        storybookUrl: 'http://localhost:6006/',
        initialStoryId,
        initialGlobals: { locale: 'ja' },
        initialGraphWidth: 500,
        onSelect,
        onGlobalsChange,
      }),
    );
    act(() => hook.result.current.preview.onMount(frame));
    return hook;
  };

  beforeEach(() => {
    frame = document.createElement('iframe');
    document.body.append(frame);
    if (!frame.contentWindow) throw new Error('the iframe has no window');
    postMessage = vi.spyOn(frame.contentWindow, 'postMessage').mockImplementation(() => {});
    onSelect.mockClear();
    onGlobalsChange.mockClear();
  });

  afterEach(() => frame.remove());

  it('is loading until the preview is ready, then requests the list of stories', () => {
    const { result } = setup();
    expect(result.current.graph).toEqual({
      type: 'loading',
      storybookUrl: 'http://localhost:6006/',
    });
    expect(result.current.preview.src).toBe(
      'http://localhost:6006/iframe.html?viewMode=story&globals=locale%3Aja',
    );
    expect(result.current.preview.selection).toBeNull();

    receive({ source: SOURCE, type: 'ready' });
    expect(postMessage).toHaveBeenCalledWith(
      { source: SOURCE, type: 'requestGraph' },
      'http://localhost:6006',
    );
  });

  it('selects the first story of the entry screen when the list of stories arrives', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories });

    const graph = ready(result.current.graph);
    expect(graph.screens.map((screen) => screen.id)).toEqual(['List', 'Create']);
    expect(graph.facets).toMatchObject({ options: ['Desktop', 'Mobile'], active: 'Desktop' });
    expect(selectedIds(graph)).toEqual(['list-pc--list']);
    expect(graph.storyEdges).toEqual([
      { from: 'list-pc--list', to: 'create--editing', label: 'onCreate' },
    ]);
    expect(result.current.preview.selection).toMatchObject({
      screen: 'List',
      variant: 'List',
      frame: null,
    });
    expect(postMessage).toHaveBeenCalledWith(
      { source: SOURCE, type: 'select', storyId: 'list-pc--list' },
      'http://localhost:6006',
    );
    expect(onSelect).toHaveBeenCalledWith('list-pc--list');
  });

  it('loads the given initial story into the iframe and keeps the selection', () => {
    const { result } = setup('create--editing');
    receive({ source: SOURCE, type: 'graph', stories });

    expect(result.current.preview.src).toBe(
      'http://localhost:6006/iframe.html?viewMode=story&id=create--editing&globals=locale%3Aja',
    );
    expect(selectedIds(result.current.graph)).toEqual(['create--editing']);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('tells the preview to switch when a story is selected in the graph', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories });
    act(() => ready(result.current.graph).onSelect('create--editing'));

    expect(selectedIds(result.current.graph)).toEqual(['create--editing']);
    expect(postMessage).toHaveBeenLastCalledWith(
      { source: SOURCE, type: 'select', storyId: 'create--editing' },
      'http://localhost:6006',
    );
    expect(onSelect).toHaveBeenLastCalledWith('create--editing');
  });

  it('follows the selection when an interaction inside the preview changes the story', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories });
    receive({ source: SOURCE, type: 'navigate', target: { title: 'Create', name: 'Editing' } });

    expect(selectedIds(result.current.graph)).toEqual(['create--editing']);
    expect(postMessage).toHaveBeenLastCalledWith(
      { source: SOURCE, type: 'select', storyId: 'create--editing' },
      'http://localhost:6006',
    );
  });

  it('selects the story of the same screen when the facet changes', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories });
    act(() => ready(result.current.graph).facets?.onChange('Mobile'));

    const graph = ready(result.current.graph);
    expect(graph.facets?.active).toBe('Mobile');
    expect(graph.screens.map((screen) => screen.id)).toEqual(['List']);
    expect(selectedIds(graph)).toEqual(['list-sp--list']);
    expect(result.current.preview.selection?.frame).toEqual({ width: 414, height: 896 });
  });

  it('passes a switched global to the preview and reports it', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories });
    expect(result.current.preview.switches).toMatchObject([{ key: 'locale', active: 'ja' }]);

    act(() => result.current.preview.switches[0]?.onChange('en'));

    expect(result.current.preview.switches[0]?.active).toBe('en');
    expect(postMessage).toHaveBeenLastCalledWith(
      { source: SOURCE, type: 'setGlobals', globals: { locale: 'en' } },
      'http://localhost:6006',
    );
    expect(onGlobalsChange).toHaveBeenCalledWith({ locale: 'en' });
    expect(result.current.preview.selection?.storybookHref).toContain('globals=locale%3Aen');
  });

  it('becomes empty when there are no stories to show', () => {
    const { result } = setup();
    receive({ source: SOURCE, type: 'graph', stories: [] });
    expect(result.current.graph).toEqual({ type: 'empty' });
  });

  it('ignores messages that do not come from the embedded iframe', () => {
    const { result } = setup();
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { source: SOURCE, type: 'graph', stories },
          source: window,
        }),
      );
    });
    expect(result.current.graph.type).toBe('loading');
  });

  it('keeps the graph width within the minimum widths of the graph and the preview', () => {
    const { result } = setup();
    act(() => result.current.pane.onResize(10));
    expect(result.current.pane.graphWidth).toBe(240);
  });
});
