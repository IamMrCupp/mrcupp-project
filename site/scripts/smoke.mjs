// Checks a running copy of the site the way a visitor reaches it: every address the Hugo
// site had, redirects, missing pages, file types and caching.
// Usage: node scripts/smoke.mjs http://localhost:8000
import { readFile } from 'node:fs/promises';

const base = process.argv[2];
if (!base) throw new Error('Usage: node scripts/smoke.mjs <address>');

const MOVED = { '/categories/': '/tags/', '/categories/index.xml': '/tags/index.xml' };
const TYPES = {
  css: 'text/css', html: 'text/html', ico: 'image/x-icon', jpg: 'image/jpeg', pdf: 'application/pdf', png: 'image/png',
  webmanifest: 'application/manifest+json', woff: 'font/woff', woff2: 'font/woff2', xml: 'text/xml',
};
const problems = [];
let checks = 0;
const expect = (path, what, actual, wanted) => {
  checks++;
  if (actual !== wanted) problems.push(`${path}: ${what} is ${actual}, expected ${wanted}`);
};
const type = (response) => response.headers.get('content-type')?.split(';')[0];
const get = async (path) => {
  const response = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
  return { response, body: await response.text() };
};
const expectRedirect = async (path, to) => {
  const { response } = await get(path);
  expect(path, 'status', response.status, 301);
  // Must not name a protocol or port: that would send visitors through plain HTTP.
  expect(path, 'redirect', response.headers.get('location'), to);
};
const expectMissing = async (path) => {
  const { response, body } = await get(path);
  expect(path, 'status', response.status, 404);
  expect(path, 'type', type(response), 'text/html');
  expect(path, 'shows the 404 page', /class="[^"]*\bnav\b|<nav\b/.test(body), true);
  // Cloudflare keeps .css, .png and so on for hours unless it's told not to.
  expect(path, 'can be cached', !/no-cache|no-store/.test(response.headers.get('cache-control') ?? ''), false);
};

const addresses = (await readFile(new URL('../test/old-urls.txt', import.meta.url), 'utf8')).trim().split('\n');
const checkAddress = async (path) => {
  if (MOVED[path]) return expectRedirect(path, MOVED[path]);
  const { response, body } = await get(path);
  expect(path, 'status', response.status, 200);
  expect(path, 'has content', body.length > 0, true);
  const extension = path.endsWith('/') ? 'html' : path.split('.').pop();
  if (TYPES[extension]) expect(path, 'type', type(response), TYPES[extension]);
};
const queue = [...addresses];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) {
    const path = queue.shift();
    await checkAddress(path).catch((error) => problems.push(`${path}: ${error.message}`));
  }
}));

await expectRedirect('/page/about', '/page/about/');
await expectRedirect('/categories', '/tags/');
for (const path of ['/nope/', '/nope.css', '/nope.png', '/_astro/nope.css', '/404.html']) await expectMissing(path);

const { response: home, body } = await get('/');
expect('/', 'compressed', home.headers.get('content-encoding') !== null, true);
expect('/', 'nosniff', home.headers.get('x-content-type-options'), 'nosniff');
expect('/', 'cache', home.headers.get('cache-control'), 'no-cache');
const files = [...new Set([...body.matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)].map(([, path]) => path))];
expect('/', 'links a stylesheet', files.some((path) => path.endsWith('.css')), true);
for (const path of files) {
  const { response } = await get(path);
  expect(path, 'status', response.status, 200);
  // The wrong type here means an unstyled site.
  if (path.endsWith('.css')) expect(path, 'type', type(response), 'text/css');
  expect(path, 'cache', response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
}

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(`${addresses.length} old addresses and ${checks} checks against ${base}, ${problems.length} problems`);
process.exitCode = problems.length ? 1 : 0;
