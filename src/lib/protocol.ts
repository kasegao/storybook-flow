// Types of the data the preview (Storybook's iframe) and the viewer exchange over postMessage

export const SOURCE = 'story-flow';

/** Marker put on link functions. The preview uses it to find links in a story's args */
export const LINK = Symbol.for('story-flow.link');

export type LinkTarget = { storyId: string } | { title: string; name?: string };

export type StoryLink = {
  /** Where the link sits in args, e.g. `revokeDialog.onConfirm` */
  path: string;
  target: LinkTarget;
};

export type StoryInfo = {
  id: string;
  title: string;
  name: string;
  tags: string[];
  links: StoryLink[];
};

export type PreviewMessage =
  | { source: typeof SOURCE; type: 'ready' }
  | { source: typeof SOURCE; type: 'graph'; stories: StoryInfo[] }
  | { source: typeof SOURCE; type: 'navigate'; target: LinkTarget };

export type HostMessage =
  | { source: typeof SOURCE; type: 'requestGraph' }
  | { source: typeof SOURCE; type: 'select'; storyId: string }
  | { source: typeof SOURCE; type: 'setGlobals'; globals: Record<string, string> };

export function isMessage<T extends { source: string }>(data: unknown): data is T {
  return (
    typeof data === 'object' && data !== null && (data as { source?: unknown }).source === SOURCE
  );
}
