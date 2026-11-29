export type FlowVariant = {
  storyId: string;
  name: string;
  /** `target` is a story reachable from the selected story */
  state: 'default' | 'selected' | 'target';
};

export type FlowScreen = {
  id: string;
  /** The screen that contains the selected story */
  current: boolean;
  variants: FlowVariant[];
};

/** An arrow between screens. Both ends are screen ids */
export type FlowScreenEdge = { from: string; to: string };

/** An arrow leaving the selected story. Both ends are story ids */
export type FlowStoryEdge = { from: string; to: string; label: string };

export type FlowFacets = {
  options: string[];
  active: string;
  onChange: (facet: string) => void;
};

export type FlowGraph =
  | { type: 'loading'; storybookUrl: string }
  | { type: 'empty' }
  | {
      type: 'ready';
      /** Present only when there are two or more facets */
      facets: FlowFacets | null;
      screens: FlowScreen[];
      screenEdges: FlowScreenEdge[];
      storyEdges: FlowStoryEdge[];
      onSelect: (storyId: string) => void;
    };

export type FlowFrame = { width: number; height: number };

export type FlowSelection = {
  screen: string;
  variant: string;
  /** URL that opens the selected story in Storybook */
  storybookHref: string;
  /** Size of the frame the story is rendered in. null fills the pane */
  frame: FlowFrame | null;
};

/** A switch for a Storybook global, such as the locale */
export type FlowSwitch = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  active: string;
  onChange: (value: string) => void;
};

export type FlowPreview = {
  /** URL the iframe loads first. It does not change when the story is switched later */
  src: string;
  selection: FlowSelection | null;
  switches: FlowSwitch[];
  onMount: (frame: HTMLIFrameElement | null) => void;
};

export type FlowPane = {
  graphWidth: number;
  onResize: (width: number) => void;
};

export type FlowViewModel = {
  graph: FlowGraph;
  preview: FlowPreview;
  pane: FlowPane;
};
