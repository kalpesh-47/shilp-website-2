/* Local server for the new Shilp site (no dependencies).
   Serves this folder with gzip for text files, and Pramana from "../Shilpi Web" at /pramana/.
   Usage:  node serve.js [port]      → http://localhost:5190
   It listens on this computer only. To try AR on a phone, host the site over HTTPS (see README). */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = __dirname;
const pramanaRoot = path.resolve(root, '..', 'Shilpi Web');
const port = Number(process.argv[2] || process.env.PORT || 5190);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.usdz': 'model/vnd.usdz+zip',
  '.md': 'text/plain; charset=utf-8'
};
const compressible = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.md']);

const inside = (base, file) => file === base || file.startsWith(base + path.sep);

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch (e) { res.writeHead(400); return res.end('Bad request'); }

  let base = root;
  if (p === '/pramana') { res.writeHead(301, { Location: '/pramana/' }); return res.end(); }
  if (p.startsWith('/pramana/')) { base = pramanaRoot; p = p.slice('/pramana'.length); }
  if (p.endsWith('/')) p += 'index.html';

  const file = path.normalize(path.join(base, p));
  const name = path.basename(file);
  if (!inside(base, file) || name === 'serve.js' || name.startsWith('.')) { res.writeHead(403); return res.end(); }

  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    const headers = { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
    if (compressible.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      data = zlib.gzipSync(data);
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => {
  console.log('Shilp (new site) at http://localhost:' + port + '   (Pramana at /pramana/)');
});
