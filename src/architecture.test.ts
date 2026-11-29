import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const forbiddenInView: { pattern: RegExp; reason: string }[] = [
  { pattern: /\/api\//, reason: 'Views do not load the preview or the config' },
  { pattern: /\/lib\//, reason: 'Views depend only on ViewModel types' },
  { pattern: /\/use[A-Z]\w*$/, reason: 'Hooks and Views are connected by the Page' },
  { pattern: /\.logic$/, reason: 'Logic is called from Hooks' },
  { pattern: /Page$/, reason: 'Pages use Views, not the other way around' },
];

describe('View dependencies', () => {
  // UI parts shared by Views (*Parts.tsx) follow the same rules as Views
  const viewFiles = globSync(['src/**/*View.tsx', 'src/**/*Parts.tsx']);

  it('finds View files', () => {
    expect(viewFiles.length).toBeGreaterThan(0);
  });

  it.each(viewFiles)('%s does not import Hooks, Logic or the API', (file) => {
    const source = readFileSync(file, 'utf8');
    const imports = [...source.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1] ?? '');
    const violations = imports.flatMap((specifier) =>
      forbiddenInView
        .filter(({ pattern }) => pattern.test(specifier))
        .map(({ reason }) => `${specifier}: ${reason}`),
    );
    expect(violations).toEqual([]);
  });
});

describe('dependencies of the published code', () => {
  // src/lib/ is loaded into the user's Storybook, so it must not depend on the viewer code or React
  const libFiles = globSync('src/lib/*.ts');

  it('finds files in src/lib/', () => {
    expect(libFiles.length).toBeGreaterThan(0);
  });

  it.each(libFiles)('%s does not import React or anything outside src/lib/', (file) => {
    const source = readFileSync(file, 'utf8');
    const imports = [...source.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1] ?? '');
    const violations = imports.filter(
      (specifier) => specifier.startsWith('../') || /^react(-dom)?(\/|$)/.test(specifier),
    );
    expect(violations).toEqual([]);
  });
});
