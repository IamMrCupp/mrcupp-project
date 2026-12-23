// Compares the Astro build with the Hugo build: every file, and each page's title,
// date, text, heading anchors, links, images and embeds. Usage: node scripts/parity.mjs <hugo-dir> [astro-dir]
import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

// What Astro doesn't build yet, and the issue that adds it. An entry that's no longer
// missing fails the check, so this list can only shrink.
const NOT_YET = [
  [/(^|\/)index\.xml$/, '#138 feeds'],
  [/^sitemap\.xml$/, '#138 sitemap'],
  [/^categories\/index\.html$/, '#138 redirects'],
];

// Built, but under a new name.
const RENAMED = [/^css\/theme\.css$/];

const SITE = 'https://mrcupp.com';
const local = (url) => (url.startsWith(SITE) ? url.slice(SITE.length) || '/' : url);

// What makes an embed work. Other attributes can improve without counting as a difference.
const EMBEDS = 'iframe, .instagram-media, a[target], .btn, figure';
const EMBED_ATTRIBUTES = ['class', 'href', 'src', 'height', 'target', 'rel', 'data-instgrm-permalink'];

export function read(html) {
  // By default this parser leaves the markup inside <pre> as text.
  const root = parse(html, { blockTextElements: { script: true, style: true } });
  const body = root.querySelector('article');
  if (!body) throw new Error('no <article>');
  for (const node of body.querySelectorAll('script, style, .tag-list, .instagram-media > *')) node.remove();
  return {
    title: root.querySelector('.page-title')?.text.trim(),
    // The date and reading time above a post.
    meta: root.querySelector('.post-meta-top')?.text.replace(/\s+/g, '') ?? '',
    // Astro curls the quote in 18", Hugo doesn't. Not a difference worth keeping.
    text: body.text.replace(/\s+/g, '').replace(/[“”]/g, '"'),
    anchors: body.querySelectorAll('h1,h2,h3,h4,h5,h6').map((h) => h.id),
    links: body.querySelectorAll('a[href]').map((a) => local(a.getAttribute('href'))),
    images: body.querySelectorAll('img').map((img) => [local(img.getAttribute('src')), img.getAttribute('alt')]),
    embeds: body.querySelectorAll(EMBEDS).map((node) =>
      [node.rawTagName, ...EMBED_ATTRIBUTES.map((name) => node.getAttribute(name)).filter(Boolean)]),
  };
}

function firstDifference(a, b) {
  if (typeof a !== 'string') [a, b] = [JSON.stringify(a), JSON.stringify(b)];
  let i = 0;
  while (a?.[i] !== undefined && a[i] === b?.[i]) i++;
  const around = (s) => String(s).slice(Math.max(0, i - 20), i + 60);
  return `\n    Hugo:  ${around(a)}\n    Astro: ${around(b)}`;
}

export function compare(hugo, astro) {
  return Object.keys(hugo)
    .filter((key) => JSON.stringify(hugo[key]) !== JSON.stringify(astro[key]))
    .map((key) => `${key} differs${firstDifference(hugo[key], astro[key])}`);
}

const files = async (dir) =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && !f.name.startsWith('.'))
    .map((f) => join(f.parentPath, f.name).slice(join(dir, sep).length).split(sep).join('/'));

async function main() {
  const [hugoDir, astroDir = 'dist'] = process.argv.slice(2);
  if (!hugoDir) throw new Error('Usage: node scripts/parity.mjs <hugo-dir> [astro-dir]');
  const hugo = new Set(await files(hugoDir));
  const astro = new Set(await files(astroDir));
  const problems = [];

  const missing = [...hugo].filter((f) => !astro.has(f));
  for (const f of missing) if (![...RENAMED, ...NOT_YET.map(([p]) => p)].some((p) => p.test(f))) problems.push(`${f}: missing from Astro`);
  for (const [pattern, why] of NOT_YET) {
    if (!missing.some((f) => pattern.test(f))) problems.push(`${why}: nothing is missing now, so drop ${pattern} from NOT_YET`);
  }
  for (const f of astro) if (f.endsWith('.html') && !hugo.has(f)) problems.push(`${f}: Hugo has no such page`);

  const pages = [...hugo].filter((f) => /^(page|post)\/[^/]+\/index\.html$/.test(f) && astro.has(f));
  if (!pages.length) problems.push(`no pages to compare in ${hugoDir}`);
  let embeds = 0;
  for (const f of pages) {
    const before = read(await readFile(join(hugoDir, f), 'utf8'));
    const after = read(await readFile(join(astroDir, f), 'utf8'));
    embeds += before.embeds.length;
    for (const problem of compare(before, after)) problems.push(`${f}: ${problem}`);
  }

  if (!embeds) problems.push('no embeds found, so they were not compared');

  for (const problem of problems) console.error(`✗ ${problem}`);
  console.log(`${hugo.size} Hugo files, ${missing.length} not built yet, ${pages.length} pages and ${embeds} embeds compared, ${problems.length} problems`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
