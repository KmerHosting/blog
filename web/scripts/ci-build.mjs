import http from 'node:http';
import { spawn } from 'node:child_process';

const server = http.createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  if (pathname === '/api/public-articles' || pathname === '/api/public-article-index') {
    response.end(JSON.stringify({ data: [] }));
    return;
  }
  if (pathname === '/api/public-blog-setting' || pathname === '/api/public-about-page') {
    response.end(JSON.stringify({ data: null }));
    return;
  }
  response.statusCode = 404;
  response.end(JSON.stringify({ data: null }));
});

const mockPort = Number(process.env.CI_STRAPI_PORT || 1338);
await new Promise((resolve) => server.listen(mockPort, '127.0.0.1', resolve));

const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, STRAPI_INTERNAL_URL: `http://127.0.0.1:${mockPort}` },
});

const exitCode = await new Promise((resolve) => child.on('exit', (code) => resolve(code ?? 1)));
await new Promise((resolve) => server.close(resolve));
process.exit(exitCode);
