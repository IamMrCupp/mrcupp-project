import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, read } from '../scripts/parity.mjs';

const options = { article: 'article', title: 'h1', embeds: '.embed' };
const page = (body, title = 'T') => read(`<h1>${title}</h1><article>${body}</article>`, options);
const good = '<h2 id="a">A</h2><p>One <a href="/page/x/">two</a> <img src="/i.png"></p><pre><code>x <b>y</b></code></pre>';

test('ignores embeds, code markup, whitespace, curly quotes and the site address', () => {
  const same = '<h2 id="a">A</h2> <p>One <a href="https://mrcupp.com/page/x/">two</a><img src="/i.png"></p><pre><code>x y</code></pre><div class="embed">z</div>';
  assert.deepEqual(compare(page(good), page(same)), []);
  assert.deepEqual(compare(page('18"'), page('18”')), []);
});

for (const [what, from, to] of [
  ['text', 'One', 'Won'], ['anchors', 'id="a"', 'id="b"'], ['links', '/page/x/', '/page/y/'],
  ['images', '/i.png', '/j.png'], ['text', 'x <b>y', 'x <b>z'],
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
