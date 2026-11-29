import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** Serves static files, preferring directories listed first */
export function serveStatic(directories: string[], port: number): Promise<Server> {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const relative = path.normalize(decodeURIComponent(pathname)).replace(/^[/\\]+/, '');
    const file = directories
      .flatMap((directory) => {
        const candidate = path.join(directory, relative || 'index.html');
        // Never return a path outside the served directory
        return candidate.startsWith(directory + path.sep) ? [candidate] : [];
      })
      .find((candidate) => existsSync(candidate) && statSync(candidate).isFile());

    if (!file) {
      response.writeHead(404).end('Not Found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(file)] ?? 'application/octet-stream',
      // Avoid stale files when reloading after a config change
      'Cache-Control': 'no-store',
    });
    createReadStream(file).pipe(response);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    // This is a development server, so do not accept connections from other machines
    server.listen(port, 'localhost', () => resolve(server));
  });
}
