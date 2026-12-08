import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { analyzeKeywords, listModels } from './ai.mjs';

const plannerPath = '/settings/keyword-planner';
const files = {
  '/settings': ['index.html', 'text/html; charset=utf-8'],
  [plannerPath]: ['index.html', 'text/html; charset=utf-8'],
  '/assets/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/assets/engine.js': ['engine.js', 'text/javascript; charset=utf-8'],
  '/assets/workbook.js': ['workbook.js', 'text/javascript; charset=utf-8'],
  '/assets/app.js': ['app.js', 'text/javascript; charset=utf-8']
};
const routes = new Map(Object.entries(files).map(([path, [file, type]]) => [
  path, { body: readFileSync(new URL('./public/' + file, import.meta.url)), type }
]));

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-cache'
};

const server = createServer((request, response) => {
  function send(status, body, extraHeaders = {}) {
    response.writeHead(status, {
      ...securityHeaders,
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      ...extraHeaders
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  }

  let path;
  try {
    path = new URL(request.url, 'http://localhost').pathname;
  } catch {
    return send(400, 'Đường dẫn không hợp lệ.\n');
  }

  if (path === '/api/ai/models') return listModels(request, send);
  if (path === '/api/ai/analyze') return analyzeKeywords(request, send);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return send(405, 'Phương thức không được hỗ trợ.\n', { Allow: 'GET, HEAD' });
  }

  if (path === '/') return send(302, '', { Location: plannerPath });
  if (path === '/settings/' || path === plannerPath + '/') {
    return send(308, '', { Location: path.slice(0, -1) });
  }
  if (path === '/health') return send(200, '{"status":"ok"}\n', {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  const resource = routes.get(path);
  if (!resource) return send(404, 'Không tìm thấy trang.\n');
  send(200, resource.body, { 'Content-Type': resource.type });
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, '0.0.0.0', () => {
  console.log('Keyword Planner đang chạy trên cổng ' + server.address().port);
});
