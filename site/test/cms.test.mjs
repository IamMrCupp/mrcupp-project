import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { unified as astroMarkdown } from '@astrojs/markdown-remark';
import remarkDirective from 'remark-directive';
import { config } from '../cms/config.js';
import { embedButtons } from '../cms/embeds.js';
import embeds from '../src/lib/embeds.mjs';

const renderer = await astroMarkdown({ remarkPlugins: [remarkDirective, embeds] }).createRenderer({});
const button = (id) => embedButtons.find((one) => one.id === id);
const content = new URL('../src/content/', import.meta.url);
const files = (await readdir(content, { recursive: true })).filter((file) => file.endsWith('.md'));
const text = (await Promise.all(files.map((file) => readFile(new URL(file, content), 'utf8')))).join('\n');

// What each button writes, with awkward but allowed values.
const CASES = {
  amzn: [{ text: 'YIHUA 948-II', asin: 'B07RNL7YT9' }, ':amzn[YIHUA 948-II]{asin="B07RNL7YT9"}'],
  ali: [{ text: 'Nozzles', item: '1005001234567890' }, ':ali[Nozzles]{item="1005001234567890"}'],
  soundcloud: [{ track: '12', playlist: '' }, '::soundcloud{track="12"}'],
  instagram: [{ id: 'Dd_-1', caption: 'A "quoted" {name} & &copy; more', embed: true },
    '::instagram{id="Dd_-1" caption="A &quot;quoted&quot; {name} & &amp;copy; more" embed="true"}'],
  cta: [{ href: 'mailto:a@example.com?subject=A&body=B', label: 'Go', outline: false },
    '::cta{href="mailto:a@example.com?subject=A&body=B" label="Go"}'],
  figure: [{ src: '/img/a.png', alt: 'A board', caption: 'Line one\nline two' },
    '::figure{src="/img/a.png" alt="A board" caption="Line one line two"}'],
};

test('there is a case here for every embed button', () => {
  assert.deepEqual(embedButtons.map(({ id }) => id).sort(), Object.keys(CASES).sort());
});

for (const [id, [values, markdown]] of Object.entries(CASES)) {
  test(`${id}: the button writes an embed the site accepts, and reads it back`, async () => {
    const { toBlock, fromBlock, pattern } = button(id);
    assert.equal(toBlock(values), markdown);
    const { code } = await renderer.render(markdown); // Fails on anything the site doesn't take.
    if (id === 'instagram') assert.match(code, /A &#x22;quoted&#x22; {name} &#x26; &#x26;copy; more/);
    assert.equal(toBlock(fromBlock(markdown.match(pattern))), markdown);
    assert.equal(typeof toBlock({}), 'string', 'the editor calls it with nothing at startup');
  });
}

test('every embed already on the site survives being opened and saved', () => {
  let count = 0;
  for (const { id, pattern, fromBlock, toBlock } of embedButtons) {
    for (const match of text.matchAll(new RegExp(pattern, 'gm'))) {
      // Same characters, though maybe with the attributes in another order.
      const parts = (embed) => embed.split(/(?<=") |[{}]/).sort();
      assert.deepEqual(parts(toBlock(fromBlock(match))), parts(match[0]));
      count++;
    }
  }
  assert(count > 10, `only found ${count}`);
});

test('the editor knows every front matter key in use', async () => {
  for (const { name, fields } of config.collections) {
    const known = new Set(fields.flatMap((field) => [field.name, ...(field.fields ?? []).map((inner) => `  ${inner.name}`)]));
    for (const file of files.filter((one) => one.startsWith(`${name}/`))) {
      const [, front] = (await readFile(new URL(file, content), 'utf8')).match(/^---\n([\s\S]*?)\n---\n/);
      for (const [, key] of front.matchAll(/^((?: {2})?\w+):/gm)) assert(known.has(key), `${file}: "${key.trim()}" isn't in cms/config.js`);
    }
  }
});
