// Rebuilds src/content/ and public/ from the Hugo site in sitecode/.
// Runs before every build, so Hugo stays the source of the content until the cutover.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Front matter the old theme accepted and the live site never shows.
const UNUSED_KEYS = ['author', 'bigimage', 'bigimg', 'comments', 'type'];

const ATTRS = String.raw`((?:\s+[\w-]+="[^"]*")*)`;
const SHORTCODES = [
  [/\{\{<\s*(amzn|ali)\s+(\S+)\s+"([^"]*)"\s*>\}\}/g,
    (_, name, id, label) => `:${name}[${label}]{${name === 'amzn' ? 'asin' : 'item'}="${id}"}`],
  [/\{\{<\s*soundcloud\s+(\d+)\s*>\}\}/g, '::soundcloud{playlist="$1"}'],
  [/\{\{<\s*soundcloud-track\s+(\d+)\s*>\}\}/g, '::soundcloud{track="$1"}'],
  [new RegExp(String.raw`\{\{<\s*(cta|figure)${ATTRS}\s*>\}\}`, 'g'), (_, name, attrs) => `::${name}{${attrs.trim()}}`],
  [new RegExp(String.raw`\{\{<\s*instagram/post${ATTRS}\s*>\}\}`, 'g'), (_, attrs) => `::instagram{${attrs.trim()}}`],
  [/\{\{<\s*highlight\s+(\w+)\s*>\}\}/g, '```$1'],
  [/\{\{<\s*\/\s*highlight\s*>\}\}/g, '```'],
];

export function convert(source, name = 'content') {
  const parts = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!parts) throw new Error(`${name}: no front matter`);

  const unused = new RegExp(`^(${UNUSED_KEYS.join('|')}):`);
  const frontMatter = parts[1].split('\n').filter((line) => !unused.test(line)).join('\n');

  let body = parts[2];
  for (const [pattern, replacement] of SHORTCODES) body = body.replace(pattern, replacement);

  // {{</* name */>}} is Hugo's way of showing a shortcode without running it, so it's allowed to stay.
  const left = body.match(/\{\{[<%](?!\/\*).*/);
  if (left) throw new Error(`${name}: don't know how to convert ${left[0]}`);
  body = body.replace(/\{\{([<%])\/\*(.*?)\*\/([>%])\}\}/g, '{{$1$2$3}}');

  // Astro builds the list on the Projects page. Hugo's is typed by hand.
  if (name === 'page/projects.md') body = body.slice(0, body.indexOf('\n### ') + 1);

  return `---\n${frontMatter}\n---\n${body}`;
}

async function main() {
  const site = fileURLToPath(new URL('..', import.meta.url));
  const hugo = join(site, '..', 'sitecode');

  await rm(join(site, 'src/content'), { recursive: true, force: true });
  await rm(join(site, 'public'), { recursive: true, force: true });
  await cp(join(hugo, 'static'), join(site, 'public'), { recursive: true });

  let count = 0;
  for (const section of ['page', 'post']) {
    const from = join(hugo, 'content', section);
    const to = join(site, 'src/content', section);
    await mkdir(to, { recursive: true });
    for (const file of await readdir(from, { withFileTypes: true })) {
      // Everything is a flat .md file today. Anything else would be dropped without a word.
      if (!file.isFile() || !file.name.endsWith('.md')) {
        if (file.name.startsWith('.')) continue;
        throw new Error(`${section}/${file.name}: only .md files are converted`);
      }
      const source = await readFile(join(from, file.name), 'utf8');
      await writeFile(join(to, file.name), convert(source, `${section}/${file.name}`));
      count++;
    }
  }
  console.log(`Converted ${count} files from sitecode/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
