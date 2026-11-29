import { defineConfig } from '@pandacss/dev';

export default defineConfig({
  // Take tokens, presets and component styles from @kasegao/dads-ui
  designSystem: '@kasegao/dads-ui',
  preflight: true,
  include: ['./src/**/*.{ts,tsx}', './.storybook/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  // Make values outside the tokens and invalid CSS values type errors. Wrap raw values in brackets, like '[40rem]'
  strictTokens: true,
  strictPropertyValues: true,
});
