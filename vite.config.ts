import path from 'node:path';
import pandacss from '@pandacss/vite';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { thirdPartyLicenses } from './build/thirdPartyLicenses.ts';
import { runtimeConfigPlugin } from './src/cli/runtimeConfigPlugin.ts';

// `pnpm dev` uses the config file given in FLOW_CONFIG and the Storybook at STORYBOOK_URL
const configPath = process.env.FLOW_CONFIG && path.resolve(process.env.FLOW_CONFIG);
const storybookUrl = process.env.STORYBOOK_URL ?? 'http://localhost:6006';

export default defineConfig({
  // The path the viewer is served from is not known, so reference assets by relative path
  base: './',
  plugins: [
    pandacss(),
    react(),
    runtimeConfigPlugin({ configPath, storybookUrl }),
    thirdPartyLicenses(),
  ],
  build: { outDir: 'dist/viewer' },
  test: {
    projects: [
      {
        // Tests for Logic and Hooks
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['./vitest.setup.ts'],
        },
      },
      {
        // Tests for Views. Renders each story and runs its play function
        extends: true,
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
