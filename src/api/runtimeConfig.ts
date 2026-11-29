import type { FlowConfig } from '../lib/config';

export type RuntimeConfig = {
  config: FlowConfig;
  /** Storybook URL. Relative URLs are already resolved against the viewer's URL */
  storybookUrl: string;
};

/**
 * Loads the flow.config.js emitted by the CLI.
 * The config differs per user, so it is fetched at runtime instead of being bundled into the viewer.
 */
export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const url = new URL('flow.config.js', document.baseURI).href;
  const module: { default?: FlowConfig; storybookUrl?: string } = await import(
    /* @vite-ignore */ url
  );
  return {
    config: module.default ?? {},
    storybookUrl: new URL(`${module.storybookUrl ?? '..'}/`, document.baseURI).href,
  };
}
