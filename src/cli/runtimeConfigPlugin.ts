import type { Plugin } from 'vite';

/** The file the viewer loads at runtime. It holds the user's config and the Storybook URL */
export const RUNTIME_CONFIG_FILE = 'flow.config.js';

export type RuntimeConfigOptions = {
  /** Absolute path of the user's config file. Without it, the default config is used */
  configPath: string | undefined;
  storybookUrl: string;
};

export function runtimeConfigSource({ configPath, storybookUrl }: RuntimeConfigOptions): string {
  const config = configPath
    ? `export { default } from ${JSON.stringify(configPath)};`
    : 'export default {};';
  return `${config}\nexport const storybookUrl = ${JSON.stringify(storybookUrl)};\n`;
}

/**
 * Answers requests for flow.config.js on this repository's dev server.
 * In a user's project, the CLI serves a bundled file with the same content.
 */
export function runtimeConfigPlugin(options: RuntimeConfigOptions): Plugin {
  const resolved = '\0storybook-flow:runtime-config';
  return {
    name: 'storybook-flow:runtime-config',
    resolveId(id) {
      return id === `/${RUNTIME_CONFIG_FILE}` ? resolved : undefined;
    },
    load(id) {
      return id === resolved ? runtimeConfigSource(options) : undefined;
    },
  };
}
