import { describe, expect, it } from 'vitest';
import { runtimeConfigSource } from './runtimeConfigPlugin.ts';

describe('runtimeConfigSource', () => {
  it('passes the default export of the config file when there is one', () => {
    expect(runtimeConfigSource({ configPath: '/app/flow.config.ts', storybookUrl: '..' })).toBe(
      'export { default } from "/app/flow.config.ts";\nexport const storybookUrl = "..";\n',
    );
  });

  it('passes an empty config when there is no config file', () => {
    expect(
      runtimeConfigSource({ configPath: undefined, storybookUrl: 'http://localhost:6006' }),
    ).toBe('export default {};\nexport const storybookUrl = "http://localhost:6006";\n');
  });
});
