import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const allowed = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/scout.html', ['scout.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/engine.mjs', ['engine.mjs', 'text/javascript; charset=utf-8']],
  ['/scenario.mjs', ['scenario.mjs', 'text/javascript; charset=utf-8']],
  ['/scout.mjs', ['scout.mjs', 'text/javascript; charset=utf-8']],
  ['/scout-model.mjs', ['scout-model.mjs', 'text/javascript; charset=utf-8']],
  ['/scout-practice.mjs', ['scout-practice.mjs', 'text/javascript; charset=utf-8']]
]);

const port = Number(process.env.WAR_ROOM_PORT || 43942);
createServer(async (req, res) => {
  const route = allowed.get(new URL(req.url, 'http://localhost').pathname);
  if (!route) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(fileURLToPath(new URL('../public/' + route[0], import.meta.url)));
    res.writeHead(200, {
      'Content-Type': route[1], 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }).end(body);
  } catch {
    res.writeHead(500).end('Unable to load the practice room.');
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
