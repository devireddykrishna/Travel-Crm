import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function resolvePublicPath(urlPath) {
  let clean = decodeURIComponent((urlPath || '/').split('?')[0]);
  if (clean.startsWith('/Travel-Crm/')) {
    clean = clean.slice('/Travel-Crm'.length);
  } else if (clean === '/Travel-Crm') {
    clean = '/';
  }
  if (clean.startsWith('/public/')) {
    clean = clean.slice('/public'.length);
  } else if (clean === '/public') {
    clean = '/';
  }

  if (clean === '/' || clean === '') {
    clean = '/index.html';
  }

  const candidate = path.resolve(PUBLIC_DIR, '.' + clean);
  if (!candidate.startsWith(PUBLIC_DIR)) {
    return null;
  }

  if (fs.existsSync(candidate)) {
    const stat = fs.statSync(candidate);
    if (stat.isDirectory()) {
      const idx = path.join(candidate, 'index.html');
      return fs.existsSync(idx) ? idx : null;
    }
    return candidate;
  }

  return null;
}

const server = http.createServer((req, res) => {
  try {
    if (req.url === '/master-admin' || req.url === '/Travel-Crm/master-admin') {
      res.writeHead(302, { Location: '/master-admin/' });
      res.end();
      return;
    }

    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (reqPath === '/firebase-applet-config.json' || reqPath === '/Travel-Crm/firebase-applet-config.json') {
      const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        fs.createReadStream(cfgPath).pipe(res);
        return;
      }
    }

    const filePath = resolvePublicPath(req.url || '/');
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isDynamicWebAsset = ext === '.html' || ext === '.js' || ext === '.css';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isDynamicWebAsset ? 'no-store' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });

    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Travel CRM static server running at http://${HOST}:${PORT}`);
});
