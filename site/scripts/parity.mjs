// Compares the Astro build with the Hugo build: every file, every feed, the sitemap, each
// page's share tags, and each article's date, text, anchors, links, images and embeds. Usage: node scripts/parity.mjs <hugo-dir> [astro-dir]
import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { parse } from 'node-html-parser';

// Hugo files that aren't at the same address on purpose.
const REPLACED = [
  'css/theme.css', // bundled under /_astro/
  'categories/index.xml', // always empty; /categories/ redirects to /tags/
];

const SITE = 'https://mrcupp.com';
const local = (url) => (url.startsWith(SITE) ? url.slice(SITE.length) || '/' : url);

// By default this parser leaves the markup inside <pre> as text.
const parseHtml = (html) => parse(html, { blockTextElements: { script: true, style: true } });

// What makes an embed work. Other attributes can improve without counting as a difference.
const EMBEDS = 'iframe, .instagram-media, a[target], .btn, figure';
const EMBED_ATTRIBUTES = ['class', 'href', 'src', 'height', 'target', 'rel', 'data-instgrm-permalink'];

export function read(html) {
  const root = parseHtml(html);
  const body = root.querySelector('article');
  if (!body) throw new Error('no <article>');
  for (const node of body.querySelectorAll('script, style, .tag-list, .instagram-media > *, .project-status, .project-away')) node.remove();
  // The Projects page is cards now, so there's no dash between a name and its summary.
  const isProjects = root.querySelector('link[rel=canonical]')?.getAttribute('href') === `${SITE}/page/projects/`;
  const text = isProjects ? body.text.replace(/[—`]/g, '') : body.text;
  return {
    title: root.querySelector('.page-title')?.text.trim(),
    // The date and reading time above a post.
    meta: root.querySelector('.post-meta-top')?.text.replace(/\s+/g, '') ?? '',
    // Astro curls the quote in 18", Hugo doesn't. Not a difference worth keeping.
    text: text.replace(/\s+/g, '').replace(/[“”]/g, '"'),
    anchors: body.querySelectorAll('h1,h2,h3,h4,h5,h6').map((h) => h.id),
    links: body.querySelectorAll('a[href]').map((a) => local(a.getAttribute('href'))),
    images: body.querySelectorAll('img').map((img) => [local(img.getAttribute('src')), img.getAttribute('alt')]),
    embeds: body.querySelectorAll(EMBEDS).map((node) =>
      [node.rawTagName, ...EMBED_ATTRIBUTES.map((name) => node.getAttribute(name)).filter(Boolean)]),
  };
}

/** Title, description, canonical address, feed link and share tags. */
export function readHead(html) {
  const head = parse(html).querySelector('head');
  const tags = head.querySelectorAll('meta[property], meta[name]')
    .map((node) => [node.getAttribute('property') ?? node.getAttribute('name'), node.getAttribute('content').replace(/\s+/g, ' ')])
    // Hugo's modified time is the time of the build, so Astro leaves it out.
    .filter(([name]) => /^(og|twitter|article):/.test(name) && name !== 'article:modified_time')
    .map(([name, value]) => [name, name.endsWith('_time') ? new Date(value).toISOString() : value]);
  return {
    title: head.querySelector('title').text,
    description: head.querySelector('meta[name=description]')?.getAttribute('content').replace(/\s+/g, ' '),
    canonical: head.querySelector('link[rel=canonical]')?.getAttribute('href'),
    tags: tags.map((tag) => tag.join(' = ')).sort(),
    feed: head.querySelector('link[rel=alternate]')?.getAttribute('href'),
  };
}

const xml = new XMLParser({ isArray: (name) => name === 'item', parseTagValue: false, htmlEntities: true });
const words = (html) => parseHtml(html ?? '').text.replace(/\s+/g, '').replace(/[“”]/g, '"');

export function readFeed(source) {
  const { title, link, description, item = [] } = xml.parse(source).rss.channel;
  const items = item.map((entry) => {
    return {
      // Feed readers tell items apart by this. A changed one shows up as a new post.
      id: String(entry.guid?.['#text'] ?? entry.guid),
      link: entry.link,
      title: entry.title,
      // Hugo dates undated pages to the year 1.
      time: !entry.pubDate || entry.pubDate.includes(' 0001 ') ? null : new Date(entry.pubDate).valueOf(),
      // In the feed, Astro's Projects item is the introduction without the list.
      text: entry.link === `${SITE}/page/projects/` ? '' : words(entry.description),
    };
  });
  return {
    channel: [title, link, description],
    // Items with the same date can come in either order, so check the order by date alone.
    order: items.map(({ time }) => time),
    items: items.sort((a, b) => (a.id < b.id ? -1 : 1)).map((entry) => Object.values(entry)),
  };
}

export const readSitemap = (source) => ({
  addresses: [...source.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)
    .filter((url) => url !== `${SITE}/categories/`).sort(),
});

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

  for (const f of hugo) if (!astro.has(f) && !REPLACED.includes(f)) problems.push(`${f}: missing from Astro`);
  for (const f of astro) if (f.endsWith('.html') && !hugo.has(f)) problems.push(`${f}: Hugo has no such page`);

  const counts = { article: 0, embed: 0, head: 0, feed: 0, 'feed item': 0, sitemap: 0 };
  const both = async (f, reader) => {
    const [before, after] = await Promise.all([hugoDir, astroDir].map(async (dir) => reader(await readFile(join(dir, f), 'utf8'))));
    // Hugo only links a feed from pages that have their own. Astro links the main one from the rest.
    if ('feed' in before && !before.feed) delete before.feed;
    // For a post with no subtitle, Hugo gives search engines the site's tagline and
    // everyone else the post's opening. Astro gives both the opening.
    if ('description' in before) {
      before.description = before.tags.find((tag) => tag.startsWith('og:description = ')).slice('og:description = '.length);
    }
    for (const problem of compare(before, after)) problems.push(`${f}: ${problem}`);
    return before;
  };
  for (const f of hugo) {
    if (!astro.has(f)) continue;
    if (/^(page|post)\/[^/]+\/index\.html$/.test(f)) {
      counts.article++;
      counts.embed += (await both(f, read)).embeds.length;
    }
    if (f.endsWith('index.html') && !f.startsWith('categories/')) {
      counts.head++;
      await both(f, readHead);
    }
    if (f.endsWith('index.xml')) {
      counts.feed++;
      counts['feed item'] += (await both(f, readFeed)).items.length;
    }
    if (f === 'sitemap.xml') {
      counts.sitemap++;
      await both(f, readSitemap);
    }
  }
  for (const [what, count] of Object.entries(counts)) if (!count) problems.push(`nothing to compare: ${what}`);

  for (const problem of problems) console.error(`✗ ${problem}`);
  console.log(`Compared ${hugo.size} files: ${Object.entries(counts).map(([what, n]) => `${n} ${what}${n === 1 ? '' : 's'}`).join(', ')}. ${problems.length} problems`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
