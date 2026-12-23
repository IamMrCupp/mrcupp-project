import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unified as astroMarkdown } from '@astrojs/markdown-remark';
import remarkDirective from 'remark-directive';
import embeds, { aliUrl, amazonUrl } from '../src/lib/embeds.mjs';

// The same Markdown setup the site builds with.
const renderer = await astroMarkdown({ remarkPlugins: [remarkDirective, embeds] }).createRenderer({});
const html = async (markdown) => (await renderer.render(markdown)).code;

test('amzn: a tagged link, inside bold text', async () => {
  assert.equal(await html('**:amzn[YIHUA 948-II]{asin="B07RNL7YT9"}**'),
    '<p><strong><a href="https://www.amazon.com/dp/B07RNL7YT9?tag=iammrcupp-20" target="_blank" rel="noopener sponsored">YIHUA 948-II</a></strong></p>');
});

test('product links work with and without an affiliate ID', () => {
  assert.equal(amazonUrl('B07RNL7YT9', ''), 'https://www.amazon.com/dp/B07RNL7YT9');
  assert.equal(aliUrl('100500', ''), 'https://www.aliexpress.com/item/100500.html');
  assert.equal(aliUrl('100500', '_key'),
    'https://s.click.aliexpress.com/deep_link.htm?aff_short_key=_key&dl_target_url=https%3A%2F%2Fwww.aliexpress.com%2Fitem%2F100500.html');
});

test('soundcloud: tracks are short, playlists leave room for the track list', async () => {
  assert.match(await html('::soundcloud{track="12"}'), /title="SoundCloud track".*height="166".*\/tracks\/12&/);
  assert.match(await html('::soundcloud{playlist="34"}'), /title="SoundCloud playlist".*height="450".*\/playlists\/34&/);
});

test('instagram: a link card by default, with nothing loaded from Meta', async () => {
  const card = await html('::instagram{id="Dd_-1" caption="SDJA BBQ"}');
  assert.match(card, /^<a class="embed instagram-card" href="https:\/\/www\.instagram\.com\/p\/Dd_-1\/"/);
  assert.match(card, /SDJA BBQ/);
  assert.doesNotMatch(card, /<script/);
});

test('instagram: real embeds load the script once per page', async () => {
  const page = await html('::instagram{id="A" embed="true"}\n\n::instagram{id="B" embed="true"}');
  assert.equal(page.match(/<blockquote/g).length, 2);
  assert.equal(page.match(/<script/g).length, 1);
});

test('cta and figure', async () => {
  assert.equal(await html('::cta{href="mailto:a@example.com?subject=A%20B&body=C" label="Go" outline="true"}'),
    '<a class="btn" href="mailto:a@example.com?subject=A%20B&#x26;body=C">Go</a>');
  assert.equal(await html('::figure{src="/img/a.png" class="project-logo tns-blue" alt="A"}'),
    '<figure class="project-logo tns-blue"><img src="/img/a.png" alt="A"></figure>');
});

test('leaves ordinary colons alone', async () => {
  assert.equal(await html('Doors at 8:92, ratio a:b[c] done'), '<p>Doors at 8:92, ratio a:b[c] done</p>');
});

for (const [markdown, message] of [
  ['::soundclod{track="1"}', /Unknown embed "soundclod"/],
  [':soundcloud{track="1"}', /wrong number of colons/],
  ['::amzn[Iron]{asin="B07RNL7YT9"}', /wrong number of colons/],
  [':amzn[Iron]{asin="B07"}', /bad asin: "B07"/],
  [':amzn[Iron]{asn="B07RNL7YT9"}', /doesn't take "asn"/],
  [':amzn{asin="B07RNL7YT9"}', /needs a \[label\]/],
  ['::soundcloud', /needs either playlist or track/],
  ['::soundcloud{track="1" playlist="2"}', /needs either playlist or track/],
  ['::instagram{caption="x"}', /needs id/],
  ['::cta{href="javascript:alert(1)" label="Go"}', /bad href/],
  ['::figure{src="/a.png"}', /needs alt/],
]) {
  test(`fails the build: ${markdown}`, () => assert.rejects(html(markdown), message));
}
