import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// linkTo does not fail when the target story is missing.
// This test catches links broken by renaming a story's title or name
describe('links between stories', () => {
  const sources = globSync('src/**/*.stories.tsx').map((file) => ({
    file,
    source: readFileSync(file, 'utf8'),
  }));

  const stories = new Set(
    sources.flatMap(({ source }) => {
      const title = /title: '([^']+)'/.exec(source)?.[1] ?? '';
      return [...source.matchAll(/name: '([^']+)'/g)].map((match) => `${title} / ${match[1]}`);
    }),
  );

  const links = sources.flatMap(({ file, source }) =>
    [...source.matchAll(/linkTo\(\s*'([^']+)',\s*'([^']+)',?\s*\)/g)].map((match) => ({
      file,
      target: `${match[1]} / ${match[2]}`,
    })),
  );

  it('finds links', () => {
    expect(links.length).toBeGreaterThan(0);
  });

  // This test cannot check targets that are not string literals
  it.each(sources)(
    '$file passes the title and story name to linkTo as string literals',
    ({ file, source }) => {
      const calls = source.match(/linkTo\(/g)?.length ?? 0;
      expect(links.filter((link) => link.file === file)).toHaveLength(calls);
    },
  );

  it.each(links)('the target "$target" linked from $file exists', ({ target }) => {
    expect(stories).toContain(target);
  });
});
