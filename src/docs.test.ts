import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const docFiles = globSync(['*.md', 'docs/**/*.md']);

describe('documentation', () => {
  it.each(docFiles)('relative links in %s point to existing files', (file) => {
    const source = readFileSync(file, 'utf8');
    const broken = [...source.matchAll(/\]\(([^)\s]+)\)/g)]
      .map((match) => match[1] ?? '')
      .filter((link) => !/^([a-z]+:|#)/.test(link))
      .filter((link) => !existsSync(path.join(path.dirname(file), link.replace(/#.*$/, ''))));
    expect(broken).toEqual([]);
  });

  it('AGENTS.md stays within 100 lines as a table of contents', () => {
    expect(readFileSync('AGENTS.md', 'utf8').split('\n').length).toBeLessThanOrEqual(100);
  });

  it('every document under docs/ is reachable from AGENTS.md', () => {
    const agents = readFileSync('AGENTS.md', 'utf8');
    const unlisted = globSync('docs/**/*.md').filter(
      (file) => !file.endsWith('index.md') && !agents.includes(`(${file})`),
    );
    expect(unlisted).toEqual([]);
  });
});
