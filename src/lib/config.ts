import type { StoryInfo } from './protocol.ts';

export type Frame = { width: number; height: number };

export type Classification = {
  /** Screen name. Stories with the same name are grouped into one screen */
  screen: string;
  /** Display name within the screen */
  variant: string;
  /** Hide the story from the graph */
  hidden?: boolean;
  /** A facet to switch between, such as desktop and mobile. Stories without one are shown for every facet */
  facet?: string;
  /** Size of the frame to render in. Without it, the story fills the right pane */
  frame?: Frame;
};

export type Classify = (story: StoryInfo) => Classification;

export type FlowConfig = {
  /** Classifies a story into a screen, a variant and a facet. By default the title is the screen and the story name is the variant */
  classify?: Classify;
  /** Name of the entry screen. It is placed at the left edge of the graph and selected first. Defaults to the first screen in Storybook's order */
  entry?: string;
};

export const defineConfig = (config: FlowConfig): FlowConfig => config;
