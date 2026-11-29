import { describe, expect, it } from 'vitest';
import type { Classify } from '../../lib/config';
import type { StoryInfo } from '../../lib/protocol';
import {
  buildGraph,
  clampGraphWidth,
  counterpartStoryId,
  defaultClassify,
  firstStoryId,
  formatGlobals,
  listFacets,
  parseGlobals,
  previewSrc,
  resolveTarget,
  toGraphView,
  toSelection,
} from './flow.logic';

const makeStory = (title: string, name: string, patch: Partial<StoryInfo> = {}): StoryInfo => ({
  id: `${title}--${name}`,
  title,
  name,
  tags: [],
  links: [],
  ...patch,
});

const stories: StoryInfo[] = [
  makeStory('List/Desktop', 'List', {
    links: [
      { path: 'onCreate', target: { title: 'Create', name: 'Editing' } },
      { path: 'onRevoke', target: { title: 'List/Desktop', name: 'Confirm' } },
    ],
  }),
  makeStory('List/Desktop', 'Confirm', {
    links: [
      { path: 'onRevoke', target: { title: 'List/Desktop', name: 'Confirm' } },
      { path: 'dialog.onConfirm', target: { title: 'List/Desktop', name: 'List' } },
      { path: 'dialog.onCancel', target: { title: 'List/Desktop', name: 'List' } },
    ],
  }),
  makeStory('List/Desktop', 'Interact: List', { tags: ['play-fn'] }),
  makeStory('List/Mobile', 'List', {
    tags: ['mobile'],
    links: [{ path: 'onCreate', target: { title: 'Create', name: 'Editing' } }],
  }),
  makeStory('Create', 'Editing', {
    links: [{ path: 'onCancel', target: { title: 'List/Desktop', name: 'List' } }],
  }),
];

const classify: Classify = (s) => ({
  screen: s.title.replace(/\/(Desktop|Mobile)$/, ''),
  variant: s.name,
  hidden: s.tags.includes('play-fn'),
  facet: s.tags.includes('mobile') ? 'Mobile' : 'Desktop',
});

describe('resolveTarget', () => {
  it('resolves a story from its title and name', () => {
    expect(resolveTarget(stories, { title: 'Create', name: 'Editing' })).toBe('Create--Editing');
  });

  it('returns the first story of the title when no name is given', () => {
    expect(resolveTarget(stories, { title: 'List/Desktop' })).toBe('List/Desktop--List');
  });

  it('returns undefined for a missing target', () => {
    expect(resolveTarget(stories, { title: 'Create', name: 'Missing' })).toBeUndefined();
    expect(resolveTarget(stories, { storyId: 'Missing' })).toBeUndefined();
  });
});

describe('buildGraph', () => {
  it('uses the title as the screen and the story as the variant by default', () => {
    const graph = buildGraph(stories, defaultClassify);
    expect(graph.screens.map((screen) => screen.id)).toEqual([
      'List/Desktop',
      'List/Mobile',
      'Create',
    ]);
    expect(graph.screens[0]?.variants).toHaveLength(3);
  });

  it('drops hidden stories and stories of other facets', () => {
    const graph = buildGraph(stories, classify, 'Desktop');
    expect(graph.screens).toEqual([
      {
        id: 'List',
        variants: [
          { storyId: 'List/Desktop--List', name: 'List', frame: null },
          { storyId: 'List/Desktop--Confirm', name: 'Confirm', frame: null },
        ],
      },
      { id: 'Create', variants: [{ storyId: 'Create--Editing', name: 'Editing', frame: null }] },
    ]);
  });

  it('merges links between the same stories into one edge and lists the labels', () => {
    const graph = buildGraph(stories, classify, 'Desktop');
    expect(graph.storyEdges).toContainEqual({
      from: 'List/Desktop--Confirm',
      to: 'List/Desktop--List',
      labels: ['dialog.onConfirm', 'dialog.onCancel'],
    });
  });

  it('does not turn a link to the story itself into an edge', () => {
    const graph = buildGraph(stories, classify, 'Desktop');
    expect(graph.storyEdges.filter((edge) => edge.from === edge.to)).toEqual([]);
  });

  it('leaves transitions within a screen out of the screen edges', () => {
    const graph = buildGraph(stories, classify, 'Desktop');
    expect(graph.screenEdges).toEqual([
      { from: 'List', to: 'Create' },
      { from: 'Create', to: 'List' },
    ]);
  });

  it('puts the entry screen first', () => {
    const graph = buildGraph(stories, classify, 'Desktop', 'Create');
    expect(graph.screens.map((screen) => screen.id)).toEqual(['Create', 'List']);
  });

  it('does not draw links to stories of another facet', () => {
    const graph = buildGraph(stories, classify, 'Mobile');
    expect(graph.screens.map((screen) => screen.id)).toEqual(['List']);
    expect(graph.storyEdges).toEqual([]);
  });
});

describe('listFacets', () => {
  it('returns the facets of visible stories in order of appearance', () => {
    expect(listFacets(stories, classify)).toEqual(['Desktop', 'Mobile']);
    expect(listFacets(stories, defaultClassify)).toEqual([]);
  });
});

describe('toGraphView', () => {
  const graph = buildGraph(stories, classify, 'Desktop');

  it('marks the selected story and the stories reachable from it', () => {
    const view = toGraphView(graph, 'List/Desktop--List');
    expect(view.screens).toEqual([
      {
        id: 'List',
        current: true,
        variants: [
          { storyId: 'List/Desktop--List', name: 'List', state: 'selected' },
          { storyId: 'List/Desktop--Confirm', name: 'Confirm', state: 'target' },
        ],
      },
      {
        id: 'Create',
        current: false,
        variants: [{ storyId: 'Create--Editing', name: 'Editing', state: 'target' }],
      },
    ]);
  });

  it('keeps only the story edges that leave the selected story', () => {
    expect(toGraphView(graph, 'List/Desktop--Confirm').storyEdges).toEqual([
      {
        from: 'List/Desktop--Confirm',
        to: 'List/Desktop--List',
        label: 'dialog.onConfirm, dialog.onCancel',
      },
    ]);
    expect(toGraphView(graph, null).storyEdges).toEqual([]);
  });
});

describe('firstStoryId', () => {
  it('returns the first story of the first screen', () => {
    expect(firstStoryId(buildGraph(stories, classify, 'Desktop', 'Create'))).toBe(
      'Create--Editing',
    );
    expect(firstStoryId(buildGraph([], classify))).toBeUndefined();
  });
});

describe('counterpartStoryId', () => {
  it('prefers the same variant of the same screen in the new facet', () => {
    expect(counterpartStoryId(stories, classify, 'List/Desktop--List', 'Mobile')).toBe(
      'List/Mobile--List',
    );
  });

  it('falls back to the first story of the same screen', () => {
    expect(counterpartStoryId(stories, classify, 'List/Desktop--Confirm', 'Mobile')).toBe(
      'List/Mobile--List',
    );
  });

  it('falls back to the first story of the new facet', () => {
    expect(counterpartStoryId(stories, classify, 'Create--Editing', 'Mobile')).toBe(
      'List/Mobile--List',
    );
  });
});

describe('previewSrc', () => {
  it('builds the URL of the Storybook iframe', () => {
    expect(previewSrc('http://localhost:6006/', 'a--b')).toBe(
      'http://localhost:6006/iframe.html?viewMode=story&id=a--b',
    );
    expect(previewSrc('http://localhost:6006/', null)).toBe(
      'http://localhost:6006/iframe.html?viewMode=story',
    );
  });
});

describe('formatGlobals and parseGlobals', () => {
  const switches = [
    {
      key: 'locale',
      label: 'Language',
      options: [
        { value: 'ja', label: '日本語' },
        { value: 'en', label: 'English' },
      ],
    },
    { key: 'theme', label: 'Theme', options: [{ value: 'light', label: 'Light' }] },
  ];

  it('formats globals as the Storybook URL parameter', () => {
    expect(formatGlobals({ locale: 'en', theme: 'light' })).toBe('locale:en;theme:light');
  });

  it('reads the chosen values and falls back to the first option', () => {
    expect(parseGlobals('locale:en', switches)).toEqual({ locale: 'en', theme: 'light' });
    expect(parseGlobals(null, switches)).toEqual({ locale: 'ja', theme: 'light' });
  });

  it('drops unknown keys and values', () => {
    expect(parseGlobals('locale:fr;other:x', switches)).toEqual({ locale: 'ja', theme: 'light' });
  });

  it('adds the globals to the preview URL', () => {
    expect(previewSrc('http://localhost:6006/', 'a--b', { locale: 'en' })).toBe(
      'http://localhost:6006/iframe.html?viewMode=story&id=a--b&globals=locale%3Aen',
    );
  });
});

describe('toSelection', () => {
  it('returns the classification of the selected story and the URL that opens it in Storybook', () => {
    const frame = { width: 414, height: 896 };
    const story = { ...makeStory('List/Mobile', 'List'), id: 'list-sp--list' };
    expect(
      toSelection(story, (s) => ({ ...classify(s), frame }), 'http://localhost:6006/'),
    ).toEqual({
      screen: 'List',
      variant: 'List',
      storybookHref: 'http://localhost:6006/?path=/story/list-sp--list',
      frame,
    });
  });

  it('returns null when no story is selected', () => {
    expect(toSelection(undefined, classify, 'http://localhost:6006/')).toBeNull();
  });
});

describe('clampGraphWidth', () => {
  it('leaves a minimum width for both the graph and the preview', () => {
    expect(clampGraphWidth(100, 1200)).toBe(240);
    expect(clampGraphWidth(600, 1200)).toBe(600);
    expect(clampGraphWidth(1100, 1200)).toBe(880);
  });
});
