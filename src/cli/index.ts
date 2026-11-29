#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import { RUNTIME_CONFIG_FILE, runtimeConfigSource } from './runtimeConfigPlugin.ts';
import { serveStatic } from './serve.ts';

const USAGE = `Usage:
  storybook-flow dev   [--config <file>] [--storybook-url <url>] [--port <port>]
  storybook-flow build [--config <file>] [--storybook-url <url>] [--out-dir <dir>]

  --config         Config file. Defaults to flow.config.{ts,mts,js,mjs} in the current directory
  --storybook-url  Storybook URL. Defaults to http://localhost:6006 for dev,
                   and to .. (the parent of the output directory) for build
  --port           Port for dev. Defaults to 6007
  --out-dir        Output directory for build. Defaults to storybook-static/flow`;

// The prebuilt viewer. This file is emitted to dist/cli/
const viewerDir = path.join(import.meta.dirname, '../viewer');

function findConfig(explicit: string | undefined): string | undefined {
  if (explicit !== undefined) {
    const file = path.resolve(explicit);
    if (!existsSync(file)) throw new Error(`Config file not found: ${file}`);
    return file;
  }
  return ['ts', 'mts', 'js', 'mjs']
    .map((extension) => path.resolve(`flow.config.${extension}`))
    .find((file) => existsSync(file));
}

// Where temporary files for bundling the config go
const cacheDir = path.resolve('node_modules/.cache/storybook-flow');

/** Bundles the user's config into the single file the viewer loads */
function bundleRuntimeConfig(options: {
  configPath: string | undefined;
  storybookUrl: string;
  outDir: string;
  watch: boolean;
}) {
  const entry = path.join(cacheDir, 'entry.js');
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(entry, runtimeConfigSource(options));
  return build({
    configFile: false,
    logLevel: 'warn',
    build: {
      lib: { entry, formats: ['es'], fileName: () => RUNTIME_CONFIG_FILE },
      outDir: options.outDir,
      emptyOutDir: false,
      copyPublicDir: false,
      minify: false,
      watch: options.watch ? {} : null,
    },
  });
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: 'string' },
      'storybook-url': { type: 'string' },
      port: { type: 'string' },
      'out-dir': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const command = positionals[0];
  if (values.help || (command !== 'dev' && command !== 'build')) {
    console.log(USAGE);
    process.exitCode = values.help ? 0 : 1;
    return;
  }

  if (!existsSync(viewerDir)) throw new Error(`Viewer not found: ${viewerDir}`);
  const configPath = findConfig(values.config);
  console.log(
    configPath ? `Config: ${configPath}` : 'No config file found; using the default config',
  );

  if (command === 'build') {
    const outDir = path.resolve(values['out-dir'] ?? 'storybook-static/flow');
    cpSync(viewerDir, outDir, { recursive: true });
    await bundleRuntimeConfig({
      configPath,
      storybookUrl: values['storybook-url'] ?? '..',
      outDir,
      watch: false,
    });
    console.log(`Output: ${outDir}`);
    return;
  }

  const storybookUrl = values['storybook-url'] ?? 'http://localhost:6006';
  const port = Number(values.port ?? 6007);
  const outDir = path.join(cacheDir, 'dev');
  const watcher = await bundleRuntimeConfig({ configPath, storybookUrl, outDir, watch: true });
  // Start serving after the first build finishes
  if ('on' in watcher) {
    await new Promise<void>((resolve, reject) => {
      watcher.on('event', (event) => {
        if (event.code === 'END') resolve();
        if (event.code === 'ERROR') reject(event.error);
      });
    });
  }
  await serveStatic([outDir, viewerDir], port);
  console.log(`Viewer:    http://localhost:${port}/`);
  console.log(`Storybook: ${storybookUrl}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
