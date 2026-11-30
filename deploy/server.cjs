// Static server for PoojaSetu. No dependencies, no build step at runtime.
// pm2 runs it on the docker bridge; Caddy fronts it with HTTPS.
const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '172.17.0.1';
const PORT = Number(process.env.PORT || 3200);
const ROOT = path.resolve(process.env.SITE_ROOT || path.join(__dirname, 'current', 'site'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    return send(res, 400, 'Bad request');
  }

  if (urlPath.endsWith('/')) urlPath += 'index.html';

  const target = path.join(ROOT, path.normalize(urlPath).replace(/^([\\/])+/, ''));
  if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
    return send(res, 403, 'Forbidden');
  }
  if (path.basename(target).startsWith('.')) {
    return send(res, 404, 'Not found');
  }

  fs.stat(target, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');

    const ext = path.extname(target).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const immutable = urlPath.startsWith('/data/') || urlPath.startsWith('/downloads/');
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': st.size,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Cache-Control': immutable ? 'public, max-age=3600' : 'no-cache'
    });

    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(target).on('error', () => res.destroy()).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`PoojaSetu static server on http://${HOST}:${PORT} serving ${ROOT}`);
});
