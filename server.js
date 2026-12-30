import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const previewCache = new Map();

async function handlePreviewLookup(reqUrl, res) {
  const term = (reqUrl.searchParams.get('term') || '').trim();
  if (!term) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ found: false, error: 'Missing term' }));
    return;
  }

  const key = term.toLowerCase();
  if (previewCache.has(key)) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(previewCache.get(key)));
    return;
  }

  try {
    const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    const track = json.results && json.results[0];

    const payload = track && track.previewUrl
      ? {
          found: true,
          previewUrl: track.previewUrl,
          artworkUrl: track.artworkUrl100 || null,
          trackName: track.trackName,
          artistName: track.artistName,
          duration: track.trackTimeMillis ? Math.round(track.trackTimeMillis / 1000) : 30,
        }
      : { found: false };

    previewCache.set(key, payload);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  } catch (err) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ found: false, error: err.message }));
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://${req.headers.host}`);
    let pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === '/api/preview') {
      await handlePreviewLookup(reqUrl, res);
      return;
    }

    if (pathname === '/') {
      pathname = '/public/index.html';
    } else if (!pathname.startsWith('/src/') && !pathname.startsWith('/public/')) {
      pathname = `/public${pathname}`;
    }

    const safePath = path.normalize(path.join(__dirname, pathname));
    if (!safePath.startsWith(__dirname)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const data = await fs.readFile(safePath);
    const ext = path.extname(safePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`CHAIN-G running at http://localhost:${PORT}`);
});
