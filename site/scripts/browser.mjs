// Checks the built site in Chrome: accessibility on every page at phone and desktop width,
// sideways scrolling, outside requests, and the menu by mouse, touch and keyboard.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { preview } from 'astro';

const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const pages = [];
for (const file of await readdir('dist', { recursive: true })) {
  // The editor has its own check, in editor.mjs.
  if (!file.endsWith('.html') || file.startsWith('admin/')) continue;
  // Redirects send the browser elsewhere before there's anything to check.
  if ((await readFile(`dist/${file}`, 'utf8')).includes('http-equiv="refresh"')) continue;
  pages.push(`/${file.replace(/index\.html$/, '')}`);
}
assert(pages.length > 100, `only ${pages.length} pages in dist/`);

const server = await preview({ root: '.', logLevel: 'error', server: { port: 4329 } });
const base = `http://localhost:${server.port}`;
const browser = await chromium.launch({ channel: 'chrome' });
const problems = new Map();
// Embeds show these in a frame. They're blocked here, so the check doesn't depend on someone
// else's site. Anything but a frame is a problem: an outside script could read the editor's login.
const EMBED_HOSTS = ['w.soundcloud.com', 'www.instagram.com'];
const report = (problem, page) => problems.set(problem, [...(problems.get(problem) ?? []), page]);

const sizes = { phone: { width: 375, height: 812 }, desktop: { width: 1280, height: 800 } };

async function checkPages(size, queue) {
  const context = await browser.newContext({ viewport: sizes[size] });
  const page = await context.newPage();
  await page.route((url) => url.origin !== base, (route) => {
    const { hostname } = new URL(route.request().url());
    const frame = route.request().resourceType() === 'document';
    if (!frame || !EMBED_HOSTS.includes(hostname)) report(`outside request to ${hostname}`, new URL(page.url()).pathname);
    return route.abort();
  });
  page.on('pageerror', (error) => report(`script error: ${error.message}`, new URL(page.url()).pathname));
  for (let path; (path = queue.pop());) {
    await page.goto(base + path);
    await page.evaluate(axe);
    const { violations } = await page.evaluate(() =>
      window.axe.run({ iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
    for (const { id, help, nodes } of violations) report(`${size}: ${id} (${help}), e.g. ${nodes[0].target}`, path);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (extra > 0) report(`${size}: scrolls sideways by ${extra}px`, path);
  }
  await context.close();
}

async function checkMenus() {
  const desktop = await browser.newPage({ viewport: sizes.desktop });
  await desktop.goto(base);
  const parent = desktop.locator('.nav-parent', { hasText: 'Electronics' });
  const link = desktop.locator('.nav-dropdown a', { hasText: 'The Bench' });
  assert(!(await link.isVisible()), 'dropdown starts closed');
  await parent.hover();
  assert(await link.isVisible(), 'dropdown opens on hover');
  await desktop.mouse.move(640, 700);
  await parent.focus();
  await desktop.keyboard.press('Enter');
  assert(await link.isVisible(), 'dropdown opens with the keyboard');
  await desktop.keyboard.press('Tab');
  assert.equal(await desktop.evaluate(() => document.activeElement.textContent), 'Overview');
  await desktop.keyboard.press('Escape');
  assert(!(await link.isVisible()), 'Escape closes the dropdown');
  assert.equal(await desktop.evaluate(() => document.activeElement.textContent), 'Electronics');

  const phone = await browser.newPage({ viewport: sizes.phone, hasTouch: true, isMobile: true });
  await phone.goto(base);
  const bench = phone.locator('.nav-dropdown a', { hasText: 'The Bench' });
  await phone.locator('.nav-toggle').tap();
  assert(!(await bench.isVisible()), 'groups start closed on a phone');
  await phone.locator('.nav-parent', { hasText: 'Electronics' }).tap();
  await bench.tap();
  await phone.waitForURL('**/page/electronics-bench/');
}

const perSize = 3;
await Promise.all([
  ...Object.keys(sizes).flatMap((size) => {
    const queue = [...pages];
    return Array.from({ length: perSize }, () => checkPages(size, queue));
  }),
  checkMenus().catch((error) => report(`menu: ${error.message}`, '/')),
]);
await browser.close();
await server.stop();

for (const [problem, where] of problems) console.error(`✗ ${problem}\n    on ${where.length}: ${where.slice(0, 3).join(' ')}`);
console.log(`${pages.length} pages checked at 2 sizes, ${problems.size} problems`);
process.exitCode = problems.size ? 1 : 0;
