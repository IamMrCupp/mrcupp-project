// Compares the Astro build with the Hugo build: every file, and each page's title,
// date, text, heading anchors, links and images. Usage: node scripts/parity.mjs <hugo-dir> [astro-dir]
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

// Embeds are placeholders until #137, so both sides are compared without them.
const HUGO_EMBEDS = '.embed, .btn, figure, iframe, script, style';
const ASTRO_EMBEDS = 'div[data-embed]';

const SITE = 'https://mrcupp.com';
const local = (url) => (url.startsWith(SITE) ? url.slice(SITE.length) || '/' : url);

export function read(html, { article, title, embeds }) {
  // By default this parser leaves the markup inside <pre> as text.
  const root = parse(html, { blockTextElements: { script: true, style: true } });
  const body = root.querySelector(article);
  if (!body) throw new Error(`no ${article}`);
  for (const node of body.querySelectorAll(`${embeds}, .tag-list`)) node.remove();
  return {
    title: root.querySelector(title)?.text.trim(),
    // The date and reading time above a post.
    meta: root.querySelector('.post-meta-top')?.text.replace(/\s+/g, '') ?? '',
    // Astro curls the quote in 18", Hugo doesn't. Not a difference worth keeping.
    text: body.text.replace(/\s+/g, '').replace(/[“”]/g, '"'),
    anchors: body.querySelectorAll('h1,h2,h3,h4,h5,h6').map((h) => h.id),
    // Amazon links are placeholders too. Their labels still count as text.
    links: body.querySelectorAll('a[href]').map((a) => local(a.getAttribute('href')))
      .filter((href) => !href.startsWith('https://www.amazon.com/dp/')),
    images: body.querySelectorAll('img').map((img) => local(img.getAttribute('src'))),
  };
}

const HUGO = { article: 'article', title: '.page-title', embeds: HUGO_EMBEDS };
const ASTRO = { article: 'article', title: '.page-title', embeds: ASTRO_EMBEDS };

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
  for (const f of pages) {
    const before = read(await readFile(join(hugoDir, f), 'utf8'), HUGO);
    const after = read(await readFile(join(astroDir, f), 'utf8'), ASTRO);
    for (const problem of compare(before, after)) problems.push(`${f}: ${problem}`);
  }

  for (const problem of problems) console.error(`✗ ${problem}`);
  console.log(`${hugo.size} Hugo files, ${missing.length} not built yet, ${pages.length} pages compared, ${problems.length} problems`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
