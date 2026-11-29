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

/** A switch in the viewer that sets a Storybook global, such as the locale or the theme */
export type GlobalSwitch = {
  /** Key of the Storybook global to set, e.g. `locale` */
  key: string;
  /** Label shown next to the switch */
  label: string;
  /** Values to choose from. The first one is the default */
  options: { value: string; label: string }[];
};

export type FlowConfig = {
  /** Classifies a story into a screen, a variant and a facet. By default the title is the screen and the story name is the variant */
  classify?: Classify;
  /** Name of the entry screen. It is placed at the left edge of the graph and selected first. Defaults to the first screen in Storybook's order */
  entry?: string;
  /** Switches for Storybook globals. The chosen values are passed to the rendered story */
  globals?: GlobalSwitch[];
};

export const defineConfig = (config: FlowConfig): FlowConfig => config;
