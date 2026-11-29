import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

type PackageInfo = { name: string; version: string; license: string; text: string };

/** The directory of the package a file belongs to. Files outside node_modules are skipped */
function packageDirOf(file: string): string | undefined {
  const index = file.lastIndexOf('/node_modules/');
  if (index < 0) return undefined;
  const [first = '', second = ''] = file.slice(index + '/node_modules/'.length).split('/');
  const name = first.startsWith('@') ? `${first}/${second}` : first;
  return path.join(file.slice(0, index), 'node_modules', name);
}

function readPackage(dir: string): PackageInfo | undefined {
  const manifest = path.join(dir, 'package.json');
  if (!existsSync(manifest)) return undefined;
  const { name, version, license } = JSON.parse(readFileSync(manifest, 'utf8'));
  const licenseFile = readdirSync(dir).find((file) => /^licen[cs]e(\.|$)/i.test(file));
  return {
    name,
    version,
    license: typeof license === 'string' ? license : 'UNKNOWN',
    text: licenseFile ? readFileSync(path.join(dir, licenseFile), 'utf8').trim() : '',
  };
}

/**
 * Emits the license texts of the packages bundled into the viewer as a single file.
 * The viewer is distributed prebuilt, so the notices of the bundled code have to ship with it.
 */
export function thirdPartyLicenses(fileName = 'THIRD-PARTY-LICENSES.txt'): Plugin {
  return {
    name: 'storybook-flow:third-party-licenses',
    apply: 'build',
    generateBundle(_options, bundle) {
      const packages = new Map<string, PackageInfo>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of chunk.moduleIds) {
          const dir = packageDirOf(id.replace(/^\0/, '').split('?')[0] ?? '');
          const info = dir && readPackage(dir);
          if (info) packages.set(info.name, info);
        }
      }
      const source = [...packages.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((info) => `${info.name}@${info.version} (${info.license})\n\n${info.text}`)
        .join(`\n\n${'-'.repeat(80)}\n\n`);
      this.emitFile({ type: 'asset', fileName, source: `${source}\n` });
    },
  };
}
