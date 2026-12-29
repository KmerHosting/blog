import { spawn } from 'node:child_process';
import { mockCms } from './mock-cms.mjs';

const mockPort = Number(process.env.CI_STRAPI_PORT || 1338);
const server = await mockCms(mockPort);

const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, STRAPI_INTERNAL_URL: `http://127.0.0.1:${mockPort}` },
});

const exitCode = await new Promise((resolve) => child.on('exit', (code) => resolve(code ?? 1)));
await new Promise((resolve) => server.close(resolve));
process.exit(exitCode);
