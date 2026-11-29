// Loaded into the Storybook preview. Returns the list of stories and their links when the viewer asks
import {
  type HostMessage,
  isMessage,
  LINK,
  type LinkTarget,
  type PreviewMessage,
  SOURCE,
  type StoryInfo,
  type StoryLink,
} from './protocol.ts';

// The parts of the object exposed by the Storybook 10.6 preview that are used here
type StorybookPreview = {
  ready: () => Promise<unknown>;
  loadStory: (selection: { storyId: string }) => Promise<{
    title: string;
    name: string;
    tags?: string[];
    initialArgs: unknown;
  }>;
  onSetCurrentStory?: (selection: { storyId: string; viewMode: 'story' }) => unknown;
  onUpdateGlobals?: (update: { globals: Record<string, string> }) => unknown;
  storyStoreValue?: {
    storyIndex: { entries: Record<string, { type: string; tags?: string[] }> };
  };
};

const MAX_DEPTH = 8;

function findLinks(value: unknown, path: string[], seen: WeakSet<object>, out: StoryLink[]) {
  if (typeof value === 'function') {
    const target = (value as { [LINK]?: LinkTarget })[LINK];
    if (target) out.push({ path: path.join('.'), target });
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  if (seen.has(value) || path.length >= MAX_DEPTH) return;
  // Do not walk into React elements
  if ('$$typeof' in value) return;
  seen.add(value);
  for (const [key, child] of Object.entries(value)) {
    findLinks(child, [...path, key], seen, out);
  }
}

async function collectStories(preview: StorybookPreview): Promise<StoryInfo[]> {
  await preview.ready();
  const entries = preview.storyStoreValue?.storyIndex.entries ?? {};
  const stories: StoryInfo[] = [];
  for (const [id, entry] of Object.entries(entries)) {
    if (entry.type !== 'story') continue;
    const story = await preview.loadStory({ storyId: id });
    const links: StoryLink[] = [];
    findLinks(story.initialArgs, [], new WeakSet(), links);
    stories.push({
      id,
      title: story.title,
      name: story.name,
      // Tags Storybook adds automatically, such as `play-fn`, exist only in the index
      tags: [...new Set([...(entry.tags ?? []), ...(story.tags ?? [])])],
      links,
    });
  }
  return stories;
}

function setup() {
  if (typeof window === 'undefined' || window.parent === window) return;
  const post = (message: PreviewMessage) => window.parent.postMessage(message, '*');
  const preview = () =>
    (globalThis as { __STORYBOOK_PREVIEW__?: StorybookPreview }).__STORYBOOK_PREVIEW__;

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || !isMessage<HostMessage>(event.data)) return;
    const message = event.data;
    const current = preview();
    if (!current) return;

    if (message.type === 'requestGraph') {
      void collectStories(current).then((stories) =>
        post({ source: SOURCE, type: 'graph', stories }),
      );
    } else if (message.type === 'setGlobals') {
      void current.onUpdateGlobals?.({ globals: message.globals });
    } else if (current.onSetCurrentStory) {
      void current.onSetCurrentStory({ storyId: message.storyId, viewMode: 'story' });
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set('id', message.storyId);
      url.searchParams.set('viewMode', 'story');
      window.location.replace(url);
    }
  });

  post({ source: SOURCE, type: 'ready' });
}

setup();
