// Checks the built editor in Chrome: edits real posts and pages, writes a new post, and
// compares the files it saves. It works on a copy inside the browser, never on this folder,
// and under the headers nginx sends.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'astro';

const ROOT = 'site/src/content/';
// Lists, code blocks, tables, embeds, a project block, and indented embeds.
const EDITED = ['post/2026-09-28-pcie-gpu-test-rig', 'post/2023-09-27-Shortcode-Soundcloud', 'page/music', 'page/visuals', 'page/burnwright'];
const original = Object.fromEntries(await Promise.all(EDITED.map(async (id) =>
  [id, await readFile(`src/content/${id}.md`, 'utf8')])));
const headers = Object.fromEntries([...(await readFile('nginx/admin-headers.conf', 'utf8'))
  .matchAll(/^add_header (\S+) "(.*)" always;$/gm)].map(([, name, value]) => [name.toLowerCase(), value]));
assert(headers['content-security-policy'], 'found the headers nginx sends');

const server = await preview({ root: '.', logLevel: 'error', server: { port: 4330 } });
const base = `http://localhost:${server.port}`;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, timezoneId: 'America/New_York' });
page.setDefaultTimeout(8_000);
const problems = [];
page.on('pageerror', (error) => problems.push(`script error: ${error.message}`));
page.on('console', (message) => {
  if (/Content Security Policy/.test(message.text())) problems.push(message.text());
});
await page.route('**', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin === base) {
    if (!url.pathname.startsWith('/admin/')) return route.continue();
    const response = await route.fetch();
    return route.fulfill({ response, headers: { ...response.headers(), ...headers } });
  }
  // GitHub's status page is the one address it asks before anyone signs in.
  if (url.hostname !== 'www.githubstatus.com') problems.push(`outside request to ${url.hostname}`);
  return route.abort();
});

/** Reads a file from the copy, or lists a folder if the path ends in a slash. */
const read = (path) => page.evaluate(async (parts) => {
  let folder = await (await navigator.storage.getDirectory()).getDirectoryHandle('repo');
  for (const part of parts.slice(0, -1)) folder = await folder.getDirectoryHandle(part);
  if (!parts.at(-1)) return Array.fromAsync(folder.keys());
  return (await (await folder.getFileHandle(parts.at(-1))).getFile()).text();
}, path.split('/'));
const split = (source) => source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/).slice(1);
/** Saves, then waits for the text to show up in the file. */
const saved = async (path, wanted) => {
  await page.getByRole('button', { name: /Save$/ }).click();
  for (let tries = 0; tries < 40; tries++) {
    const text = await read(path).catch(() => '');
    if (text.includes(wanted)) return text;
    await page.waitForTimeout(200);
  }
  throw new Error(`${path} wasn't saved`);
};

try {
  await page.goto(`${base}/admin/`);
  await page.evaluate(async (files) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('repo', { create: true });
    for (const [path, text] of Object.entries(files)) {
      const parts = path.split('/');
      let folder = root;
      for (const part of parts.slice(0, -1)) folder = await folder.getDirectoryHandle(part, { create: true });
      const file = await (await folder.getFileHandle(parts.at(-1), { create: true })).createWritable();
      await file.write(text);
      await file.close();
    }
    window.showDirectoryPicker = async () => root;
  }, {
    '.git/HEAD': 'ref: refs/heads/master\n',
    'site/public/img/.gitkeep': '',
    ...Object.fromEntries(EDITED.map((id) => [`${ROOT}${id}.md`, original[id]])),
  });
  await page.getByRole('button', { name: /Local Repository/ }).click();
  await page.getByRole('button', { name: 'Create New Entry' }).waitFor();

  for (const id of EDITED) {
    const [collection, slug] = id.split('/');
    await page.evaluate((hash) => { location.hash = hash; }, `#/collections/${collection}/entries/${slug}`);
    // The last entry's form stays up until this one is ready, so wait for the right title.
    const title = original[id].match(/^title: "?(.*?)"?$/m)[1];
    await page.waitForFunction((wanted) => [...document.querySelectorAll('input')].some(({ value }) => value === wanted), title);
    await page.getByRole('textbox', { name: 'Subtitle' }).fill('Edited in the browser');
    const [, body] = split(await saved(`${ROOT}${id}.md`, 'Edited in the browser'));
    // It adds the line ending some files are missing. Nothing else in the text may change.
    if (body !== `${split(original[id])[1].trimEnd()}\n`) problems.push(`${id}: saving changed the text`);
  }

  // A new post, with a button added through its form in the rich text view.
  await page.evaluate(() => { location.hash = '#/collections/post/new'; });
  await page.getByText(/^Creating/).waitFor();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Testing: the Editor');
  const text = page.getByRole('group', { name: /Text\W+Field/ });
  await text.getByRole('textbox', { name: 'Text' }).fill('Written in **Markdown**.\n\n');
  await text.getByRole('button', { name: 'Edit in Markdown' }).click();
  await text.getByRole('button', { name: 'Insert' }).click();
  await page.getByRole('menuitem', { name: 'Button', exact: true }).click();
  const form = page.getByRole('group', { name: /Button/ }).last();
  await form.getByRole('textbox', { name: 'Link' }).fill('/page/music/');
  await form.getByRole('textbox', { name: 'Text' }).fill('Hear it');
  await page.getByRole('button', { name: /Save$/ }).click();
  let name;
  for (let tries = 0; !name && tries < 40; tries++) {
    await page.waitForTimeout(200);
    name = (await read(`${ROOT}post/`)).find((file) => /^\d{4}-\d\d-\d\d-testing-the-editor\.md$/.test(file));
  }
  assert(name, 'the new post was saved under its date and title');
  // Whatever the computer's own timezone is, posts are dated in Pacific time.
  assert.match(await read(`${ROOT}post/${name}`), new RegExp(String.raw`^---
title: "Testing: the Editor"
date: "\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-0[78]:00"
---

Written in \*\*Markdown\*\*\.

::cta\{href="/page/music/" label="Hear it"\}
$`));
} catch (error) {
  problems.push(error.message);
} finally {
  await browser.close();
  await server.stop();
}
for (const problem of problems) console.error(`✗ ${problem}`);
console.log(`Editor checked with ${EDITED.length} edits and one new post, ${problems.length} problems`);
process.exitCode = problems.length ? 1 : 0;
