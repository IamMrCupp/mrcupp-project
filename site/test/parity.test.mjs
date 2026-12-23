import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, read, readFeed, readHead, readSitemap } from '../scripts/parity.mjs';

const page = (body, title = 'T') => read(`<h1 class="page-title">${title}</h1><article>${body}</article>`);
const good = '<h2 id="a">A</h2><p>One <a href="/page/x/">two</a> <img src="/i.png" alt="i"></p><pre><code>x <b>y</b></code></pre>'
  + '<iframe height="166" src="https://w.example/1"></iframe><a class="btn" href="/go/">Go</a>'
  + '<blockquote class="instagram-media" data-instgrm-permalink="https://ig.example/p/1/"></blockquote>';

test('ignores code markup, whitespace, curly quotes, the site address and extra embed attributes', () => {
  const same = good.replace('</h2>', '</h2> \n').replace('/page/x/', 'https://mrcupp.com/page/x/').replace('<b>y</b>', 'y')
    .replace('<iframe', '<iframe title="Player" loading="lazy"').replace('></blockquote>', '><a href="#">fallback</a></blockquote>');
  assert.deepEqual(compare(page(good), page(same)), []);
  assert.deepEqual(compare(page('18"'), page('18”')), []);
});

for (const [what, from, to] of [
  ['text', 'One', 'Won'], ['text', 'x <b>y', 'x <b>z'], ['anchors', 'id="a"', 'id="b"'],
  ['links', '/page/x/', '/page/y/'], ['images', '/i.png', '/j.png'], ['images', 'alt="i"', 'alt="j"'],
  ['embeds', 'w.example/1', 'w.example/2'], ['embeds', 'height="166"', 'height="450"'],
  ['embeds', 'class="btn"', 'class="btn btn-solid"'], ['embeds', '/p/1/', '/p/2/'],
]) {
  test(`notices a change: ${from} → ${to}`, () => {
    const problems = compare(page(good), page(good.replace(from, to)));
    assert.equal(problems.length, 1);
    assert.match(problems[0], new RegExp(`^${what} differs`));
  });
}

test('notices a changed title', () => {
  assert.match(compare(page(good), page(good, 'U'))[0], /^title differs/);
});

const feed = (items) => readFeed(`<rss><channel><title>F</title><link>https://mrcupp.com/</link><description>D</description>${items}</channel></rss>`);
const item = '<item><title>It&#39;s</title><link>https://mrcupp.com/post/a/</link><guid>https://mrcupp.com/post/a/</guid><pubDate>Sun, 20 Dec 2026 09:00:00 -0800</pubDate><description>&lt;p&gt;Hi&lt;/p&gt;</description></item>';

test('feeds: the same moment and a permalink flag are not differences', () => {
  const same = item.replace('09:00:00 -0800', '17:00:00 GMT').replace('<guid>', '<guid isPermaLink="true">').replace('&#39;', "'");
  assert.deepEqual(compare(feed(item), feed(same)), []);
});

test('feeds: an undated page matches the year 1', () => {
  const undated = item.replace(/<pubDate>.*<\/pubDate>/, '');
  assert.deepEqual(compare(feed(item.replace(/<pubDate>.*<\/pubDate>/, '<pubDate>Mon, 01 Jan 0001 00:00:00 +0000</pubDate>')), feed(undated)), []);
});

for (const [from, to] of [['<guid>https://mrcupp.com/post/a/', '<guid>/post/a/'], ['09:00', '10:00'], ['Hi', 'Ho'], ['It&#39;s', 'Its']]) {
  test(`feeds: notices ${from} → ${to}`, () => assert.notDeepEqual(compare(feed(item), feed(item.replace(from, to))), []));
}
test('feeds: notices a missing item', () => assert.notDeepEqual(compare(feed(item), feed('')), []));

test('sitemap and share tags', () => {
  const map = (path) => readSitemap(`<loc>https://mrcupp.com/${path}</loc>`);
  assert.notDeepEqual(compare(map('a/'), map('b/')), []);
  const head = (image) => readHead(`<html><head><title>T</title><meta property="og:image" content="${image}"></head></html>`);
  assert.deepEqual(compare(head('a.png'), head('a.png')), []);
  assert.notDeepEqual(compare(head('a.png'), head('b.png')), []);
});
