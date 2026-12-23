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
const policy = (response) => response.headers.get('content-security-policy') ?? '';
expect('/', 'blocks outside scripts', /script-src 'self';/.test(policy(home)), true);
const files = [...new Set([...body.matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)].map(([, path]) => path))];
expect('/', 'links a stylesheet', files.some((path) => path.endsWith('.css')), true);
for (const path of files) {
  const { response } = await get(path);
  expect(path, 'status', response.status, 200);
  // The wrong type here means an unstyled site.
  if (path.endsWith('.css')) expect(path, 'type', type(response), 'text/css');
  expect(path, 'cache', response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
}

// Cloudflare Access doesn't recognise these as the editor, so the server has to refuse them.
for (const path of ['/admin%2f', '/admin%2Findex.html']) await expectMissing(path);

// The editor. On the live site Cloudflare Access must send strangers to its login page; a
// server without Access in front, like the image in CI, must serve the editor itself.
const { response: admin, body: editor } = await get('/admin/');
if (new URL(base).hostname === 'mrcupp.com') {
  expect('/admin/', 'status', admin.status, 302);
  expect('/admin/', 'asks for a login', /^https:\/\/[\w-]+\.cloudflareaccess\.com\//.test(admin.headers.get('location') ?? ''), true);
} else {
  expect('/admin/', 'status', admin.status, 200);
  expect('/admin/', 'cache', admin.headers.get('cache-control'), 'no-cache');
  expect('/admin/', 'hidden from search', admin.headers.get('x-robots-tag'), 'noindex');
  expect('/admin/', 'only talks to GitHub', /connect-src 'self' blob: data: https:\/\/api\.github\.com https:\/\/www\.githubstatus\.com;/.test(policy(admin)), true);
  const script = editor.match(/src="(\/admin\/assets\/[^"]+\.js)"/)?.[1];
  expect('/admin/', 'loads its script from here', Boolean(script), true);
  const { response } = await get(script ?? '/admin/assets/missing.js');
  expect('the editor script', 'status', response.status, 200);
  expect('the editor script', 'cache', response.headers.get('cache-control'), 'private, max-age=31536000, immutable');
}

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(`${addresses.length} old addresses and ${checks} checks against ${base}, ${problems.length} problems`);
process.exitCode = problems.length ? 1 : 0;
